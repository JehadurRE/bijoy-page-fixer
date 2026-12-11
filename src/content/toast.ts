const TOAST_ID = "bijoy-page-fixer-toast";

function fontFaceCss(): string {
  if (typeof chrome === "undefined" || !chrome.runtime?.getURL) return "";
  const regular = chrome.runtime.getURL("fonts/NotoSansBengali-Regular.ttf");
  const bold = chrome.runtime.getURL("fonts/NotoSansBengali-Bold.ttf");
  return `
    @font-face {
      font-family: "Noto Sans Bengali";
      src: url("${regular}") format("truetype");
      font-weight: 400;
      font-display: swap;
    }
    @font-face {
      font-family: "Noto Sans Bengali";
      src: url("${bold}") format("truetype");
      font-weight: 700;
      font-display: swap;
    }
  `;
}

/** Small overlay with the converted Bangla and a Copy button. */
export function showToast(message: string, copyText?: string): void {
  document.getElementById(TOAST_ID)?.remove();
  const host = document.createElement("div");
  host.id = TOAST_ID;
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483647;";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
    ${fontFaceCss()}
    :host { all: initial; }
    .card {
      position: fixed;
      right: 20px;
      bottom: 20px;
      width: min(420px, calc(100vw - 32px));
      background: #fffdf8;
      color: #1b2430;
      border: 1px solid #e4dccb;
      border-radius: 16px;
      box-shadow: 0 16px 40px rgba(40, 32, 16, 0.18);
      padding: 14px 14px 12px;
      font-family: "Noto Sans Bengali", "Nirmala UI", "Segoe UI", sans-serif;
    }
    .label {
      margin: 0 0 6px;
      font-family: "Segoe UI", sans-serif;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0c6b4f;
      font-weight: 700;
    }
    .text {
      margin: 0;
      font-size: 18px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .row { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
    button {
      border: 0;
      background: #0c6b4f;
      color: white;
      border-radius: 999px;
      padding: 6px 12px;
      font: 600 13px "Segoe UI", sans-serif;
      cursor: pointer;
    }
    button.ghost { background: transparent; color: #5c675f; }
  `;
  const card = document.createElement("div");
  card.className = "card";
  const label = document.createElement("p");
  label.className = "label";
  label.textContent = copyText ? "Unicode Bangla" : "Bijoy Page Fixer";
  const text = document.createElement("p");
  text.className = "text";
  text.textContent = message;
  card.append(label, text);
  if (copyText) {
    const row = document.createElement("div");
    row.className = "row";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copy";
    copy.addEventListener("click", () => {
      void navigator.clipboard?.writeText(copyText).then(
        () => {
          copy.textContent = "Copied";
        },
        () => {
          copy.textContent = "Copy failed";
        },
      );
    });
    const close = document.createElement("button");
    close.type = "button";
    close.className = "ghost";
    close.textContent = "Close";
    close.addEventListener("click", () => host.remove());
    row.append(close, copy);
    card.append(row);
  }
  shadow.append(style, card);
  document.documentElement.append(host);
  window.setTimeout(() => host.remove(), 8000);
}

/** Inject the Unicode Bangla font so converted text does not depend on SutonnyMJ. */
export function ensurePageFont(): void {
  if (document.getElementById("bijoy-page-fixer-font")) return;
  if (typeof chrome === "undefined" || !chrome.runtime?.getURL) return;
  const style = document.createElement("style");
  style.id = "bijoy-page-fixer-font";
  style.textContent = fontFaceCss();
  document.documentElement.append(style);
}
