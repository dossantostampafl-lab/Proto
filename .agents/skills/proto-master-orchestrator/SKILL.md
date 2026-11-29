---
name: proto-master-orchestrator
description: Coordinate multi-step engineering missions and route work to the appropriate specialist skills. Applies to Proto.
---

# proto-master-orchestrator

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Identify the requested outcome, repository, branch, scope, constraints and measurable acceptance criteria.
2. Inspect repository instructions, current state, and relevant tests; classify risk and dependencies.
3. Decompose work into independent tasks with ownership, input/output contracts and verification steps. Use separate branches for concurrent agents.
4. Select only relevant existing skills. Use the platform's actual orchestration tools if available; otherwise execute sequentially and report the limitation.
5. Integrate reviewed changes, run the validation loop, and report evidence and blockers in pt-BR.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
