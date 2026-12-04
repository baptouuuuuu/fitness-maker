import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY } from '../core.js';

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
  click({action:'background-runner'});
  assert.match(app.innerHTML, /En arrière-plan/);
  assert.doesNotMatch(app.innerHTML, /runner-overlay/);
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
  assert.match(app.innerHTML, /Muscle Ups/);
  assert.match(app.innerHTML, /Série <strong>1 \/ 1/);
  click({action:'leave-runner'});
  click({action:'toggle-alternate'});
  await import('../app.js?alternate-reload-test');
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /Muscle Ups/);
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
  assert.match(app.innerHTML, /Adapter ce bloc/);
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

test('préparation, côtés droite puis gauche et annonce du prochain exercice', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let interval;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Côtés', items:[
    {exerciseId:'repdb:plank', sets:1, work:20, workLeft:25, sides:true, rest:10},
    {exerciseId:'0001', sets:1, work:30, rest:0}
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
  await import('../app.js?sides-test');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({page:'session'});
  assert.match(app.innerHTML, /EFFORT DROITE \(SEC\)/);
  assert.match(app.innerHTML, /EFFORT GAUCHE \(SEC\)/);
  assert.match(app.innerHTML, /effort-with-sides[\s\S]*EFFORT DROITE \(SEC\)[\s\S]*data-action="toggle-sides" data-index="0" aria-pressed="true"[^>]*>Droite<br>gauche<\/button>/);
  click({action:'start'});
  assert.match(app.innerHTML, /Préparez-vous/);
  assert.match(app.innerHTML, /PREMIER EXERCICE/);
  assert.match(app.innerHTML, /effort-with-sides[\s\S]*data-action="toggle-runner-sides" data-index="0" aria-pressed="true"/);
  assert.match(app.innerHTML, /timer-ring rest"><span id="timer-display" role="timer">00:03<\/span>/);
  now += 3000; interval();
  assert.match(app.innerHTML, /<strong class="runner-side">côté droit/);
  now += 20000; interval();
  assert.match(app.innerHTML, /<strong class="runner-side">côté gauche/);
  click({action:'adjust-runner', index:'0', field:'workLeft', delta:'10'});
  assert.deepEqual(JSON.parse(stored).runner.timeline.map(phase => [phase.type,phase.side,phase.duration]), [
    ['prepare','right',3],['work','right',20],['work','left',25],['rest',undefined,10],['work',undefined,30]
  ]);
  now += 25000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /À SUIVRE/);
  assert.match(app.innerHTML, /3\/4 sit-up/);
  assert.match(app.innerHTML, /<span id="timer-display" role="timer">00:10<\/span>/);
  assert.doesNotMatch(app.innerHTML, /Blocs suivants/);
  now += 8000; interval();
  click({action:'toggle-sides', index:'0'});
  assert.match(app.innerHTML, /<span id="timer-display" role="timer">00:02<\/span>/);
  assert.equal(JSON.parse(stored).draft.items[0].sides, undefined);
  assert.match(app.innerHTML, /data-action="toggle-sides" data-index="0" aria-pressed="false"[^>]*>Droite<br>gauche<\/button>/);
  assert.equal(JSON.parse(stored).runner.items[0].sides, true);
  await import('../app.js?sides-reload-test');
  click({page:'session'});
  click({action:'resume'});
  assert.match(app.innerHTML, /À SUIVRE/);
});

