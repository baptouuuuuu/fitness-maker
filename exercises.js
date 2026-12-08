import data from './repdb-data.js';
import { legacyExercises } from './legacy-exercises.js';
import { EQUIPMENT_GROUPS, equipmentGroupsFor } from './equipment-audit.js';
import french from './repdb-fr.js';
import legacyEnglish from './legacy-en.js';
import additionalCatalogs from './additional-catalogs.js';

export { EQUIPMENT_GROUPS };

const categories = {back:'Dos',chest:'Pectoraux',core:'Abdominaux',full_body:'Corps entier',lower_arms:'Avant-bras',lower_legs:'Mollets',shoulders:'Épaules',upper_arms:'Bras',upper_legs:'Jambes'};
const muscles = {abductors:'Abducteurs',adductors:'Adducteurs',anterior_deltoid:'Épaules',biceps_brachii:'Biceps',brachialis:'Bras',brachioradialis:'Avant-bras',erector_spinae:'Dos',forearm_extensors:'Avant-bras',forearm_flexors:'Avant-bras',gastrocnemius:'Mollets',gluteus_maximus:'Fessiers',gluteus_medius:'Fessiers',hamstrings:'Ischio-jambiers',hip_flexors:'Fléchisseurs de hanche',infraspinatus_teres_minor:'Épaules',lateral_deltoid:'Épaules',latissimus_dorsi:'Grand dorsal',obliques:'Abdominaux',pectoralis_major:'Pectoraux',posterior_deltoid:'Épaules',quadratus_lumborum:'Dos',quadriceps:'Quadriceps',rectus_abdominis:'Abdominaux',rhomboids:'Haut du dos',soleus:'Mollets',tibialis_anterior:'Jambes',transverse_abdominis:'Abdominaux',trapezius:'Trapèzes',triceps_brachii:'Triceps'};
const equipmentNames = new Map(EQUIPMENT_GROUPS);
const weighted = new Set(['barbell','dumbbell','kettlebell','ez_bar','trap_bar','plates','medicine_ball','sandbag']);
const mobilityExercises = new Set(['bow-pose','dancer-pose','extended-side-angle','downward-dog-to-upward-dog','three-legged-dog','warrior-one','warrior-two']);
const dynamicMobilityExercises = new Set(['90-90-switch','cat-cow','downward-dog-pedal','downward-dog-to-low-lunge','half-kneeling-hip-flexor-rock','lateral-leg-swing','leg-swing-front-to-back','low-lunge-to-half-split','pilates-roll-down','pilates-saw','pilates-spine-twist','standing-forward-fold-to-half-lift','standing-side-bend-flow','thread-the-needle-flow','torso-twists','worlds-greatest-stretch']);
const imageBase = 'https://raw.githubusercontent.com/RepDB/exercise-dataset/f12da458a90f353a86c953f204304d5a8bd98275/';

const equipmentIds = new Set(EQUIPMENT_GROUPS.map(([id]) => id));

export function createAdditionalCatalog({prefix, entries, imageBase, equipmentAudit, translations = {}}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(prefix) || prefix === 'repdb' ||
      !Array.isArray(entries) || !/^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[a-f0-9]{40}\/$/.test(imageBase) ||
      !equipmentAudit || typeof equipmentAudit !== 'object') {
    throw new Error('Invalid additional exercise catalog configuration.');
  }
  const ids = new Set();
  return entries.map(e => {
    const groups = e && equipmentAudit[e.id];
    if (!e || typeof e.id !== 'string' || !e.id || ids.has(e.id) || typeof e.name !== 'string' || !e.name ||
        typeof e.bodyPart !== 'string' || typeof e.category !== 'string' ||
        !Array.isArray(e.muscles) || !e.muscles.every(muscle => typeof muscle === 'string') ||
        !Array.isArray(e.steps) || !e.steps.length || !e.steps.every(step => typeof step === 'string' && step) || !e.images ||
        !Array.isArray(groups) || !groups.length || groups.some(group => !equipmentIds.has(group)) ||
        (groups.includes('none') && groups.length !== 1) ||
        (e.equipment && !groups.includes(e.equipment)) ||
        ['start','peak','main'].some(key => e.images[key] && (typeof e.images[key] !== 'string' || e.images[key].startsWith('/') || e.images[key].split('/').includes('..')))) {
      throw new Error(`Invalid or unaudited additional exercise: ${e?.id}`);
    }
    ids.add(e.id);
    return makeExercise(e, prefix, imageBase, groups, translations[e.id]);
  });
}

function makeExercise(e, prefix, base, equipmentGroups, translation) {
  return {
  id:`${prefix}:${e.id}`, name:e.name, translations:translation ? {fr:translation} : {}, category:e.category === 'cardio' ? 'Cardio' : categories[e.bodyPart] || e.bodyPart,
  equipment:equipmentGroups.includes('none') ? 'Sans matériel' : weighted.has(e.equipment) ? 'Avec poids' : 'Autre matériel',
  equipmentGroups,
  equipmentDetail:equipmentGroups.map(group => equipmentNames.get(group)).join(' · '),
  muscles:[...new Set(e.muscles.map(m => muscles[m] || m))],
  types:[...(e.category === 'stretching' ? ['stretching'] : []), ...(mobilityExercises.has(e.id) || dynamicMobilityExercises.has(e.id) ? ['mobility'] : []), ...(!mobilityExercises.has(e.id) && ['strength','plyometrics','olympic'].includes(e.category) ? ['strength'] : [])],
  mobility:e.category === 'stretching' || mobilityExercises.has(e.id),
  movement:e.muscles[0], steps:e.steps, images:[...new Set([e.images.start, e.images.peak, e.images.main].filter(Boolean))].map(path => base + path)
  };
}

