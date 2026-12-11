# Bijoy Page Fixer

[![License: MIT](https://img.shields.io/badge/license-MIT-0c6b4f)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-1c2430)](extension/manifest.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)](tsconfig.json)

Broken Bijoy text looks like this: `Avgvi †mvbvi evsjv`. It is not gibberish. It is Bangla, stored as Latin code points and drawn by a legacy font named SutonnyMJ. Any browser without that font shows the codes instead of the letters.

Bijoy Page Fixer finds that text on a page and rewrites it as Unicode Bangla: **আমার সোনার বাংলা**. The original text is kept, so one click puts the page back.

![A tender notice in broken Bijoy beside the same notice in Unicode Bangla](docs/images/before-after.png)

## Install

**Load unpacked** (works today):

1. `npm install`
2. `npm run build`
3. Open `chrome://extensions`, turn on Developer mode, and choose **Load unpacked**.
4. Select the `dist/` folder.

**Chrome Web Store:** run `npm run pack` and upload `release/bijoy-page-fixer-v1.0.0.zip`.

## What you can do

- **Fix Bijoy on this page** walks the visible text and converts it. Script, style, form fields, code blocks, and anything you are editing are left alone.
- **Restore original** puts every converted node back. The original string is stored on the node, so the undo is exact.
- **Auto-fix this domain** remembers the site in `chrome.storage.sync` and converts it on later visits, including text the page adds later.
- **Convert selected Bijoy to Unicode** is a right-click command. It shows the Bangla in a small overlay and copies it.
- The popup also has a side-by-side converter, so you can paste a fragment without touching the page.

![Popup with the fix button, domain auto-fix, and a Bijoy to Unicode box](docs/images/popup.png)

The toolbar only asks for `activeTab`, `contextMenus`, and `storage`.

## How the converter decides

SutonnyMJ does not store Unicode. `†` before a consonant is e-kar, `©` after a cluster is reph, and one key can be a whole conjunct (`ÿ` and `¶` are both ক্ষ). The engine in `src/core/bijoy.ts` maps those glyphs, then moves ি ে ৈ ো ৌ and reph into the order Unicode expects.

A page full of English must not be rewritten just because `A` can also mean অ. The detector ignores ordinary English, source code, and URLs. It does trust an element whose computed font family is SutonnyMJ, SutonnyOMJ, or Bijoy, because that font is itself the signal.

`findLeftoverBijoy()` lists markers that a conversion did not consume, which is useful when a page uses a rarer Bijoy layout.

## Develop

```bash
npm install
npm test
npm run typecheck
npm run build
npm run pack
```

Tests cover the converter (reph, vowel signs, ja-phala, ra-phala, conjuncts, digits, punctuation, and English false positives) and the DOM walker, including a full restore. `npm run render:visuals` redraws the icons and the pictures above. It needs Chrome.

Noto Sans Bengali is bundled so the popup and the on-page toast can draw Bangla even when the computer has no Bangla font. Those files stay under the [SIL Open Font License](assets/fonts/OFL.txt).

## Author

Md. Jehadur Rahman Emran ([@JehadurRE](https://github.com/JehadurRE)) — [jehadurre.me](https://jehadurre.me)

## License

[MIT](LICENSE) © 2026 Md. Jehadur Rahman Emran
