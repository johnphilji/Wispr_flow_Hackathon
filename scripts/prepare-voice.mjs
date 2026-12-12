/**
 * prepare-voice.mjs – Puts the engine of the built-in Indian voice next to its models in
 * public/voices. Runs by itself before `npm run build` and `npm run dev`.
 *
 * The models are in the repository (models.json lists them with their SHA-256). The engine is
 * ONNX Runtime Web from node_modules plus our own worker, so it is built and not committed.
 */

import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("public/voices");
const entry = (data, name, ext) => {
  const sha256 = createHash("sha256").update(data).digest("hex");
  const file = `${name}.${sha256.slice(0, 12)}.${ext}`;
  writeFileSync(path.join(OUT, file), data);
  return { file, sha256, bytes: data.length };
};

for (const f of readdirSync(OUT)) if (/^engine(-worker)?\.|^manifest\.json$/.test(f)) rmSync(path.join(OUT, f));

const bundle = await build({
  entryPoints: ["src/lib/voice/tts-engine/worker.ts"],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
  minify: true,
  write: false,
  external: ["module", "worker_threads", "fs", "path", "os", "crypto"],
  logLevel: "error",
});
const worker = entry(Buffer.from(bundle.outputFiles[0].contents), "engine-worker", "js");
const wasm = entry(readFileSync("node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm"), "engine", "wasm");

const models = JSON.parse(readFileSync(path.join(OUT, "models.json"), "utf8"));
for (const f of [models.vocoder, ...Object.values(models.voices).flatMap((v) => [v.encoder, v.decoder])]) {
  const hash = createHash("sha256").update(readFileSync(path.join(OUT, f.file))).digest("hex");
  if (hash !== f.sha256) throw new Error(`public/voices/${f.file} is damaged. Restore it from git.`);
}
writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ worker, wasm, ...models }));
console.log(`Built-in voice ready: ${Object.keys(models.voices).join(", ")}`);
