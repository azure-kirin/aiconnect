// The dictation bar draws its waveform with a background colour and marks the listening box with an edge colour
// and a pulse of box shadow. Forced colours, such as Windows High Contrast, repaint backgrounds and edges in the
// system's colours and take every box shadow away, so dictation.css keeps both visible there in system colours.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { transformSync } from 'esbuild';

// The stylesheet as esbuild minifies it: no comments, one spacing and unquoted attribute values, so a brace in the
// text is a brace of a rule.
const css = transformSync(readFileSync(new URL('./dictation.css', import.meta.url), 'utf8'),
  { loader: 'css', minify: true }).code;

// Rules inside `@media (forced-colors: active)` blocks, as their selectors and their declarations.
const forcedRules = [...css.matchAll(/@media\s*\(forced-colors:\s*active\)\s*\{((?:[^{}]*\{[^{}]*\})*)\}/g)]
  .flatMap((block) => [...block[1].matchAll(/([^{}]+)\{([^{}]*)\}/g)])
  .map((rule) => ({ selectors: rule[1].split(',').map((item) => item.trim()), declarations: rule[2] }));

function underForcedColors(selector: string, property: string): string | undefined {
  const declarations = forcedRules.filter((rule) => rule.selectors.includes(selector))
    .map((rule) => rule.declarations).join(';');
  return declarations.match(new RegExp(`(?:^|;)${property}:([^;]+)`))?.[1];
}

// The system colours of CSS Color 4 that forced colours keep and that stand apart from the canvas behind the box.
const SYSTEM_COLOUR =
  /^(CanvasText|GrayText|Highlight|LinkText|ActiveText|ButtonText|ButtonBorder|FieldText|SelectedItem)$/;

for (const [selector, what] of [['.aic-wave i', 'waveform bars'],
  ['.aic-dictation[data-status=transcribing] .aic-wave i', 'waveform bars of a transcription']]) {
  test(`the ${what} keep a system colour under forced colours`, () => {
    const background = underForcedColors(selector, 'background(?:-color)?') ?? 'no colour of its own';
    assert.match(background, SYSTEM_COLOUR, `${selector} has ${background} under forced colours`);
  });
}

test('only the waveform bars opt out of forced colours', () => {
  assert.equal(underForcedColors('.aic-wave i', 'forced-color-adjust'), 'none',
    '.aic-wave i keeps its background colour only with forced-color-adjust: none');
  const others = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((rule) => rule[2].includes('forced-color-adjust'))
    .flatMap((rule) => rule[1].split(',')).filter((selector) => selector.trim() !== '.aic-wave i');
  assert.deepEqual(others, [], 'forced-color-adjust is inherited, so it stays off the boxes');
});

for (const selector of ['.aic-field[data-dictating]', '.aic-search-bar[data-dictating]']) {
  test(`${selector} shows by its edge that it listens under forced colours`, () => {
    const edge = underForcedColors(selector, 'border-color') ?? 'the edge it has at rest';
    assert.match(edge, SYSTEM_COLOUR, `${selector} has ${edge} under forced colours`);
  });
}
