---
name: proto-risk-control-audit
description: Review PROTO risk permits, OMS, ledger, reconciliation and kill-switch invariants.
---

# proto-risk-control-audit

Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Trace typed intents through independent Risk Permit, OMS, ledger and reconciliation.
2. Check deterministic limits, idempotency, expiry, stale data, unknown states, watchdogs and fail-closed paths.
3. Test rejected, duplicate, timeout and recovery cases with offline fixtures.
4. Verify API/UI distinguish simulated, paper, replay, stale and live states truthfully.
5. Do not raise limits, bypass permits, access production credentials or enable real-money execution.

## Completion
Report exact evidence and blockers; do not bypass approvals or repository policies.
