/**
 * Bijoy / SutonnyMJ → Unicode Bangla, and the reverse.
 *
 * Legacy pages store Bangla as Latin code points and rely on a font such as
 * SutonnyMJ to paint the right glyphs. This module maps those glyphs, then
 * repairs the order Unicode expects: pre-base vowel signs move after the
 * consonant cluster, ে+া and ে+ৗ join into ো and ৌ, and reph (©) moves in
 * front of the cluster it belongs to.
 *
 * SutonnyMJ layout notes baked into the table:
 * - `iæ` is রু and a bare `æ` is u-kar (the older ম্ন assignment is wrong here)
 * - `ø` is স্ন, except the consonant prefixes Mø cø eø kø ¤ø ¯ø
 * - `Í` after ¯ or š builds স্ত / ন্ত; a bare `Í` is ত্ম
 * - `ÿ` is an alternate ক্ষ
 */

const HALANT = "\u09CD";
const REPH = "\uE000";
const AA = "\u09BE";
const I_KAR = "\u09BF";
const II_KAR = "\u09C0";
const U_KAR = "\u09C1";
const UU_KAR = "\u09C2";
const VOCALIC_R = "\u09C3";
const E_KAR = "\u09C7";
const AI_KAR = "\u09C8";
const O_KAR = "\u09CB";
const AU_KAR = "\u09CC";
const LEN_AU = "\u09D7";
const CHANDRA = "\u0981";
const ANUSVARA = "\u0982";
const VISARGA = "\u0983";

const PRE_KAR = new Set([I_KAR, E_KAR, AI_KAR]);
const POST_KAR = new Set([AA, II_KAR, U_KAR, UU_KAR, VOCALIC_R, O_KAR, AU_KAR, LEN_AU]);
const MARK_BEFORE_REPH = new Set([...POST_KAR, CHANDRA, ANUSVARA, VISARGA]);
const ENCODING_SIGN = new Set([...PRE_KAR, ...POST_KAR, CHANDRA, ANUSVARA, VISARGA]);

const BASE_CHARS =
  "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ" +
  "\u09DC\u09DD\u09DF\u09CE" +
  ANUSVARA +
  VISARGA +
  CHANDRA;
const BASES = new Set([...BASE_CHARS]);

const CONSONANT_CHARS =
  "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ\u09DC\u09DD\u09DF\u09CE";
const CONSONANTS = new Set([...CONSONANT_CHARS]);

/** Windows-1252 bytes 0x80–0x9F, for text that arrived as C1 controls. */
const CP1252: Record<number, string> = {
  0x80: "\u20AC",
  0x82: "\u201A",
  0x83: "\u0192",
  0x84: "\u201E",
  0x85: "\u2026",
  0x86: "\u2020",
  0x87: "\u2021",
  0x88: "\u02C6",
  0x89: "\u2030",
  0x8a: "\u0160",
  0x8b: "\u2039",
  0x8c: "\u0152",
  0x8e: "\u017D",
  0x91: "\u2018",
  0x92: "\u2019",
  0x93: "\u201C",
  0x94: "\u201D",
  0x95: "\u2022",
  0x96: "\u2013",
  0x97: "\u2014",
  0x98: "\u02DC",
  0x99: "\u2122",
  0x9a: "\u0161",
  0x9b: "\u203A",
  0x9c: "\u0153",
  0x9e: "\u017E",
  0x9f: "\u0178",
};

/**
 * Bijoy key → Unicode. Longer keys are matched first, so `Av` wins over `A`
 * and `¯Í` wins over a bare `Í`.
 */
