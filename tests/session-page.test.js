import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, matchesExercise } from '../core.js';
import { exerciseById } from '../exercises.js';

test('remplacement automatique pour les séances manuelles et générées', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const original = {exerciseId:'0001', sets:2, work:35, rest:15};
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Manuelle', items:[original,{exerciseId:null,sets:1,work:20,rest:0}]}});
  const globals = {
    document:{querySelector:() => app, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key,value) { if (key === STORAGE_KEY) stored = value; }}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?automatic-manual');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  assert.equal((app.innerHTML.match(/data-action="replace-auto"/g) || []).length, 1);
  click({action:'replace-auto', index:'0'});
  let draft = JSON.parse(stored).draft;
  assert.notEqual(draft.items[0].exerciseId, original.exerciseId);
  assert.deepEqual([draft.items[0].sets,draft.items[0].work,draft.items[0].rest], [2,35,15]);
  assert.equal(draft.items[1].exerciseId, null);

  const filters = {search:'', bodyParts:['back'], types:['strength'], equipmentGroups:['machines']};
  stored = JSON.stringify({sound:false, draft:{id:null, name:'Générée', items:[original], generationFilters:filters}});
  await import('../app.js?automatic-generated');
  click({page:'session'});
  click({action:'replace-auto', index:'0'});
  draft = JSON.parse(stored).draft;
  assert.ok(matchesExercise(exerciseById(draft.items[0].exerciseId), filters));
});

test('commandes du lecteur : icônes accessibles et passage de série sans alternance', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Séries', items:[
    {exerciseId:'0001',sets:2,work:20,rest:5,sides:true},
    {exerciseId:'repdb:muscle-ups',sets:1,work:30,rest:0}
  ]}});
  const globals = {
    document:{querySelector:() => app, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key,value) { if (key === STORAGE_KEY) stored = value; }},
    setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?runner-icons-and-skip-set');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  assert.doesNotMatch(app.innerHTML, /runner-rest/);
  assert.match(app.innerHTML, /data-action="pause" aria-label="Pause"[^>]*><svg/);
  assert.match(app.innerHTML, /data-action="skip" aria-label="Passer l’étape"[^>]*><svg/);
  assert.match(app.innerHTML, /data-action="skip-exercise" aria-label="Exercice suivant"[^>]*><svg/);
  click({action:'skip'});
  assert.match(app.innerHTML, /Série <strong>1 \/ 2<\/strong> · Effort 1 \/ 2/);
  click({action:'pause'});
  assert.match(app.innerHTML, /data-action="pause" aria-label="Reprendre"[^>]*><svg/);
  click({action:'skip-exercise'});
  assert.match(app.innerHTML, /Muscle-up/);
  assert.match(app.innerHTML, /Série <strong>1 \/ 1/);
});

test('la séance en cours reste indépendante du brouillon', async t => {
  const handlers = {};
  const app = {
    innerHTML:'',
    addEventListener(type, handler) { handlers[type] = handler; }
  };
  const saved = {
    sound:false,
    draft:{id:null, name:'Brouillon', items:[{exerciseId:'repdb:muscle-ups', sets:3, work:30, rest:10}]},
    runner:{items:[{exerciseId:'0001', sets:2, work:20, rest:10}], elapsed:15}
  };
  let stored = JSON.stringify(saved);
  const globals = {
    document:{querySelector:() => app, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true,
    setInterval:() => 1,
    clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  assert.match(app.innerHTML, /00:38<\/strong> temps restant/);
  assert.match(app.innerHTML, /00:53<\/strong> temps total/);
  assert.match(app.innerHTML, /01:53<\/strong> temps total/);
  assert.match(app.innerHTML, /3<\/strong> séries/);

  click({action:'restart-runner'});
  let state = JSON.parse(stored);
  assert.equal(state.runner.items[0].exerciseId, '0001');
  assert.ok(state.runner.elapsed < 1);
  assert.equal(state.draft.items[0].exerciseId, 'repdb:muscle-ups');

  click({action:'leave-runner'});
  click({action:'delete-runner'});
  state = JSON.parse(stored);
  assert.equal(state.runner, null);
  assert.equal(state.draft.items[0].exerciseId, 'repdb:muscle-ups');
  assert.match(app.innerHTML, /Aucune séance en cours/);
});

test('une séance en arrière-plan continue et survit au rechargement', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let interval;
  let stored = JSON.stringify({
    sound:false,
    draft:{id:null, name:'Séance initiale', items:[{exerciseId:'0001', sets:2, work:20, rest:10}]}
  });
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true,
    setInterval:handler => { interval = handler; return 1; },
    clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?background-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  click({action:'start'});
  assert.match(app.innerHTML, /<main class="runner-screen"><section class="runner runner-page"/);
  assert.doesNotMatch(app.innerHTML, /runner-overlay|role="dialog"[^>]*runner-title/);
  click({action:'background-runner'});
  assert.match(app.innerHTML, /En arrière-plan/);
  assert.doesNotMatch(app.innerHTML, /runner-page/);
  now += 15000;
  interval();
  assert.equal(JSON.parse(stored).runner.running, true);

  now += 10000;
  await import('../app.js?background-reload-test');
  click({page:'session'});
  assert.match(app.innerHTML, /00:28<\/strong> temps restant/);
  click({action:'resume'});
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /00:08/);
  click({action:'background-runner'});
  click({page:'library'});
  assert.doesNotMatch(app.innerHTML, /runner-page/);
  assert.equal(JSON.parse(stored).runner.running, true);
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /runner-page/);
  click({action:'background-runner'});
  now += 30000;
  interval();
  assert.match(app.innerHTML, /Terminée/);
  click({action:'resume'});
  assert.match(app.innerHTML, /Bravo, vous l’avez fait/);
});