export const exercises = [
  ...data.map(e => makeExercise(e, 'repdb', imageBase, equipmentGroupsFor(e), french[e.id])),
  ...additionalCatalogs.flatMap(createAdditionalCatalog)
];
if (new Set(exercises.map(exercise => exercise.id)).size !== exercises.length) {
  throw new Error('Duplicate exercise identifiers in catalog.');
}

const catalogById = new Map([...legacyExercises, ...exercises].map(exercise => [exercise.id, exercise]));
export const exerciseById = id => catalogById.get(id);

const englishLabels = {
  'Dos':'Back', 'Pectoraux':'Chest', 'Abdominaux':'Abs', 'Corps entier':'Full body',
  'Avant-bras':'Forearms', 'Mollets':'Calves', 'Épaules':'Shoulders', 'Bras':'Arms',
  'Jambes':'Legs', 'Cou':'Neck', 'Abducteurs':'Abductors', 'Adducteurs':'Adductors',
  'Biceps':'Biceps', 'Fessiers':'Glutes', 'Ischio-jambiers':'Hamstrings',
  'Fléchisseurs de hanche':'Hip flexors', 'Grand dorsal':'Lats', 'Haut du dos':'Upper back',
  'Quadriceps':'Quadriceps', 'Trapèzes':'Traps', 'Triceps':'Triceps',
  'Élévateur de la scapula':'Levator scapulae', 'Dentelé antérieur':'Serratus anterior',
  'Rachis':'Spine', 'Sans matériel':'No equipment', 'Sans poids':'No weights',
  'Avec poids':'Weighted', 'Autre matériel':'Other equipment'
};
const englishEquipment = {
  none:'No equipment', mat:'Mat', ab_crunch_machine:'Ab crunch machine', ab_wheel:'Ab wheel',
  air_bike:'Air bike', assisted_pullup_machine:'Assisted pull-up machine',
  back_extension_machine:'Back extension machine', barbell:'Barbell', battle_rope:'Battle ropes',
  bicep_curl_machine:'Biceps curl machine', bicycle:'Bicycle', bosu_ball:'Bosu ball',
  cable:'Cable', chest_fly_machine:'Chest fly machine', chest_press_machine:'Chest press machine',
  captains_chair:"Captain's chair", climbing_rope:'Climbing rope', dip_machine:'Dip machine',
  dip_station:'Dip station', donkey_calf_raise_machine:'Donkey calf raise machine',
  dumbbell:'Dumbbells', elliptical:'Elliptical', ez_bar:'EZ bar', flat_bench:'Bench',
  glute_ham_developer:'Glute-ham developer', hack_squat:'Hack squat machine',
  hip_abduction_machine:'Hip abduction machine', hip_adduction_machine:'Hip adduction machine',
  hip_thrust_machine:'Hip thrust machine', jump_rope:'Jump rope', kettlebell:'Kettlebell',
  lat_pulldown_machine:'Lat pulldown machine', leg_curl:'Leg curl machine',
  leg_extension:'Leg extension machine', leg_press:'Leg press', loop_band:'Loop band',
  medicine_ball:'Medicine ball', parallettes:'Parallettes', pec_deck:'Pec deck',
  plate_loaded_dip_machine:'Plate-loaded dip machine',
  plate_loaded_lateral_raise_machine:'Plate-loaded lateral raise machine', plates:'Plates',
  plyo_box:'Plyometric box', preacher_curl_machine:'Preacher curl machine',
  pull_up_bar:'Pull-up bar', resistance_band:'Resistance band', reverse_fly_machine:'Reverse fly machine',
  rings:'Rings', rower:'Rower', sandbag:'Sandbag', seated_calf_raise_machine:'Seated calf raise machine',
  seated_row_machine:'Seated row machine', shoulder_press_machine:'Shoulder press machine',
  shrug_machine:'Shrug machine', ski_erg:'SkiErg', slam_ball:'Slam ball', sled:'Sled',
  smith_machine:'Smith machine', stability_ball:'Stability ball', stair_climber:'Stair climber',
  standing_calf_raise_machine:'Standing calf raise machine', stationary_bike:'Stationary bike',
  suspension_trainer:'Suspension trainer', trap_bar:'Trap bar', treadmill:'Treadmill',
  tricep_extension_machine:'Triceps extension machine', wall:'Wall', wall_ball:'Wall ball',
  wrist_roller:'Wrist roller'
};

// Keep the canonical English name and French filter metadata unchanged in storage.
export function localizeExercise(exercise, language) {
  if (!exercise) return exercise;
  if (language === 'fr') {
    return {...exercise, ...(exercise.translations?.fr || {})};
  }
  return {
    ...exercise,
    steps:legacyEnglish[exercise.id] || exercise.steps,
    category:englishLabels[exercise.category] || exercise.category,
    muscles:exercise.muscles.map(muscle => englishLabels[muscle] || muscle),
    equipment:englishLabels[exercise.equipment] || exercise.equipment,
    equipmentDetail:exercise.equipmentGroups
      ? exercise.equipmentGroups.map(group => englishEquipment[group] || group).join(' · ')
      : exercise.equipmentEnglish || exercise.equipmentDetail
  };
}