const GLYPHS: Record<string, string> = {
  // Multi-character sequences
  "i\u00E6": "\u09B0\u09C1",
  "i\u201C": "\u09B0\u09C1",
  "i\u0192": "\u09B0\u09C2",
  "M\u00F8": "\u0997\u09CD\u09B2",
  "\u201DQ\u00A6": "\u099A\u09CD\u099B\u09CD\u09AC",
  "c\u00F8": "\u09AA\u09CD\u09B2",
  "e\u00F8": "\u09AC\u09CD\u09B2",
  "k\u00F8": "\u09B6\u09CD\u09B2",
  "\u00A4\u00F8": "\u09AE\u09CD\u09B2",
  "\u00AF\u00F8": "\u09B8\u09CD\u09B2",
  "\u00E5\u201C": "\u09AD\u09CD\u09B0\u09C1",
  "\u00AF\u00CD\u00A1": "\u09B8\u09CD\u09A4\u09CD\u09AC",
  "\u0161\u00CD\u00A1": "\u09A8\u09CD\u09A4\u09CD\u09AC",
  "\u00AF\u00CD": "\u09B8\u09CD\u09A4",
  "\u0161\u00CD": "\u09A8\u09CD\u09A4",
  "\u00CB\u00A1": "\u09A4\u09CD\u09A4\u09CD\u09AC",
  "\\\\": "\u0965",
  "\u201E\u201E": "\u09C3",
  Av: "\u0986",

  // Vowels
  A: "\u0985",
  B: "\u0987",
  C: "\u0988",
  D: "\u0989",
  E: "\u098A",
  F: "\u098B",
  G: "\u098F",
  H: "\u0990",
  I: "\u0993",
  J: "\u0994",

  // Consonants
  K: "\u0995",
  L: "\u0996",
  M: "\u0997",
  N: "\u0998",
  O: "\u0999",
  P: "\u099A",
  Q: "\u099B",
  R: "\u099C",
  S: "\u099D",
  T: "\u099E",
  U: "\u099F",
  V: "\u09A0",
  W: "\u09A1",
  X: "\u09A2",
  Y: "\u09A3",
  Z: "\u09A4",
  _: "\u09A5",
  "`": "\u09A6",
  a: "\u09A7",
  b: "\u09A8",
  c: "\u09AA",
  d: "\u09AB",
  e: "\u09AC",
  f: "\u09AD",
  g: "\u09AE",
  h: "\u09AF",
  i: "\u09B0",
  j: "\u09B2",
  k: "\u09B6",
  l: "\u09B7",
  m: "\u09B8",
  n: "\u09B9",
  o: "\u09DC",
  p: "\u09DD",
  q: "\u09DF",
  r: "\u09CE",
  s: ANUSVARA,
  t: VISARGA,
  u: CHANDRA,

  // Digits
  "0": "\u09E6",
  "1": "\u09E7",
  "2": "\u09E8",
  "3": "\u09E9",
  "4": "\u09EA",
  "5": "\u09EB",
  "6": "\u09EC",
  "7": "\u09ED",
  "8": "\u09EE",
  "9": "\u09EF",

  // Vowel signs and marks
  "\u2022": "\u0999\u09CD",
  v: AA,
  w: I_KAR,
  x: II_KAR,
  y: U_KAR,
  z: U_KAR,
  "\u201C": U_KAR,
  "\u2013": U_KAR,
  "~": UU_KAR,
  "\u0192": UU_KAR,
  "\u201A": UU_KAR,
  "\u201E": VOCALIC_R,
  "\u2026": VOCALIC_R,
  "\u2020": E_KAR,
  "\u2021": E_KAR,
  "\u02C6": AI_KAR,
  "\u2030": AI_KAR,
  "\u0160": LEN_AU,
  "|": "\u0964",
  "&": HALANT,

  // Conjuncts and phalas
  "^": "\u09CD\u09AC",
  "\u2018": "\u09CD\u09A4\u09C1",
  "\u2019": "\u09CD\u09A5",
  "\u2039": "\u09CD\u0995",
  "\u0152": "\u09CD\u0995\u09CD\u09B0",
  "\u201D": "\u099A\u09CD",
  "\u2014": "\u09CD\u09A4",
  "\u02DC": "\u09A6\u09CD",
  "\u2122": "\u09A6\u09CD",
  "\u0161": "\u09A8\u09CD",
  "\u203A": "\u09A8\u09CD",
  "\u0153": "\u09CD\u09A8",
  "\u0178": "\u09CD\u09AC",
  "\u00A1": "\u09CD\u09AC",
  "\u00A2": "\u09CD\u09AD",
  "\u00A3": "\u09CD\u09AD\u09CD\u09B0",
  "\u00A4": "\u09AE\u09CD",
  "\u00A5": "\u09CD\u09AE",
  "\u00A6": "\u09CD\u09AC",
  "\u00A7": "\u09CD\u09AE",
  "\u00A8": "\u09CD\u09AF",
  "\u00A9": "\u09B0\u09CD",
  "\u00AA": "\u09CD\u09B0",
  "\u00AB": "\u09CD\u09B0",
  "\u00AC": "\u09CD\u09B2",
  "\u00AD": "\u09CD\u09B2",
  "\u00AE": "\u09B7\u09CD",
  "\u00AF": "\u09B8\u09CD",
  "\u00B0": "\u0995\u09CD\u0995",
  "\u00B1": "\u0995\u09CD\u099F",
  "\u00B2": "\u0995\u09CD\u09B7\u09CD\u09A3",
  "\u00B3": "\u0995\u09CD\u09A4",
  "\u00B4": "\u0995\u09CD\u09AE",
  "\u00B5": "\u0995\u09CD\u09B0",
  "\u00B6": "\u0995\u09CD\u09B7",
  "\u00B7": "\u0995\u09CD\u09B8",
  "\u00B8": "\u0997\u09C1",
  "\u00B9": "\u099C\u09CD\u099E",
  "\u00BA": "\u0997\u09CD\u09A6",
  "\u00BB": "\u0997\u09CD\u09A7",
  "\u00BC": "\u0999\u09CD\u0995",
  "\u00BD": "\u0999\u09CD\u0997",
  "\u00BE": "\u099C\u09CD\u099C",
  "\u00BF": "\u09CD\u09A4\u09CD\u09B0",
  "\u00C0": "\u099C\u09CD\u099D",
  "\u00C1": "\u099C\u09CD\u099E",
  "\u00C2": "\u099E\u09CD\u099A",
  "\u00C3": "\u099E\u09CD\u099B",
  "\u00C4": "\u099E\u09CD\u099C",
  "\u00C5": "\u099E\u09CD\u099D",
  "\u00C6": "\u099F\u09CD\u099F",
  "\u00C7": "\u09A1\u09CD\u09A1",
  "\u00C8": "\u09A3\u09CD\u099F",
  "\u00C9": "\u09A3\u09CD\u09A0",
  "\u00CA": "\u09A3\u09CD\u09A1",
  "\u00CB": "\u09A4\u09CD\u09A4",
  "\u00CC": "\u09A4\u09CD\u09A5",
  "\u00CD": "\u09A4\u09CD\u09AE",
  "\u00CE": "\u09A4\u09CD\u09B0",
  "\u00CF": "\u09A6\u09CD\u09A6",
  "\u00D0": "-",
  "\u00D1": "-",
  "\u00D2": '"',
  "\u00D3": '"',
  "\u00D4": "'",
  "\u00D5": "'",
  "\u00D6": "\u09CD\u09B0",
  "\u00D7": "\u09A6\u09CD\u09A7",
  "\u00D8": "\u09A6\u09CD\u09AC",
  "\u00D9": "\u09A6\u09CD\u09AE",
  "\u00DA": "\u09A8\u09CD\u09A0",
  "\u00DB": "\u09A8\u09CD\u09A1",
  "\u00DC": "\u09A8\u09CD\u09A7",
  "\u00DD": "\u09A8\u09CD\u09B8",
  "\u00DE": "\u09AA\u09CD\u099F",
  "\u00DF": "\u09AA\u09CD\u09A4",
  "\u00E0": "\u09AA\u09CD\u09AA",
  "\u00E1": "\u09AA\u09CD\u09B8",
  "\u00E2": "\u09AC\u09CD\u099C",
  "\u00E3": "\u09AC\u09CD\u09A6",
  "\u00E4": "\u09AC\u09CD\u09A7",
  "\u00E5": "\u09AD\u09CD\u09B0",
  "\u00E6": U_KAR,
  "\u00E7": "\u09AE\u09CD\u09AB",
  "\u00E8": "\u09CD\u09A8",
  "\u00E9": "\u09B2\u09CD\u0995",
  "\u00EA": "\u09B2\u09CD\u0997",
  "\u00EB": "\u09B2\u09CD\u099F",
  "\u00EC": "\u09B2\u09CD\u09A1",
  "\u00ED": "\u09B2\u09CD\u09AA",
  "\u00EE": "\u09B2\u09CD\u09AB",
  "\u00EF": "\u09B6\u09C1",
  "\u00F0": "\u09B6\u09CD\u099A",
  "\u00F1": "\u09B6\u09CD\u099B",
  "\u00F2": "\u09B7\u09CD\u09A3",
  "\u00F3": "\u09B7\u09CD\u099F",
  "\u00F4": "\u09B7\u09CD\u09A0",
  "\u00F5": "\u09B7\u09CD\u09AB",
  "\u00F6": "\u09B8\u09CD\u0996",
  "\u00F7": "\u09B8\u09CD\u099F",
  "\u00F8": "\u09B8\u09CD\u09A8",
  "\u00F9": "\u09B8\u09CD\u09AB",
  "\u00FA": "\u09CD\u09AA",
  "\u00FB": "\u09B9\u09C1",
  "\u00FC": "\u09B9\u09C3",
  "\u00FD": "\u09B9\u09CD\u09A8",
  "\u00FE": "\u09B9\u09CD\u09AE",
  "\u00FF": "\u0995\u09CD\u09B7",
};