test('enregistrement sous un nouveau nom et renommage préservent les séances existantes', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const original = {id:'original', name:'Séance A', items:[{exerciseId:'0001', sets:1, work:30, rest:10}]};
  let stored = JSON.stringify({sound:false, sessions:[original], draft:structuredClone(original)});
  let answer;
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    prompt:() => answer,
    confirm:() => true
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?saved-session-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  click({action:'adjust', index:'0', field:'sets', delta:'1'});
  answer = '  Séance B  ';
  click({action:'save'});
  let state = JSON.parse(stored);
  assert.equal(state.sessions.length, 2);
  assert.deepEqual(state.sessions[0], original);
  assert.notEqual(state.sessions[1].id, original.id);
  assert.equal(state.sessions[1].name, 'Séance B');
  assert.equal(state.sessions[1].items[0].sets, 2);

  click({action:'adjust', index:'0', field:'sets', delta:'1'});
  answer = 'Séance A';
  click({action:'save'});
  assert.match(app.innerHTML, /porte déjà ce nom/);
  assert.equal(JSON.parse(stored).sessions[1].items[0].sets, 2);
  answer = 'Séance B';
  click({action:'save'});
  state = JSON.parse(stored);
  assert.equal(state.sessions.length, 2);
  assert.equal(state.sessions[1].items[0].sets, 3);

  click({page:'saved'});
  assert.match(app.innerHTML, /data-action="rename"/);
  const copyId = state.sessions[1].id;
  answer = 'Séance A';
  click({action:'rename', id:copyId});
  assert.match(app.innerHTML, /porte déjà ce nom/);
  answer = '   ';
  click({action:'rename', id:copyId});
  assert.match(app.innerHTML, /entre 1 et 80/);
  answer = null;
  click({action:'rename', id:copyId});
  assert.equal(JSON.parse(stored).sessions[1].name, 'Séance B');
  answer = 'Séance C';
  click({action:'rename', id:copyId});
  state = JSON.parse(stored);
  assert.equal(state.sessions[1].name, 'Séance C');
  assert.equal(state.draft.name, 'Séance C');
  assert.deepEqual(state.sessions[0], original);
  assert.match(app.innerHTML, /<h2>Séance C<\/h2>/);

  await import('../app.js?saved-session-reload-test');
  click({page:'saved'});
  assert.match(app.innerHTML, /<h2>Séance A<\/h2>/);
  assert.match(app.innerHTML, /<h2>Séance C<\/h2>/);
  click({action:'load', id:copyId});
  answer = 'Séance C';
  click({action:'save'});
  assert.equal(JSON.parse(stored).sessions.length, 2);
});

