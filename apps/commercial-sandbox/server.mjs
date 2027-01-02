import {createServer} from 'node:http';
import {createReadStream, readFileSync, realpathSync, statSync} from 'node:fs';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCommercialLedger, SandboxError} from './ledger.mjs';

const contentType = {
  '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml',
  '.css':'text/css; charset=utf-8', '.json':'application/json', '.woff2':'font/woff2',
};

function json(res,status,body) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0]!=='application/json') throw new SandboxError('json_required',415);
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    length += chunk.length;
    if (length>4096) throw new SandboxError('payload_too_large',413);
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data!=='object' || Array.isArray(data)) throw Error();
    return data;
  } catch {
    throw new SandboxError('invalid_json',400);
  }
}

function serveWeb(req,res,path,root) {
  if (!root || req.method!=='GET' || !(/^\/(?:_expo|assets)\//.test(path) || path==='/')) {
    return json(res,404,{error:'not_found'});
  }
  try {
    const file = realpathSync(resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path))));
    if (!file.startsWith(root+sep) || !statSync(file).isFile() || !contentType[extname(file)]) {
      throw Error('missing');
    }
    res.writeHead(200,{'Content-Type':contentType[extname(file)],'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'"});
    createReadStream(file).on('error',() => res.destroy()).pipe(res);
  } catch {
    json(res,404,{error:'not_found'});
  }
}

// Standalone loopback lab. Never registered in Next.js and no provider client exists here.
export function createSandboxServer({ledger, webRoot} = {}) {
  const root = webRoot ? realpathSync(webRoot) : null;
  return createServer({requestTimeout:10000, headersTimeout:10000},async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    const origin = 'http://127.0.0.1:'+req.socket.localPort;
    if (req.headers.host!==origin.slice(7)) return json(res,403,{error:'local_host_required'});
    try {
      const url = new URL(req.url,origin);
      if (url.origin!==origin) throw new SandboxError('local_host_required',403);
      const path = url.pathname;
      if (!path.startsWith('/_commercial/')) return serveWeb(req,res,path,root);
      if (req.method!=='GET' && req.headers.origin!==origin) throw new SandboxError('same_origin_required',403);
      const token = req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];
      switch (req.method+' '+path) {
        case 'GET /_commercial/plans': return json(res,200,ledger.plans());
        case 'GET /_commercial/account': return json(res,200,ledger.status(token));
        case 'POST /_commercial/session': {
          const {code} = await readJson(req);
          return json(res,200,ledger.signIn(code));
        }
        case 'POST /_commercial/plan': {
          const {tier,id} = await readJson(req);
          return json(res,200,ledger.changePlan(token,tier,id));
        }
        case 'POST /_commercial/restore': return json(res,200,ledger.restore(token));
        case 'POST /_commercial/sign-out': {
          ledger.signOut(token);
          return json(res,200,{signedOut:true});
        }
        case 'DELETE /_commercial/account': {
          const {code,confirmation} = await readJson(req);
          ledger.deleteAccount(token,code,confirmation);
          return json(res,200,{deleted:true});
        }
        case 'POST /_commercial/scan': {
          const {id} = await readJson(req);
          // Trusted fixed fixture. Neither the client nor a plan chooses the cost bound.
          const reservation = ledger.reserve(token,id,75000);
          const status = reservation.replay ? reservation.status : ledger.settle(reservation.account,id,61917);
          return json(res,200,{status,replayed:reservation.replay,account:ledger.status(token)});
        }
        default: return json(res,404,{error:'not_found'});
      }
    } catch (error) {
      if (!res.headersSent) json(res,error instanceof SandboxError ? error.status : 503,
        {error:error instanceof SandboxError ? error.message : 'sandbox_unavailable'});
    }
  });
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  process.umask(0o077);
  const base = dirname(fileURLToPath(import.meta.url));
  const policyPath = process.env.GEMPREDICT_APP4_POLICY_FILE;
  const filename = process.env.GEMPREDICT_APP4_SQLITE_FILE || ':memory:';
  const ledger = createCommercialLedger({filename,policy:policyPath ? JSON.parse(readFileSync(policyPath,'utf8')) : undefined});
  ledger.addFixture('local-owner',process.env.GEMPREDICT_APP4_ACCESS_CODE);
  const server = createSandboxServer({ledger,webRoot:resolve(base,'../mobile/dist-web')});
  server.listen(3284,'127.0.0.1',() => console.log('GemPredict billing simulator: http://127.0.0.1:3284'));
}
