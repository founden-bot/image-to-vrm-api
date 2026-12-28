#!/usr/bin/env node
// Orders a VRM avatar from a picture (or a description) and downloads the files once its owner keeps it.
// Node 20 or newer, nothing to install:  node order.mjs drawing.png --name Kit
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

const API = process.env.ALMIGHTY_API ?? "https://almighty.you/api/v1/characters";
const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };
const EVERY_SECONDS = Number(process.env.POLL_SECONDS ?? 15);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    name: { type: "string", default: "" },
    description: { type: "string", default: "" },
    "made-for": { type: "string", default: "vrm" },
    language: { type: "string", default: "en" },
    out: { type: "string", default: "avatar" },
  },
});
const picture = positionals[0];
if (!picture && !values.description) {
  console.error('Usage: node order.mjs drawing.png [--name Kit] [--description "..."] [--made-for vrm] [--language ja] [--out folder]');
  process.exit(1);
}

const form = new FormData();
if (picture) {
  const type = TYPES[path.extname(picture).toLowerCase()];
  if (!type) throw new Error("The picture has to be a PNG, JPG or WebP.");
  form.set("picture", new Blob([await readFile(picture)], { type }), path.basename(picture));
}
if (values.description) form.set("description", values.description);
if (values.name) form.set("name", values.name);
form.set("made_for", values["made-for"]);
form.set("language", values.language);

const answer = await fetch(API, { method: "POST", body: form });
const order = await answer.json();
if (!answer.ok) throw new Error(order.error);

console.log(`Open this link, look at the avatar and decide:\n\n  ${order.open_url}\n`);

let said = "";
for (;;) {
  const now = await (await fetch(order.status_url)).json();
  if (now.status !== said) console.log(now.status.replaceAll("_", " "));
  said = now.status;
  if (now.status === "ready") {
    await mkdir(values.out, { recursive: true });
    for (const file of now.files) {
      const got = await fetch(file.url);
      if (!got.ok) throw new Error(`${file.name}: ${got.status}`);
      // The name comes from the internet, so only its last part is used.
      const to = path.join(values.out, path.basename(file.name));
      await writeFile(to, Buffer.from(await got.arrayBuffer()));
      console.log(`  ${to}  (${file.about})`);
    }
    break;
  }
  if (["let_go", "refunded", "expired"].includes(now.status)) {
    console.log(now.message);
    process.exitCode = 2;
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, EVERY_SECONDS * 1000));
}
