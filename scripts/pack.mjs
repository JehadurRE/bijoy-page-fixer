import { execFileSync } from "node:child_process";
import { mkdir, readFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const release = join(root, "release");
await mkdir(release, { recursive: true });
const zipName = `bijoy-page-fixer-v${pkg.version}.zip`;
const zipPath = join(release, zipName);

execFileSync("zip", ["-r", "-FS", zipPath, "."], { cwd: join(root, "dist"), stdio: "inherit" });
const info = await stat(zipPath);
console.log(`${zipPath} (${info.size} bytes)`);
