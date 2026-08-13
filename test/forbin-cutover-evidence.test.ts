import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	FORBIN_CUTOVER_BOUNDARIES,
	FORBIN_CUTOVER_EFFECT_KINDS,
	FORBIN_CUTOVER_MATRIX,
	FORBIN_CUTOVER_SCENARIOS,
	type ForbinCutoverEvidenceInput,
	canonicalForbinCutoverEvidenceJson,
	evaluateForbinCutoverEvidence,
	forbinCutoverCatalogDigest,
} from "../src/commands/forbin-cutover-evidence.js";
import { forbinProductionRunDigest } from "../src/commands/forbin-production-run-protocol.js";
import {
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
	OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
} from "../src/commands/opencode-production-compatibility.js";

function digest(value: unknown): string {
	return forbinProductionRunDigest(value);
}

function completeInput(): ForbinCutoverEvidenceInput {
	return {
		version: 1,
		matrixVersion: 1,
		protocolVersion: 2,
		shadowComparisonVersion: 1,
		identity: {
			repositoryIdentityDigest: digest("repository"),
			worktreeDigest: digest("worktree"),
			catalogDigest: forbinCutoverCatalogDigest(),
			observedAt: "2026-07-27T20:30:00.000Z",
			attestation: "caller-supplied-unverified",
		},
		observations: FORBIN_CUTOVER_MATRIX.map((entry) => {
			const outcome = entry.support === "proven" ? "passed" : "unsupported";
			return {
				caseId: entry.id,
				fixtureId: entry.fixtureId,
				proofClass: entry.proofClass,
				outcome,
				observedResultIdentity: entry.expectedResultIdentity,
				evidenceDigest: digest({
					caseId: entry.id,
					fixtureId: entry.fixtureId,
					outcome,
					observedResultIdentity: entry.expectedResultIdentity,
				}),
			};
		}),
	};
}

function deepFreeze<T>(value: T): T {
	if (value && typeof value === "object") {
		Object.freeze(value);
		for (const child of Object.values(value)) deepFreeze(child);
	}
	return value;
}

function firstObservation(input: ForbinCutoverEvidenceInput) {
	const observation = input.observations[0];
	if (!observation) throw new Error("complete matrix observation required");
	return observation;
}