const GLYPH_KEYS = Object.keys(GLYPHS).sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
const GLYPH_PATTERN = new RegExp(GLYPH_KEYS.map(escapeRegExp).join("|"), "g");

/** When several Bijoy glyphs share a Unicode spelling, encode with these. */
const PREFERRED_BIJOY: Record<string, string> = {
  [E_KAR]: "\u2020",
  [AI_KAR]: "\u02C6",
  [U_KAR]: "y",
  [UU_KAR]: "~",
  [VOCALIC_R]: "\u2026",
  "\u09CD\u09AF": "\u00A8",
  "\u09CD\u09B0": "\u00AA",
  "\u09CD\u09B2": "\u00AC",
  "\u09CD\u09AC": "^",
  "\u0995\u09CD\u09B7": "\u00B6",
  "\u09B0\u09C1": "i\u00E6",
  "\u09B0\u09C2": "i\u0192",
  [REPH]: "\u00A9",
};

const INVERSE = buildInverse();
const INVERSE_KEYS = [...INVERSE.keys()].sort(
  (a, b) => [...b].length - [...a].length || (a < b ? -1 : 1),
);
const INVERSE_PATTERN = new RegExp(INVERSE_KEYS.map(escapeRegExp).join("|"), "g");

const BIJOY_FONT = /sutonny(?:\s*o)?mj|bijoy/i;

