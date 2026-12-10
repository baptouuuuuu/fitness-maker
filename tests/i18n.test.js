import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY } from '../core.js';
import { exerciseById, localizeExercise } from '../exercises.js';

test('langue persistante, fiches, filtres, suivi et voix sans changer les données métier', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const storage = new Map([[STORAGE_KEY, JSON.stringify({
    sound:true, draft:{id:null,name:'Mon nom',items:[{exerciseId:'repdb:push-up',sets:1,work:10,rest:0}]},
    logs:[{id:'one',date:'2026-01-02',name:'Ma séance',entries:[{exerciseId:'repdb:push-up',sets:[{reps:8,weight:null}]}]}]
  })]]);
  const spoken = [];
  const errors = [];
  const meta = {setAttribute(name, value) { this[name] = value; }};
  const document = {documentElement:{}, title:'', querySelector:selector => selector === '#app' ? app : selector.startsWith('meta') ? meta : null, addEventListener() {}};
  const synth = {speaking:false,pending:false,speak:utterance => spoken.push(utterance),cancel() {}};
  const globals = {
    document, window:{scrollTo() {}, addEventListener() {}, alert:message => errors.push(message), speechSynthesis:synth, SpeechSynthesisUtterance:true},
    SpeechSynthesisUtterance:class { constructor(text) { this.text = text; } },
    localStorage:{getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,value)},
    confirm:() => true
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis,key,descriptor) : delete globalThis[key]);
  }
  await import('../app.js?i18n-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  assert.equal(document.documentElement.lang, 'fr');
  assert.match(app.innerHTML, /data-action="language"/);
  click({action:'detail',id:'repdb:push-up'});
  assert.match(app.innerHTML, /id="detail-title" lang="fr">Pompe/);
  assert.doesNotMatch(app.innerHTML, /Traduction française indisponible/);
  click({action:'detail',id:'repdb:90-90-hold'});
  assert.doesNotMatch(app.innerHTML, /Traduction française indisponible/);
  assert.match(app.innerHTML, /<ol lang="fr">/);
  click({action:'language'});
  assert.equal(storage.get('fitness-maker-language'), 'en');
  assert.equal(document.documentElement.lang, 'en');
  assert.match(document.title, /Your training/);
  assert.match(app.innerHTML, /aria-label="Close"/);
  assert.doesNotMatch(app.innerHTML, /Traduction française indisponible/);
  click({action:'detail',id:'0001'});
  assert.match(app.innerHTML, /<ol lang="en">/);
  assert.ok(app.innerHTML.includes(localizeExercise(exerciseById('0001'),'en').steps[0].replaceAll("'", '&#39;')));
  click({action:'close-detail'});
  assert.match(app.innerHTML, /Main navigation/);
  assert.match(app.innerHTML, /Available equipment/);
  assert.match(app.innerHTML, /Search in French or English/);
  handlers.input({target:{dataset:{},id:'generator-minutes',value:'2'}});
  handlers.submit({target:{id:'generator'},preventDefault() {}});
  assert.equal(errors.at(-1), 'Choose a whole number of minutes between 5 and 120.');
  assert.doesNotMatch(app.innerHTML, /class="notice"|role="alert"/);
  click({action:'language'});
  assert.equal(errors.at(-1), 'Choose a whole number of minutes between 5 and 120.');
  click({action:'language'});
  assert.doesNotMatch(app.innerHTML, /data-action="dismiss"/);
  click({page:'tracking'});
  assert.match(app.innerHTML, /Jan 2, 2026/);
  assert.match(app.innerHTML, /Ma séance/);
  click({action:'log-new'});
  assert.match(app.innerHTML, /placeholder="Exercise…"/);
  assert.match(app.innerHTML, new RegExp(`<option value="${localizeExercise(exerciseById('repdb:push-up'),'en').name}">`));
  click({action:'log-cancel'});
  click({page:'session'});
  assert.match(app.innerHTML, new RegExp(localizeExercise(exerciseById('repdb:push-up'),'en').name));
  assert.match(app.innerHTML, /Total time[\s\S]*Blocks[\s\S]*Sets/);
  click({page:'runner'});
  click({action:'start'});
  assert.equal(spoken[0].lang, 'en-US');
  assert.match(spoken[0].text, /^First exercise:/);
  assert.match(app.innerHTML, /aria-label="Previous exercise"/);
  assert.match(app.innerHTML, /aria-label="Skip step"/);
  click({action:'language'});
  assert.match(app.innerHTML, /aria-label="Passer l’étape"/);
  click({action:'stop'});
  assert.equal(JSON.parse(storage.get(STORAGE_KEY)).draft.items[0].exerciseId, 'repdb:push-up');
  assert.equal(document.documentElement.lang, 'fr');
  assert.equal(storage.get('fitness-maker-language'), 'fr');
});

test('la langue mémorisée est restaurée au chargement', async t => {
  const handlers = {};
  const app = {innerHTML:'',addEventListener(type, handler) { handlers[type] = handler; }};
  const document = {documentElement:{}, querySelector:selector => selector === '#app' ? app : null, addEventListener() {}};
  const storage = new Map([['fitness-maker-language', 'en']]);
  const globals = {document,window:{addEventListener() {}},localStorage:{getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,value)}};
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis,key,descriptor) : delete globalThis[key]);
  }
  await import('../app.js?i18n-reload');
  assert.equal(document.documentElement.lang,'en');
  assert.match(app.innerHTML,/Main navigation/);
  assert.match(app.innerHTML,/data-action="language"/);
  handlers.click({target:{closest:() => ({dataset:{action:'language'}})}});
  assert.equal(document.documentElement.lang,'fr');
  assert.equal(storage.get('fitness-maker-language'),'fr');
  assert.match(app.innerHTML,/Navigation principale/);
  await import('../app.js?i18n-reload-after-toggle');
  assert.equal(document.documentElement.lang,'fr');
  assert.match(app.innerHTML,/Navigation principale/);
});
