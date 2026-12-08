import * as catalog from './exercises.js';
import { EQUIPMENT_FILTERS } from './equipment-audit.js';
import { STORAGE_KEY, MAX_SETS, MAX_WORK, isUnilateral, BODY_PART_FILTERS, matchesExercise, generateSession, automaticReplacement, validGenerationFilters, recommend, validateItem, cleanItem, exportSession, importSession, makeTimeline, formatTime, locatePhase, trackingUnit } from './core.js';

const app = document.querySelector('#app');
const { exercises, exerciseById } = catalog;
const LANGUAGE_KEY = 'fitness-maker-language';
let language = 'fr';
try { language = localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'fr'; } catch {}
const locale = () => language === 'en' ? 'en-US' : 'fr-FR';
const translations = {
  'VOTRE ESPACE À VOUS':'YOUR OWN SPACE', 'ESPACE PERSONNEL':'PERSONAL SPACE', 'Navigation principale':'Main navigation',
  'Bibliothèque':'Library', 'Ma séance':'My workout', 'Mes séances':'My workouts', 'Suivi':'Tracking',
  'À votre rythme.':'At your own pace.', 'Chaque mouvement compte.':'Every movement counts.', 'VOTRE ESPACE FITNESS':'YOUR FITNESS SPACE',
  'Son activé':'Sound on', 'Son désactivé':'Sound off', 'Fermer':'Close',
  'Bougez avec plaisir, cultivez votre énergie et prenez soin de vous.':'Enjoy moving, build your energy and take care of yourself.',
  'Images des exercices':'Exercise images',
  'Rechercher en français ou en anglais...':'Search in French or English...', 'Rechercher un exercice ou un muscle':'Search for an exercise or muscle',
  'Parties du corps':'Body parts', '— plusieurs choix possibles':'— multiple selections allowed',
  'Sans sélection : toutes les parties du corps.':'No selection: all body parts.',
  'Type d’exercice':'Exercise type', 'Renforcement':'Strength', 'Étirement':'Stretching', 'Mobilité':'Mobility',
  'Sans sélection : tous les types d’exercice.':'No selection: all exercise types.',
  'Matériel disponible':'Available equipment',
  'Sans sélection : exercices sans matériel. Seuls les exercices compatibles avec votre matériel sont affichés ; le tapis est facultatif. Machines regroupe les autres équipements de salle.':'No selection: exercises without equipment. Only exercises compatible with your equipment are shown; a mat is optional. Machines includes other gym equipment.',
  'Dos':'Back', 'Abdos':'Abs', 'Fessiers':'Glutes', 'Mollets':'Calves', 'Cuisses':'Thighs', 'Bras':'Arms', 'Épaules':'Shoulders', 'Pecs':'Chest',
  'Haltères':'Dumbbells', 'Barres de musculation':'Barbells', 'Barres de traction et dips':'Pull-up and dip bars', 'Banc':'Bench', 'Tapis':'Mat', 'Ballon':'Ball', 'Élastiques':'Bands',
  'Diminuer':'Decrease', 'Augmenter':'Increase', 'Désactiver':'Disable', 'Activer':'Enable', ' les deux côtés : ':' both sides: ', 'Deux côtés, même durée':'Both sides, same duration',
  'EFFORT (SEC)':'WORK (SEC)', 'REPOS (SEC)':'REST (SEC)', 'SÉRIES':'SETS',
  'image ':'image ', ' sur ':' of ', 'Image indisponible : vérifiez votre connexion Internet.':'Image unavailable: check your Internet connection.', 'Image indisponible':'Image unavailable',
  'Voir ':'View ', 'Étirements / mobilité':'Stretching / mobility', 'Choisir':'Choose', 'Ajouter aux favoris':'Add to favorites', 'Retirer des favoris':'Remove from favorites',
  'Ajouter':'Add', 'pour remplacer':'as replacement', 'à la séance':'to workout',
  'VOTRE ENTRAÎNEMENT COMMENCE ICI':'YOUR TRAINING STARTS HERE', 'Trouvez votre ':'Find your ', 'mouvement.':'movement.',
  'Explorez les exercices, composez une séance qui vous ressemble et avancez à votre rythme.':'Explore exercises, build a workout that suits you and progress at your own pace.',
  'Remplacer ':'Replace ', 'Choisissez un exercice ; les séries et les temps seront conservés.':'Choose an exercise; sets and times will be kept.',
  'Annuler':'Cancel', 'LA COLLECTION':'THE COLLECTION', 'Favoris':'Favorites', 'Trier par nom':'Sort by name', 'Trier par pertinence':'Sort by relevance', 'Trier par':'Sort by',
  ' exercice':' exercise', ' à découvrir':' to discover', 'FAITES-VOUS PLAISIR':'ENJOY YOURSELF', 'Déjà dans votre séance':'Already in your workout',
  'Afficher plus':'Show more', 'Aucun exercice ne correspond à ces filtres.':'No exercises match these filters.',
  'Ma ':'My ', 'séance.':'workout.', 'Détails de la séance':'Workout details', 'Tout supprimer':'Remove all', 'Chrono libre':'Free timer', 'Ajouter des exercices':'Add exercises',
  'Alterner les exercices':'Alternate exercises', 'activé':'on', 'désactivé':'off', 'Une série de chaque bloc à tour de rôle, chrono libre compris.':'One set from each block in turn, including free timers.',
  'Monter ':'Move up ', 'Descendre ':'Move down ', 'Retirer ':'Remove ', 'Remplacer cet exercice':'Replace this exercise', 'Remplacement automatique':'Automatic replacement',
  'Ajoutez un exercice ou un chrono libre.':'Add an exercise or a free timer.', 'Une séance en cours':'Workout in progress', 'Terminée':'Finished', 'En pause':'Paused', 'En arrière-plan':'In background',
  ' temps restant':' time remaining', ' temps total':' total time', 'Voir la séance terminée':'View finished workout', 'Reprendre':'Resume', 'Ouvrir la séance':'Open workout',
  'Redémarrer':'Restart', 'Supprimer la progression':'Delete progress', 'Aucune séance en cours.':'No workout in progress.', 'Nouvelle séance':'New workout',
  ' bloc':' block', ' série':' set', 'Démarrer':'Start', 'Enregistrer':'Save', 'Exporter JSON':'Export JSON',
  'Générer une séance':'Generate a workout', 'La séance utilise les filtres de la bibliothèque, favoris compris. Adaptez-la à votre niveau.':'The workout uses library filters, including favorites. Adjust it to your level.',
  'Durée totale (minutes), repos compris':'Total duration (minutes), including rest', 'Générer ma séance':'Generate my workout',
  'VOTRE COLLECTION':'YOUR COLLECTION', 'Vos séances, ':'Your workouts, ', 'à retrouver.':'ready to revisit.', 'Tous vos programmes enregistrés, prêts à être repris.':'All your saved programs, ready to resume.',
  'Importer un JSON':'Import JSON', 'SÉANCE ENREGISTRÉE':'SAVED WORKOUT', 'Ouvrir':'Open', 'Renommer':'Rename', 'Ajouter au suivi':'Add to tracking', 'Supprimer':'Delete',
  'Pas encore de séance enregistrée.':'No saved workouts yet.', 'Créez votre premier programme et retrouvez-le ici.':'Create your first program and find it here.', 'Explorer les exercices':'Explore exercises',
  'Le mouvement, étape par étape':'The movement, step by step', 'Le chronomètre continue pendant la consultation.':'The timer continues while you browse.',
  'Choisir cet exercice':'Choose this exercise', 'Ajouter à ma séance':'Add to my workout',
  'PREMIER EXERCICE':'FIRST EXERCISE', 'PAUSE · EXERCICE SUIVANT':'REST · NEXT EXERCISE', 'Bravo, vous l’avez fait !':'Well done, you did it!',
  'Préparez-vous':'Get ready', 'Temps de repos':'Rest time', 'SÉANCE TERMINÉE':'WORKOUT COMPLETE', 'C’EST À VOUS':'YOUR TURN', 'ON SE PRÉPARE':'GET READY', 'REPRENEZ VOTRE SOUFFLE':'CATCH YOUR BREATH',
  'Séries terminées':'Sets completed', 'Série':'Set', 'Effort':'Work', 'EN COURS':'IN PROGRESS',
  'Réglages du prochain bloc':'Next block settings', 'Réglages de ce bloc':'Block settings', 'Réglages du bloc terminé':'Completed block settings',
  'EXERCICE TERMINÉ':'COMPLETED EXERCISE', 'Aucun pour le moment':'None yet', 'Terminer la séance':'Finish workout', 'Quitter et reprendre plus tard':'Leave and resume later',
  'Terminer':'Finish', 'Passer l’étape':'Skip step', 'Exercice suivant':'Next exercise', 'Blocs suivants':'Upcoming blocks', 'Aucun autre bloc':'No more blocks',
  'BIEN JOUÉ':'WELL DONE', 'EN PAUSE':'PAUSED', 'EFFORT':'WORK', 'PRÉPARATION':'GET READY', 'REPOS':'REST',
  'Progression de la séance':'Workout progress', '· terminée':'· complete', 'Étape':'Step',
  'Modifier un exercice':'Edit exercise', 'Modifier la séance':'Edit workout', 'Nom':'Name', 'Exercice…':'Exercise…', 'Exercice':'Exercise', 'Retirer':'Remove', 'Unité':'Unit',
  'Répétitions':'Repetitions', 'Secondes':'Seconds', 'Poids (kg)':'Weight (kg)', 'Poids série':'Weight set', 'Retirer la série':'Remove set',
  'Modifier':'Edit', 'Voir le graphique détaillé':'View detailed chart', 'Voir le graphique':'View chart',
  'Calendrier des séances':'Workout calendar', 'Mois précédent':'Previous month', 'Mois suivant':'Next month',
  'Lun':'Mon', 'Mar':'Tue', 'Mer':'Wed', 'Jeu':'Thu', 'Ven':'Fri', 'Sam':'Sat', 'Dim':'Sun',
  'Séances du ':'Workouts on ', 'Aucune séance ce jour-là.':'No workouts on this day.', 'Sélectionnez un jour pour voir ses séances.':'Select a day to see its workouts.',
  'Vos exercices les plus pratiqués':'Your most practiced exercises', 'Classés par nombre de séances enregistrées.':'Ranked by number of logged workouts.',
  'Secondes totales':'Total seconds', 'Répétitions totales':'Total repetitions', 'Ajoutez une séance pour découvrir vos graphiques.':'Add a workout to see your charts.',
  'VOTRE PROGRESSION':'YOUR PROGRESS', 'Suivi de vos ':'Track your ', 'séances.':'workouts.',
  'Notez vos répétitions ou vos secondes et vos charges, même pour les séances faites hors de l’application.':'Log your repetitions or seconds and weights, even for workouts outside the app.',
  'Ajouter une séance':'Add a workout', 'Vue du suivi':'Tracking view', 'Liste détaillée':'Detailed list', 'Calendrier':'Calendar', 'Aucune séance suivie pour l’instant.':'No workouts logged yet.',
  'Évolution de ':'Progress for ', 'Unité des séries':'Set unit', 'Poids + ':'Weight + ', 'Poids max (kg)':'Max weight (kg)', 'Poids':'Weight', 'Reps totales':'Total reps', 'aucun poids renseigné':'no weight recorded', 'Pas encore de données.':'No data yet.',
  'Pour bien commencer':'A good place to start', 'Variante d’un mouvement choisi':'Variation of a selected movement', 'Complète les muscles travaillés':'Complements the muscles worked', 'Varie les mouvements':'Adds movement variety',
  'Les données locales sont illisibles ou inaccessibles. Vérifiez le stockage de votre navigateur.':'Local data cannot be read or accessed. Check your browser storage.',
  'Enregistrement impossible : le stockage local est indisponible ou plein.':'Cannot save: local storage is unavailable or full.',
  'Cet exercice ne peut plus être remplacé.':'This exercise can no longer be replaced.',
  'Choisissez un exercice de la liste pour chaque ligne.':'Choose an exercise from the list for each row.',
  'Choisissez une date.':'Choose a date.', 'Ajoutez au moins un exercice avec une série.':'Add at least one exercise with a set.',
  'Cette séance n’existe plus dans le suivi.':'This workout is no longer in tracking.', 'Cet exercice n’existe plus dans cette séance.':'This exercise is no longer in this workout.',
  'Séance':'Workout', 'Modifications enregistrées.':'Changes saved.', 'Séance ajoutée au suivi.':'Workout added to tracking.',
  'Ajoutez un exercice ou un chrono avant d’enregistrer.':'Add an exercise or timer before saving.', 'Nom de la séance':'Workout name',
  'Choisissez un nom de séance entre 1 et 80 caractères.':'Choose a workout name between 1 and 80 characters.',
  'Une séance porte déjà ce nom. Choisissez un autre nom.':'A workout already has this name. Choose another.',
  'Séance enregistrée dans ce navigateur.':'Workout saved in this browser.', 'Nouveau nom de la séance':'New workout name', 'Séance renommée.':'Workout renamed.',
  'Donnez un nom à votre séance avant de l’exporter.':'Name your workout before exporting.', 'Vérifiez les blocs avant d’exporter la séance.':'Check the blocks before exporting the workout.',
  'Le fichier dépasse la limite de 1 Mo.':'The file exceeds the 1 MB limit.', 'Séance importée dans Mes séances.':'Workout imported into My workouts.', 'Impossible de lire ce fichier.':'Unable to read this file.',
  'Vérifiez les blocs et leurs durées avant de démarrer.':'Check the blocks and their durations before starting.',
  'Bravo, séance terminée !':'Well done, workout complete!', 'Premier exercice : ':'First exercise: ', 'Pause, prenez votre souffle.':'Rest, catch your breath.', 'Prochaine série : ':'Next set: ', 'Ensuite : ':'Next: ', 'Changement de côté !':'Switch sides!', "C'est parti ! ":"Let’s go! ", 'On reprend !':'Let’s resume!',
  'Supprimer cette séance du suivi ?':'Delete this workout from tracking?', 'Supprimer tous les blocs de cette séance ?':'Remove all blocks from this workout?',
  'Créer une nouvelle séance ? Les modifications non enregistrées de la séance actuelle seront perdues.':'Create a new workout? Unsaved changes to the current workout will be lost.',
  'Ouvrir cette séance ? Les modifications non enregistrées de la séance actuelle seront perdues.':'Open this workout? Unsaved changes to the current workout will be lost.',
  'Supprimer définitivement cette séance enregistrée ?':'Permanently delete this saved workout?',
  'Démarrer une nouvelle séance ? La progression de la séance en cours sera perdue.':'Start a new workout? Current progress will be lost.',
  'Redémarrer cette séance ? Sa progression actuelle sera perdue.':'Restart this workout? Current progress will be lost.',
  'Supprimer la progression de cette séance ?':'Delete this workout’s progress?',
  'Remplacer la séance actuelle ? Les modifications non enregistrées seront perdues.':'Replace the current workout? Unsaved changes will be lost.',
  'Séance générée':'Generated workout', 'Aucun autre exercice ne correspond aux critères de remplacement.':'No other exercise matches the replacement criteria.',
  'Choisissez une durée entière entre 5 et 120 minutes.':'Choose a whole number of minutes between 5 and 120.',
  'Aucun exercice ne correspond à ces filtres. Modifiez-les avant de générer la séance.':'No exercises match these filters. Change them before generating a workout.',
  'Ce fichier ne contient pas de JSON valide.':'This file does not contain valid JSON.', 'Format de séance invalide ou non pris en charge.':'Invalid or unsupported workout format.',
  'Cette séance contient des exercices inconnus dans ce catalogue.':'This workout contains exercises unknown to this catalog.',
  ' séance':' workout', ' secondes par effort et ':' seconds per effort and ', ' secondes de repos.':' seconds rest.', 'Valeurs autorisées : ':'Allowed values: ', ' à ':' to ', ' séries, ':' sets, ', ' : 1 à ':' : 1 to ', '. Poids : 0 à ':'. Weight: 0 to '
};
const translationPattern = new RegExp(Object.keys(translations).sort((a,b) => b.length-a.length).map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const tr = text => language === 'en' ? String(text).replace(translationPattern, match => translations[match]) : text;
const reverseTranslations = Object.fromEntries(Object.entries(translations).map(([fr,en]) => [en,fr]));
const reversePattern = new RegExp(Object.keys(reverseTranslations).sort((a,b) => b.length-a.length).map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const i18n = (parts, ...values) => parts.map((part, i) => tr(part) + (i < values.length ? values[i] : '')).join('');
const plural = count => (language === 'en' ? count !== 1 : count > 1) ? 's' : '';
const localized = exercise => exercise && (catalog.localizeExercise ? catalog.localizeExercise(exercise, language) : exercise);
const byId = exerciseById;
const displayById = id => localized(byId(id));
const nameLanguage = exercise => language === 'fr' && !exercise.translations?.fr?.name ? 'en' : language;
const stepsLanguage = exercise => language === 'fr' && exercise.id.includes(':') && !exercise.translations?.fr?.steps ? 'en' :
  language === 'en' && !exercise.id.includes(':') && localized(exercise).steps === exercise.steps ? 'fr' : language;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const uid = () => globalThis.crypto?.randomUUID?.() || i18n`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let warning = '';
let saved;
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  saved = raw ? JSON.parse(raw) : {};
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('Données invalides');
} catch {
  saved = {};
  warning = tr('Les données locales sont illisibles ou inaccessibles. Vérifiez le stockage de votre navigateur.');
}
const validItems = items => Array.isArray(items) && items.every(item => validateItem(item) && (item.exerciseId === null || byId(item.exerciseId)));
const COUNTDOWN_SECONDS = 3;
const buildTimeline = (items, alternate) => makeTimeline(items, alternate, COUNTDOWN_SECONDS);
const itemName = item => item.exerciseId === null ? tr('Chrono libre') : displayById(item.exerciseId).name;
function restoreRunner(savedRunner) {
  if (!savedRunner || !validItems(savedRunner.items) || !Number.isFinite(savedRunner.elapsed) || savedRunner.elapsed < 0) return null;
  const items = savedRunner.items.map(cleanItem);
  const alternate = savedRunner.alternate === true;
  const timeline = validRunnerTimeline(savedRunner.timeline, items, alternate) ? savedRunner.timeline : buildTimeline(items, alternate);
  const total = timeline.reduce((sum, phase) => sum + phase.duration, 0);
  if (!timeline.length) return null;
  const running = savedRunner.running === true && Number.isFinite(savedRunner.savedAt);
  const elapsed = Math.min(total, savedRunner.elapsed + (running ? Math.max(0, Date.now() - savedRunner.savedAt) / 1000 : 0));
  if (!running && elapsed >= total) return null;
  const phase = locatePhase(timeline, elapsed);
  return {timeline, items, alternate, name:typeof savedRunner.name === 'string' ? savedRunner.name : (saved.draft?.name || tr('Séance')), index:phase.index, remaining:phase.remaining, elapsed, startedAt:Date.now(), paused:!running};
}
function validRunnerTimeline(timeline, items, alternate) {
  if (!Array.isArray(timeline) || !timeline.length) return false;
  const expectedWork = buildTimeline(items, alternate).filter(phase => phase.type === 'work');
  const work = timeline.filter(phase => phase?.type === 'work');
  const key = phase => i18n`${phase.itemIndex}:${phase.set}`;
  const groups = phases => phases.reduce((result, phase) => {
    if (result.at(-1)?.key === key(phase)) result.at(-1).phases.push(phase);
    else result.push({key:key(phase), phases:[phase]});
    return result;
  }, []);
  const expected = groups(expectedWork);
  const actual = groups(work);
  if (actual.length !== expected.length || actual.some((group,index) =>
    group.key !== expected[index].key || group.phases.length > 2 ||
    (group.phases.length === 2 && (group.phases[0].side !== 'right' || group.phases[1].side !== 'left')))) return false;
  const rests = new Set();
  return timeline.every((phase,index) => {
    const item = phase && items[phase.itemIndex];
    if (!item || phase.exerciseId !== item.exerciseId || phase.sets !== item.sets ||
        !Number.isInteger(phase.set) || phase.set < 1 || phase.set > item.sets) return false;
    if (phase.type !== 'rest' && ![undefined,'right','left'].includes(phase.side)) return false;
    if (phase.type === 'prepare') return index === 0 && phase.duration === COUNTDOWN_SECONDS;
    if (phase.type === 'work') return Number.isInteger(phase.duration) && phase.duration >= 5 && phase.duration <= MAX_WORK;
    if (phase.type !== 'rest' || !Number.isInteger(phase.duration) || phase.duration < 1 || phase.duration > 300 || index === 0 || index === timeline.length - 1) return false;
    const previous = timeline[index - 1];
    const restKey = key(phase);
    if (previous?.type !== 'work' || key(previous) !== restKey || rests.has(restKey)) return false;
    rests.add(restKey);
    return true;
  });
}
const entryUnit = entry => entry.unit === 'seconds' ? 'seconds' : 'reps';
const validLog = log => log && typeof log.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(log.date) && typeof log.name === 'string' && Array.isArray(log.entries) && log.entries.every(entry => entry && byId(entry.exerciseId) && (entry.unit === undefined || ['reps','seconds'].includes(entry.unit)) && Array.isArray(entry.sets) && entry.sets.every(set => Number.isFinite(set[entryUnit(entry)]) && set[entryUnit(entry)] > 0 && (set.weight === null || Number.isFinite(set.weight))));
const today = () => { const d = new Date(); return i18n`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const formatDate = date => new Date(i18n`${date}T12:00:00`).toLocaleDateString(locale(),{day:'numeric',month:'short',year:'numeric'});
const restoredRunner = restoreRunner(saved.runner);
const state = {
  page:'library', search:'', bodyParts:[], equipmentGroups:['mat'], types:['strength'], sort:'name', onlyFavorites:false, limit:24,
  favorites:Array.isArray(saved.favorites) ? saved.favorites.filter(id => byId(id)) : [],
  sessions:Array.isArray(saved.sessions) ? saved.sessions.filter(session => session && typeof session.id === 'string' && typeof session.name === 'string' && validItems(session.items)).map(session => ({...session,items:session.items.map(cleanItem)})) : [],
  draft:saved.draft && typeof saved.draft.name === 'string' && validItems(saved.draft.items) ? {...saved.draft,items:saved.draft.items.map(cleanItem)} : {id:null, name:tr('Ma séance'), items:[]},
  logs:Array.isArray(saved.logs) ? saved.logs.filter(validLog) : [], logDraft:null, chart:null,
  trackingView:'list', calendarMonth:today().slice(0,7), calendarDate:null,
  sound:saved.sound !== false, detail:null, runner:restoredRunner && !restoredRunner.paused ? restoredRunner : null, resumeRunner:restoredRunner?.paused ? restoredRunner : null, runnerVisible:false, replaceIndex:null,
  generatorMinutes:'20'
};
let timerId;
let lastRunnerCheckpoint = 0;
let speechGeneration = 0;
function showDetail(id) {
  state.detail = id;
  render();
}
function persist() {
  try {
    const runner = state.runner ? snapshotRunner(state.runner) : state.resumeRunner ? snapshotRunner(state.resumeRunner) : null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({favorites:state.favorites, sessions:state.sessions, logs:state.logs, draft:state.draft, sound:state.sound, runner}));
  } catch {
    warning = tr('Enregistrement impossible : le stockage local est indisponible ou plein.');
  }
}
function snapshotRunner(runner) {
  const elapsed = runner.paused ? runner.elapsed : runner.elapsed + (Date.now() - runner.startedAt) / 1000;
  const total = runner.timeline.reduce((sum, phase) => sum + phase.duration, 0);
  if (runner.paused && elapsed >= total) return null;
  return {items:runner.items, timeline:runner.timeline, name:runner.name, ...(runner.alternate ? {alternate:true} : {}), elapsed:Math.min(elapsed,total), ...(runner.paused ? {} : {running:true, savedAt:Date.now()})};
}
function notify(message) {
  warning = message;
  render();
}
function speak(text, {interrupt = true} = {}) {
  if (!state.sound) return;
  if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
    const synth = window.speechSynthesis;
    const busy = synth.speaking || synth.pending;
    if (busy && !interrupt) return;
    const generation = ++speechGeneration;
    const say = () => {
      if (generation !== speechGeneration || !state.sound) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale();
      utterance.rate = 0.95;
      synth.speak(utterance);
    };
    if (!busy) return say();
    synth.cancel();
    // Certains navigateurs ignorent une annonce lancée juste après cancel().
    setTimeout(say, 60);
  }
}
function navButton(page, icon, label) {
  return i18n`<button class="nav-link ${state.page === page ? 'active' : ''}" data-page="${page}" ${state.page === page ? 'aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${label}${page === 'session' ? i18n`<span class="nav-count">${state.draft.items.length}</span>` : ''}</button>`;
}
function languageSelector() {
  return `<label><span class="sr-only">${language === 'fr' ? 'Langue' : 'Language'}</span><select data-language aria-label="${language === 'fr' ? 'Langue' : 'Language'}"><option value="fr" ${language === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${language === 'en' ? 'selected' : ''}>English</option></select></label>`;
}
function shell(content) {
  if (state.runner && state.runnerVisible) {
    return i18n`<main class="runner-screen">${warning ? i18n`<div class="notice" role="alert">${escapeHtml(warning)} <button data-action="dismiss" aria-label="Fermer">×</button></div>` : ''}${runnerPage()}</main>${state.detail ? detailModal() : ''}`;
  }
  return i18n`<div class="layout"><aside class="sidebar"><div class="brand"><span class="brand-mark">✳</span><div>fitness<span>maker</span><small>VOTRE ESPACE À VOUS</small></div></div><div class="nav-label">ESPACE PERSONNEL</div><nav aria-label="Navigation principale">${navButton('library','▦',tr('Bibliothèque'))}${navButton('session','◫',tr('Ma séance'))}${navButton('saved','♡',tr('Mes séances'))}${navButton('tracking','↗',tr('Suivi'))}</nav><div class="sidebar-bottom"><span>✦</span><div><strong>À votre rythme.</strong><p>Chaque mouvement compte.</p></div></div></aside><main><header class="topbar"><span>VOTRE ESPACE FITNESS</span>${languageSelector()}<button class="sound-toggle" data-action="sound" aria-pressed="${state.sound}">${state.sound ? tr('♪ Son activé') : tr('♪ Son désactivé')}</button></header>${warning ? i18n`<div class="notice" role="alert">${escapeHtml(warning)} <button data-action="dismiss" aria-label="Fermer">×</button></div>` : ''}<div class="content">${content}</div><footer><div>Bougez avec plaisir, cultivez votre énergie et prenez soin de vous.</div><div>Images des exercices : <a href="https://repdb.co" target="_blank" rel="noopener noreferrer">RepDB</a></div></footer></main></div>${state.detail ? detailModal() : ''}${state.chart ? chartModal() : ''}`;
}
function filtersUI(filters, scope) {
  return i18n`<div class="filters"><label class="search"><span aria-hidden="true">⌕</span><input type="search" data-search="${scope}" placeholder="Rechercher en français ou en anglais..." value="${escapeHtml(filters.search)}" aria-label="Rechercher un exercice ou un muscle"></label></div><fieldset class="equipment-filters"><legend>Parties du corps <small>— plusieurs choix possibles</small></legend><div class="keyword-list">${BODY_PART_FILTERS.map(({id,label}) => i18n`<label><input type="checkbox" data-body-part="${scope}" value="${id}" ${filters.bodyParts.includes(id) ? 'checked' : ''}> ${tr(label)}</label>`).join('')}</div><small>Sans sélection : toutes les parties du corps.</small></fieldset><fieldset class="equipment-filters"><legend>Type d’exercice <small>— plusieurs choix possibles</small></legend><div class="keyword-list">${[['strength',tr('Renforcement')],['stretching',tr('Étirement')],['mobility',tr('Mobilité')]].map(([value,label]) => i18n`<label><input type="checkbox" data-exercise-type="${scope}" value="${value}" ${filters.types.includes(value) ? 'checked' : ''}> ${tr(label)}</label>`).join('')}</div><small>Sans sélection : tous les types d’exercice.</small></fieldset><fieldset class="equipment-filters"><legend>Matériel disponible <small>— plusieurs choix possibles</small></legend><div class="keyword-list">${EQUIPMENT_FILTERS.map(([value,label]) => i18n`<label><input type="checkbox" data-equipment-group="${scope}" value="${value}" ${filters.equipmentGroups.includes(value) ? 'checked' : ''}> ${tr(label)}</label>`).join('')}</div><small>Sans sélection : exercices sans matériel. Seuls les exercices compatibles avec votre matériel sont affichés ; le tapis est facultatif. Machines regroupe les autres équipements de salle.</small></fieldset>`;
}
function itemField(index, field, label, value, min, max, increment) {
  return i18n`<label>${label}<span class="stepper"><button type="button" data-action="adjust" data-index="${index}" data-field="${field}" data-delta="-${increment}" aria-label="Diminuer ${label.toLowerCase()}" ${value <= min ? 'disabled' : ''}>−</button><input type="number" min="${min}" max="${max}" step="1" data-item="${index}" data-field="${field}" value="${value}" aria-label="${label}"><button type="button" data-action="adjust" data-index="${index}" data-field="${field}" data-delta="${increment}" aria-label="Augmenter ${label.toLowerCase()}" ${value >= max ? 'disabled' : ''}>+</button></span></label>`;
}
function effortFields(item, index, field, action) {
  const toggle = i18n`<button type="button" class="split-toggle" data-action="${action}" data-index="${index}" aria-pressed="${item.sides === true}" aria-label="${item.sides ? tr('Désactiver') : tr('Activer')} les deux côtés : ${escapeHtml(itemName(item))}" title="Deux côtés, même durée">x2</button>`;
  return i18n`<div class="effort-with-split">${field('work',tr('EFFORT (SEC)'),5,MAX_WORK)}${toggle}</div>`;
}
function exerciseImage(exercise, className) {
  const images = exercise.images || [];
  return i18n`<div class="exercise-images ${className}${images.length === 2 ? ' alternating-images' : ''}">${images.length ? images.map((image,index) => i18n`<div class="exercise-image"><img src="${escapeHtml(image)}" alt="${escapeHtml(exercise.name)} : image ${index + 1} sur ${images.length}" loading="lazy"><span>Image indisponible</span></div>`).join('') : tr('<div class="exercise-image"><span>Image indisponible</span></div>')}</div>`;
}
function card(exercise, rec) {
  exercise = localized(exercise);
  const favorite = state.favorites.includes(exercise.id);
  return i18n`<article class="exercise-card"><div class="card-art"><button class="art-button" data-action="detail" data-id="${exercise.id}" aria-label="Voir ${escapeHtml(exercise.name)}">${exerciseImage(exercise,'card-images')}</button></div><div class="card-body"><div class="card-kicker">${exercise.category} <span>·</span> ${exercise.equipment}</div><h3><button class="exercise-name-link" data-action="detail" data-id="${exercise.id}" lang="${nameLanguage(byId(exercise.id))}">${escapeHtml(exercise.name)}</button></h3><div class="tags">${exercise.muscles.map(m => i18n`<span>${escapeHtml(m)}</span>`).join('')}${exercise.mobility ? tr('<span>Étirements / mobilité</span>') : ''}</div>${state.sort === 'relevance' ? i18n`<p class="reason">✦ ${tr(rec.reason)}</p>` : ''}</div><div class="card-actions"><button class="add-button" data-action="add" data-id="${exercise.id}" aria-label="${state.replaceIndex !== null ? tr('Choisir') : tr('Ajouter')} ${escapeHtml(exercise.name)} ${state.replaceIndex !== null ? tr('pour remplacer') : tr('à la séance')}">${state.replaceIndex !== null ? '↺' : '+'}</button><button class="favorite ${favorite ? 'selected' : ''}" data-action="favorite" data-id="${exercise.id}" aria-label="${favorite ? tr('Retirer des favoris') : tr('Ajouter aux favoris')} : ${escapeHtml(exercise.name)}" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button></div></article>`;
}
function library() {
  const ranked = recommend(exercises, state.draft.items);
  const rank = new Map(ranked.map((entry,index) => [entry.exercise.id,{...entry,index}]));
  const filtered = exercises.filter(exercise => {
    return matchesExercise(exercise, state) && (!state.onlyFavorites || state.favorites.includes(exercise.id));
  }).sort((a,b) => state.sort === 'relevance' ? (rank.get(a.id)?.index ?? 999) - (rank.get(b.id)?.index ?? 999) || localized(a).name.localeCompare(localized(b).name,locale()) : localized(a).name.localeCompare(localized(b).name,locale()));
  return i18n`<div class="eyebrow"><span></span> VOTRE ENTRAÎNEMENT COMMENCE ICI</div><div class="heading-row"><div><h1>Trouvez votre <em>mouvement.</em></h1><p class="intro">Explorez les exercices, composez une séance qui vous ressemble et avancez à votre rythme.</p></div><button class="primary heading-cta" data-page="session">Ma séance <span>↗</span></button></div>${state.replaceIndex !== null ? i18n`<div class="panel replace-banner"><div><strong>Remplacer ${escapeHtml(displayById(state.draft.items[state.replaceIndex].exerciseId).name)}</strong><p>Choisissez un exercice ; les séries et les temps seront conservés.</p></div><button class="secondary" data-action="cancel-replace">Annuler</button></div>` : ''}<section class="library-section"><div class="section-heading"><div><div class="eyebrow muted">LA COLLECTION</div><h2>Bibliothèque <span class="count">${filtered.length}</span></h2></div><button class="filter-fav ${state.onlyFavorites ? 'selected' : ''}" data-action="filter-favorites" aria-pressed="${state.onlyFavorites}">♡ Favoris</button></div>${filtersUI(state, 'library')}${state.replaceIndex === null ? generatorForm() : ''}<div class="filters sort-filter"><label><span class="sr-only">Trier par</span><select data-filter="sort" data-scope="library"><option value="name" ${state.sort === 'name' ? 'selected' : ''}>Trier par nom</option><option value="relevance" ${state.sort === 'relevance' ? 'selected' : ''}>Trier par pertinence</option></select></label></div><div class="results-line"><span>${filtered.length} exercice${plural(filtered.length)} à découvrir</span><span>FAITES-VOUS PLAISIR ✳</span></div><div class="cards">${filtered.slice(0,state.limit).map(e => card(e,rank.get(e.id) || {reason:tr('Déjà dans votre séance')})).join('')}</div>${filtered.length > state.limit ? i18n`<button class="secondary load-more" data-action="more">Afficher plus (${Math.min(state.limit,filtered.length)} / ${filtered.length})</button>` : ''}${filtered.length ? '' : tr('<div class="empty">Aucun exercice ne correspond à ces filtres.</div>')}</section>`;
}
function sessionPage() {
  const items = state.draft.items;
  const total = buildTimeline(items, state.draft.alternate === true).reduce((sum, phase) => sum + phase.duration, 0);
  const sets = items.reduce((sum, item) => sum + item.sets, 0);
  const replacementsAvailable = true;
  const pending = state.runner || state.resumeRunner;
  const pendingTotal = pending ? pending.timeline.reduce((sum, phase) => sum + phase.duration, 0) : 0;
  const pendingElapsed = pending ? Math.min(pendingTotal, pending.elapsed + (pending.paused ? 0 : (Date.now() - pending.startedAt) / 1000)) : 0;
  const pendingDone = pending && pendingElapsed >= pendingTotal;
  return i18n`<div class="heading-row"><h1>Ma <em>séance.</em></h1></div><section class="session-layout"><div><div class="section-heading session-title"><h2>Détails de la séance <span class="count">${items.length}</span></h2><div class="session-heading-actions"><button class="secondary danger clear-session-button" data-action="clear-all" ${items.length ? '' : 'disabled'}>Tout supprimer</button><div class="session-add"><button class="secondary session-add-button" data-action="add-timer">＋ Chrono libre</button><button class="secondary session-add-button" data-page="library">＋ Ajouter des exercices</button></div></div></div><div class="alternate-row"><button class="secondary alternate-toggle" data-action="toggle-alternate" aria-pressed="${state.draft.alternate === true}">↻ &nbsp; Alterner les exercices : ${state.draft.alternate === true ? tr('activé') : tr('désactivé')}</button><p>Une série de chaque bloc à tour de rôle, chrono libre compris.</p></div>${items.length ? items.map((item,index) => {const e=displayById(item.exerciseId); const name=escapeHtml(itemName(item)); const field = (key,label,min,max) => itemField(index,key,label,item[key],min,max,10); return i18n`<article class="session-item ${e ? '' : 'timer-item'}"><div class="item-heading"><div class="item-number">${String(index+1).padStart(2,'0')}</div>${e ? exerciseImage(e,'item-image') : ''}<div class="item-title">${e ? i18n`<div class="card-kicker">${e.category} · ${e.equipment}</div>` : ''}<h3>${name}</h3></div><div class="item-buttons"><button data-action="move-up" data-index="${index}" aria-label="Monter ${name}" ${index === 0 ? 'disabled' : ''}>↑</button><button data-action="move-down" data-index="${index}" aria-label="Descendre ${name}" ${index === items.length-1 ? 'disabled' : ''}>↓</button><button class="remove-item" data-action="remove" data-index="${index}" aria-label="Retirer ${name}">×</button></div></div><div class="item-main">${e ? i18n`<div class="item-replacements"><button class="secondary replace-button" data-action="replace" data-index="${index}">↺ Remplacer cet exercice</button>${replacementsAvailable ? i18n`<button class="primary replace-button" data-action="replace-auto" data-index="${index}">✦ Remplacement automatique</button>` : ''}</div>` : ''}<div class="item-fields">${itemField(index,'sets',tr('SÉRIES'),item.sets,1,MAX_SETS,1)}${effortFields(item,index,field,'toggle-split')}${itemField(index,'rest',tr('REPOS (SEC)'),item.rest,0,300,10)}</div></div></article>`;}).join('') : tr('<div class="empty"><strong>Ajoutez un exercice ou un chrono libre.</strong></div>')}</div><aside class="session-aside">${pending ? i18n`<section class="panel launch-panel"><h2>Une séance en cours</h2><p>${pendingDone ? tr('Terminée') : pending.paused ? tr('En pause') : tr('En arrière-plan')}</p><div class="session-stats"><span><strong id="pending-remaining">${formatTime(pendingTotal - pendingElapsed)}</strong> temps restant</span><span><strong>${formatTime(pendingTotal)}</strong> temps total</span></div><button class="primary full" data-action="resume">▶ &nbsp; ${pendingDone ? tr('Voir la séance terminée') : pending.paused ? tr('Reprendre') : tr('Ouvrir la séance')}</button><button class="secondary full" data-action="restart-runner">↻ &nbsp; Redémarrer</button><button class="secondary danger full" data-action="delete-runner">Supprimer la progression</button></section>` : tr('<section class="panel launch-panel"><h2>Une séance en cours</h2><p>Aucune séance en cours.</p></section>')}<section class="panel launch-panel"><h2>Nouvelle séance</h2><div class="session-stats"><span><strong>${formatTime(total)}</strong> temps total</span><span><strong>${items.length}</strong> bloc${plural(items.length)}</span><span><strong>${sets}</strong> série${plural(sets)}</span></div><button class="primary full" data-action="start" ${items.length ? '' : 'disabled'}>▶ &nbsp; Démarrer</button><div class="session-utility-actions"><button class="secondary full" data-action="save" ${items.length ? '' : 'disabled'}>♡ &nbsp; Enregistrer</button><button class="secondary full" data-action="export-draft" ${items.length ? '' : 'disabled'}>Exporter JSON</button></div></section></aside></section>`;
}
function generatorForm() {
  return i18n`<form class="panel generator" id="generator"><h2>Générer une séance ✦</h2><p>La séance utilise les filtres de la bibliothèque, favoris compris. Adaptez-la à votre niveau.</p><div class="generator-fields"><label>Durée totale (minutes), repos compris<input id="generator-minutes" type="number" min="5" max="120" step="1" required value="${escapeHtml(state.generatorMinutes)}"></label><button class="primary" type="submit">Générer ma séance ↗</button></div></form>`;
}
function savedPage() {
  return i18n`<div class="eyebrow"><span></span> VOTRE COLLECTION</div><div class="heading-row"><div><h1>Vos séances, <em>à retrouver.</em></h1><p class="intro">Tous vos programmes enregistrés, prêts à être repris.</p></div><div class="collection-actions"><label class="secondary import-session">Importer un JSON<input id="session-file" type="file" accept=".json,application/json"></label><button class="primary" data-action="new">＋ Nouvelle séance</button></div></div><div class="saved-grid">${state.sessions.length ? state.sessions.map(session => i18n`<article class="panel saved-card"><div class="eyebrow muted">SÉANCE ENREGISTRÉE</div><h2>${escapeHtml(session.name)}</h2><p>${session.items.length} bloc${plural(session.items.length)} · ${formatTime(buildTimeline(session.items, session.alternate === true).reduce((sum,phase) => sum + phase.duration,0))}</p><div class="tags">${session.items.slice(0,3).map(item => i18n`<span>${escapeHtml(itemName(item))}</span>`).join('')}</div><div class="saved-actions"><button class="primary" data-action="load" data-id="${escapeHtml(session.id)}">Ouvrir ↗</button><button class="text-button" data-action="rename" data-id="${escapeHtml(session.id)}" aria-label="Renommer ${escapeHtml(session.name)}">Renommer</button><button class="text-button" data-action="log-from-saved" data-id="${escapeHtml(session.id)}">Ajouter au suivi</button><button class="text-button" data-action="export-saved" data-id="${escapeHtml(session.id)}">Exporter JSON</button><button class="text-button danger" data-action="delete" data-id="${escapeHtml(session.id)}">Supprimer</button></div></article>`).join('') : tr('<div class="empty"><strong>Pas encore de séance enregistrée.</strong><p>Créez votre premier programme et retrouvez-le ici.</p><button class="secondary" data-page="library">Explorer les exercices ↗</button></div>')}</div>`;
}
function detailModal() {
  const raw = byId(state.detail);
  const exercise = displayById(state.detail);
  return i18n`<div class="overlay detail-overlay"><section class="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button class="close" data-action="close-detail" aria-label="Fermer">×</button><div class="detail-art">${exerciseImage(exercise,'detail-images')}</div><div class="detail-content"><div class="eyebrow muted">${exercise.category} · ${exercise.equipmentDetail}</div><h2 id="detail-title" lang="${nameLanguage(raw)}">${escapeHtml(exercise.name)}</h2>${language === 'fr' && raw.id.includes(':') && (!raw.translations?.fr?.name || !raw.translations?.fr?.steps) ? '<p>Traduction française indisponible : contenu en anglais.</p>' : ''}<div class="tags">${exercise.muscles.map(m => i18n`<span>${escapeHtml(m)}</span>`).join('')}${exercise.mobility ? tr('<span>Étirements / mobilité</span>') : ''}</div><h3>Le mouvement, étape par étape</h3><ol lang="${stepsLanguage(raw)}">${exercise.steps.map(step => i18n`<li>${escapeHtml(step)}</li>`).join('')}</ol>${state.runner && state.runnerVisible ? tr('<p>Le chronomètre continue pendant la consultation.</p>') : i18n`<button class="primary full" data-action="add" data-id="${exercise.id}">${state.replaceIndex !== null ? tr('↺ Choisir cet exercice') : tr('＋ Ajouter à ma séance')}</button>`}</div></section></div>`;
}
function runnerTimingControls(runner, index, title) {
  const item = runner.items[index];
  const name = escapeHtml(itemName(item));
  const field = (fieldName,label,min,max) => i18n`<label>${label}<span class="stepper"><button type="button" data-action="adjust-runner" data-index="${index}" data-field="${fieldName}" data-delta="-10" aria-label="Diminuer ${label.toLowerCase()} : ${name}" ${item[fieldName] <= min ? 'disabled' : ''}>−</button><strong>${item[fieldName]}</strong><button type="button" data-action="adjust-runner" data-index="${index}" data-field="${fieldName}" data-delta="10" aria-label="Augmenter ${label.toLowerCase()} : ${name}" ${item[fieldName] >= max ? 'disabled' : ''}>+</button></span></label>`;
  return i18n`<section class="runner-timing" aria-label="${title} : ${name}"><div class="item-fields">${effortFields(item,index,field,'toggle-runner-split')}${field('rest',tr('REPOS (SEC)'),0,300)}</div></section>`;
}
function runnerPage() {
  const runner = state.runner;
  const phase = runner.timeline[runner.index];
  const done = !phase;
  const working = phase?.type === 'work';
  const target = working ? phase : runner.timeline[runner.index + 1];
  const exercise = target && displayById(target.exerciseId);
  const total = runner.timeline.reduce((sum, item) => sum + item.duration, 0);
  const elapsed = done ? total : runner.timeline.slice(0,runner.index).reduce((sum, item) => sum + item.duration, 0) + phase.duration - runner.remaining;
  const upcomingIndexes = new Set(runner.timeline.slice(runner.index + 1).filter(item => item.type === 'work' && (runner.alternate || item.itemIndex !== phase?.itemIndex) && (working || item.itemIndex !== target?.itemIndex)).map(item => item.itemIndex));
  const upcoming = [...upcomingIndexes].map(index => runner.items[index]);
  const nextLabel = phase?.type === 'prepare' ? tr('PREMIER EXERCICE') : tr('PAUSE · EXERCICE SUIVANT');
  const title = done ? tr('Bravo, vous l’avez fait !') : working ? escapeHtml(itemName(phase)) : phase.type === 'prepare' ? tr('Préparez-vous') : tr('Temps de repos');
  const eyebrow = done ? tr('SÉANCE TERMINÉE') : working ? tr('C’EST À VOUS') : phase.type === 'prepare' ? tr('ON SE PRÉPARE') : tr('REPRENEZ VOTRE SOUFFLE');
  const setsLine = done || phase.type === 'prepare' ? '' : i18n`<div class="runner-sets">${working ? i18n`Série <strong>${phase.set} / ${phase.sets}</strong>${phase.side ? i18n` · Effort ${phase.side === 'right' ? '1' : '2'} / 2` : ''}` : i18n`Séries terminées <strong>${phase.set} / ${phase.sets}</strong>`}</div>`;
  const currentBlock = target ? i18n`<div class="runner-current ${working ? 'runner-working' : 'runner-next'}"><small class="runner-next-label">${working ? tr('EN COURS') : nextLabel}</small>${exercise ? exerciseImage(exercise,'runner-image') : ''}${exercise ? i18n`<button class="exercise-name-link runner-exercise-link" data-action="detail" data-id="${escapeHtml(exercise.id)}">${escapeHtml(itemName(target))}</button>` : i18n`<strong>${escapeHtml(itemName(target))}</strong>`}${runnerTimingControls(runner,target.itemIndex,phase.type === 'rest' ? tr('Réglages du prochain bloc') : tr('Réglages de ce bloc'))}</div>` : '';
  const lastWork = done ? null : phase.type === 'rest' ? phase : runner.timeline.slice(0,runner.index).reverse().find(item => item.type === 'work');
  const previousExercise = lastWork && displayById(lastWork.exerciseId);
  const previousControls = lastWork ? runnerTimingControls(runner,lastWork.itemIndex,tr('Réglages du bloc terminé')) : '';
  const previousBlock = done ? '' : i18n`<section class="runner-previous"><div class="runner-previous-header">${previousExercise ? exerciseImage(previousExercise,'runner-previous-image') : '<div class="runner-previous-image"></div>'}<div><small>EXERCICE TERMINÉ</small><strong>${lastWork ? escapeHtml(itemName(lastWork)) : '—'}</strong><span>${lastWork ? i18n`Série ${lastWork.set} / ${lastWork.sets}` : tr('Aucun pour le moment')}</span></div></div>${previousControls}</section>`;
  const actions = done
    ? tr('<button class="primary" data-action="log-from-runner">Ajouter au suivi</button><button class="secondary" data-action="stop">Terminer</button>')
    : i18n`<button class="primary runner-control" data-action="pause" aria-label="${runner.paused ? tr('Reprendre') : 'Pause'}" title="${runner.paused ? tr('Reprendre') : 'Pause'}">${runner.paused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'}</button><button class="runner-control runner-skip" data-action="skip" aria-label="Passer l’étape" title="Passer l’étape"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="runner-control runner-skip" data-action="skip-exercise" aria-label="Exercice suivant" title="Exercice suivant"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 8 8-8 8M12 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const upcomingBlock = done ? '' : i18n`<div class="runner-upcoming"><h3>Blocs suivants</h3><div class="upcoming-list" role="region" aria-label="Blocs suivants" tabindex="0">${upcoming.length ? upcoming.map(item => { const e = displayById(item.exerciseId); return e ? i18n`<button type="button" class="upcoming-item" data-action="detail" data-id="${escapeHtml(e.id)}" aria-label="Voir ${escapeHtml(e.name)}">${exerciseImage(e,'upcoming-image')}</button>` : i18n`<div class="upcoming-item upcoming-timer">${escapeHtml(itemName(item))}</div>`; }).join('') : tr('<span class="upcoming-empty">Aucun autre bloc</span>')}</div></div>`;
  return i18n`<section class="runner runner-page${done ? ' runner-done' : ''}${phase?.type === 'rest' ? ' runner-rest' : ''}" aria-labelledby="runner-title">
    <header class="runner-header"><div><div class="eyebrow"><span></span> ${eyebrow}</div><h2 id="runner-title">${title}</h2>${setsLine}</div><div class="runner-header-actions">${languageSelector()}<button class="sound-toggle" data-action="sound" aria-pressed="${state.sound}" aria-label="${state.sound ? tr('Son activé') : tr('Son désactivé')}">♪ <span class="sound-label">${state.sound ? tr('Son activé') : tr('Son désactivé')}</span></button><button class="runner-close" data-action="${done ? 'stop' : 'leave-runner'}" aria-label="${done ? tr('Terminer la séance') : tr('Quitter et reprendre plus tard')}">×</button></div></header>
    <div class="runner-stage ${phase?.type === 'rest' ? 'runner-stage-rest' : ''}">${previousBlock}<div class="timer-ring ${phase?.type === 'rest' || phase?.type === 'prepare' ? 'rest' : ''}" style="--p:${ringProgress(runner.remaining, phase)}"><span id="timer-display" role="timer">${formatTime(runner.remaining)}</span><small>${done ? tr('BIEN JOUÉ') : runner.paused ? tr('EN PAUSE') : working ? tr('EFFORT') : phase.type === 'prepare' ? tr('PRÉPARATION') : tr('REPOS')}</small></div>${currentBlock}</div>
    <div class="runner-actions">${actions}</div>
    <div class="runner-progress"><label for="session-progress">Progression de la séance ${done ? tr('· terminée') : i18n`· bloc ${phase.itemIndex + 1} / ${runner.items.length}`}</label><progress id="session-progress" max="${total}" value="${elapsed}"></progress><small>Étape ${done ? runner.timeline.length : runner.index + 1} / ${runner.timeline.length}</small></div>
    ${upcomingBlock}
  </section>`;
}
let exerciseOptions;
const exerciseDatalist = () => exerciseOptions ||= i18n`<datalist id="exercise-names">${exercises.map(e => i18n`<option value="${escapeHtml(localized(e).name)}"></option>`).join('')}</datalist>`;
const emptySet = () => ({value:'', weight:''});
function logForm() {
  const draft = state.logDraft;
  const editingEntry = draft.entryIndex !== null;
  const title = editingEntry ? tr('Modifier un exercice') : draft.logId ? tr('Modifier la séance') : tr('Nouvelle séance');
  return i18n`<form class="panel log-form" id="log-form"><h2>${title}</h2>${editingEntry ? '' : i18n`<div class="generator-fields"><label>Date<input type="date" data-log="date" value="${escapeHtml(draft.date)}" max="${today()}"></label><label>Nom<input type="text" data-log="name" maxlength="80" value="${escapeHtml(draft.name)}"></label></div>`}${exerciseDatalist()}${draft.entries.map((entry,i) => i18n`<div class="log-entry"><div class="log-entry-head"><input type="text" list="exercise-names" placeholder="Exercice…" data-entry-ex="${i}" value="${entry.exerciseId ? escapeHtml(displayById(entry.exerciseId).name) : escapeHtml(entry.text || '')}" aria-label="Exercice"><button type="button" class="text-button" data-action="log-remove-entry" data-index="${i}" ${editingEntry ? 'hidden' : ''}>Retirer</button></div><label>Unité<select data-entry-unit="${i}"><option value="reps" ${entry.unit !== 'seconds' ? 'selected' : ''}>Répétitions</option><option value="seconds" ${entry.unit === 'seconds' ? 'selected' : ''}>Secondes</option></select></label>${entry.sets.map((set,j) => i18n`<div class="log-set"><span>Série ${j+1}</span><input type="number" min="1" max="${entry.unit === 'seconds' ? 3600 : 999}" step="1" inputmode="numeric" placeholder="${entry.unit === 'seconds' ? tr('Secondes') : 'Reps'}" data-entry="${i}" data-set="${j}" data-field="value" value="${escapeHtml(set.value)}" aria-label="${entry.unit === 'seconds' ? tr('Secondes') : tr('Répétitions')} série ${j+1}"><input type="number" min="0" max="1000" step="0.5" inputmode="decimal" placeholder="Poids (kg)" data-entry="${i}" data-set="${j}" data-field="weight" value="${escapeHtml(set.weight)}" aria-label="Poids série ${j+1}"><button type="button" class="text-button" data-action="log-remove-set" data-index="${i}" data-set="${j}" aria-label="Retirer la série ${j+1}">×</button></div>`).join('')}<button type="button" class="text-button" data-action="log-add-set" data-index="${i}">+ Série</button></div>`).join('')}<div class="log-actions">${editingEntry ? '' : tr('<button type="button" class="secondary" data-action="log-add-entry">+ Exercice</button>')}<button type="submit" class="primary">Enregistrer</button><button type="button" class="text-button" data-action="log-cancel">Annuler</button></div></form>`;
}
function logCard(log) {
  return i18n`<article class="panel log-card"><div class="log-card-head"><div><strong>${escapeHtml(log.name)}</strong><small>${formatDate(log.date)}</small></div><div class="log-actions"><button class="secondary" data-action="log-edit" data-id="${escapeHtml(log.id)}">Modifier la séance</button><button class="secondary danger" data-action="log-delete" data-id="${escapeHtml(log.id)}">Supprimer</button></div></div>${log.entries.map((entry,index) => i18n`<div class="log-line"><div><strong>${escapeHtml(displayById(entry.exerciseId).name)}</strong><span>${entry.sets.map(set => i18n`${set[entryUnit(entry)]} ${entryUnit(entry) === 'seconds' ? 's' : 'reps'}${set.weight !== null ? i18n` × ${set.weight} kg` : ''}`).join(' · ')}</span></div><div class="log-actions"><button class="text-button" data-action="log-edit-entry" data-id="${escapeHtml(log.id)}" data-entry-index="${index}">Modifier</button><button class="text-button" data-action="chart" data-id="${escapeHtml(entry.exerciseId)}" data-unit="${entryUnit(entry)}">Voir le graphique ↗</button></div></div>`).join('')}</article>`;
}
function trackingCalendar(logs) {
  const [year, month] = state.calendarMonth.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month, 0).getDate();
  const counts = new Map();
  for (const log of logs) counts.set(log.date, (counts.get(log.date) || 0) + 1);
  const selected = logs.filter(log => log.date === state.calendarDate);
  const label = first.toLocaleDateString(locale(), {month:'long', year:'numeric'});
  const cells = Array.from({length:offset + days}, (_, i) => {
    if (i < offset) return '<span class="calendar-blank"></span>';
    const day = i - offset + 1;
    const date = i18n`${state.calendarMonth}-${String(day).padStart(2,'0')}`;
    const count = counts.get(date) || 0;
    return i18n`<button class="calendar-day ${count ? 'has-logs' : ''}" data-action="calendar-date" data-id="${date}" aria-pressed="${state.calendarDate === date}" aria-label="${formatDate(date)} : ${count} séance${plural(count)}"><span>${day}</span>${count ? i18n`<small>${count} séance${plural(count)}</small>` : ''}</button>`;
  }).join('');
  return i18n`<section class="panel tracking-calendar" aria-label="Calendrier des séances"><div class="calendar-header"><button class="secondary" data-action="calendar-month" data-id="-1" aria-label="Mois précédent">←</button><h2>${escapeHtml(label)}</h2><button class="secondary" data-action="calendar-month" data-id="1" aria-label="Mois suivant">→</button></div><div class="calendar-grid">${[tr('Lun'),tr('Mar'),tr('Mer'),tr('Jeu'),tr('Ven'),tr('Sam'),tr('Dim')].map(day => i18n`<span class="calendar-weekday">${day}</span>`).join('')}${cells}</div></section><section class="log-list calendar-results" aria-live="polite">${state.calendarDate ? i18n`<h2>Séances du ${formatDate(state.calendarDate)}</h2>${selected.length ? selected.map(logCard).join('') : tr('<p class="empty">Aucune séance ce jour-là.</p>')}` : tr('<p class="empty">Sélectionnez un jour pour voir ses séances.</p>')}</section>`;
}
function topExercises(logs) {
  const counts = new Map();
  for (const log of logs) {
    const ids = new Set(log.entries.filter(entry => entry.sets.length).map(entry => entry.exerciseId));
    for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const top = [...counts].sort((a,b) => b[1] - a[1] || displayById(a[0]).name.localeCompare(displayById(b[0]).name, locale())).slice(0,5);
  return i18n`<section class="panel top-exercises"><h2>Vos exercices les plus pratiqués</h2><p>Classés par nombre de séances enregistrées.</p>${top.length ? i18n`<div class="top-exercises-grid">${top.map(([id,count]) => i18n`<article class="top-exercise"><h3>${escapeHtml(displayById(id).name)}</h3><small>${count} séance${plural(count)}</small>${['reps','seconds'].map(unit => {
    const points = exerciseHistory(id, unit);
    return points.length ? i18n`<div class="top-chart"><strong>${unit === 'seconds' ? tr('Secondes totales') : tr('Répétitions totales')}</strong>${chartGraphic(points, displayById(id).name, false, true)}</div>` : '';
  }).join('')}<button class="text-button" data-action="chart" data-id="${escapeHtml(id)}" data-unit="${exerciseHistory(id,'reps').length ? 'reps' : 'seconds'}">Voir le graphique détaillé ↗</button></article>`).join('')}</div>` : tr('<p class="empty">Ajoutez une séance pour découvrir vos graphiques.</p>')}</section>`;
}
function trackingPage() {
  const logs = [...state.logs].sort((a,b) => b.date.localeCompare(a.date));
  const viewButton = (view, label) => i18n`<button class="${state.trackingView === view ? 'primary' : 'secondary'}" data-action="tracking-view" data-id="${view}" aria-pressed="${state.trackingView === view}">${label}</button>`;
  return i18n`<div class="eyebrow"><span></span> VOTRE PROGRESSION</div><div class="heading-row"><div><h1>Suivi de vos <em>séances.</em></h1><p class="intro">Notez vos répétitions ou vos secondes et vos charges, même pour les séances faites hors de l’application.</p></div>${state.logDraft ? '' : tr('<button class="primary" data-action="log-new">＋ Ajouter une séance</button>')}</div>${state.logDraft ? logForm() : ''}${topExercises(logs)}<div class="tracking-views" aria-label="Vue du suivi">${viewButton('list',tr('Liste détaillée'))}${viewButton('calendar',tr('Calendrier'))}</div>${state.trackingView === 'calendar' ? trackingCalendar(logs) : i18n`<section class="log-list">${logs.length ? logs.map(logCard).join('') : tr('<p class="empty">Aucune séance suivie pour l’instant.</p>')}</section>`}`;
}
function exerciseHistory(id, unit) {
  const history = new Map();
  for (const log of state.logs) {
    const sets = log.entries.filter(entry => entry.exerciseId === id && entryUnit(entry) === unit).flatMap(entry => entry.sets);
    if (!sets.length) continue;
    const point = history.get(log.date) || {date:log.date, value:0, weight:null};
    point.value += sets.reduce((sum,set) => sum + set[unit], 0);
    const weights = sets.filter(set => set.weight !== null).map(set => set.weight);
    if (weights.length) point.weight = Math.max(point.weight ?? -Infinity, ...weights);
    history.set(log.date, point);
  }
  const points = [...history.values()].sort((a,b) => a.date.localeCompare(b.date));
  if (!points.length) return [];
  const first = new Date(i18n`${points[0].date}T12:00:00Z`);
  first.setUTCDate(first.getUTCDate() - 1);
  const lastDate = points[points.length - 1].date < today() ? today() : points[points.length - 1].date;
  const last = new Date(i18n`${lastDate}T12:00:00Z`);
  const complete = [];
  for (let day = first.getTime(); day <= last.getTime(); day += 86400000) {
    const date = new Date(day).toISOString().slice(0,10);
    complete.push(history.get(date) || {date, value:0, weight:0});
  }
  return complete;
}
function chartSvg(points, metric, color, side) {
  const W = 520, H = 240, L = 48, R = 48, T = 16, B = 36;
  const data = points.filter(p => p[metric] !== null);
  if (!data.length) return '';
  const times = points.map(p => new Date(i18n`${p.date}T12:00:00`).getTime());
  const t0 = Math.min(...times), t1 = Math.max(...times);
  const values = data.map(p => p[metric]);
  const lo = 0, hi = Math.max(1, ...values);
  const x = p => L + (t1 === t0 ? (W - L - R) / 2 : (new Date(i18n`${p.date}T12:00:00`).getTime() - t0) / (t1 - t0) * (W - L - R));
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ax = side === 'left' ? L : W - R;
  const anchor = side === 'left' ? 'end' : 'start';
  const dx = side === 'left' ? -6 : 6;
  const ticks = [lo, (lo + hi) / 2, hi];
  return i18n`<g>${ticks.map(v => i18n`<text x="${ax + dx}" y="${y(v) + 4}" text-anchor="${anchor}" fill="${color}" font-size="11">${Math.round(v * 10) / 10}</text>`).join('')}<polyline fill="none" stroke="${color}" stroke-width="2" points="${data.map(p => i18n`${x(p)},${y(p[metric])}`).join(' ')}"/>${data.map(p => i18n`<circle cx="${x(p)}" cy="${y(p[metric])}" r="4" fill="${color}"><title>${formatDate(p.date)} : ${p[metric]}</title></circle>`).join('')}</g>`;
}
function chartGraphic(points, name, showWeight, showReps) {
  const W = 520, H = 240, L = 48, R = 48, T = 16, B = 36;
  return i18n`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Évolution de ${escapeHtml(name)}"><line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="#555"/><line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" stroke="#555"/><line x1="${W - R}" y1="${T}" x2="${W - R}" y2="${H - B}" stroke="#555"/><text x="${L}" y="${H - 12}" font-size="11" fill="#aaa">${formatDate(points[0].date)}</text><text x="${W - R}" y="${H - 12}" font-size="11" text-anchor="end" fill="#aaa">${points.length > 1 ? formatDate(points[points.length - 1].date) : ''}</text>${showWeight ? chartSvg(points,'weight','#f2a65a','left') : ''}${showReps ? chartSvg(points,'value','#7bd88f','right') : ''}</svg>`;
}
function chartModal() {
  const exercise = displayById(state.chart.id);
  const metric = state.chart.metric;
  const unit = state.chart.unit;
  const points = exerciseHistory(state.chart.id, unit);
  const units = ['reps','seconds'].filter(value => exerciseHistory(state.chart.id, value).length);
  const showWeight = metric !== 'reps', showReps = metric !== 'weight';
  const hasWeight = points.some(p => p.value > 0 && p.weight !== null);
  const svg = points.length ? chartGraphic(points, exercise.name, showWeight && hasWeight, showReps) : '';
  const btn = (value,label) => i18n`<button class="${metric === value ? 'primary' : 'secondary'}" data-action="chart-metric" data-id="${value}" aria-pressed="${metric === value}">${label}</button>`;
  const unitLabel = unit === 'seconds' ? (language === 'en' ? 'seconds' : 'secondes') : 'reps';
  const unitButtons = units.length > 1 ? i18n`<div class="log-actions" aria-label="Unité des séries">${units.map(value => i18n`<button class="${unit === value ? 'primary' : 'secondary'}" data-action="chart-unit" data-id="${value}" aria-pressed="${unit === value}">${value === 'seconds' ? tr('Secondes') : tr('Répétitions')}</button>`).join('')}</div>` : '';
  return i18n`<div class="overlay detail-overlay"><section class="modal chart-modal" role="dialog" aria-modal="true" aria-labelledby="chart-title"><button class="close" data-action="close-chart" aria-label="Fermer">×</button><div class="detail-content"><h2 id="chart-title">${escapeHtml(exercise.name)}</h2>${unitButtons}<div class="log-actions">${btn('both',i18n`Poids + ${unitLabel}`)}${btn('weight',tr('Poids'))}${btn('reps',unit === 'seconds' ? tr('Secondes') : 'Reps')}</div>${points.length ? svg : tr('<p class="empty">Pas encore de données.</p>')}<p class="chart-legend"><span style="color:#f2a65a">● Poids max (kg)</span> <span style="color:#7bd88f">● ${unit === 'seconds' ? tr('Secondes totales') : tr('Reps totales')}</span>${hasWeight ? '' : tr(' · aucun poids renseigné')}</p></div></section></div>`;
}
function render() {
  if (document.documentElement) document.documentElement.lang = language;
  const description = document.querySelector('meta[name="description"]');
  if (description?.setAttribute) description.setAttribute('content', language === 'fr' ? 'Composez vos séances et entraînez-vous à votre rythme.' : 'Build your workouts and train at your own pace.');
  if ('title' in document) document.title = language === 'fr' ? 'Fitness Maker — Votre entraînement, à votre façon' : 'Fitness Maker — Your training, your way';
  const content = state.runner && state.runnerVisible ? '' : state.page === 'library' ? library() : state.page === 'session' ? sessionPage() : state.page === 'tracking' ? trackingPage() : savedPage();
  app.innerHTML = shell(content);
  if (state.detail) document.querySelector('#detail-title')?.setAttribute?.('lang', nameLanguage(byId(state.detail)));
}
function setSplit(item, enabled) {
  if (enabled === !!item.sides) return;
  if (enabled) item.sides = true;
  else delete item.sides;
}
function syncSplit(item, exercise) {
  setSplit(item, isUnilateral(exercise));
}
function add(id) {
  if (!byId(id)) return;
  if (state.replaceIndex !== null) {
    const item = state.draft.items[state.replaceIndex];
    if (!item) return notify(tr('Cet exercice ne peut plus être remplacé.'));
    item.exerciseId = id;
    syncSplit(item, byId(id));
    state.replaceIndex = null;
    state.page = 'session';
  } else {
    const item = {exerciseId:id,sets:3,work:40,rest:20};
    syncSplit(item, byId(id));
    state.draft.items.push(item);
  }
  state.detail = null;
  persist();
  render();
}
function submitLog() {
  const draft = state.logDraft;
  const editingEntry = draft.entryIndex !== null;
  const entries = [];
  for (const entry of draft.entries) {
    if (!entry.exerciseId && !entry.sets.some(set => set.value !== '' || set.weight !== '')) continue;
    if (!entry.exerciseId) return notify(tr('Choisissez un exercice de la liste pour chaque ligne.'));
    const unit = entry.unit === 'seconds' ? 'seconds' : 'reps';
    const max = unit === 'seconds' ? 3600 : 999;
    const sets = [];
    for (const set of entry.sets) {
      if (set.value === '' && set.weight === '') continue;
      const value = Number(set.value), weight = set.weight === '' ? null : Number(set.weight);
      if (!Number.isInteger(value) || value < 1 || value > max || (weight !== null && (!Number.isFinite(weight) || weight < 0 || weight > 1000))) return notify(i18n`${unit === 'seconds' ? tr('Secondes') : tr('Répétitions')} : 1 à ${max}. Poids : 0 à 1000 kg.`);
      sets.push({[unit]:value, weight});
    }
    if (sets.length) entries.push({exerciseId:entry.exerciseId, unit, sets});
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return notify(tr('Choisissez une date.'));
  if (!entries.length) return notify(tr('Ajoutez au moins un exercice avec une série.'));
  if (draft.logId) {
    const log = state.logs.find(item => item.id === draft.logId);
    if (!log) return notify(tr('Cette séance n’existe plus dans le suivi.'));
    if (editingEntry) {
      if (!log.entries[draft.entryIndex]) return notify(tr('Cet exercice n’existe plus dans cette séance.'));
      log.entries[draft.entryIndex] = entries[0];
    } else {
      log.date = draft.date;
      log.name = draft.name.trim().slice(0,80) || tr('Séance');
      log.entries = entries;
    }
  } else {
    state.logs.push({id:uid(), date:draft.date, name:draft.name.trim().slice(0,80) || tr('Séance'), entries});
  }
  if (state.trackingView === 'calendar') {
    state.calendarMonth = draft.date.slice(0,7);
    state.calendarDate = draft.date;
  }
  state.logDraft = null;
  warning = '';
  persist();
  notify(warning || (draft.logId ? tr('Modifications enregistrées.') : tr('Séance ajoutée au suivi.')));
}
function newLogDraft(name = '', entries = [{exerciseId:null, sets:[emptySet()]}]) {
  state.logDraft = {date:today(), name, entries, logId:null, entryIndex:null};
  state.page = 'tracking';
}
function trackingEntries(items) {
  return items.filter(item => item.exerciseId).map(item => {
    const unit = trackingUnit(byId(item.exerciseId));
    return {
      exerciseId:item.exerciseId, unit,
      sets:Array.from({length:item.sets}, () => ({value:unit === 'seconds' ? item.work * (item.sides ? 2 : 1) : item.reps > 0 ? item.reps : '', weight:''}))
    };
  });
}
function editLogDraft(logId, entryIndex = null) {
  const log = state.logs.find(item => item.id === logId);
  if (!log) return;
  const draftEntry = entry => ({
    ...entry,
    unit:entryUnit(entry),
    sets:entry.sets.map(set => ({value:String(set[entryUnit(entry)]), weight:set.weight === null ? '' : String(set.weight)}))
  });
  state.logDraft = {
    date:log.date,
    name:log.name,
    entries:entryIndex === null ? log.entries.map(draftEntry) : [draftEntry(log.entries[entryIndex])],
    logId,
    entryIndex
  };
}
function save() {
  if (!state.draft.items.length) return notify(tr('Ajoutez un exercice ou un chrono avant d’enregistrer.'));
  const input = prompt(tr('Nom de la séance'), state.draft.name);
  if (input === null) return;
  const name = input.trim();
  if (!name || name.length > 80) return notify(tr('Choisissez un nom de séance entre 1 et 80 caractères.'));
  const current = state.sessions.find(item => item.id === state.draft.id);
  if ((!current || current.name !== name) && state.sessions.some(item => item.name === name)) {
    return notify(tr('Une séance porte déjà ce nom. Choisissez un autre nom.'));
  }
  if (!current || current.name !== name) state.draft.id = uid();
  state.draft.name = name;
  const session = structuredClone(state.draft);
  const index = state.sessions.findIndex(item => item.id === session.id);
  if (index >= 0) state.sessions[index] = session; else state.sessions.push(session);
  warning = '';
  persist();
  notify(warning || tr('Séance enregistrée dans ce navigateur.'));
}
function renameSession(id) {
  const session = state.sessions.find(item => item.id === id);
  if (!session) return;
  const input = prompt(tr('Nouveau nom de la séance'), session.name);
  if (input === null) return;
  const name = input.trim();
  if (!name || name.length > 80) return notify(tr('Choisissez un nom de séance entre 1 et 80 caractères.'));
  if (name !== session.name && state.sessions.some(item => item.name === name)) {
    return notify(tr('Une séance porte déjà ce nom. Choisissez un autre nom.'));
  }
  session.name = name;
  if (state.draft.id === id) state.draft.name = name;
  warning = '';
  persist();
  notify(warning || tr('Séance renommée.'));
}
function downloadSession(session) {
  if (!session.name.trim()) return notify(tr('Donnez un nom à votre séance avant de l’exporter.'));
  if (!session.items.length || !validItems(session.items)) return notify(tr('Vérifiez les blocs avant d’exporter la séance.'));
  const url = URL.createObjectURL(new Blob([exportSession({...session, name:session.name.trim()})], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fitness-maker-seance.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function loadSessionFile(file) {
  try {
    if (file.size > 1024 * 1024) throw new Error(tr('Le fichier dépasse la limite de 1 Mo.'));
    const session = importSession(await file.text(), byId);
    state.sessions.push({id:uid(), ...session});
    warning = '';
    persist();
    notify(warning || tr('Séance importée dans Mes séances.'));
  } catch (error) {
    notify(tr(error.message || 'Impossible de lire ce fichier.'));
  }
}
function start(items = state.draft.items, name = state.draft.name, alternate = state.draft.alternate === true) {
  if (!items.length || !validItems(items)) return notify(tr('Vérifiez les blocs et leurs durées avant de démarrer.'));
  const timeline = buildTimeline(items, alternate);
  state.runner = {timeline,items:structuredClone(items),name,alternate,index:0,remaining:timeline[0].duration,elapsed:0,startedAt:Date.now(),paused:false};
  state.runnerVisible = true;
  state.resumeRunner = null;
  lastRunnerCheckpoint = Date.now();
  announcePhase();
  clearInterval(timerId);
  timerId = setInterval(tick, 200);
  persist();
  render();
  window.scrollTo(0,0);
}
const ringProgress = (remaining, phase) => phase?.duration > 0 ? Math.max(0, Math.min(1, remaining / phase.duration)) : 0;
function announcePhase() {
  const r = state.runner;
  const phase = r.timeline[r.index];
  const named = item => itemName(item);
  if (!phase) { clearInterval(timerId); speak(tr('Bravo, séance terminée !')); }
  else if (phase.type === 'prepare') speak(i18n`Premier exercice : ${named(phase)}`);
  else if (phase.type === 'rest') {
    const next = r.timeline[r.index + 1];
    speak(!next ? tr('Pause, prenez votre souffle.') : next.itemIndex === phase.itemIndex ? i18n`Pause, prenez votre souffle. Prochaine série : ${next.set} sur ${next.sets}` : i18n`Pause, prenez votre souffle. Ensuite : ${named(next)}`);
  }
  else speak(phase.side === 'left' ? tr('Changement de côté !') : i18n`C'est parti ! ${named(phase)}`);
}
function updateCountdown(r) {
  const phase = r.timeline[r.index];
  const counting = phase && r.remaining <= COUNTDOWN_SECONDS &&
    (phase.type === 'prepare' || phase.type === 'rest' || phase.type === 'work');
  const second = Math.max(1, Math.ceil(r.remaining));
  if (counting && r.spoken !== i18n`${r.index}:${second}`) {
    r.spoken = i18n`${r.index}:${second}`;
    // Pendant la préparation, ne pas couper l'annonce du premier exercice.
    speak(String(second), {interrupt:phase.type !== 'prepare'});
  }
}
function advanceRunner(index) {
  const runner = state.runner;
  if (!runner) return;
  runner.index = Math.min(index, runner.timeline.length);
  runner.elapsed = runner.timeline.slice(0,runner.index).reduce((sum,phase) => sum + phase.duration,0);
  runner.startedAt = Date.now();
  runner.remaining = runner.timeline[runner.index]?.duration || 0;
  announcePhase();
  persist();
  render();
}
function tick() {
  const r = state.runner;
  if (!r || r.paused) return;
  const elapsed = r.elapsed + (Date.now() - r.startedAt) / 1000;
  const current = locatePhase(r.timeline, elapsed);
  if (current.index !== r.index) {
    r.index = current.index;
    r.remaining = current.remaining;
    announcePhase();
    if (state.runnerVisible || (!r.timeline[r.index] && state.page === 'session')) render();
    updateCountdown(r);
  } else {
    r.remaining = current.remaining;
    const display = document.querySelector('#timer-display');
    if (display) {
      display.textContent = formatTime(r.remaining);
      display.parentElement?.style?.setProperty('--p', ringProgress(r.remaining, r.timeline[r.index]));
    }
    updateCountdown(r);
    const progress = document.querySelector('#session-progress');
    if (progress && r.timeline[r.index]) progress.value = r.timeline.slice(0,r.index).reduce((sum, phase) => sum + phase.duration, 0) + r.timeline[r.index].duration - r.remaining;
  }
  const pendingRemaining = document.querySelector('#pending-remaining');
  if (pendingRemaining) pendingRemaining.textContent = formatTime(r.timeline.reduce((sum, phase) => sum + phase.duration, 0) - elapsed);
  if (Date.now() - lastRunnerCheckpoint >= 1000) {
    lastRunnerCheckpoint = Date.now();
    persist();
  }
}
function rebuildRunnerTail(runner) {
  const phase = runner.timeline[runner.index];
  const rebuilt = buildTimeline(runner.items, runner.alternate);
  const sameSet = other => other.itemIndex === phase.itemIndex && other.set === phase.set;
  let tail;
  if (phase.type === 'prepare') {
    tail = rebuilt.slice(1);
  } else if (phase.type === 'work') {
    let anchor = rebuilt.findIndex(other => other.type === 'work' && sameSet(other));
    if (rebuilt[anchor]?.side === 'right' && phase.side !== 'right') anchor++;
    tail = rebuilt.slice(anchor + 1);
    if (phase.side === 'right' && tail[0]?.side === 'left' && sameSet(tail[0])) {
      tail[0] = {...tail[0], duration:phase.duration};
    }
  } else {
    const nextWork = runner.timeline.slice(runner.index + 1).find(next => next.type === 'work');
    const nextIndex = nextWork ? rebuilt.findIndex(next => next.type === 'work' && next.itemIndex === nextWork.itemIndex && next.set === nextWork.set) : -1;
    tail = nextIndex >= 0 ? rebuilt.slice(nextIndex) : [];
  }
  runner.timeline = [...runner.timeline.slice(0,runner.index + 1), ...tail];
}
function canAdjustRunnerItem(runner, index) {
  const phase = runner.timeline[runner.index];
  return !!phase && (phase.itemIndex === index ||
    (phase.type === 'rest' && runner.timeline[runner.index + 1]?.itemIndex === index) ||
    (phase.type === 'work' && runner.timeline.slice(0,runner.index).reverse().find(item => item.type === 'work')?.itemIndex === index));
}
function adjustRunnerTiming(itemIndex, field, delta) {
  const runner = state.runner;
  if (!runner || !['work','rest'].includes(field) || !Number.isInteger(delta) || Math.abs(delta) !== 10) return;
  if (!runner.paused) tick();
  if (!canAdjustRunnerItem(runner, itemIndex)) return;
  const item = runner.items[itemIndex];
  const [min,max] = field === 'rest' ? [0,300] : [5,MAX_WORK];
  const value = Math.max(min, Math.min(max, item[field] + delta));
  if (value === item[field]) return;
  item[field] = value;
  rebuildRunnerTail(runner);
  persist();
  render();
}
app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.page) { state.page = button.dataset.page; state.runnerVisible = false; state.replaceIndex = null; state.detail = null; render(); window.scrollTo(0,0); return; }
  const {action,id} = button.dataset;
  const index = Number(button.dataset.index);
  switch (action) {
    case 'tracking-view': if (id === 'list' || id === 'calendar') { state.trackingView = id; render(); } break;
    case 'calendar-date': state.calendarDate = id; render(); break;
    case 'calendar-month': {
      const [year, month] = state.calendarMonth.split('-').map(Number);
      const date = new Date(year, month - 1 + Number(id), 1);
      state.calendarMonth = i18n`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}`;
      state.calendarDate = null;
      render();
      break;
    }
    case 'log-new': newLogDraft(); render(); break;
    case 'log-edit': editLogDraft(id); render(); break;
    case 'log-edit-entry': editLogDraft(id, Number(button.dataset.entryIndex)); render(); break;
    case 'log-cancel': state.logDraft = null; render(); break;
    case 'log-add-entry': state.logDraft.entries.push({exerciseId:null, sets:[emptySet()]}); render(); break;
    case 'log-remove-entry': state.logDraft.entries.splice(index,1); render(); break;
    case 'log-add-set': state.logDraft.entries[index]?.sets.push(emptySet()); render(); break;
    case 'log-remove-set': state.logDraft.entries[index]?.sets.splice(Number(button.dataset.set),1); render(); break;
    case 'log-delete': if (confirm(tr('Supprimer cette séance du suivi ?'))) { state.logs = state.logs.filter(log => log.id !== id); if (state.logDraft?.logId === id) state.logDraft = null; persist(); render(); } break;
    case 'chart': if (byId(id)) { state.chart = {id, metric:'both', unit:button.dataset.unit === 'seconds' ? 'seconds' : 'reps'}; render(); } break;
    case 'chart-metric': state.chart.metric = id; render(); break;
    case 'chart-unit': state.chart.unit = id; render(); break;
    case 'close-chart': state.chart = null; render(); break;
    case 'log-from-runner': {
      const entries = trackingEntries(state.runner.items);
      const name = state.runner.name;
      clearInterval(timerId); state.runner = null; state.resumeRunner = null;
      newLogDraft(name, entries.length ? entries : undefined);
      persist(); render(); window.scrollTo(0,0); break;
    }
    case 'log-from-saved': {
      const session = state.sessions.find(item => item.id === id);
      if (!session) break;
      const entries = trackingEntries(session.items);
      newLogDraft(session.name, entries.length ? entries : undefined);
      render(); window.scrollTo(0,0); break;
    }
    case 'dismiss': warning = ''; render(); break;
    case 'sound': state.sound = !state.sound; if (!state.sound && 'speechSynthesis' in window) { speechGeneration++; window.speechSynthesis.cancel(); } persist(); render(); break;
    case 'filter-favorites': state.onlyFavorites = !state.onlyFavorites; state.limit = 24; render(); break;
    case 'more': state.limit += 24; render(); break;
    case 'favorite': state.favorites = state.favorites.includes(id) ? state.favorites.filter(item => item !== id) : [...state.favorites,id]; persist(); render(); break;
    case 'detail': showDetail(id); break;
    case 'close-detail': state.detail = null; render(); break;
    case 'add': add(id); break;
    case 'add-timer':
      state.draft.items.push({exerciseId:null,sets:8,work:20,rest:10});
      persist(); render(); break;
    case 'replace':
      if (!state.draft.items[index]) break;
      state.replaceIndex = index;
      state.search = ''; state.bodyParts = []; state.equipmentGroups = ['mat']; state.types = ['strength']; state.onlyFavorites = false; state.limit = 24;
      state.page = 'library'; render(); window.scrollTo(0,0); break;
    case 'replace-auto': {
      if (!state.draft.items[index] || state.draft.items[index].exerciseId === null) break;
      try {
        const filters = validGenerationFilters(state.draft.generationFilters) ? state.draft.generationFilters : {equipmentGroups:EQUIPMENT_FILTERS.map(([id]) => id)};
        const exerciseId = automaticReplacement(exercises, state.draft.items, index, filters);
        state.draft.items[index].exerciseId = exerciseId;
        syncSplit(state.draft.items[index], byId(exerciseId));
      } catch (error) {
        notify(tr(error.message));
        break;
      }
      warning = '';
      persist(); render(); break;
    }
    case 'cancel-replace': state.replaceIndex = null; state.page = 'session'; state.detail = null; render(); break;
    case 'toggle-split': {
      const item = state.draft.items[index];
      if (!item) break;
      setSplit(item, !item.sides);
      persist(); render(); break;
    }
    case 'toggle-runner-split': {
      const runner = state.runner;
      if (!runner) break;
      if (!runner.paused) tick();
      const item = runner.items[index];
      if (!canAdjustRunnerItem(runner, index) || !item) break;
      setSplit(item, !item.sides);
      rebuildRunnerTail(runner);
      persist(); render(); break;
    }
    case 'toggle-alternate':
      state.draft.alternate = state.draft.alternate !== true;
      persist(); render(); break;
    case 'resume': {
      if (state.resumeRunner) {
        state.runner = state.resumeRunner;
        state.resumeRunner = null;
      }
      if (!state.runner) break;
      if (state.runner.paused) {
        state.runner.paused = false;
        state.runner.startedAt = Date.now();
        lastRunnerCheckpoint = Date.now();
        speak(tr('On reprend !'));
        clearInterval(timerId);
        timerId = setInterval(tick, 200);
      } else if (state.runner.timeline[state.runner.index]) {
        tick();
      }
      state.runnerVisible = true;
      persist(); render(); window.scrollTo(0,0); break;
    }
    case 'adjust': {
      const item = state.draft.items[index];
      const field = button.dataset.field;
      const bounds = {sets:[1,MAX_SETS], work:[5,MAX_WORK], rest:[0,300]};
      if (!item || !bounds[field]) break;
      const [min,max] = bounds[field];
      item[field] = Math.max(min, Math.min(max, (item[field] ?? 0) + Number(button.dataset.delta)));
      persist(); render(); break;
    }
    case 'adjust-runner': adjustRunnerTiming(index, button.dataset.field, Number(button.dataset.delta)); break;
    case 'remove': state.draft.items.splice(index,1); persist(); render(); break;
    case 'clear-all':
      if (!state.draft.items.length || !confirm(tr('Supprimer tous les blocs de cette séance ?'))) break;
      state.draft.items = [];
      state.replaceIndex = null;
      persist(); render(); break;
    case 'move-up': case 'move-down': {
      const target = index + (action === 'move-up' ? -1 : 1);
      if (target >= 0 && target < state.draft.items.length) [state.draft.items[index],state.draft.items[target]] = [state.draft.items[target],state.draft.items[index]];
      persist(); render(); break;
    }
    case 'new':
      if (state.draft.items.length && !confirm(tr('Créer une nouvelle séance ? Les modifications non enregistrées de la séance actuelle seront perdues.'))) break;
      state.draft = {id:null,name:tr('Ma séance'),items:[]}; state.page = 'session'; persist(); render(); break;
    case 'save': save(); break;
    case 'rename': renameSession(id); break;
    case 'export-draft': downloadSession(state.draft); break;
    case 'export-saved': {
      const session = state.sessions.find(item => item.id === id);
      if (session) downloadSession(session);
      break;
    }
    case 'load': {
      const session = state.sessions.find(item => item.id === id);
      if (!session) break;
      if (state.draft.items.length && !confirm(tr('Ouvrir cette séance ? Les modifications non enregistrées de la séance actuelle seront perdues.'))) break;
      state.draft = structuredClone(session); state.page = 'session'; persist(); render(); break;
    }
    case 'delete':
      if (confirm(tr('Supprimer définitivement cette séance enregistrée ?'))) { state.sessions = state.sessions.filter(item => item.id !== id); if (state.draft.id === id) state.draft.id = null; persist(); render(); } break;
    case 'start':
      if ((state.runner || state.resumeRunner) && !confirm(tr('Démarrer une nouvelle séance ? La progression de la séance en cours sera perdue.'))) break;
      start(); break;
    case 'restart-runner': {
      const runner = state.runner || state.resumeRunner;
      if (!runner || !confirm(tr('Redémarrer cette séance ? Sa progression actuelle sera perdue.'))) break;
      start(runner.items, runner.name, runner.alternate); break;
    }
    case 'delete-runner':
      if (!(state.runner || state.resumeRunner) || !confirm(tr('Supprimer la progression de cette séance ?'))) break;
      clearInterval(timerId);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      state.runner = null;
      state.resumeRunner = null;
      state.runnerVisible = false;
      persist(); render(); break;
    case 'pause': {
      const r = state.runner;
      if (!r.paused) { tick(); if (!state.runner.timeline[state.runner.index]) break; r.elapsed += (Date.now() - r.startedAt) / 1000; r.paused = true; speak('Pause.'); }
      else { r.startedAt = Date.now(); r.paused = false; speak(tr('On reprend !')); }
      persist(); render(); break;
    }
    case 'skip': {
      const r = state.runner;
      advanceRunner(r.index + 1); break;
    }
    case 'skip-exercise': {
      const r = state.runner;
      const phase = r.timeline[r.index];
      if (!phase) break;
      const nextIndex = r.timeline.findIndex((item,i) => i > r.index && item.type === 'work' && item.itemIndex !== phase.itemIndex);
      advanceRunner(nextIndex === -1 ? r.timeline.length : nextIndex); break;
    }
    case 'leave-runner':
      if (!state.runner.paused) {
        tick();
        if (!state.runner.timeline[state.runner.index]) { render(); break; }
        state.runner.elapsed += (Date.now() - state.runner.startedAt) / 1000;
        state.runner.paused = true;
      }
      clearInterval(timerId);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      state.resumeRunner = restoreRunner(snapshotRunner(state.runner));
      state.runner = null;
      state.runnerVisible = false;
      persist(); render(); break;
    case 'background-runner':
      state.runnerVisible = false;
      persist(); render(); break;
    case 'stop': clearInterval(timerId); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); state.runner = null; state.resumeRunner = null; state.runnerVisible = false; persist(); render(); break;
  }
});
app.addEventListener('input', event => {
  if (event.target.dataset.search) {
    const scope = event.target.dataset.search;
    state.search = event.target.value; state.limit = 24;
    const position = event.target.selectionStart;
    render();
    const input = document.querySelector(i18n`[data-search="${scope}"]`); input.focus(); input.setSelectionRange(position,position);
  } else if (event.target.id === 'generator-minutes') state.generatorMinutes = event.target.value;
});
app.addEventListener('submit', event => {
  if (event.target.id === 'log-form') { event.preventDefault(); submitLog(); return; }
  if (event.target.id !== 'generator') return;
  event.preventDefault();
  let items;
  const filters = structuredClone({search:state.search, bodyParts:state.bodyParts, equipmentGroups:state.equipmentGroups, types:state.types, ...(state.onlyFavorites ? {favoriteIds:state.favorites} : {})});
  try { items = generateSession(exercises, Number(state.generatorMinutes), filters); }
  catch (error) { notify(tr(error.message)); return; }
  if (state.draft.items.length && !confirm(tr('Remplacer la séance actuelle ? Les modifications non enregistrées seront perdues.'))) return;
  state.draft = {id:null, name:tr('Séance générée'), items, generationFilters:filters};
  state.page = 'session';
  persist();
  render();
});
function updateLogUnitInputs(container, unit) {
  const seconds = unit === 'seconds';
  container.querySelectorAll('[data-field="value"]').forEach((input, index) => {
    input.max = seconds ? '3600' : '999';
    input.placeholder = seconds ? tr('Secondes') : 'Reps';
    input.setAttribute('aria-label', i18n`${seconds ? tr('Secondes') : tr('Répétitions')} série ${index + 1}`);
  });
}
app.addEventListener('change', event => {
  const target = event.target;
  if (target.hasAttribute?.('data-language')) {
    if (!['fr','en'].includes(target.value)) return;
    if (language === 'en' && target.value === 'fr') warning = warning.replace(reversePattern, match => reverseTranslations[match]);
    language = target.value;
    if (language === 'en') warning = tr(warning);
    exerciseOptions = null;
    try { localStorage.setItem(LANGUAGE_KEY, language); } catch { warning = tr('Enregistrement impossible : le stockage local est indisponible ou plein.'); }
    speechGeneration++;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    render();
    return;
  }
  if (target.id === 'session-file' && target.files.length) {
    const file = target.files[0];
    target.value = '';
    loadSessionFile(file);
    return;
  }
  if (state.logDraft && target.dataset.log) { state.logDraft[target.dataset.log] = target.value; return; }
  if (state.logDraft && target.dataset.entryEx !== undefined) {
    const entry = state.logDraft.entries[Number(target.dataset.entryEx)];
    const match = exercises.find(e => localized(e).name === target.value.trim());
    if (match && entry.exerciseId !== match.id) entry.unit = trackingUnit(match);
    entry.exerciseId = match ? match.id : null; entry.text = target.value;
    const container = target.closest('.log-entry');
    container.querySelector('[data-entry-unit]').value = entry.unit || 'reps';
    updateLogUnitInputs(container, entry.unit);
    return;
  }
  if (state.logDraft && target.dataset.entryUnit !== undefined) {
    const entry = state.logDraft.entries[Number(target.dataset.entryUnit)];
    entry.unit = target.value;
    updateLogUnitInputs(target.closest('.log-entry'), entry.unit);
    return;
  }
  if (state.logDraft && target.dataset.set !== undefined) {
    state.logDraft.entries[Number(target.dataset.entry)].sets[Number(target.dataset.set)][target.dataset.field] = target.value;
    return;
  }
  if (target.dataset.bodyPart) {
    const filters = state;
    filters.bodyParts = target.checked ? [...filters.bodyParts, target.value] : filters.bodyParts.filter(bodyPart => bodyPart !== target.value);
    state.limit = 24; render(); return;
  }
  if (target.dataset.equipmentGroup) {
    const filters = state;
    filters.equipmentGroups = target.checked ? [...filters.equipmentGroups, target.value] : filters.equipmentGroups.filter(group => group !== target.value);
    state.limit = 24; render(); return;
  }
  if (target.dataset.exerciseType) {
    const filters = state;
    filters.types = target.checked ? [...filters.types, target.value] : filters.types.filter(type => type !== target.value);
    state.limit = 24; render(); return;
  }
  if (target.dataset.filter) { state[target.dataset.filter] = target.value; state.limit = 24; render(); }
  if (target.dataset.item !== undefined) {
    const item = state.draft.items[Number(target.dataset.item)];
    const field = target.dataset.field;
    if (!item || !['sets','work','rest'].includes(field)) return;
    const value = Number(target.value);
    const candidate = {...item,[field]:value};
    if (!target.value || !validateItem(candidate)) {
      target.value = item[field];
      notify(i18n`Valeurs autorisées : 1 à ${MAX_SETS} séries, 5 à ${MAX_WORK} secondes par effort et 0 à 300 secondes de repos.`);
    } else { item[field] = value; persist(); render(); }
  }
});
app.addEventListener('error', event => {
  if (event.target.matches?.('.card-image')) event.target.hidden = true;
  else if (event.target.matches?.('.exercise-image img')) {
    event.target.hidden = true;
    const image = event.target.parentElement;
    const group = image.parentElement;
    image.classList.add('failed-image');
    group.classList.add('image-failed');
    if (!group.querySelector('img:not([hidden])')) group.classList.add('all-images-failed');
  }
  else if (event.target.matches?.('.detail-images img')) {
    event.target.alt = tr('Image indisponible : vérifiez votre connexion Internet.');
    event.target.classList.add('image-unavailable');
  }
}, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && (state.chart || state.detail)) { if (state.chart) state.chart = null; else state.detail = null; render(); }
});
window.addEventListener('pagehide', () => {
  if (!state.runner) return;
  persist();
});
if (state.runner && state.runner.timeline[state.runner.index]) {
  lastRunnerCheckpoint = Date.now();
  timerId = setInterval(tick, 200);
}
render();