/** Rare in English, French, or Spanish prose; routine in SutonnyMJ text. */
const STRONG_BIJOY =
  /[\u2020\u2021\u02C6\u2030\u02DC\u00A8\u00AA\u00AB\u00AC\u00AE\u00AF\u00B6\u00BF\u00FF\u00A6\u00A7\u00CD\u0160\u0161\u2039\u203A\u0152\u0153\u0192\u201E\u2026\u00B8\u00BA\u00BB\u00BC\u00BD\u00BE\u00B7\u00B9\u00B4\u00A1\u00A2\u00A3\u00A4\u00A5]|i\u00E6|[A-Za-z]\u00A9|\u00A9[A-Za-z]/;

const LATIN1_LETTER = /[\u00C0-\u00FF]/g;

const ENGLISH = new Set(
  `the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us hello world copyright bangladesh national portal government avocado fruit total price download file home login search email https www com function const let var return import export class text string true false null type interface public private test name value data page click button every loves developer quick brown fox jumps lazy dog over cafe resume naive`
    .split(/\s+/),
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildInverse(): Map<string, string> {
  const inverse = new Map<string, string>();
  for (const key of GLYPH_KEYS) {
    if (key === "\u00A9") continue;
    const unicode = GLYPHS[key];
    if (!inverse.has(unicode)) inverse.set(unicode, key);
  }
  for (const [unicode, bijoy] of Object.entries(PREFERRED_BIJOY)) {
    inverse.set(unicode, bijoy);
  }
  return inverse;
}

function isBase(char: string | undefined): boolean {
  return !!char && BASES.has(char);
}

function isConsonant(char: string | undefined): boolean {
  return !!char && CONSONANTS.has(char);
}

function isPostKar(char: string | undefined): boolean {
  return !!char && POST_KAR.has(char);
}

function isSpace(char: string | undefined): boolean {
  return char === " " || char === "\t" || char === "\n" || char === "\r" || char === "\u00A0";
}

function decodeCp1252Controls(text: string): string {
  let out = "";
  for (const char of text) {
    const code = char.charCodeAt(0);
    out += code >= 0x80 && code <= 0x9f ? (CP1252[code] ?? char) : char;
  }
  return out;
}

function preprocess(text: string): string {
  let out = decodeCp1252Controls(text);
  out = out.replace(/y{2,}/g, "y").replace(/v{2,}/g, "v");
  out = out.replace(/\u00AD\u00AD/g, "\u00AD");
  // Chandrabindu typed on the wrong side of a pre-base vowel sign.
  out = out.replace(/\u2021u/g, "u\u2021");
  out = out.replace(/wu/g, "uw");
  return out;
}

function applyGlyphs(text: string): string {
  GLYPH_PATTERN.lastIndex = 0;
  return text.replace(GLYPH_PATTERN, (match) => GLYPHS[match] ?? match);
}

/**
 * © is stored after the consonant that carries the reph. Unicode wants
 * র+্ in front of that cluster, including when a ligature expanded into a
 * hasanta chain (ক্ষ + © → র্ক্ষ) or a vowel sign sits between them (কা + ©).
 */
function relocateReph(chars: string[]): string[] {
  const source = chars.slice();
  let index = 0;
  while (index < source.length - 1) {
    if (source[index] !== "\u09B0" || source[index + 1] !== HALANT) {
      index += 1;
      continue;
    }
    let consonant = index - 1;
    while (consonant >= 0 && MARK_BEFORE_REPH.has(source[consonant] ?? "")) consonant -= 1;
    if (consonant < 0 || !isBase(source[consonant])) {
      index += 1;
      continue;
    }
    let start = consonant;
    while (start >= 2 && source[start - 1] === HALANT && isBase(source[start - 2])) start -= 2;
    const next = [
      ...source.slice(0, start),
      "\u09B0",
      HALANT,
      ...source.slice(start, index),
      ...source.slice(index + 2),
    ];
    source.splice(0, source.length, ...next);
    index = start + 2;
  }
  return source;
}

/** A vowel sign typed before a hasanta belongs after the following consonant. */
function repairKarBeforeHalant(chars: string[]): string[] {
  const out: string[] = [];
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index] ?? "";
    const previous = out[out.length - 1];
    if (
      char === HALANT &&
      (isPostKar(previous) || previous === CHANDRA) &&
      index + 1 < chars.length
    ) {
      out.pop();
      out.push(HALANT, chars[index + 1] ?? "", previous);
      index += 1;
      continue;
    }
    if (
      char === HALANT &&
      previous === "\u09B0" &&
      out[out.length - 2] !== HALANT &&
      (isPostKar(chars[index + 1]) || PRE_KAR.has(chars[index + 1] ?? ""))
    ) {
      out.pop();
      out.push(chars[index + 1] ?? "", "\u09B0", HALANT);
      index += 1;
      continue;
    }
    out.push(char);
  }
  return out;
}

