---
name: proto-gauntlet-loop
description: Run iterative test, audit, fix and retest cycles before declaring engineering work complete. Applies to Proto.
---

# proto-gauntlet-loop

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Establish baseline and list required checks from repo CI and the task acceptance criteria.
2. Run targeted tests and relevant integration/end-to-end checks; capture commands, exit codes and failure excerpts.
3. Audit the diff for regression, security, data integrity and compatibility; reproduce failures.
4. Fix root causes and rerun failed and dependent checks. Do not weaken tests or suppress errors to pass.
5. Stop when required checks pass or a genuine blocker/budget limit is reached; report DONE, PARTIAL or BLOCKED with evidence.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
