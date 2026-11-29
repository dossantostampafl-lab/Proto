// Frontend safety and wiring contracts. Checks what the dashboard does, not how a line is spelled.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src", import.meta.url));

async function sources(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await sources(path));
    else if (/\.(tsx?|css)$/.test(entry.name)) out.push([path, (await readFile(path, "utf8")).replace(/\r\n/g, "\n")]);
  }
  return out;
}

const files = await sources(SRC);
const code = files.filter(([p]) => !p.endsWith(".css")).map(([, s]) => s).join("\n");
const index = await readFile(new URL("../index.html", import.meta.url), "utf8");

// One React owner of the DOM.
assert.equal((index.match(/<script /g) ?? []).length, 1, "index.html must have a single entry script");
assert.match(index, /src="\/src\/main\.tsx"/, "main.tsx must be the entry point");
for (const [pattern, why] of [
  [/innerHTML/, "no raw HTML injection"],
  [/window\.prompt/, "no prompt() credential capture"],
  [/window\.fetch\s*=/, "no global fetch monkey-patching"],
  [/document\.createElement/, "no imperative DOM outside React"],
]) assert.doesNotMatch(code, pattern, why);
// Only the operator token may be remembered on this device.
for (const [p, s] of files) {
  if (p.endsWith("operatorTokenStore.ts") || p.endsWith(".css")) continue;
  assert.doesNotMatch(s, /localStorage/, `${p}: only operatorTokenStore.ts may use localStorage`);
}
const tokenStore = files.find(([p]) => p.endsWith("operatorTokenStore.ts"))?.[1] ?? "";
assert.match(tokenStore, /const KEY = "proto\.operatorToken";/, "the operator token has its own storage key");
assert.equal((tokenStore.match(/Storage\.\w+\(KEY/g) ?? []).length, (tokenStore.match(/Storage\.\w+\(/g) ?? []).length, "operatorTokenStore.ts touches no key but its own");
for (const line of tokenStore.split("\n").filter(l => /window\.(local|session)Storage/.test(l))) {
  assert.match(line, /^\s*try \{/, "every token storage access is wrapped in try/catch");
}

// Provenance and the financial boundary stay visible.
for (const label of ["LIVE PUBLIC", "SYNTHETIC RESEARCH", "PAPER / SIM", "FINANCIAL CONNECTIVITY OFF", "REAL MONEY EXECUTION OFF", "Display risk score"]) {
  assert.ok(code.includes(label), `missing provenance/boundary label: ${label}`);
}
assert.doesNotMatch(code, /\b(withdraw|deposit|broker order|live order|real[- ]money order)\b/i, "no real-money affordances");
assert.doesNotMatch(code, /\blive (market p|model p|edge|probability)\b/i, "research probability/edge must never be labelled live");
const command = files.find(([p]) => p.endsWith("Command.tsx"))?.[1] ?? "";
for (const source of ["live", "research", "paper"]) {
  assert.ok(command.includes(`source="${source}"`), `Command view must tag ${source} panels`);
}

// Every operator command of the previous terminal is still reachable.
for (const endpoint of [
  "/paper/start", "/paper/stop", "/v1/simulate",
  "/simulation/reset", "/killswitch/trigger", "/killswitch/reset", "/replay/start", "/replay/pause",
  "/replay/resume", "/replay/step", "/replay/restart", "/replay/seek", "/replay/speed", "/replay/reset",
  "/shadow/start", "/shadow/stop",
]) assert.ok(code.includes(`"${endpoint}"`), `operator command missing: ${endpoint}`);

// The paper autopilot is retired: autonomy runs through the agent pipeline and its permits.
assert.ok(!code.includes('"/paper/automation/start"'), "the retired paper autopilot must not be startable from the UI");

// Every read surface is wired to its canonical endpoint.
for (const endpoint of [
  "/health", "/system/status", "/live/status", "/live/market-data", "/live/history/", "/live/analytics/",
  "/market-lifecycle", "/models/calibration", "/v1/portfolio", "/pnl/attribution", "/hawkes/", "/analytics/greeks/",
  "/paper/status", "/v1/strategy/status", "/v1/drills/e2e/latest", "/replay/status", "/universe", "/orchestration/status",
  "/orchestration/decision-memory/status", "/shadow/status", "/creation/status", "/deployment/info", "/ws/market-data",
]) assert.ok(code.includes(endpoint), `read surface missing: ${endpoint}`);

// Transport hygiene.
assert.match(code, /AbortController/, "network reads must be bounded");
assert.match(code, /cache: "no-store"/, "operational reads must bypass browser cache");
assert.match(code, /X-Proto-Operator-Token/, "operator commands must carry the operator token header");
assert.match(code, /sessionStorage/, "the operator token can still be kept for the session only");
assert.match(code, /onclose/, "WebSocket loss must be handled with reconnect");

// Motion is optional.
assert.ok(files.some(([p, s]) => p.endsWith(".css") && s.includes("prefers-reduced-motion: reduce")), "reduced motion must be respected");


// Station activity comes from the stream and stops when it disconnects.
const floorView = files.find(([p]) => p.endsWith("Floor.tsx"))?.[1] ?? "";
assert.match(floorView, /connected && \(activeAt\[s\]/, "agents must stop performing work when the floor stream disconnects");
assert.match(floorView, /const \[stateFresh, setStateFresh\]/, "floor state polling must expose freshness");
assert.match(floorView, /source=\{state == null \? undefined : state\.data_mode === "TESTNET"/, "floor panels must disclose paper vs testnet mode");

const deskData = files.find(([p]) => p.endsWith("deskData.ts"))?.[1] ?? "";
assert.match(deskData, /isRecord\(value\) && value\.capital === "VIRTUAL" && Array\.isArray\(value\.agents\)/, "the roster guard requires virtual capital and an agent list");

// The Control Room is the only visualization of the trading floor.
const control = files.filter(([p]) => p.includes("floorControl")).map(([, s]) => s).join("\n");
assert.match(floorView, /<FloorControl\b/, "the floor renders the control room directly");
assert.doesNotMatch(code, /proto\.floor\.view|floorBuilding|floorScene|from ["']three(?:\/|["'])/, "legacy floor modes must stay out of the dashboard");
assert.match(control, /"\/v1\/agents\/roster"/, "the control-room agents come from the roster API");
assert.match(control, /if \(!isVirtualRoster\(raw\)\) return null;/, "the control room requires a virtual roster");
assert.match(control, /capital virtual \(testnet\)/, "agent capital is labelled virtual");
assert.match(floorView, /ledgerFeed=\{xp\.ledger\}/, "the control room uses the same ledger read as the venue strips");
assert.match(control, /ledgerFeed\.kind === "live"/, "daily loss requires a fresh ledger read");
assert.match(control, /MARKET LAST KNOWN \/ REST/, "control room discloses loss of the market stream");
assert.match(control, /"\/v1\/floor\/summary"/, "control totals come from the journal summary");
assert.match(control, /windowFull \? "≥ "/, "a truncated journal window is printed as at least");
for (const label of ["SUMMARY UNAVAILABLE", "AGENT ROSTER UNAVAILABLE", "MODE UNAVAILABLE", "TESTNET · NO REAL MONEY", "NOT CONFIGURED", "perda diária: não medida", "fora do pregão"]) {
  assert.ok(control.includes(label), `control view must show ${label}`);
}
// The room is the approved mockup picture; every sample value baked into it is covered by a live panel.
assert.match(control, /"floorcontrol\/room-photo\.webp"/, "the control room is the approved room picture");
assert.doesNotMatch(control, /from "three"/, "the control room needs no WebGL");
assert.match(control, /prefers-reduced-motion: reduce/, "the control room respects reduced motion");
assert.match(control, /IntersectionObserver/, "the control room pauses while off-screen");
assert.match(control, /visibilitychange/, "the control room pauses while the tab is hidden");
assert.match(control, /Pausar animação/, "the control room animation can be paused");
assert.match(control, /function AgentRoster\(/, "the approved view shows API-backed agents");
assert.match(control, /function Activity\(/, "the approved view shows journal-backed recent activity");
assert.match(control, /<AgentConversation key=\{a\.id\} agentId=\{a\.id\} \/>/, "each agent's detail opens the private ChatGPT explanation panel");
assert.match(control, /<AgentRoster agents=\{agents\}/, "the real roster overlay is mounted");
assert.match(control, /<Activity actions=\{actions\}/, "the real journal overlay is mounted");


// Desk cards open the existing keyboard-accessible operator drawer.
const desks = ["floorDesks.tsx", "deskData.ts"].map(name => files.find(([p]) => p.endsWith(name))?.[1] ?? "").join("\n");
const api = files.find(([p]) => p.endsWith("api.ts"))?.[1] ?? "";
assert.match(floorView, /<DeskDrawer\b/, "the floor must open desks in a drawer");
assert.match(floorView, /<DeskBoundary\b/, "a failing desk must not take the app down");
assert.match(floorView, /stateFresh=\{floor\.stateFresh\}/, "the drawer must know when the floor state is stale");
assert.match(floorView, /aria-label=\{`Open the \$\{s\.label\} desk, status \$\{TONE_LABEL\[/, "every desk must be reachable from the desk cards, with its tone in words");
assert.match(floorView, /<button type="button" aria-haspopup="dialog" data-desk=\{s\.id\}/, "each desk is a native keyboard-accessible button");
assert.doesNotMatch(floorView, /\.slice\(11, 19\)/, "timestamps are read through hms(), never sliced unchecked");
assert.match(desks, /role="dialog" aria-modal="true"/, "the desk drawer is a modal dialog");
assert.match(desks, /setAttribute\("inert", ""\)/, "the page behind an open drawer is inert");
assert.match(desks, /event\.key === "Escape"/, "Escape closes the drawer");
assert.match(desks, /event\.key !== "Tab"/, "focus stays inside the open drawer");
assert.match(desks, /\.fl-desks button\[data-desk=/, "focus returns to the desk card when the drawer was opened by a link");
assert.match(desks, /visibilityState === "hidden"/, "a hidden tab must not poll");
assert.match(desks, /mine !== seq\.current/, "an older poll answer must never overwrite a newer one");
assert.match(desks, /history\.pushState/, "opening a desk is a history entry, so Back closes it");
assert.match(desks, /#floor\/\$\{id\}/, "the open desk is kept in the URL hash so it can be linked");
for (const endpoint of [
  "/v1/signals/recent", "/v1/agents/status", "/v1/agents/decisions/recent", "/v1/strategy/status", "/v1/risk/status",
  "/v1/risk/decisions/recent", "/v1/watchdog/status", "/v1/oms/orders", "/v1/oms/ledger", "/v1/drills/e2e/latest",
]) assert.ok(desks.includes(`"${endpoint}`), `desk data surface missing: ${endpoint}`);
for (const label of ["LIVE · updated", "STALE · last good read", "UNAVAILABLE", "PAUSED · tab hidden"]) {
  assert.ok(desks.includes(label), `every desk panel must say its freshness: ${label}`);
}
assert.match(desks, /assertNever\(state\)/, "the freshness states are exhaustive");
assert.doesNotMatch(desks, /halt\/release|lockdown\/release|killswitch/i, "a desk can never release a halt or a lockdown");
assert.doesNotMatch(desks, /\bpost\(/, "desk actions go through the shared operator command, never a direct write");
// B1: the outcome of an action is visible in the drawer, in one always-mounted live region; the button label does not change while busy.
assert.match(desks, /role="status" aria-live="polite" aria-atomic="true"/, "the drawer has one always-mounted status region");
assert.match(desks, /fl-outcome/, "the outcome of an action is shown in the drawer");
assert.match(desks, /aria-busy=\{busy === label\}/, "a busy action keeps its label and says it is busy");
assert.match(desks, /aria-disabled=\{token \? undefined : true\}/, "an action without the operator token stays focusable and says it is disabled");
assert.match(desks, /aria-describedby=\{token \? undefined : TOKEN_HINT\}/, "a disabled action points to the reason");
assert.match(desks, /Set it in the System view|set it in the System view/, "a disabled desk action says why");
assert.match(desks, /Confirm \$\{verb\}/, "Resolve and Run closed test need a second click");
// B2: a frozen checkpoint is never printed as a measurement.
assert.match(desks, /export const finiteDecimal/, "decimals are validated as strings");
assert.match(desks, /not measured/, "an unmeasured equity says so");
assert.match(desks, /last checkpoint, executor unavailable/, "an unmeasured equity names its cause");
assert.doesNotMatch(desks, /Number\((a|b|k|l|d)\.[a-z_]+\)|Number\(v\)/, "ledger and limit decimals are never formatted through Number()");
// B3: one odd field is that panel's problem, not the app's.
assert.match(desks, /class DeskBoundary extends Component/, "desk views have an error boundary");
assert.match(desks, /Desk view failed - reload/, "a failed desk says so");
for (const guard of ["isRecord", "Array.isArray", "Number.isFinite"]) assert.ok(desks.includes(guard), `desk payloads need runtime guards: ${guard}`);
// XP / B3 is visible and truthful: a strip on the floor, a section in the OMS desk, the session in the Fusion desk.
for (const state of ["NOT CONFIGURED", "UNAVAILABLE", "LIVE", "HALTED"]) assert.ok(desks.includes(`"${state}"`) || desks.includes(`${state}`), `XP lane state missing: ${state}`);
assert.match(floorView, /<XpStrip\b/, "the floor shows the XP / B3 lane strip");
assert.match(floorView, /xp=\{xp\}/, "the desks receive the XP lane");
assert.match(desks, /XP routing is off: XP_EXECUTOR_URL is not set on the API/, "an XP lane that is off says why");
assert.match(desks, /DEMO ACCOUNT · TESTNET · NO REAL MONEY/, "XP is labelled as a demo account");
assert.match(desks, /\/v1\/oms\/orders\?venue=XP_B3/, "XP orders are read with ?venue=XP_B3");
assert.match(desks, /\$\{suffix\}/, "XP cancel and resolve carry ?venue=XP_B3");
assert.match(desks, /session hours \(no holiday calendar\)|no holiday calendar/, "the B3 session says it has no holiday calendar");
assert.match(desks, /America\/Sao_Paulo/, "the B3 session is computed in São Paulo time");
assert.match(desks, /PROTO's own position/, "an XP position says how PROTO's own part is computed");
assert.match(desks, /export function subDecimal|function subDecimal/, "own positions are subtracted on decimal strings");
assert.match(desks, /isB3\(/, "B3 decisions and signals carry a B3 tag");
assert.doesNotMatch(desks, /real[- ]money order|live order/i, "XP never reads as real money");

// Transport: an error body that is not JSON is its HTTP status, bad JSON on a 200 is "invalid JSON".
assert.match(api, /invalid JSON/, "invalid JSON on a success status must be reported as such");
assert.match(api, /if \(!response\.ok\) \{/, "the body is parsed only after the status is checked");

console.log(`frontend contracts: ok (${files.length} source files)`);
