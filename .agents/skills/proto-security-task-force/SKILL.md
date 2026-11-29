---
name: proto-security-task-force
description: Review and harden authorized repository and sandbox security controls. Applies to Proto.
---

# proto-security-task-force

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Confirm authorized scope and isolate tests to owned or explicitly authorized environments.
2. Inspect authentication, authorization, secrets handling, dependencies, input validation, network boundaries and auditability.
3. Run existing safe scanners and regression tests; use inert fixtures and redacted evidence.
4. Propose and, when authorized, implement minimal mitigations; validate fail-closed behavior.
5. Never target third-party systems, expose secrets, disable controls or change production policy without explicit authorization.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
