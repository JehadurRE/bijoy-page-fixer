/**
 * Walks a document, converts Bijoy text nodes, and can put the originals back.
 * The original string for each text node lives in a WeakMap, so a restore
 * does not depend on attributes and does not keep the page alive after the
 * nodes are gone.
 */

import {
  UNICODE_FONT_STACK,
  fixBijoyText,
  isLikelyBijoy,
} from "../core/bijoy.js";

const TEXT_NODE = 3;
const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;
const FRAGMENT_NODE = 11;

const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEXTAREA",
  "INPUT",
  "CODE",
  "PRE",
  "SELECT",
  "OPTION",
  "SVG",
  "CANVAS",
  "IFRAME",
  "TEMPLATE",
]);

const originals = new WeakMap<Text, string>();
const originalFonts = new WeakMap<Element, string>();

function isEditable(element: Element): boolean {
  let current: Element | null = element;
  while (current) {
    const value = current.getAttribute("contenteditable");
    if (value === "true" || value === "") return true;
    if (value === "false") return false;
    current = current.parentElement;
  }
  return false;
}

function skipElement(element: Element): boolean {
  if (SKIP_TAGS.has(element.tagName)) return true;
  if (element.hasAttribute("data-bijoy-ignore")) return true;
  return isEditable(element);
}

function walk(node: Node, visit: (text: Text) => void): void {
  if (node.nodeType === TEXT_NODE) {
    visit(node as Text);
    return;
  }
  if (
    node.nodeType !== ELEMENT_NODE &&
    node.nodeType !== DOCUMENT_NODE &&
    node.nodeType !== FRAGMENT_NODE
  ) {
    return;
  }
  if (node.nodeType === ELEMENT_NODE && skipElement(node as Element)) return;
  const children = node.childNodes;
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (child) walk(child, visit);
  }
}

/** Font family string for a text node, including ancestor inline and computed styles. */
export function fontFamilyFor(node: Text): string {
  const view = node.ownerDocument?.defaultView;
  const parts: string[] = [];
  let element = node.parentElement;
  while (element) {
    const inline = element.getAttribute("style") ?? "";
    if (inline) parts.push(inline);
    if (view) {
      try {
        parts.push(view.getComputedStyle(element).fontFamily || "");
      } catch {
        // Detached nodes in jsdom; the inline style is still in `parts`.
      }
    }
    element = element.parentElement;
  }
  return parts.join(" ");
}

function styledElement(element: Element): HTMLElement | null {
  if (!("style" in element)) return null;
  return element as HTMLElement;
}

function mark(node: Text): void {
  const element = node.parentElement;
  const styled = element ? styledElement(element) : null;
  if (!element || !styled) return;
  element.setAttribute("data-bijoy-fixed", "true");
  if (!originalFonts.has(element)) {
    originalFonts.set(element, styled.style.fontFamily);
    styled.style.fontFamily = UNICODE_FONT_STACK;
  }
}

function releaseElement(element: Element): void {
  let stillFixed = false;
  walk(element, (text) => {
    if (originals.has(text)) stillFixed = true;
  });
  if (stillFixed) return;
  element.removeAttribute("data-bijoy-fixed");
  const previous = originalFonts.get(element);
  const styled = styledElement(element);
  if (previous !== undefined && styled) {
    styled.style.fontFamily = previous;
    originalFonts.delete(element);
  }
}

/** Convert Bijoy text under `root`. Returns how many text nodes changed. */
export function fixBijoyRoot(root: ParentNode): number {
  const pending: Text[] = [];
  walk(root, (text) => pending.push(text));
  let count = 0;
  for (const text of pending) {
    if (originals.has(text)) continue;
    const raw = text.data;
    if (!raw.trim()) continue;
    const font = fontFamilyFor(text);
    const converted = fixBijoyText(raw, font);
    if (converted === raw) continue;
    originals.set(text, raw);
    text.data = converted;
    mark(text);
    count += 1;
  }
  return count;
}

/** Put every converted text node under `root` back to its original Bijoy. */
export function restoreBijoyRoot(root: ParentNode): number {
  const pending: Text[] = [];
  walk(root, (text) => pending.push(text));
  const parents = new Set<Element>();
  let count = 0;
  for (const text of pending) {
    const original = originals.get(text);
    if (original === undefined) continue;
    text.data = original;
    originals.delete(text);
    if (text.parentElement) parents.add(text.parentElement);
    count += 1;
  }
  for (const element of parents) releaseElement(element);
  return count;
}

/** How many text nodes under `root` are currently converted. */
export function countFixedNodes(root: ParentNode): number {
  let count = 0;
  walk(root, (text) => {
    if (originals.has(text)) count += 1;
  });
  return count;
}

/** Exposed for tests that want the same font rule the walker uses. */
export function nodeLooksLikeBijoy(text: Text): boolean {
  return isLikelyBijoy(text.data, fontFamilyFor(text));
}
