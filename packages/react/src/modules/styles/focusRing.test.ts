// The question box and the search bar draw their focus as a ring of box shadow around the field. Forced colours,
// such as Windows High Contrast, take every box shadow away, so each keeps an outline there to show the focus.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { transformSync } from 'esbuild';

// The stylesheet as esbuild minifies it: no comments and one spacing, so a brace in the text is a brace of a rule.
function minified(file: string): string {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8');
  return transformSync(css, { loader: 'css', minify: true }).code;
}

// The declarations of the rules for the selector inside `@media (forced-colors: active)` blocks.
function underForcedColors(css: string, selector: string): string[] {
  const blocks = css.matchAll(/@media\s*\(forced-colors:\s*active\)\s*\{((?:[^{}]*\{[^{}]*\})*)\}/g);
  return [...blocks].flatMap((block) => [...block[1].matchAll(/([^{}]+)\{([^{}]*)\}/g)])
    .filter((rule) => rule[1].split(',').map((item) => item.trim()).includes(selector))
    .map((rule) => rule[2]);
}

for (const [file, selector] of [['./composer.css', '.aic-field:focus-within'],
  ['./search.css', '.aic-search-bar:focus-within']]) {
  test(`${selector} draws an outline under forced colours`, () => {
    const outline = underForcedColors(minified(file), selector).join(';').match(/(?:^|;)outline:([^;]+)/);
    assert.ok(outline, `${file}: ${selector} draws no outline under forced colours`);
    assert.match(outline[1], /\b(solid|double|dotted|dashed)\b/, `${file}: ${selector} outline is "${outline[1]}"`);
    assert.doesNotMatch(outline[1], /(^|\s)0(px)?(\s|$)/, `${file}: ${selector} outline is "${outline[1]}"`);
  });
}
