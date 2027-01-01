import {geminiCapturePilotBranch} from './geminiCapturePilot.mjs';
import {diagnosticSession} from './scanDiagnosticsAuth.mjs';

export function gr6IntakeExpiry(req,env=process.env,now=Date.now()) {
 if (req?.method!=='GET'||env.VERCEL_GIT_COMMIT_REF!==geminiCapturePilotBranch) return null;
 return diagnosticSession(req,env,now)?.exp??null;
}
