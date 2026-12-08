import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY } from '../core.js';

test('suivi : secondes, poids et graphiques à partir de zéro sans mélanger les anciennes répétitions', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let stored = JSON.stringify({
    sound:false,
    logs:[
      {id:'old',date:'2026-01-01',name:'Ancien',entries:[{exerciseId:'repdb:plank',sets:[{reps:8,weight:null}]}]},
      {id:'new',date:'2026-01-02',name:'Nouveau',entries:[{exerciseId:'repdb:plank',unit:'seconds',sets:[{seconds:30,weight:20},{seconds:15,weight:0}]}]},
      {id:'later',date:'2026-01-04',name:'Plus tard',entries:[{exerciseId:'repdb:plank',sets:[{reps:6,weight:null}]}]}
    ]
  });
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?tracking-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'tracking'});
  assert.match(app.innerHTML, /8 reps/);
  assert.match(app.innerHTML, /30 s × 20 kg/);
  click({action:'chart',id:'repdb:plank',unit:'seconds'});
  let modal = app.innerHTML.split('<section class="modal chart-modal"')[1];
  assert.match(modal, /Secondes totales/);
  assert.match(modal, /2026 : 45/);
  assert.doesNotMatch(modal, /2026 : 8/);
  assert.match(modal, /x="42" y="208"[^>]*>0<\/text>/);
  assert.match(modal, /x="478" y="208"[^>]*>0<\/text>/);
  assert.match(modal, /<title>1 janv\. 2026 : 0<\/title>/);
  click({action:'chart-unit',id:'reps'});
  modal = app.innerHTML.split('<section class="modal chart-modal"')[1];
  assert.match(modal, /Reps totales/);
  assert.match(modal, /2026 : 8/);
  assert.doesNotMatch(modal, /2026 : 45/);
  assert.match(modal, /<title>31 déc\. 2025 : 0<\/title>/);
  assert.match(modal, /<title>2 janv\. 2026 : 0<\/title>/);
  assert.match(modal, /<title>3 janv\. 2026 : 0<\/title>/);
  assert.match(modal, /<circle[^>]*cy="204"[^>]*><title>31 déc\. 2025 : 0<\/title><\/circle>/);
  assert.match(modal, /<circle[^>]*cy="204"[^>]*><title>3 janv\. 2026 : 0<\/title><\/circle>/);
  assert.match(modal, /aucun poids renseigné/);
  assert.doesNotMatch(modal, /<polyline[^>]*stroke="#f2a65a"/);
  const currentDate = new Date().toLocaleDateString('fr-FR', {day:'numeric',month:'short',year:'numeric'});
  assert.ok(modal.includes(`<title>${currentDate} : 0</title>`));

  click({action:'close-chart'});
  click({action:'log-edit-entry',id:'new',entryIndex:'0'});
  assert.match(app.innerHTML, /placeholder="Secondes"/);
  handlers.submit({target:{id:'log-form'}, preventDefault() {}});
  const log = JSON.parse(stored).logs.find(item => item.id === 'new');
  assert.deepEqual(log.entries[0], {exerciseId:'repdb:plank',unit:'seconds',sets:[{seconds:30,weight:20},{seconds:15,weight:0}]});
});

test('suivi : calendrier, sélection et classement des cinq exercices par séance', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const current = new Date();
  const date = (year, month, day) => `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  const currentDay = date(current.getFullYear(), current.getMonth() + 1, 1);
  const previous = new Date(current.getFullYear(), current.getMonth() - 1, 1);
  const previousDay = date(previous.getFullYear(), previous.getMonth() + 1, 2);
  const ids = ['repdb:90-90-hold','repdb:90-90-switch','repdb:ab-wheel-rollout','repdb:air-bike','repdb:archer-pull-ups','repdb:archer-push-ups'];
  const entry = exerciseId => ({exerciseId,sets:[{reps:8,weight:null}]});
  let stored = JSON.stringify({sound:false,logs:[
    {id:'first',date:currentDay,name:'Séance A',entries:[...ids.map(entry),entry(ids[0])]},
    {id:'second',date:currentDay,name:'Séance B',entries:[{exerciseId:ids[0],unit:'seconds',sets:[{seconds:30,weight:null}]}]},
    {id:'previous',date:previousDay,name:'Séance précédente',entries:[entry(ids[1])]}
  ]});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?calendar-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'tracking'});
  const widget = () => app.innerHTML.split('<section class="panel top-exercises">')[1].split('<div class="tracking-views"')[0];
  assert.equal((widget().match(/class="top-exercise"/g) || []).length, 5);
  assert.match(widget(), /Maintien en 90\/90<\/h3><small>2 séances/);
  assert.match(widget(), /Répétitions totales/);
  assert.match(widget(), /Secondes totales/);
  assert.doesNotMatch(widget(), /Archer Push Ups/);
  click({action:'tracking-view',id:'calendar'});
  assert.match(app.innerHTML, new RegExp(`data-id="${currentDay}"[^>]+aria-label="[^"]+ : 2 séances"`));
  assert.doesNotMatch(app.innerHTML, /Séance A/);
  click({action:'calendar-date',id:currentDay});
  assert.match(app.innerHTML, /Séance A/);
  assert.match(app.innerHTML, /Séance B/);
  assert.doesNotMatch(app.innerHTML, /Séance précédente/);
  click({action:'log-delete',id:'second'});
  assert.match(app.innerHTML, new RegExp(`data-id="${currentDay}"[^>]+aria-label="[^"]+ : 1 séance"`));
  assert.doesNotMatch(app.innerHTML, /Séance B/);
  assert.equal(JSON.parse(stored).logs.length, 2);
  click({action:'calendar-month',id:'-1'});
  assert.match(app.innerHTML, new RegExp(`data-id="${previousDay}"[^>]+aria-label="[^"]+ : 1 séance"`));
  click({action:'calendar-date',id:previousDay});
  assert.match(app.innerHTML, /Séance précédente/);
  click({action:'tracking-view',id:'list'});
  assert.match(app.innerHTML, /Séance A/);
  assert.match(app.innerHTML, /Séance précédente/);
});
