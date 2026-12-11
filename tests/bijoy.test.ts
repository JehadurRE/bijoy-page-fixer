import { describe, expect, it } from "vitest";
import {
  bijoyToUnicode,
  findLeftoverBijoy,
  isLikelyBijoy,
  unicodeToBijoy,
} from "../src/core/bijoy.js";

const pairs: Array<[string, string]> = [
  ["Avgvi †mvbvi evsjv", "আমার সোনার বাংলা"],
  ["evsjv", "বাংলা"],
  ["Avwg", "আমি"],
  ["†Kv", "কো"],
  ["†K\u0160", "কৌ"],
  ["wK", "কি"],
  ["\u02C6K", "কৈ"],
  ["Kg©", "কর্ম"],
  ["Kg©KZ©vi", "কর্মকর্তার"],
  ["(†iKW©)", "(রেকর্ড)"],
  ["wK©", "র্কি"],
  ["K¨", "ক্য"],
  ["Kª", "ক্র"],
  ["cª", "প্র"],
  ["\u00B6", "ক্ষ"],
  ["\u00FF", "ক্ষ"],
  ["wkÿv", "শিক্ষা"],
  ["ÿgZv", "ক্ষমতা"],
  ["we¯ÍvwiZ", "বিস্তারিত"],
  ["msµvšÍ", "সংক্রান্ত"],
  ["msµvšÍ Z_¨mg~nt", "সংক্রান্ত তথ্যসমূহঃ"],
  ["†gvt b~iæj", "মোঃ নূরুল"],
  ["iæcv", "রুপা"],
  ["bRiæj", "নজরুল"],
  ["wek¦we`¨vjq", "বিশ্ববিদ্যাল\u09DF"],
  ["cÖavbgš¿x", "প্রধানমন্ত্রী"],
  ["K…wlweÁvb", "কৃষিবিজ্ঞান"],
  ["e¨w³MZ", "ব্যক্তিগত"],
  ["PvKzix", "চাকুরী"],
  ["Z_¨vw`", "তথ্যাদি"],
  ["Pvu`", "চাঁদ"],
  ["`ytL", "দুঃখ"],
  ["1t30", "১:৩০"],
  ["2026", "২০২৬"],
  ["Mø", "গ্ল"],
  ["cø", "প্ল"],
  ["eø", "ব্ল"],
  ["kø", "শ্ল"],
  ["†øn", "স্নেহ"],
  ["K&Z", "ক্ত"],
  ["Ky&Z", "ক্তু"],
  [
    "Dfq cv‡k av‡bi kx‡l †ewóZ cvwb‡Z fvmgvb RvZxq dzj kvcjv|",
    "উভ\u09DF পাশে ধানের শীষে বেষ্টিত পানিতে ভাসমান জাতী\u09DF ফুল শাপলা।",
  ],
  [
    "Kg©KZ©vi e¨w³MZ I PvKzix msµvšÍ Z_¨vw`",
    "কর্মকর্তার ব্যক্তিগত ও চাকুরী সংক্রান্ত তথ্যাদি",
  ],
  ["", ""],
];

describe("bijoyToUnicode", () => {
  it.each(pairs)("converts %j", (input, expected) => {
    expect(bijoyToUnicode(input)).toBe(expected);
  });

  it("maps a mis-decoded Windows-1252 dagger the same way as †", () => {
    expect(bijoyToUnicode("\u0086Kv")).toBe("কো");
  });

  it("keeps a fully converted string free of leftover Bijoy markers", () => {
    for (const [input] of pairs) {
      expect(findLeftoverBijoy(bijoyToUnicode(input))).toEqual([]);
    }
  });
});

