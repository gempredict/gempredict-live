import {readFile,writeFile} from 'node:fs/promises';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const [template,fees,feeReference,engine]=await Promise.all([
  read('./prototype.html'),
  read('../../data/grading/fees-2026-11-08.json'),
  read('../../lib/gradingFeeReference.mjs'),
  read('../../lib/gradingScenarios.mjs'),
]);
// Inline the app's browser-compatible modules so the review file runs offline.
const inline=source=>source.replace(/^import .+;\r?\n/gm,'').replace(/^export /gm,'');
const code=[`const reference=${JSON.stringify(JSON.parse(fees))};`,inline(feeReference),inline(engine)].join('\n');
if (/<\/script/i.test(code)) throw new Error('Unexpected script boundary');
const output=process.argv[2];
if (!output) throw new Error('Supply the output HTML path');
await writeFile(output,template.replace('/* UX2_ENGINE */',()=>code));
