---
name: proto-quant-research-gate
description: Validate quantitative research, backtests and model evidence before proposing a trading change.
---

# proto-quant-research-gate

Read AGENTS.md, CLAUDE.md and docs/pragma/PRAGMA-CORE.md. The financial execution boundary and constitutional risk controls in AGENTS.md override this skill. Keep existing PRAGMA and research skills in place. Use Graphify if available. Never enable live money, submit real orders or change risk limits as part of this workflow.

## Procedure
1. Read relevant research skills in .claude/skills/ and canonical risk constraints in AGENTS.md.
2. Check dataset lineage, timestamps, data quality, train/test separation and look-ahead or survivorship bias.
3. Run reproducible offline backtests with fees, slippage and uncertainty; compare baseline and out-of-sample results.
4. Evaluate calibration (Brier/log loss when applicable), drawdown, turnover and robustness.
5. Report research evidence only; do not place orders, change capital or promote strategies to live.

## Completion
Report exact evidence and blockers; do not bypass approvals or repository policies.
