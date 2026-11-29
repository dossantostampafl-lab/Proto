---
name: proto-performance-optimizer
description: Measure and improve latency, resource usage and throughput without weakening correctness. Applies to Proto.
---

# proto-performance-optimizer

## Required project context
Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Establish representative workload, baseline, environment, metric and target.
2. Profile critical path, database, CPU, memory, network and external provider latency as relevant.
3. Change one measured bottleneck at a time and compare before/after on equivalent inputs.
4. Run regression and security checks; preserve correctness and operational limits.
5. Report raw measurements, sample size, variability, environment and tradeoffs; label unmeasured improvements as hypotheses.

## Completion
Respect branch protection, normal tool approvals, explicit scope and repository policies. Record evidence; never fabricate execution or completion. This skill grants no additional access or authority.
