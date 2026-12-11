import { bijoyToUnicode, unicodeToBijoy } from "../core/bijoy.js";
import { AUTO_FIX_KEY, type AutoFixSettings, type PageStatus } from "../shared/protocol.js";

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Popup markup is missing ${selector}.`);
  return element;
}

const action = required<HTMLButtonElement>("#action");
const status = required<HTMLParagraphElement>("#status");
const hostLabel = required<HTMLElement>("#host");
const auto = required<HTMLInputElement>("#auto");
const bijoyBox = required<HTMLTextAreaElement>("#bijoy");
const unicodeBox = required<HTMLTextAreaElement>("#unicode");
const copyBijoy = required<HTMLButtonElement>("#copy-bijoy");
const copyUnicode = required<HTMLButtonElement>("#copy-unicode");

let fixed = 0;
let hostname = "";
let lock = false;

function setStatus(text: string): void {
  status.textContent = text;
}

function renderAction(): void {
  const restoring = fixed > 0;
  action.textContent = restoring ? "Restore original" : "Fix Bijoy on this page";
  action.classList.toggle("restore", restoring);
  if (restoring) {
    setStatus(`${fixed} text ${fixed === 1 ? "node" : "nodes"} converted`);
  }
}

function wireConverter(): void {
  bijoyBox.addEventListener("input", () => {
    if (lock) return;
    lock = true;
    unicodeBox.value = bijoyToUnicode(bijoyBox.value);
    lock = false;
  });
  unicodeBox.addEventListener("input", () => {
    if (lock) return;
    lock = true;
    bijoyBox.value = unicodeToBijoy(unicodeBox.value);
    lock = false;
  });

  const copy = (button: HTMLButtonElement, value: string) => {
    void navigator.clipboard.writeText(value).then(
      () => {
        const previous = button.textContent;
        button.textContent = "Copied";
        window.setTimeout(() => {
          button.textContent = previous;
        }, 1200);
      },
      () => {
        button.textContent = "Copy failed";
      },
    );
  };
  copyBijoy.addEventListener("click", () => copy(copyBijoy, bijoyBox.value));
  copyUnicode.addEventListener("click", () => copy(copyUnicode, unicodeBox.value));
}

function renderDemo(): void {
  hostname = "dgmarket.gov.bd";
  fixed = 0;
  hostLabel.textContent = hostname;
  auto.checked = true;
  action.classList.remove("restore");
  action.textContent = "Fix Bijoy on this page";
  setStatus("No Bijoy text converted yet");
}

function extensionAvailable(): boolean {
  return typeof chrome !== "undefined" && !!chrome.runtime?.id && !!chrome.tabs && !!chrome.storage;
}

async function loadAuto(host: string): Promise<void> {
  const stored = await chrome.storage.sync.get({ [AUTO_FIX_KEY]: [] } satisfies AutoFixSettings);
  const domains = stored[AUTO_FIX_KEY] ?? [];
  auto.checked = domains.includes(host);
  auto.disabled = !host;
}

async function saveAuto(host: string, enabled: boolean): Promise<void> {
  const stored = await chrome.storage.sync.get({ [AUTO_FIX_KEY]: [] } satisfies AutoFixSettings);
  const domains = new Set(stored[AUTO_FIX_KEY] ?? []);
  if (enabled) domains.add(host);
  else domains.delete(host);
  await chrome.storage.sync.set({ [AUTO_FIX_KEY]: [...domains] });
}

function applyStatus(page: PageStatus): void {
  fixed = page.fixed;
  hostname = page.hostname;
  hostLabel.textContent = hostname || "This page";
  renderAction();
  if (fixed === 0) setStatus("No Bijoy text converted yet");
}

async function refresh(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || /^(chrome|edge|about|devtools):/.test(tab.url)) {
    action.disabled = true;
    auto.disabled = true;
    hostLabel.textContent = "Unavailable";
    setStatus("Open a normal web page to fix Bijoy text.");
    return;
  }
  hostname = new URL(tab.url).hostname;
  hostLabel.textContent = hostname;
  await loadAuto(hostname);
  const page = await chrome.tabs.sendMessage(tab.id, { type: "STATUS" }).catch(() => null);
  if (!page || page.ok !== true) {
    action.disabled = true;
    setStatus("This page cannot be edited.");
    return;
  }
  applyStatus(page as PageStatus);
}

action.addEventListener("click", () => {
  if (!extensionAvailable()) return;
  void (async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    const type = fixed > 0 ? "RESTORE" : "FIX";
    const page = await chrome.tabs.sendMessage(tab.id, { type }).catch(() => null);
    if (!page || page.ok !== true) {
      setStatus("This page cannot be edited.");
      return;
    }
    applyStatus({ ok: true, fixed: page.fixed, hostname });
  })();
});

auto.addEventListener("change", () => {
  if (!extensionAvailable() || !hostname) return;
  void saveAuto(hostname, auto.checked);
});

wireConverter();

if (!extensionAvailable()) renderDemo();
else void refresh();
