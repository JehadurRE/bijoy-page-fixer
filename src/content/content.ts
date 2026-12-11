import { bijoyToUnicode, fixBijoyText, isLikelyBijoy } from "../core/bijoy.js";
import { countFixedNodes, fixBijoyRoot, restoreBijoyRoot } from "../dom/walker.js";
import { AUTO_FIX_KEY, type AutoFixSettings, type ExtensionRequest, type PageStatus } from "../shared/protocol.js";
import { ensurePageFont, showToast } from "./toast.js";

let observer: MutationObserver | null = null;
let applying = false;

function domainsFrom(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function fixNow(): number {
  applying = true;
  try {
    ensurePageFont();
    return fixBijoyRoot(document.body);
  } finally {
    applying = false;
  }
}

function watchForNewText(): void {
  if (observer || !document.documentElement) return;
  let timer = 0;
  observer = new MutationObserver(() => {
    if (applying) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      fixNow();
    }, 50);
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

function maybeAutoFix(domains: string[]): void {
  if (!domains.includes(location.hostname)) return;
  fixNow();
  watchForNewText();
}

function convertSelection(): void {
  const selection = window.getSelection()?.toString() ?? "";
  if (!selection.trim()) {
    showToast("Select some Bijoy text first.");
    return;
  }
  if (!isLikelyBijoy(selection)) {
    showToast("That selection does not look like Bijoy.");
    return;
  }
  const converted = fixBijoyText(selection);
  const unicode = converted === selection ? bijoyToUnicode(selection) : converted;
  showToast(unicode, unicode);
  void navigator.clipboard?.writeText(unicode).catch(() => undefined);
}

function onMessage(
  message: ExtensionRequest,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: PageStatus | { ok: true; fixed: number }) => void,
): void {
  if (message.type === "STATUS") {
    const status: PageStatus = {
      ok: true,
      fixed: countFixedNodes(document.body),
      hostname: location.hostname,
    };
    sendResponse(status);
    return;
  }
  if (message.type === "FIX") {
    const fixed = fixNow();
    watchForNewText();
    sendResponse({ ok: true, fixed: countFixedNodes(document.body) || fixed });
    return;
  }
  if (message.type === "RESTORE") {
    restoreBijoyRoot(document.body);
    sendResponse({ ok: true, fixed: countFixedNodes(document.body) });
    return;
  }
  if (message.type === "CONVERT_SELECTION") convertSelection();
}

chrome.runtime.onMessage.addListener((message: ExtensionRequest, sender, sendResponse) => {
  onMessage(message, sender, sendResponse);
  return undefined;
});

chrome.storage.sync.get({ [AUTO_FIX_KEY]: [] } satisfies AutoFixSettings, (data) => {
  maybeAutoFix(domainsFrom(data[AUTO_FIX_KEY]));
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync" || !changes[AUTO_FIX_KEY]) return;
  maybeAutoFix(domainsFrom(changes[AUTO_FIX_KEY].newValue));
});