/**
 * ি ে ৈ are stored before the consonant in Bijoy and after it in Unicode.
 * ে plus a following া or ৗ becomes the single sign ো or ৌ.
 */
function placeVowelSigns(chars: string[]): string[] {
  const out: string[] = [];
  let index = 0;
  while (index < chars.length) {
    const char = chars[index] ?? "";
    if (!PRE_KAR.has(char) || index + 1 >= chars.length || isSpace(chars[index + 1])) {
      out.push(char);
      index += 1;
      continue;
    }
    let offset = 1;
    while (index + offset < chars.length - 1 && isBase(chars[index + offset])) {
      if (chars[index + offset + 1] === HALANT) offset += 2;
      else break;
    }
    const cluster = chars.slice(index + 1, index + offset + 1);
    let end = index + offset + 1;
    let sign = char;
    if (char === E_KAR && chars[end] === AA) {
      sign = O_KAR;
      end += 1;
    } else if (char === E_KAR && chars[end] === LEN_AU) {
      sign = AU_KAR;
      end += 1;
    }
    out.push(...cluster, sign);
    index = end;
  }
  return out;
}

function placeChandrabindu(chars: string[]): string[] {
  const out: string[] = [];
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index] ?? "";
    const next = chars[index + 1] ?? "";
    if (char === CHANDRA && (isPostKar(next) || next === O_KAR || next === AU_KAR)) {
      out.push(next, char);
      index += 1;
      continue;
    }
    out.push(char);
  }
  return out;
}

