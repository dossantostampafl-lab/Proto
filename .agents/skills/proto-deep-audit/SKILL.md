---
name: proto-deep-audit
description: Audit architecture, code, data flow, infrastructure and tests with reproducible findings. Applies to Proto.
---

# proto-deep-audit

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Map relevant entry points, dependencies, trust boundaries, data flow and runtime configuration.
2. Trace actual code paths and compare contracts with tests and documentation.
3. Classify findings by severity, likelihood and impact; include file and line references and reproducible checks.
4. Distinguish verified defects from hypotheses; propose minimal corrective patches and regression tests.
5. Do not modify files during audit unless the user also authorizes implementation.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
