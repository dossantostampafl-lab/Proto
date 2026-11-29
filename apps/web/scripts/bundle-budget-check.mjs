import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const MAX_JS_BYTES = 450 * 1024;
const MAX_CSS_BYTES = 200 * 1024;
const MAX_INITIAL_BYTES = 700 * 1024;
const MAX_CONTROL_ASSET_BYTES = 1.4 * 1024 * 1024;

async function filesRecursively(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesRecursively(path));
    else files.push(path);
  }
  return files;
}

const files = await filesRecursively(DIST);
let initial = 0, controlAssets = 0;
for (const file of files) {
  const path = relative(DIST, file);
  const { size } = await stat(file);
  const ext = extname(file);
  assert.doesNotMatch(path, /(^floor3d[\\/]|Floor3D|FloorBuilding|floor-room)/, "legacy scenes must stay out of the bundle");
  if (path.split(sep)[0] === "floorcontrol") {
    controlAssets += size;
    assert.ok(size <= 700 * 1024, path + ": a single control-room asset stays under 700 KB");
    continue;
  }
  initial += size;
  if (ext === ".js") {
    assert.ok(size <= MAX_JS_BYTES, path + " exceeds the JS budget");
    assert.doesNotMatch(await readFile(file, "utf8"), /WebGLRenderer|GLTFLoader/, path + ": the dashboard needs no three.js");
  }
  if (ext === ".css") assert.ok(size <= MAX_CSS_BYTES, path + " exceeds the CSS budget");
}
for (const name of ["room-photo.webp", "robot.webp", "ASSETS.md"]) {
  assert.ok(files.includes(join(DIST, "floorcontrol", name)), "Missing control-room asset: " + name);
}
assert.ok(controlAssets <= MAX_CONTROL_ASSET_BYTES, "Control Room assets exceed their budget: " + controlAssets);
assert.ok(initial <= MAX_INITIAL_BYTES, "Core dashboard exceeds its budget: " + initial);
console.log("frontend bundle budget: ok (" + initial + " core bytes, " + controlAssets + " control-room bytes, " + (initial + controlAssets) + " total across " + files.length + " files)");