describe("Forbin cutover crash matrix evidence", () => {
	it("covers every TASK-88 criterion, required scenario, boundary, and effect kind", () => {
		const criteria = new Set(
			FORBIN_CUTOVER_MATRIX.flatMap((entry) => entry.task88Criteria),
		);
		const scenarios = new Set(
			FORBIN_CUTOVER_MATRIX.map((entry) => entry.scenario),
		);
		const boundaries = new Set(
			FORBIN_CUTOVER_MATRIX.flatMap((entry) => entry.boundaries),
		);
		const effectKinds = new Set(
			FORBIN_CUTOVER_MATRIX.flatMap((entry) => entry.effectKinds),
		);

		expect([...criteria].sort((left, right) => left - right)).toEqual(
			Array.from({ length: 15 }, (_, index) => index + 1),
		);
		expect([...scenarios].sort()).toEqual([...FORBIN_CUTOVER_SCENARIOS].sort());
		expect([...boundaries].sort()).toEqual(
			[...FORBIN_CUTOVER_BOUNDARIES].sort(),
		);
		expect([...effectKinds].sort()).toEqual(
			[...FORBIN_CUTOVER_EFFECT_KINDS].sort(),
		);
		expect(new Set(FORBIN_CUTOVER_MATRIX.map((entry) => entry.id)).size).toBe(
			FORBIN_CUTOVER_MATRIX.length,
		);
		expect(
			new Set(FORBIN_CUTOVER_MATRIX.map((entry) => entry.fixtureId)).size,
		).toBe(FORBIN_CUTOVER_MATRIX.length);
	});

	it("binds every executable case to an existing stable test title", async () => {
		for (const entry of FORBIN_CUTOVER_MATRIX) {
			if (!entry.fixtureId.startsWith("test/")) continue;
			const separator = entry.fixtureId.indexOf("::");
			expect(separator).toBeGreaterThan(0);
			const path = entry.fixtureId.slice(0, separator);
			const title = entry.fixtureId.slice(separator + 2);
			const source = await readFile(join(process.cwd(), path), "utf8");
			expect(source, entry.id).toContain(title);
		}
	});

	it("emits one deterministic complete package with no transition authority", () => {
		const result = evaluateForbinCutoverEvidence(completeInput());

		expect(result).toMatchObject({
			version: 1,
			valid: true,
			status: "evidence-complete",
			recommendation: "owner-review-may-be-requested",
			issues: [],
			opencodeProductionPolicy: OPENCODE_PRODUCTION_COMPATIBILITY_POLICY,
			opencodeProductionPolicyDigest:
				OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST,
			authority: {
				authoritative: false,
				transitionSelected: false,
				ownershipAcquired: false,
				authorizationConsumed: false,
				workersDispatched: false,
				journalWrites: false,
				backlogWrites: false,
				gitWrites: false,
				cleanupPerformed: false,
				cutoverAuthorized: false,
				compatibilityApproved: false,
				rollbackApproved: false,
			},
		});
		expect(result.rows.every((row) => row.observationMatched)).toBe(true);
		expect(result.unsupportedGuarantees).toEqual(
			expect.arrayContaining([
				"physical machine reboot and power-loss durability",
				"live OpenCode model behavior and production server ownership",
			]),
		);
		expect(result.residualRisks.join(" ")).toContain(
			"does not authenticate that a named test ran",
		);
		expect(result.residualRisks.join(" ")).toContain("cutover-task creation");
		expect(result.residualRisks.join(" ")).toContain(
			"without a backward, forward, SemVer, or server-API compatibility guarantee",
		);
		expect(result.packageDigest).toMatch(/^[a-f0-9]{64}$/);
	});

	it("uses a different catalog identity than the superseded bounded policy", () => {
		const priorBoundedPolicy = {
			version: 1,
			kind: "bounded-opencode-release-contract",
			minimumInclusive: "1.18.5",
			maximumExclusive: "1.19.0",
			canonicalVersionFormat: "major.minor.patch",
			semverCompatibilityAssumed: false,
			rangeMembershipSufficient: false,
		};
		expect(OPENCODE_PRODUCTION_COMPATIBILITY_POLICY_DIGEST).not.toBe(
			digest(priorBoundedPolicy),
		);
		expect(forbinCutoverCatalogDigest()).toBe(
			completeInput().identity.catalogDigest,
		);
	});

	it("keeps parity, approved difference, ambiguity, refusal, and divergence visible", () => {
		const result = evaluateForbinCutoverEvidence(completeInput());
		const comparisonRows = result.rows.filter((row) =>
			row.scenario.startsWith("shadow-"),
		);

		expect(
			comparisonRows.map((row) => row.expectedResultIdentity).sort(),
		).toEqual(
			[
				"comparison.approved-difference",
				"comparison.exact-parity",
				"comparison.executable-refused",
				"comparison.legacy-ambiguous",
				"comparison.unsafe-divergence",
			].sort(),
		);
		expect(comparisonRows.every((row) => row.observationMatched)).toBe(true);
	});

	it("fails closed on missing, skipped, mismatched, duplicate, and unknown evidence", () => {
		const missing = completeInput();
		missing.observations.pop();
		const skipped = completeInput();
		skipped.observations[0] = {
			...firstObservation(skipped),
			outcome: "skipped",
		};
		const mismatch = completeInput();
		mismatch.observations[0] = {
			...firstObservation(mismatch),
			observedResultIdentity: "recovery.synthetic-pass",
		};
		const duplicate = completeInput();
		duplicate.observations.push({ ...firstObservation(duplicate) });
		const unknown = completeInput();
		unknown.observations.push({
			...firstObservation(unknown),
			caseId: "MX-UNKNOWN",
		});

		for (const input of [missing, skipped, mismatch, duplicate, unknown]) {
			expect(evaluateForbinCutoverEvidence(input)).toMatchObject({
				valid: true,
				status: "blocked",
				recommendation: "none",
			});
		}
		expect(evaluateForbinCutoverEvidence(missing).issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: "evidence.missing-case" }),
			]),
		);
		expect(evaluateForbinCutoverEvidence(skipped).issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: "evidence.outcome-mismatch" }),
			]),
		);
		expect(evaluateForbinCutoverEvidence(mismatch).issues).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: "evidence.result-mismatch" }),
			]),
		);
	});

	it("rejects malformed, stale-version, stale-catalog, and authority-shaped input", () => {
		const staleVersion = { ...completeInput(), protocolVersion: 3 };
		const staleCatalog = completeInput();
		staleCatalog.identity.catalogDigest = digest("stale-catalog");
		const unknown = { ...completeInput(), cutoverAuthorized: true };

		for (const input of [null, staleVersion, staleCatalog, unknown]) {
			expect(evaluateForbinCutoverEvidence(input)).toMatchObject({
				valid: false,
				status: "invalid",
				recommendation: "none",
				identity: null,
				rows: [],
			});
		}
	});

	it("normalizes observation order without mutating frozen evidence", () => {
		const first = deepFreeze(completeInput());
		const second = completeInput();
		second.observations.reverse();
		const firstBytes = JSON.stringify(first);

		const firstResult = evaluateForbinCutoverEvidence(first);
		const secondResult = evaluateForbinCutoverEvidence(second);

		expect(JSON.stringify(first)).toBe(firstBytes);
		expect(firstResult).toEqual(secondResult);
		expect(canonicalForbinCutoverEvidenceJson(firstResult)).toBe(
			canonicalForbinCutoverEvidenceJson(secondResult),
		);
	});

	it("has no controller, store, host, subprocess, or write-capable adapter", async () => {
		const source = await readFile(
			join(process.cwd(), "src/commands/forbin-cutover-evidence.ts"),
			"utf8",
		);

		for (const forbidden of [
			'from "./forbin-production-controller',
			'from "./forbin-run-store',
			'from "./opencode-production-worker-host',
			'from "node:fs',
			'from "node:child_process',
			"spawn(",
			"exec(",
			"writeFile(",
			"appendFile(",
			"unlink(",
			"rm(",
		]) {
			expect(source).not.toContain(forbidden);
		}
	});
});
