// The trader-agent roster as GET /v1/agents/roster reports it. Parsed defensively: an odd field
// drops that agent, an odd payload drops the roster, and nothing is ever filled in.
import { finiteDecimal, fmt2, isVirtualRoster, readRosterAgent, str } from "../deskData";

export type RosterAgent = { id: string; slot: string; slotLabel: string; symbol: string | null; status: "ACTIVE" | "ELIMINATED"; equity: string };
export type Roster = { agents: RosterAgent[]; capital: string };

/** "R$198,40" from the decimal string, "R$ —" when the API could not value the book. */
const brl = (v: unknown): string => {
  const d = finiteDecimal(v);
  return d === null ? "R$ —" : `R$${fmt2(d).replace(".", ",")}`;
};

export function parseRoster(raw: unknown): Roster | null {
  if (!isVirtualRoster(raw)) return null;
  const mode = str(raw.data_mode);
  const capital = `VIRTUAL ${mode === "TESTNET" ? "TESTNET" : mode === "PAPER" ? "PAPER" : "SIM"} CAPITAL · NO REAL MONEY`;
  const agents: RosterAgent[] = [];
  for (const value of raw.agents) {
    const agent = readRosterAgent(value);
    if (!agent) continue;
    const { raw: row, slot, id, instrument, status } = agent;
    const key = str(slot.key);
    if (!key || (status !== "ACTIVE" && status !== "ELIMINATED")) continue;
    const symbol = instrument?.split(":")[1] ?? null;
    const kind = agent.kind === "tradingview" ? "TradingView" : "own strategy";
    agents.push({ id, slot: key, slotLabel: `${symbol ?? "?"} · ${kind}`, symbol, status, equity: brl(row.equity_brl) });
  }
  return { agents, capital };
}