function postFix(text: string): string {
  return text
    .replace(/\u09CD\u09CD/g, HALANT)
    .replace(/\u0985\u09BE/g, "\u0986")
    .replace(/([\u09E6-\u09EF])\u0983/g, "$1:");
}

/** Convert a Bijoy / SutonnyMJ string to Unicode Bangla. The whole string is converted. */
export function bijoyToUnicode(text: string): string {
  if (!text) return text;
  const mapped = [...applyGlyphs(preprocess(text))];
  const reordered = placeChandrabindu(
    placeVowelSigns(repairKarBeforeHalant(relocateReph(mapped))),
  );
  return postFix(reordered.join(""));
}

function splitSigns(signs: string[]): { pre: string[]; post: string[] } {
  const pre: string[] = [];
  const post: string[] = [];
  for (const sign of signs) {
    if (sign === O_KAR) {
      pre.push(E_KAR);
      post.push(AA);
    } else if (sign === AU_KAR) {
      pre.push(E_KAR);
      post.push(LEN_AU);
    } else if (PRE_KAR.has(sign)) pre.push(sign);
    else post.push(sign);
  }
  return { pre, post };
}

function takeCluster(
  chars: string[],
  start: number,
): { pre: string[]; cluster: string[]; post: string[]; next: number } {
  const cluster: string[] = [];
  let index = start;
  while (index < chars.length && isConsonant(chars[index])) {
    cluster.push(chars[index] ?? "");
    if (chars[index + 1] === HALANT && isConsonant(chars[index + 2])) {
      cluster.push(HALANT);
      index += 2;
      continue;
    }
    index += 1;
    break;
  }
  const signs: string[] = [];
  while (index < chars.length && ENCODING_SIGN.has(chars[index] ?? "")) {
    signs.push(chars[index] ?? "");
    index += 1;
  }
  const { pre, post } = splitSigns(signs);
  return { pre, cluster, post, next: index };
}

function applyInverse(text: string): string {
  INVERSE_PATTERN.lastIndex = 0;
  return text.replace(INVERSE_PATTERN, (match) => INVERSE.get(match) ?? match);
}

