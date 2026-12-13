/**
 * prepare-speech-models.mjs – Optional. Prepares offline speech recognition for this server:
 *   npm run speech:models            (Hindi and Indian English)
 *   npm run speech:models -- hi      (only Hindi)
 *   npm run speech:models -- hi --from <folder with the downloaded .zip files>
 *
 * Downloads the official Vosk models, checks them against the pinned SHA-256, repacks them as
 * .tar.gz (what the browser engine reads) into public/models and writes a manifest with sizes and
 * hashes. Without this step the app says that offline voice is not set up, and works as before.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync, inflateRawSync } from "node:zlib";

const OUT = path.resolve("public/models");
const MODELS = {
  hi: {
    file: "vosk-model-small-hi-0.22.zip",
    sha256: "7c50a10866889f0ac21d912c20537a055a597ed09fc1d3e5bcd798f9f0017e48",
  },
  en: {
    file: "vosk-model-small-en-in-0.4.zip",
    sha256: "20663dcac4d5cb783a579c54d98339344a688e4ec6e1b4a4b059fd1235454cc7",
  },
};
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Files of a .zip, from its central directory. */
function unzip(zip) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Not a zip file");
  let at = zip.readUInt32LE(end + 16);
  const files = [];
  for (let n = zip.readUInt16LE(end + 10); n > 0; n--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    if (name.endsWith("/")) continue;
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const raw = zip.subarray(start, start + size);
    files.push({ name, data: method === 0 ? raw : inflateRawSync(raw) });
  }
  return files;
}

function tar(files) {
  const blocks = [];
  // Folders need their own entries: without them the engine unpacks into unreadable ones.
  const folders = new Set();
  for (const { name } of files) {
    const parts = name.split("/").slice(0, -1);
    parts.forEach((_, i) => folders.add(parts.slice(0, i + 1).join("/") + "/"));
  }
  const entries = [...[...folders].sort().map((name) => ({ name, data: Buffer.alloc(0) })), ...files];
  for (const { name, data } of entries) {
    const folder = name.endsWith("/");
    if (Buffer.byteLength(name) > 100) throw new Error(`Path too long: ${name}`);
    const header = Buffer.alloc(512);
    header.write(name, 0);
    header.write(folder ? "0000755\0" : "0000644\0", 100);
    header.write("0000000\0", 108);
    header.write("0000000\0", 116);
    header.write(data.length.toString(8).padStart(11, "0") + "\0", 124);
    header.write("00000000000\0", 136);
    header.write("        ", 148);
    header.write(folder ? "5" : "0", 156);
    header.write("ustar\0" + "00", 257);
    const sum = header.reduce((a, b) => a + b, 0);
    header.write(sum.toString(8).padStart(6, "0") + "\0 ", 148);
    blocks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  return Buffer.concat([...blocks, Buffer.alloc(1024)]);
}

/**
 * The engine keeps its own unpacked copy of the model in IndexedDB. That second copy can fail to
 * write (then loading never finishes) and would survive "remove offline voice". The app already
 * holds the verified archive, so both sync steps are switched off.
 */
function patchedEngine() {
  const source = readFileSync(path.resolve("node_modules/vosk-browser/dist/vosk.js"), "utf8");
  const marker = "createBase64WorkerFactory('";
  const start = source.indexOf(marker) + marker.length;
  const end = source.indexOf("'", start);
  const worker = Buffer.from(source.slice(start, end), "base64").toString("latin1");
  const sync = /return this\.Vosk\.syncFilesystem\((?:true|false)\)/g;
  if (worker.match(sync)?.length !== 2) throw new Error("vosk-browser changed; review this patch");
  const patched = worker.replace(sync, "return true");
  return Buffer.from(
    "/* vosk-browser 0.0.8, Apache-2.0, modified by scripts/prepare-speech-models.mjs */\n" +
      source.slice(0, start) +
      Buffer.from(patched, "latin1").toString("base64") +
      source.slice(end)
  );
}

const args = process.argv.slice(2);
const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : null;
const wanted = args.filter((a) => MODELS[a]);
mkdirSync(OUT, { recursive: true });

const engine = patchedEngine();
const engineHash = sha256(engine);
const engineFile = `engine.${engineHash.slice(0, 12)}.js`;
writeFileSync(path.join(OUT, engineFile), engine);
const manifest = { engine: { file: engineFile, sha256: engineHash, bytes: engine.length }, models: {} };

for (const lang of wanted.length ? wanted : Object.keys(MODELS)) {
  const { file, sha256: expected } = MODELS[lang];
  const local = from && path.join(from, file);
  let zip;
  if (local && existsSync(local)) zip = readFileSync(local);
  else {
    const url = `https://alphacephei.com/vosk/models/${file}`;
    console.log(`Downloading ${url}`);
    const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    zip = Buffer.from(await res.arrayBuffer());
  }
  if (sha256(zip) !== expected) throw new Error(`${file}: checksum does not match, not used`);
  const packed = gzipSync(tar(unzip(zip)), { level: 9 });
  const hash = sha256(packed);
  const name = `${lang}.${hash.slice(0, 12)}.tar.gz`;
  writeFileSync(path.join(OUT, name), packed);
  manifest.models[lang] = { file: name, sha256: hash, bytes: packed.length, source: file };
  console.log(`${lang}: ${name} ${(packed.length / 1e6).toFixed(1)} MB`);
}
writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
