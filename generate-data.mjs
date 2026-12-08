import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const input = process.argv[2];
if (!input || process.argv.length > 4) throw new Error('Usage: node generate-data.mjs path/to/exercises.json [output.js]');
const source = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(source.exercises)) throw new Error('Catalogue RepDB invalide.');
const data = source.exercises.map(e => ({
  id:e.id, name:e.name_en, bodyPart:e.body_part, category:e.category, equipment:e.equipment,
  muscles:e.primary_muscles || [], steps:e.instructions_en, images:e.images.flat
}));
const output = process.argv[3] ? resolve(process.argv[3]) : new URL('./repdb-data.js', import.meta.url);
await writeFile(output, `// Generated exercise data; see README.md for source, license and attribution.\nexport default ${JSON.stringify(data)};\n`);