/**
 * Convert Unicode Bangla back to a Bijoy spelling.
 * Several Bijoy glyphs can share one Unicode form; this picks one stable spelling.
 */
export function unicodeToBijoy(text: string): string {
  if (!text) return text;
  const chars = [...text.replace(/[\u200C\u200D]/g, "")];
  const visual: string[] = [];
  let index = 0;
  while (index < chars.length) {
    const char = chars[index] ?? "";
    if (
      char === "\u09B0" &&
      chars[index + 1] === HALANT &&
      isConsonant(chars[index + 2]) &&
      chars[index - 1] !== HALANT
    ) {
      const taken = takeCluster(chars, index + 2);
      visual.push(...taken.pre, ...taken.cluster, ...taken.post, REPH);
      index = taken.next;
      continue;
    }
    if (!isConsonant(char)) {
      visual.push(char);
      index += 1;
      continue;
    }
    const taken = takeCluster(chars, index);
    visual.push(...taken.pre, ...taken.cluster, ...taken.post);
    index = taken.next;
  }
  return applyInverse(visual.join(""));
}

export function banglaRatio(text: string): number {
  const chars = [...text];
  if (chars.length === 0) return 0;
  let bangla = 0;
  for (const char of chars) {
    const code = char.codePointAt(0) ?? 0;
    if (code >= 0x0980 && code <= 0x09ff) bangla += 1;
  }
  return bangla / chars.length;
}

function englishTokenRatio(text: string): number {
  const words: string[] = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    // A Bijoy marker glued inside a token (we¯Í…, bRiæj) is not an English word.
    if (/[^\u0000-\u007F]/.test(token)) continue;
    for (const word of token.split(/[^A-Za-z]+/)) {
      if (word.length >= 2) words.push(word);
    }
  }
  if (words.length === 0) return 0;
  let hits = 0;
  for (const word of words) if (ENGLISH.has(word.toLowerCase())) hits += 1;
  return hits / words.length;
}

function looksLikeCodeOrUrl(text: string): boolean {
  const trimmed = text.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (/^www\.\S+$/i.test(trimmed)) return true;
  if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(trimmed)) return true;
  const codeHits = trimmed.match(
    /[{}[\]();=<>]|=>|\b(function|const|let|var|return|import|export|class|interface)\b/g,
  );
  return (codeHits?.length ?? 0) >= 2;
}

function hasStrongBijoyMarker(text: string): boolean {
  if (STRONG_BIJOY.test(text)) {
    STRONG_BIJOY.lastIndex = 0;
    return true;
  }
  const latin1 = text.match(LATIN1_LETTER) ?? [];
  const kars = text.match(/[vwxyz]/g) ?? [];
  if (latin1.length >= 3) return true;
  if (latin1.length >= 1 && kars.length >= 1 && /[A-Za-z][\u00C0-\u00FF]|[\u00C0-\u00FF][A-Za-z]/.test(text)) {
    return true;
  }
  return false;
}

function readFontFamily(source: string | Element | undefined): string {
  if (!source) return "";
  if (typeof source === "string") return source;
  const view = source.ownerDocument?.defaultView;
  const parts: string[] = [];
  let element: Element | null = source;
  while (element) {
    const inline = element.getAttribute("style") ?? "";
    if (inline) parts.push(inline);
    if (view) {
      try {
        parts.push(view.getComputedStyle(element).fontFamily || "");
      } catch {
        // jsdom can throw on detached nodes; the inline style is enough.
      }
    }
    element = element.parentElement;
  }
  return parts.join(" ");
}

/**
 * Heuristic: does this string look like Bijoy rather than English, code, or a URL?
 *
 * Pass an element (or a computed `font-family` string) when you have one.
 * A family containing SutonnyMJ, SutonnyOMJ, or Bijoy is treated as decisive,
 * because those fonts draw Bangla shapes on top of the Latin codes.
 */
