---
name: proto-self-healing
description: Diagnose runtime or CI incidents and validate reversible fixes in a safe environment. Applies to Proto.
---

# proto-self-healing

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Identify failing service, revision, symptoms and blast radius; inspect recent changes and redacted logs.
2. Reproduce in local/test/staging where possible; state a falsifiable root-cause hypothesis.
3. Implement the smallest reversible correction and regression test.
4. Validate recovery and check side effects; avoid repeated restarts or retries without a new hypothesis.
5. Never delete data, bypass security, alter production configuration or restart production without explicit authorization.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
