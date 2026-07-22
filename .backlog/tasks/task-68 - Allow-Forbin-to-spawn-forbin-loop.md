---
id: TASK-68
title: Allow Forbin to spawn forbin-loop
status: To Do
assignee: []
created_date: '2026-07-22 23:41'
labels: []
dependencies: []
ordinal: 77000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Often after making a fix and commitin gchanges after an interrupted forbiin-loop, the parent forbin agentr automatically tries to restart the loop but fail. It seems like it tries to behave llike the gb-forbin-loop sub-agent, but that conflicts with its pprimary inscructiionns to work on one slice at a time. We should consider explicitly allowing forbin to invoke /forbin-loop command. But we should require explicit user permission (with in chat permiission beiing allowed). Eg, I would like to be able to say  correct this blocker and then resttart the loop
<!-- SECTION:DESCRIPTION:END -->
