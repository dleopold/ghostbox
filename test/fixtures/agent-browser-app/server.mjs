import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";

const options = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
	options.set(process.argv[index], process.argv[index + 1]);
}

const host = options.get("--host");
const port = Number(options.get("--port"));
if (
	host !== "127.0.0.1" ||
	!Number.isInteger(port) ||
	port < 1 ||
	port > 65535
) {
	throw new Error(
		"Use --host 127.0.0.1 and a reserved --port between 1 and 65535.",
	);
}

const markerPath = join(
	process.env.TMPDIR ?? "/tmp",
	"agent-browser-fixture-run-id",
);
const runId = (await readFile(markerPath, "utf8")).trim();
if (!runId) throw new Error("The run-scoped fixture marker must be non-empty.");

const server = createServer((request, response) => {
	if (request.url === "/health") {
		response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
		response.end("ok");
		return;
	}
	if (request.url !== "/" || request.method !== "GET") {
		response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
		response.end("not found");
		return;
	}
	response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
	response.end(`<!doctype html>
<html lang="en">
<body>
	<main data-testid="run-marker">${escapeHtml(runId)}</main>
	<p data-testid="interaction-state">Interaction count: 0</p>
	<button type="button" data-testid="fixture-interaction">Increment fixture-only counter</button>
	<script>
		let count = 0;
		document.querySelector('[data-testid="fixture-interaction"]').addEventListener("click", () => {
			count += 1;
			document.querySelector('[data-testid="interaction-state"]').textContent = "Interaction count: " + count;
		});
	</script>
</body>
</html>`);
});

const stop = () => server.close(() => process.exit(0));
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
server.listen(port, host);

function escapeHtml(value) {
	return value.replace(
		/[&<>"']/g,
		(character) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
				character
			],
	);
}