describe("unicodeToBijoy", () => {
  it("round-trips the national anthem line to the familiar Bijoy spelling", () => {
    expect(unicodeToBijoy("আমার সোনার বাংলা")).toBe("Avgvi †mvbvi evsjv");
    expect(bijoyToUnicode(unicodeToBijoy("আমার সোনার বাংলা"))).toBe("আমার সোনার বাংলা");
  });

  it("round-trips words, conjuncts, reph, phalas, and digits", () => {
    const words = [
      "আমার",
      "সোনার",
      "বাংলা",
      "আমি",
      "কো",
      "কৌ",
      "কি",
      "কৈ",
      "কর্ম",
      "কর্মকর্তার",
      "রেকর্ড",
      "ক্য",
      "ক্র",
      "প্র",
      "ক্ষ",
      "শিক্ষা",
      "বিস্তারিত",
      "সংক্রান্ত",
      "নজরুল",
      "নূরুল",
      "চাঁদ",
      "দুঃখ",
      "গ্ল",
      "স্নেহ",
      "ক্ত",
      "ক্তু",
      "প্রধানমন্ত্রী",
      "বাংলাদেশ",
      "০১২৩৪৫৬৭৮৯",
    ];
    for (const word of words) {
      expect(bijoyToUnicode(unicodeToBijoy(word))).toBe(word);
    }
  });
});

describe("findLeftoverBijoy", () => {
  it("reports raw Bijoy markers and stays quiet on Unicode Bangla", () => {
    expect(findLeftoverBijoy("আমার সোনার বাংলা")).toEqual([]);
    expect(findLeftoverBijoy("Avgvi †mvbvi")).toContain("†mvbvi");
    expect(findLeftoverBijoy("ÿ")).toContain("ÿ");
  });
});

describe("isLikelyBijoy", () => {
  it("catches SutonnyMJ prose, including ASCII-only lines", () => {
    expect(isLikelyBijoy("Avgvi †mvbvi evsjv")).toBe(true);
    expect(isLikelyBijoy("evsjv")).toBe(true);
    expect(isLikelyBijoy("Avwg")).toBe(true);
    expect(isLikelyBijoy("Kg©")).toBe(true);
    expect(isLikelyBijoy("Dfq cv‡k av‡bi kx‡l †ewóZ")).toBe(true);
    expect(isLikelyBijoy("we¯ÍvwiZ")).toBe(true);
    expect(isLikelyBijoy("bRiæj")).toBe(true);
  });

  it("does not fire on English, code, URLs, or text that is already Bangla", () => {
    expect(isLikelyBijoy("The quick brown fox jumps over the lazy dog.")).toBe(false);
    expect(isLikelyBijoy("Hello, world!")).toBe(false);
    expect(isLikelyBijoy("Avocado is a fruit and everyone loves it.")).toBe(false);
    expect(isLikelyBijoy("function convert(text) { return text.trim(); }")).toBe(false);
    expect(isLikelyBijoy("const total = price * qty;")).toBe(false);
    expect(isLikelyBijoy("https://example.com/path?q=avgvi&lang=bn")).toBe(false);
    expect(isLikelyBijoy("user@example.com")).toBe(false);
    expect(isLikelyBijoy("Copyright © 2024 Bangladesh National Portal")).toBe(false);
    expect(isLikelyBijoy("E = mc²")).toBe(false);
    expect(isLikelyBijoy("café au lait")).toBe(false);
    expect(isLikelyBijoy("1234567890")).toBe(false);
    expect(isLikelyBijoy('{"name":"test","ok":true}')).toBe(false);
    expect(isLikelyBijoy("আমার সোনার বাংলা")).toBe(false);
    expect(isLikelyBijoy("")).toBe(false);
    expect(isLikelyBijoy("   ")).toBe(false);
  });

  it("trusts a SutonnyMJ / SutonnyOMJ / Bijoy font family", () => {
    expect(isLikelyBijoy("evsjv", "SutonnyMJ")).toBe(true);
    expect(isLikelyBijoy("ab", '"SutonnyOMJ", serif')).toBe(true);
    expect(isLikelyBijoy("hello", "Bijoy")).toBe(true);
    expect(isLikelyBijoy("12", "SutonnyMJ")).toBe(true);
    expect(isLikelyBijoy("hello", "Times New Roman")).toBe(false);
    expect(isLikelyBijoy("আমার", "SutonnyMJ")).toBe(false);
    expect(isLikelyBijoy("...", "SutonnyMJ")).toBe(false);
  });

  it("reads font-family from an element when one is passed", () => {
    const element = {
      nodeType: 1,
      getAttribute(name: string) {
        return name === "style" ? "font-family: SutonnyMJ" : null;
      },
      parentElement: null,
      ownerDocument: { defaultView: { getComputedStyle: () => ({ fontFamily: "SutonnyMJ" }) } },
    } as unknown as Element;
    expect(isLikelyBijoy("evsjv", element)).toBe(true);
  });
});
