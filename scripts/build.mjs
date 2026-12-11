import * as esbuild from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

const shared = {
  bundle: true,
  format: "iife",
  target: "chrome110",
  minify: true,
  legalComments: "none",
};

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, "icons"), { recursive: true });
await mkdir(join(dist, "fonts"), { recursive: true });

await esbuild.build({
  ...shared,
  entryPoints: [join(root, "src/content/content.ts")],
  outfile: join(dist, "content.js"),
});
await esbuild.build({
  ...shared,
  entryPoints: [join(root, "src/background/service-worker.ts")],
  outfile: join(dist, "background.js"),
});
await esbuild.build({
  ...shared,
  entryPoints: [join(root, "src/popup/popup.ts")],
  outfile: join(dist, "popup.js"),
});

await cp(join(root, "src/popup/popup.html"), join(dist, "popup.html"));
await cp(join(root, "src/popup/popup.css"), join(dist, "popup.css"));
for (const size of [16, 48, 128]) {
  await cp(join(root, `assets/icons/icon${size}.png`), join(dist, `icons/icon${size}.png`));
}
await cp(join(root, "assets/fonts/NotoSansBengali-Regular.ttf"), join(dist, "fonts/NotoSansBengali-Regular.ttf"));
await cp(join(root, "assets/fonts/NotoSansBengali-Bold.ttf"), join(dist, "fonts/NotoSansBengali-Bold.ttf"));
await cp(join(root, "assets/fonts/OFL.txt"), join(dist, "fonts/OFL.txt"));

const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "extension/manifest.json"), "utf8"));
manifest.version = pkg.version;
await writeFile(join(dist, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`Built unpacked extension in dist/ (v${pkg.version})`);
