// Runs the tests in tests/*.test.ts with Node's built-in test runner. No extra dependency: each test file is bundled with
// Vite's own build (SSR mode) so that imports without file extensions work, then run with `node --test`.
// The time zone is fixed to Cairo, because the code builds dates from the device's local calendar day.
import { build } from "vite";
import { readdirSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const root = resolve(import.meta.dirname, "..");
const out = join(tmpdir(), `noor-tests-${process.pid}`);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const files = readdirSync(join(root, "tests")).filter((f) => f.endsWith(".test.ts"));
if (!files.length) { console.error("no tests found"); process.exit(1); }
for (const f of files) {
  await build({
    root, configFile: false, logLevel: "error",
    ssr: { noExternal: true },
    build: { ssr: join(root, "tests", f), outDir: out, emptyOutDir: false, minify: false, target: "node22",
      rollupOptions: { output: { format: "esm", entryFileNames: f.replace(/\.ts$/, ".mjs") } } },
  });
}
const r = spawnSync(process.execPath, ["--test", ...files.map((f) => join(out, f.replace(/\.ts$/, ".mjs")))], { stdio: "inherit", env: { ...process.env, TZ: "Africa/Cairo" } });
rmSync(out, { recursive: true, force: true });
process.exit(r.status ?? 1);