test('alternance enregistrée, reprise et redémarrage indépendants du brouillon', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Circuit', items:[
    {exerciseId:'0001', sets:2, work:20, rest:5},
    {exerciseId:'repdb:muscle-ups', sets:1, work:30, rest:10}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    prompt:() => 'Circuit', confirm:() => true, setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?alternate-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  assert.match(app.innerHTML, /01:23<\/strong> temps total/);
  click({action:'toggle-alternate'});
  assert.match(app.innerHTML, /aria-pressed="true">↻ &nbsp; Alterner les exercices : activé/);
  assert.match(app.innerHTML, /01:28<\/strong> temps total/);
  click({action:'save'});
  assert.equal(JSON.parse(stored).sessions[0].alternate, true);
  click({action:'start'});
  assert.equal(JSON.parse(stored).runner.alternate, true);
  click({action:'skip-exercise'});
  assert.match(app.innerHTML, /Muscle-up/);
  assert.match(app.innerHTML, /Série <strong>1 \/ 1/);
  click({action:'leave-runner'});
  click({action:'toggle-alternate'});
  await import('../app.js?alternate-reload-test');
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /Muscle-up/);
  click({action:'skip-exercise'});
  assert.match(app.innerHTML, /Série <strong>2 \/ 2/);
  click({action:'restart-runner'});
  assert.equal(JSON.parse(stored).runner.alternate, true);
  click({action:'skip-exercise'});
  assert.match(app.innerHTML, /Série <strong>1 \/ 1/);
  click({action:'stop'});
  click({page:'saved'});
  assert.match(app.innerHTML, /01:28/);
  click({action:'load', id:JSON.parse(stored).sessions[0].id});
  assert.match(app.innerHTML, /aria-pressed="true">↻ &nbsp; Alterner/);
});

test('les temps ajustés pendant la séance ne changent que les prochaines étapes et sont conservés', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Séance active', items:[
    {exerciseId:'0001', sets:2, work:20, rest:10},
    {exerciseId:'repdb:muscle-ups', sets:1, work:30, rest:0}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?runner-adjust-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  click({action:'start'});
  assert.match(app.innerHTML, /Réglages de ce bloc/);
  now += 5000;
  click({action:'adjust-runner', index:'0', field:'rest', delta:'10'});
  click({action:'adjust-runner', index:'0', field:'work', delta:'10'});
  let runner = JSON.parse(stored).runner;
  assert.equal(runner.items[0].work, 30);
  assert.equal(runner.items[0].rest, 20);
  assert.equal(runner.items[1].work, 30);
  assert.deepEqual(runner.timeline.map(phase => [phase.type,phase.itemIndex,phase.duration]), [
    ['prepare',0,3],['work',0,20],['rest',0,20],['work',0,30],['rest',0,20],['work',1,30]
  ]);
  assert.equal(runner.elapsed, 5);

  await import('../app.js?runner-adjust-reload-test');
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /00:18/);
  runner = JSON.parse(stored).runner;
  assert.equal(runner.items[0].work, 30);
  assert.equal(runner.timeline[1].duration, 20);
  click({action:'skip'});
  click({action:'adjust-runner', index:'0', field:'rest', delta:'-10'});
  click({action:'adjust-runner', index:'0', field:'rest', delta:'-10'});
  runner = JSON.parse(stored).runner;
  assert.equal(runner.items[0].rest, 0);
  assert.deepEqual(runner.timeline.map(phase => [phase.type,phase.duration]), [
    ['prepare',3],['work',20],['rest',20],['work',30],['work',30]
  ]);
  await import('../app.js?runner-adjust-zero-rest-reload-test');
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /00:20/);
});

