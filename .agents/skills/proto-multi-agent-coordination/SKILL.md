---
name: proto-multi-agent-coordination
description: Coordinate independent Devin, Claude Code and Codex workstreams without branch conflicts. Applies to Proto.
---

# proto-multi-agent-coordination

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Read current branches and open PRs; assign non-overlapping tasks and name a single integration owner.
2. Use distinct feature branches per agent; record baseline SHA, owned paths, contracts and acceptance checks.
3. Dispatch only through available authorized integrations; never claim another agent ran without evidence.
4. Exchange concise handoff notes with commit SHA, diff scope, tests, blockers and dependencies.
5. Resolve overlapping changes through review; integrate only with required checks and explicit merge authorization.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
