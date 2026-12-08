import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motivation, nextMotivation } from '../motivation.js';

test('les 100 phrases sont distinctes et disponibles dans les deux langues', () => {
  assert.equal(motivation.length, 100);
  for (const language of [0, 1]) {
    assert.ok(motivation.every(phrase => typeof phrase[language] === 'string' && phrase[language].trim()));
    assert.equal(new Set(motivation.map(phrase => phrase[language])).size, 100);
  }
});

test('la sélection aléatoire couvre toutes les phrases sans répéter la précédente', () => {
  assert.equal(nextMotivation(-1, () => 0), 0);
  assert.equal(nextMotivation(-1, () => 0.999999), 99);
  for (let previous = 0; previous < motivation.length; previous++) {
    const choices = new Set(Array.from({length:99}, (_, i) => nextMotivation(previous, () => (i + 0.5) / 99)));
    assert.equal(choices.size, 99);
    assert.ok(!choices.has(previous));
  }
});
