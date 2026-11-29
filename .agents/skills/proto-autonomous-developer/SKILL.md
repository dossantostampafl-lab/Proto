---
name: proto-autonomous-developer
description: Implement scoped features or fixes with minimal changes, regression tests and verified acceptance criteria. Applies to Proto.
---

# proto-autonomous-developer

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Inspect the current branch, working tree, issue, interfaces, and existing tests.
2. Define a concise plan and acceptance criteria; write a regression test when feasible.
3. Make minimal changes respecting existing conventions and contracts; avoid unrelated refactors.
4. Run targeted tests, then relevant integration, lint and type checks using repository-documented commands.
5. Review the diff, correct defects, and open a PR only when authorized; report real results.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
