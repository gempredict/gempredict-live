import {spawnSync} from 'node:child_process';
import {existsSync, writeFileSync} from 'node:fs';

if (process.env.VERCEL_ENV && (process.env.VERCEL_ENV!=='preview' ||
    process.env.VERCEL_GIT_COMMIT_REF!=='preview/app51-mobile')) {
  throw Error('APP5.1 web export is restricted to its isolated Preview branch.');
}
const result = spawnSync('npm',['--prefix','apps/mobile','run','export:web'],{
  stdio:'inherit',env:{...process.env,CI:'1',EXPO_OFFLINE:'1',EXPO_NO_TELEMETRY:'1',EXPO_NO_DOTENV:'1',
    EXPO_PUBLIC_APP51_WEB_PREVIEW:'true',EXPO_PUBLIC_GEMPREDICT_LIBRARY_PREVIEW_KEY:''},
});
if (result.error) throw result.error;
if (result.status!==0 || !existsSync('apps/mobile/dist-web/index.html')) throw Error('Expo web export failed.');
const value=process.env.VERCEL_GIT_COMMIT_SHA;
const commit=/^[a-f0-9]{40}$/.test(value || '')?value:null;
writeFileSync('apps/mobile/dist-web/preview-release.json',JSON.stringify({surface:'synthetic-app51',commit})+'\n');