export function isLikelyBijoy(text: string, source?: string | Element): boolean {
  const sample = text.replace(/\s+/g, " ").trim();
  if (!sample) return false;
  if (banglaRatio(sample) > 0.25) return false;

  const font = readFontFamily(source);
  if (font && BIJOY_FONT.test(font)) {
    return /[A-Za-z0-9]/.test(sample) || hasStrongBijoyMarker(sample);
  }

  if (looksLikeCodeOrUrl(sample)) return false;

  const letters = sample.match(/[A-Za-z]/g) ?? [];
  const strong = hasStrongBijoyMarker(sample);
  if (strong) {
    if (englishTokenRatio(sample) >= 0.5) return false;
    const converted = bijoyToUnicode(sample);
    return banglaRatio(converted) >= 0.35 && [...converted].some((char) => banglaRatio(char) === 1);
  }

  if (englishTokenRatio(sample) >= 0.34) return false;
  const kars = sample.match(/[vwxyz]/g) ?? [];
  if (letters.length < 4 || kars.length < 2 || kars.length / letters.length < 0.24) return false;
  return banglaRatio(bijoyToUnicode(sample)) >= 0.55;
}

/** True when a whole text node should be converted, not token by token. */
export function isEntirelyBijoy(text: string, source?: string | Element): boolean {
  if (!isLikelyBijoy(text, source)) return false;
  const font = readFontFamily(source);
  if (font && BIJOY_FONT.test(font)) return true;
  for (const token of text.split(/\s+/)) {
    if (looksLikeCodeOrUrl(token)) return false;
    const words = token.split(/[^A-Za-z]+/).filter((word) => word.length >= 3);
    if (words.some((word) => ENGLISH.has(word.toLowerCase()))) return false;
  }
  return true;
}

/**
 * Convert Bijoy inside a text node without destroying neighbouring English.
 * A SutonnyMJ / Bijoy font family converts the whole node.
 */
export function fixBijoyText(text: string, source?: string | Element): string {
  if (!text || banglaRatio(text) > 0.3) return text;
  const font = readFontFamily(source);
  if (font && BIJOY_FONT.test(font)) {
    if (!isLikelyBijoy(text, font)) return text;
    return bijoyToUnicode(text);
  }
  if (isEntirelyBijoy(text)) return bijoyToUnicode(text);
  let changed = false;
  const next = text.split(/(\s+)/).map((part) => {
    if (!part.trim() || !isLikelyBijoy(part)) return part;
    const converted = bijoyToUnicode(part);
    if (converted !== part) changed = true;
    return converted;
  });
  return changed ? next.join("") : text;
}

function isUnmappedBijoyChar(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  if (code >= 0x0980 && code <= 0x09ff) return false;
  if (code >= 0x20 && code <= 0x7e) return false;
  if (code === 0x09 || code === 0x0a || code === 0x0d) return false;
  if (code === 0x200c || code === 0x200d) return false;
  if (code === 0x0964 || code === 0x0965) return false;
  if (code >= 0x80 && code <= 0x24f) return true;
  if (code >= 0x2010 && code <= 0x203a) return true;
  return code === 0x0152 || code === 0x0153 || code === 0x0160 || code === 0x0161;
}

/**
 * Diagnostic: Bijoy markers and tokens still present in `text`.
 * A clean conversion returns an empty list.
 */
export function findLeftoverBijoy(text: string): string[] {
  if (!text) return [];
  const hits: string[] = [];
  for (const char of text) {
    if (isUnmappedBijoyChar(char)) hits.push(char);
  }
  for (const token of text.split(/\s+/)) {
    if (!token || hits.includes(token)) continue;
    if (isUnmappedBijoyChar(token) || [...token].some(isUnmappedBijoyChar) || isLikelyBijoy(token)) {
      hits.push(token);
    }
  }
  return hits;
}

export const UNICODE_FONT_STACK =
  '"Noto Sans Bengali", "Nirmala UI", "Kalpurush", "Vrinda", sans-serif';
