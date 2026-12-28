import {geminiCapturePilotBranch} from './geminiCapturePilot.mjs';

export function cq5SurfaceEnabled(env=process.env){
 return env.VERCEL==='1'&&env.VERCEL_ENV==='preview'&&
  env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch&&
  env.GEMPREDICT_GEMINI_SUPPLEMENTAL_CROPS==='true'&&env.GEMPREDICT_CQ5_SURFACE_PILOT==='true'&&
  env.GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK!=='true';
}
