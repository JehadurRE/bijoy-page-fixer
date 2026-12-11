import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(readFileSync(new URL("../extension/manifest.json", import.meta.url), "utf8")) as {
  manifest_version: number;
  permissions: string[];
  background: { service_worker: string };
  content_scripts: Array<{ matches: string[]; js: string[] }>;
  action: { default_popup: string };
};

describe("manifest", () => {
  it("is Manifest V3 with only the permissions the page fixer needs", () => {
    expect(manifest.manifest_version).toBe(3);
    expect([...manifest.permissions].sort()).toEqual(["activeTab", "contextMenus", "storage"]);
    expect(manifest.background.service_worker).toBe("background.js");
    expect(manifest.action.default_popup).toBe("popup.html");
    expect(manifest.content_scripts[0]?.matches).toEqual(["<all_urls>"]);
    expect(manifest.content_scripts[0]?.js).toEqual(["content.js"]);
  });
});