test('pause : prochain exercice en grand et exercice terminé en petit', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let interval;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Pauses', items:[
    {exerciseId:'repdb:muscle-ups', sets:2, work:20, rest:10},
    {exerciseId:'0001', sets:1, work:30, rest:0},
    {exerciseId:null, sets:1, work:30, rest:0}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:handler => { interval = handler; return 1; }, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?rest-next-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  assert.match(app.innerHTML, /class="exercise-name-link" data-action="detail"/);
  assert.doesNotMatch(app.innerHTML, /class="level"/);
  assert.doesNotMatch(app.innerHTML, /Voir l’exercice|Conçu pour Romane/);
  assert.match(app.innerHTML, /class="exercise-images card-images alternating-images"/);
  click({action:'detail', id:'repdb:muscle-ups'});
  assert.match(app.innerHTML, /class="exercise-images detail-images alternating-images"/);
  click({action:'close-detail'});
  click({page:'session'});
  assert.match(app.innerHTML, /class="exercise-images item-image alternating-images"/);
  click({action:'start'});
  now += 3000; interval();
  assert.match(app.innerHTML, /class="exercise-images runner-image alternating-images"/);
  assert.match(app.innerHTML, /EXERCICE TERMINÉ[\s\S]*Aucun pour le moment[\s\S]*timer-ring[\s\S]*Blocs suivants/);
  assert.match(app.innerHTML, /class="upcoming-list" role="region" aria-label="Blocs suivants" tabindex="0"/);
  assert.match(app.innerHTML, /<button type="button" class="upcoming-item" data-action="detail" data-id="0001" aria-label="Voir 3\/4 sit-up"><div class="exercise-images upcoming-image/);
  assert.match(app.innerHTML, /<div class="upcoming-item upcoming-timer">Chrono libre<\/div>/);
  click({action:'detail', id:'0001'});
  assert.match(app.innerHTML, /<h2 id="detail-title" lang="en">3\/4 sit-up<\/h2>/);
  assert.match(app.innerHTML, /Le chronomètre continue pendant la consultation/);
  click({action:'close-detail'});
  assert.match(app.innerHTML, /class="upcoming-item" data-action="detail" data-id="0001"/);
  now += 20000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /class="runner runner-page runner-rest"/);
  const modal = app.innerHTML.slice(app.innerHTML.indexOf('runner-page'));
  assert.match(modal, /runner-previous[\s\S]*timer-ring[\s\S]*runner-next/);
  assert.match(modal, /PAUSE · EXERCICE SUIVANT[\s\S]*runner-image[\s\S]*class="exercise-name-link runner-exercise-link" data-action="detail"/);
  assert.doesNotMatch(modal, /runner-next-detail|Voir l’exercice/);
  assert.match(modal, /runner-previous-image[\s\S]*EXERCICE TERMINÉ[\s\S]*Muscle-up[\s\S]*Série 1 \/ 2/);
  assert.match(modal, /runner-previous[\s\S]*runner-timing[\s\S]*Réglages du bloc terminé[\s\S]*data-index="0"[\s\S]*<\/section><\/section><div class="timer-ring/);
  assert.doesNotMatch(modal, /Les réglages changent uniquement|Mettre en arrière-plan|<h3>Adapter/);
  assert.match(modal, /Blocs suivants/);
  now += 7500; interval();
  now += 3000; interval();
  now += 20000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /PAUSE · EXERCICE SUIVANT/);
  assert.match(app.innerHTML, /3\/4 sit-up/);
  const secondModal = app.innerHTML.slice(app.innerHTML.indexOf('runner-page'));
  assert.match(secondModal, /EXERCICE TERMINÉ[\s\S]*Muscle-up[\s\S]*PAUSE · EXERCICE SUIVANT[\s\S]*3\/4 sit-up/);
});

test('pendant le repos les réglages des deux blocs modifient seulement leurs prochaines étapes', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Circuit', alternate:true, items:[
    {exerciseId:'repdb:isometric-split-squat', sets:2, work:20, rest:10},
    {exerciseId:'0001', sets:2, work:30, rest:10}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?rest-both-controls');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  now += 25000;
  click({action:'adjust-runner', index:'0', field:'work', delta:'10'});
  click({action:'adjust-runner', index:'0', field:'rest', delta:'10'});
  click({action:'toggle-runner-split', index:'0'});
  click({action:'adjust-runner', index:'1', field:'work', delta:'10'});
  click({action:'adjust-runner', index:'1', field:'rest', delta:'10'});
  const runner = JSON.parse(stored).runner;
  assert.equal(runner.elapsed, 25);
  assert.deepEqual(runner.timeline.map(p => [p.type,p.itemIndex,p.side,p.duration]), [
    ['prepare',0,undefined,3],['work',0,undefined,20],['rest',0,undefined,10],
    ['work',1,undefined,40],['rest',1,undefined,20],
    ['work',0,'right',30],['work',0,'left',30],['rest',0,undefined,20],['work',1,undefined,40]
  ]);
  assert.equal(runner.items[0].sides, true);
  assert.match(app.innerHTML, /Réglages du prochain bloc[\s\S]*data-index="1"/);
  assert.match(app.innerHTML, /Réglages du bloc terminé[\s\S]*data-index="0"/);
  await import('../app.js?rest-both-controls-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /Temps de repos/);
  assert.equal(JSON.parse(stored).runner.timeline[2].duration, 10);
  click({action:'skip'});
  assert.match(app.innerHTML, /3\/4 sit-up/);
  assert.match(app.innerHTML, /00:40/);
});

