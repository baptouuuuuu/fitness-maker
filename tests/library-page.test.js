import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, matchesExercise, automaticReplacement, exportSession, importSession } from '../core.js';
import { exercises, exerciseById } from '../exercises.js';

test('la bibliothèque génère avec ses filtres et conserve les favoris sélectionnés', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let stored = JSON.stringify({sound:false, favorites:['repdb:push-up']});
  const search = {focus() {}, setSelectionRange() {}};
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : search, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?library-generator');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  assert.match(app.innerHTML, /id="generator"/);
  assert.doesNotMatch(app.innerHTML, /class="primary heading-cta" data-page="session"/);
  assert.match(app.innerHTML, /id="generator-minutes"[\s\S]*?<\/label><button class="primary" type="submit">Générer/);
  assert.match(app.innerHTML, /data-action="sound" aria-pressed="false" aria-label="Son désactivé"[^>]*><svg/);
  assert.match(app.innerHTML, /class="footer-motivation">[^<]+<\/div>/);
  assert.equal((app.innerHTML.match(/data-search="library"/g) || []).length, 1);
  assert.doesNotMatch(app.innerHTML, /data-page="generator"/);
  assert.match(app.innerHTML, /class="card-art"><button class="art-button"[\s\S]*?class="card-actions"><button class="add-button"[\s\S]*?class="favorite/);
  handlers.input({target:{dataset:{search:'library'}, value:'pompes', selectionStart:6}});
  handlers.change({target:{dataset:{bodyPart:'library'}, value:'chest', checked:true}});
  click({action:'filter-favorites'});
  handlers.input({target:{dataset:{}, id:'generator-minutes', value:'5'}});
  handlers.submit({target:{id:'generator'}, preventDefault() {}});
  const draft = JSON.parse(stored).draft;
  assert.deepEqual(draft.generationFilters, {search:'pompes', bodyParts:['chest'], equipmentGroups:['mat'], types:['strength'], favoriteIds:['repdb:push-up']});
  assert.ok(draft.items.every(item => item.exerciseId === 'repdb:push-up'));
  assert.ok(draft.items.every(item => matchesExercise(exerciseById(item.exerciseId), draft.generationFilters)));
  assert.deepEqual(importSession(exportSession(draft), exerciseById).generationFilters, draft.generationFilters);
  assert.throws(() => automaticReplacement(exercises, draft.items, 0, draft.generationFilters), /Aucun autre exercice/);
});