test('pause : prochain exercice en grand et exercice terminé en petit', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let interval;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Pauses', items:[
    {exerciseId:'repdb:muscle-ups', sets:2, work:20, rest:10},
    {exerciseId:'0001', sets:1, work:30, rest:0}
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
  click({page:'session'});
  click({action:'start'});
  now += 23000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  const modal = app.innerHTML.slice(app.innerHTML.indexOf('runner-overlay'));
  assert.match(modal, /À SUIVRE[\s\S]*runner-image[\s\S]*Muscle Ups[\s\S]*Série 2 \/ 2/);
  assert.match(modal, /runner-previous-image[\s\S]*EXERCICE TERMINÉ[\s\S]*Muscle Ups[\s\S]*Série 1 \/ 2/);
  assert.doesNotMatch(modal, /Blocs suivants/);
  now += 7500; interval();
  now += 3000; interval();
  now += 20000; interval();
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /À SUIVRE/);
  assert.match(app.innerHTML, /3\/4 sit-up/);
  const secondModal = app.innerHTML.slice(app.innerHTML.indexOf('runner-overlay'));
  assert.match(secondModal, /EXERCICE TERMINÉ[\s\S]*Muscle Ups[\s\S]*À SUIVRE[\s\S]*3\/4 sit-up/);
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
  click({action:'toggle-runner-sides', index:'0'});
  click({action:'adjust-runner', index:'1', field:'work', delta:'10'});
  click({action:'adjust-runner', index:'1', field:'rest', delta:'10'});
  const runner = JSON.parse(stored).runner;
  assert.equal(runner.elapsed, 25);
  assert.deepEqual(runner.timeline.map(p => [p.type,p.itemIndex,p.side,p.duration]), [
    ['prepare',0,undefined,3],['work',0,undefined,20],['rest',0,undefined,10],
    ['work',1,undefined,40],['rest',1,undefined,20],
    ['work',0,'right',30],['work',0,'left',30],['rest',0,undefined,20],['work',1,undefined,40]
  ]);
  assert.match(app.innerHTML, /Adapter le prochain bloc[\s\S]*data-index="1"/);
  assert.match(app.innerHTML, /Adapter le bloc terminé[\s\S]*data-index="0"/);
  await import('../app.js?rest-both-controls-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /Temps de repos/);
  assert.equal(JSON.parse(stored).runner.timeline[2].duration, 10);
  click({action:'skip'});
  assert.match(app.innerHTML, /3\/4 sit-up/);
  assert.match(app.innerHTML, /00:40/);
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
    {exerciseId:'repdb:isometric-split-squat', sets:1, work:5, workLeft:5, sides:true, rest:5},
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
  now += 2000; interval();
  now += 1000; interval();
  now += 1000; interval();
  assert.deepEqual(spoken.filter(text => /^[123]$/.test(text)), ['3','2','1']);
  now += 1000; interval();
  assert.equal(spoken.at(-1), 'Côté gauche');
  for (const digit of ['3','2','1']) {
    now += digit === '3' ? 2000 : 1000;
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
  assert.notEqual(spoken.at(-1), '3');
});

test('droite et gauche modifiables pendant une séance existante et conservés au rechargement', async t => {
  const handlers = {};
  const app = {innerHTML:'', addEventListener(type, handler) { handlers[type] = handler; }};
  let now = 100000;
  let stored = JSON.stringify({sound:false, draft:{id:null, name:'Ancienne séance', items:[
    {exerciseId:'repdb:isometric-split-squat', sets:2, work:20, rest:10},
    {exerciseId:'0001', sets:1, work:15, rest:0}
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
  await import('../app.js?toggle-runner-sides');
  const click = dataset => handlers.click({target:{closest:() => ({dataset})}});
  click({action:'start'});
  now += 8000;
  click({action:'toggle-runner-sides', index:'0'});
  click({action:'adjust-runner', index:'0', field:'workLeft', delta:'10'});
  let runner = JSON.parse(stored).runner;
  assert.equal(runner.elapsed, 8);
  assert.deepEqual(runner.timeline.map(p => [p.type,p.side,p.duration]), [
    ['prepare',undefined,3],['work','right',20],['work','left',30],['rest',undefined,10],
    ['work','right',20],['work','left',30],['rest',undefined,10],['work',undefined,15]
  ]);
  assert.equal(JSON.parse(stored).draft.items[0].sides, undefined);
  await import('../app.js?toggle-runner-sides-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /côté droit/);
  assert.match(app.innerHTML, /EFFORT GAUCHE/);
  click({action:'skip'});
  assert.match(app.innerHTML, /côté gauche/);
  click({action:'toggle-runner-sides', index:'0'});
  runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.map(p => [p.type,p.side,p.duration]), [
    ['prepare',undefined,3],['work','right',20],['work','left',30],['rest',undefined,10],
    ['work',undefined,20],['rest',undefined,10],['work',undefined,15]
  ]);
  await import('../app.js?toggle-runner-sides-disabled-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /côté gauche/);
  click({action:'skip'});
  assert.match(app.innerHTML, /Adapter le prochain bloc/);
  click({action:'toggle-runner-sides', index:'0'});
  runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.slice(4,6).map(p => [p.side,p.duration]), [['right',20],['left',20]]);
  click({action:'skip'});
  click({action:'skip'});
  click({action:'skip'});
  assert.match(app.innerHTML, /data-action="toggle-runner-sides" data-index="1"/);
  click({action:'toggle-runner-sides', index:'1'});
  click({action:'adjust-runner', index:'1', field:'workLeft', delta:'10'});
  runner = JSON.parse(stored).runner;
  assert.deepEqual(runner.timeline.slice(-2).map(p => [p.side,p.duration]), [['right',15],['left',25]]);
  await import('../app.js?toggle-runner-next-reload');
  click({action:'resume'});
  assert.match(app.innerHTML, /Temps de repos/);
  assert.match(app.innerHTML, /EFFORT GAUCHE/);
  click({action:'skip'});
  assert.match(app.innerHTML, /côté droit/);
});