test('pendant un effort les réglages du bloc précédent restent accessibles et modifient ses séries futures', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Circuit', alternate:true, items:[
    {exerciseId:'repdb:muscle-ups', sets:2, work:20, rest:10},
    {exerciseId:'0001', sets:2, work:30, rest:10}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?work-previous-controls');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  assert.doesNotMatch(app.innerHTML, /Réglages du bloc terminé/);
  click({action:'skip'});
  click({action:'skip'});
  click({action:'skip'});
  assert.match(app.innerHTML, /Réglages du bloc terminé : Muscle-up[\s\S]*data-index="0"/);
  assert.doesNotMatch(app.innerHTML, /runner-timing-locked| inert/);
  now += 5000;
  click({action:'adjust-runner', index:'0', field:'work', delta:'10'});
  click({action:'adjust-runner', index:'0', field:'rest', delta:'10'});
  click({action:'toggle-runner-split', index:'0'});
  let runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.map(p => [p.type,p.itemIndex,p.side,p.duration]), [
    ['prepare',0,undefined,3],['work',0,undefined,20],['rest',0,undefined,10],
    ['work',1,undefined,30],['rest',1,undefined,10],
    ['work',0,'right',30],['work',0,'left',30],['rest',0,undefined,20],['work',1,undefined,30]
  ]);
  assert.equal(runner.elapsed, 38);
  await import('../app.js?work-previous-controls-reload');
  click({action:'resume'});
  runner = JSON.parse(stored).runner;
  assert.equal(runner.items[0].work, 30);
  assert.match(app.innerHTML, /00:25/);
  assert.match(app.innerHTML, /Réglages du bloc terminé : Muscle-up/);
});

test('décompte vocal avant le repos et la reprise sans remplacer le chrono', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const display = {textContent:''};
  const spoken = [];
  const synth = {speaking:false, pending:false, speak:utterance => spoken.push(utterance.text), cancel() {}};
  class Utterance { constructor(text) { this.text = text; } }
  let now = 100000;
  let interval;
  let stored = JSON.stringify({sound:true, draft:{id:null, name:'Décompte', items:[
    {exerciseId:'repdb:isometric-split-squat', sets:1, work:10, rest:5},
    {exerciseId:'0001', sets:1, work:5, rest:0}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : selector === '#timer-display' ? display : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}, speechSynthesis:synth, SpeechSynthesisUtterance:Utterance},
    SpeechSynthesisUtterance:Utterance,
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key, value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:handler => { interval = handler; return 1; }, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?countdown-ticks');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  for (const [advance, expected] of [[200,'3'],[1000,'2'],[1000,'1']]) {
    now += advance; interval();
    assert.equal(display.textContent, `00:0${expected}`);
    assert.equal(spoken.at(-1), expected);
    interval();
    assert.equal(spoken.filter(text => text === expected).length, 1);
  }
  now += 800; interval();
  for (const digit of ['3','2','1']) {
    now += digit === '3' ? 7000 : 1000;
    interval();
    assert.equal(spoken.at(-1), digit);
    assert.equal(display.textContent, `00:0${digit}`);
  }
  now += 1000; interval();
  now += 2000; interval();
  assert.equal(spoken.at(-1), '3');
  assert.equal(display.textContent, '00:03');
  await import('../app.js?countdown-ticks-reload');
  click({action:'resume'});
  now += 1000; interval();
  assert.equal(spoken.at(-1), '2');
  assert.equal(display.textContent, '00:02');
  now += 1000; interval();
  assert.equal(spoken.at(-1), '1');
  assert.equal(display.textContent, '00:01');
  now += 1000; interval();
  assert.doesNotMatch(app.innerHTML, /class="timer-ring[^"]*counting/);
  now += 2000; interval();
  assert.equal(spoken.at(-1), '3');
});

