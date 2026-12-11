import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { countFixedNodes, fixBijoyRoot, restoreBijoyRoot } from "../src/dom/walker.js";

function page(html: string): Document {
  return new JSDOM(`<!doctype html><body>${html}</body>`).window.document;
}

describe("DOM walker", () => {
  it("converts Bijoy text nodes and skips unsafe elements", () => {
    const document = page(`
      <p id="prose">Avgvi †mvbvi evsjv</p>
      <p id="english">Hello world</p>
      <script>Avgvi †mvbvi evsjv</script>
      <style>.x{content:"Avgvi"}</style>
      <input value="Avgvi †mvbvi evsjv">
      <textarea>Avgvi †mvbvi evsjv</textarea>
      <code>Avgvi †mvbvi evsjv</code>
      <pre>Avgvi †mvbvi evsjv</pre>
      <div contenteditable="true">Avgvi †mvbvi evsjv</div>
      <p>Total: Avgvi †mvbvi evsjv</p>
    `);
    const body = document.body;
    const converted = fixBijoyRoot(body);

    expect(document.getElementById("prose")?.textContent).toBe("আমার সোনার বাংলা");
    expect(document.getElementById("prose")?.getAttribute("data-bijoy-fixed")).toBe("true");
    expect(document.getElementById("prose")?.style.fontFamily).toContain("Noto Sans Bengali");
    expect(document.getElementById("english")?.textContent).toBe("Hello world");
    expect(document.querySelector("script")?.textContent).toBe("Avgvi †mvbvi evsjv");
    expect(document.querySelector("style")?.textContent).toContain("Avgvi");
    expect(document.querySelector("input")?.getAttribute("value")).toBe("Avgvi †mvbvi evsjv");
    expect(document.querySelector("textarea")?.textContent).toBe("Avgvi †mvbvi evsjv");
    expect(document.querySelector("code")?.textContent).toBe("Avgvi †mvbvi evsjv");
    expect(document.querySelector("pre")?.textContent).toBe("Avgvi †mvbvi evsjv");
    expect(document.querySelector("[contenteditable]")?.textContent?.trim()).toBe("Avgvi †mvbvi evsjv");
    expect(document.body.textContent).toContain("Total: আমার সোনার বাংলা");
    expect(converted).toBe(2);
    expect(countFixedNodes(body)).toBe(2);
    expect(fixBijoyRoot(body)).toBe(0);
  });

  it("restores the original Bijoy text and font in one pass", () => {
    const document = page(`<p id="prose">  Avgvi †mvbvi evsjv  </p>`);
    const prose = document.getElementById("prose") as HTMLElement;
    prose.style.fontFamily = "SutonnyMJ";
    expect(fixBijoyRoot(document.body)).toBe(1);
    expect(prose.textContent).toBe("  আমার সোনার বাংলা  ");

    expect(restoreBijoyRoot(document.body)).toBe(1);
    expect(prose.textContent).toBe("  Avgvi †mvbvi evsjv  ");
    expect(prose.style.fontFamily).toBe("SutonnyMJ");
    expect(prose.hasAttribute("data-bijoy-fixed")).toBe(false);
    expect(countFixedNodes(document.body)).toBe(0);
    expect(restoreBijoyRoot(document.body)).toBe(0);
  });

  it("uses the SutonnyMJ font family to convert text that would otherwise look like English", () => {
    const document = page(`<p id="named" style="font-family: SutonnyMJ, serif">evsjv</p><p id="plain">evsjv</p>`);
    fixBijoyRoot(document.body);
    expect(document.getElementById("named")?.textContent).toBe("বাংলা");
    // "evsjv" is also caught by the ASCII heuristic, so the plain node converts too.
    expect(document.getElementById("plain")?.textContent).toBe("বাংলা");
  });

  it("leaves short ambiguous Latin alone unless the font is Bijoy", () => {
    const document = page(
      `<p id="short">ab</p><p id="font" style="font-family: 'SutonnyOMJ'">ab</p>`,
    );
    fixBijoyRoot(document.body);
    expect(document.getElementById("short")?.textContent).toBe("ab");
    expect(document.getElementById("font")?.textContent).toBe("ধন");
  });
});
