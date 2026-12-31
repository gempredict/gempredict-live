import {readFile,writeFile} from 'node:fs/promises';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const [template,fees,feeReference,engine,pierce,ember]=await Promise.all([
  read('./prototype.html'),
  read('../../data/grading/fees-2026-11-08.json'),
  read('../../lib/gradingFeeReference.mjs'),
  read('../../lib/gradingScenarios.mjs'),
  readFile(new URL('./assets/pierce.jpg',import.meta.url)),
  readFile(new URL('./assets/ember.jpg',import.meta.url)),
]);
// Inline the app's browser-compatible modules so the review file runs offline.
const inline=source=>source.replace(/^import .+;\r?\n/gm,'').replace(/^export /gm,'');
const code=[`const reference=${JSON.stringify(JSON.parse(fees))};`,inline(feeReference),inline(engine)].join('\n');
if (/<\/script/i.test(code)) throw new Error('Unexpected script boundary');
const output=process.argv[2];
if (!output) throw new Error('Supply the output HTML path');
const render=template.replace('/* UX2_ENGINE */',()=>code)
  .replaceAll('UX2_ART_PIERCE',`data:image/jpeg;base64,${pierce.toString('base64')}`)
  .replaceAll('UX2_ART_EMBER',`data:image/jpeg;base64,${ember.toString('base64')}`);
await writeFile(output,render);