test('Deux côtés : même chrono, décomptes et reprise', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  const display = {textContent:''};
  const spoken = [];
  const synth = {speaking:false, pending:false, speak:utterance => spoken.push(utterance.text), cancel() {}};
  class Utterance { constructor(text) { this.text = text; } }
  let now = 100000, interval;
  let stored = JSON.stringify({sound:true, draft:{id:null,name:'Split',items:[
    {exerciseId:null,sets:2,work:20,rest:5}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : selector === '#timer-display' ? display : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}, speechSynthesis:synth, SpeechSynthesisUtterance:Utterance},
    SpeechSynthesisUtterance:Utterance,
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key,value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:handler => { interval = handler; return 1; }, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?split-timers');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  click({action:'toggle-split',index:'0'});
  assert.match(app.innerHTML, /aria-label="Désactiver les deux côtés : Chrono libre"[^>]*>x2/);
  assert.doesNotMatch(app.innerHTML, /data-field="workLeft"/);
  assert.equal(JSON.parse(stored).draft.items[0].work, 20);
  click({action:'start'});
  now += 3000; interval();
  assert.match(app.innerHTML, /Effort 1 \/ 2/);
  for (const [ms, digit] of [[17000,'3'],[1000,'2'],[1000,'1']]) {
    now += ms; interval();
    assert.equal(spoken.at(-1), digit);
  }
  now += 1000; interval();
  assert.match(app.innerHTML, /Effort 2 \/ 2/);
  assert.match(app.innerHTML, /00:20/);
  assert.equal(spoken.at(-1), 'Changement de côté !');
  click({action:'pause'});
  now += 10000;
  await import('../app.js?split-timers-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /Effort 2 \/ 2/);
  for (const [ms, digit] of [[17000,'3'],[1000,'2'],[1000,'1']]) {
    now += ms; interval();
    assert.equal(spoken.at(-1), digit);
  }
  now += 1000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  assert.deepEqual(JSON.parse(stored).runner.timeline.map(p => [p.type,p.duration]), [
    ['prepare',3],['work',20],['work',20],['rest',5],['work',20],['work',20]
  ]);
});

test('Split pendant un effort : préserver le chrono actif et mettre à jour la suite', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false,draft:{id:null,name:'Circuit',items:[
    {exerciseId:null,sets:3,work:20,rest:5}
  ]}});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key,value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const originalNow = Date.now;
  Date.now = () => now;
  t.after(() => { Date.now = originalNow; });
  await import('../app.js?split-active');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  now += 8000;
  click({action:'toggle-runner-split',index:'0'});
  let runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.map(p => [p.type,p.duration]), [['prepare',3],['work',20],['rest',5],['work',20],['work',20],['rest',5],['work',20],['work',20]]);
  assert.equal(runner.elapsed, 8);
  click({action:'skip'});
  click({action:'skip'});
  click({action:'adjust-runner',index:'0',field:'work',delta:'10'});
  runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.slice(3).map(p => p.duration), [20,20,5,30,30]);
  click({action:'toggle-runner-split',index:'0'});
  runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.slice(3).map(p => p.duration), [20,5,30]);
  assert.equal(JSON.parse(stored).draft.items[0].work, 20);
});

test('migration de séance active : conservation du temps et des étapes modifiées', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let stored = JSON.stringify({sound:false, draft:{id:null,name:'Ancien',items:[
    {exerciseId:'0001',sets:2,work:20,workLeft:30,sides:true,rest:10}
  ]}, runner:{
    name:'Ancien', items:[{exerciseId:'0001',sets:2,work:25,workLeft:35,sides:true,rest:10}],
    timeline:[
      {type:'prepare',exerciseId:'0001',itemIndex:0,duration:3,set:1,sets:2,side:'right'},
      {type:'work',exerciseId:'0001',itemIndex:0,duration:20,set:1,sets:2,side:'right'},
      {type:'work',exerciseId:'0001',itemIndex:0,duration:30,set:1,sets:2,side:'left'},
      {type:'rest',exerciseId:'0001',itemIndex:0,duration:10,set:1,sets:2},
      {type:'work',exerciseId:'0001',itemIndex:0,duration:25,set:2,sets:2,side:'right'},
      {type:'work',exerciseId:'0001',itemIndex:0,duration:35,set:2,sets:2,side:'left'}
    ], elapsed:28
  }});
  const globals = {
    document:{querySelector:selector => selector === '#app' ? app : null, addEventListener() {}},
    window:{scrollTo() {}, addEventListener() {}},
    localStorage:{getItem:key => key === STORAGE_KEY ? stored : null, setItem(key,value) { if (key === STORAGE_KEY) stored = value; }},
    confirm:() => true, setInterval:() => 1, clearInterval:() => {}
  };
  for (const [key,value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  await import('../app.js?halfway-legacy-runner');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'resume'});
  assert.match(app.innerHTML, /id="timer-display" role="timer">00:25/);
  const runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.map(p => [p.type,p.duration]), [['prepare',3],['work',20],['work',30],['rest',10],['work',25],['work',35]]);
  assert.deepEqual(runner.items[0], {exerciseId:'0001',sets:2,work:25,rest:10,sides:true});
  assert.equal(JSON.parse(stored).draft.items[0].work, 20);
});
