import {createHash, randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {defaultPolicy, publicPlans, tierIds, validatePolicy} from './policy.mjs';

export class SandboxError extends Error {
  constructor(code, status) { super(code); this.status = status; }
}

const digest = value => createHash('sha256').update(value).digest('hex');
const authCode = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{32,96}$/.test(value);
const requestId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{16,96}$/.test(value);
const accountId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{2,48}$/.test(value);
const periodAt = time => new Date(time).toISOString().slice(0, 7);
const sessionTtl = 60 * 60 * 1000;

export function createCommercialLedger({
  filename = ':memory:', policy = defaultPolicy, clock = Date.now,
} = {}) {
  const rules = validatePolicy(policy);
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS deleted_fixtures (id TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, code_hash TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS simulated_billing (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      request_id TEXT NOT NULL, tier TEXT NOT NULL CHECK(tier IN ('free','collector','pro')),
      period TEXT NOT NULL, sequence INTEGER PRIMARY KEY,
      UNIQUE(account,request_id)
    );
    CREATE TABLE IF NOT EXISTS scans (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      attempt_id TEXT NOT NULL, period TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>=0),
      status TEXT NOT NULL CHECK(status IN ('reserved','completed','usage_unknown')),
      UNIQUE(account,attempt_id)
    );
    CREATE INDEX IF NOT EXISTS scans_account_period ON scans(account,period);
    CREATE TABLE IF NOT EXISTS spend_totals (period TEXT PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount>=0));
  `);
  const prepare = sql => db.prepare(sql);
  const accountFor = prepare('SELECT account FROM sessions WHERE token_hash=? AND expires_at>?');
  const byCode = prepare('SELECT id FROM accounts WHERE code_hash=?');
  const effectivePlan = prepare('SELECT tier FROM simulated_billing WHERE account=? AND period=? ORDER BY sequence DESC LIMIT 1');
  const accountUsage = prepare('SELECT count(*) AS used,coalesce(sum(amount),0) AS spend FROM scans WHERE account=? AND period=?');
  const totalSpend = prepare('SELECT amount FROM spend_totals WHERE period=?');
  const addTotal = prepare(`INSERT INTO spend_totals VALUES(?,?) ON CONFLICT(period) DO UPDATE SET amount=amount+excluded.amount`);
  const priorScan = prepare('SELECT period,amount,status FROM scans WHERE account=? AND attempt_id=?');
  const priorBilling = prepare('SELECT tier FROM simulated_billing WHERE account=? AND request_id=?');
  const knownPlans = publicPlans(rules.plans);

  function transaction(run) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = run();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function owner(token, now) {
    const found = authCode(token) && accountFor.get(digest(token),now);
    if (!found) throw new SandboxError('session_required',401);
    return found.account;
  }

  function status(account,period) {
    const tier = effectivePlan.get(account,period)?.tier ?? 'free';
    const {used,spend} = accountUsage.get(account,period);
    const plan = rules.plans[tier];
    return { mode:'simulation', tier, period, used, remaining:Math.max(0,plan.scans-used), estimatedMicros:spend };
  }

  function withOwner(token, run) {
    return transaction(() => {
      const now = clock();
      return run(owner(token,now),periodAt(now));
    });
  }

  return {
    plans: () => ({mode:'simulation',plans:knownPlans}),
    addFixture(id, code) {
      if (!accountId(id) || !authCode(code)) throw Error('invalid_sandbox_account');
      transaction(() => {
        if (prepare('SELECT 1 FROM deleted_fixtures WHERE id=?').get(id)) return;
        const hashed = digest(code);
        const previous = prepare('SELECT code_hash FROM accounts WHERE id=?').get(id);
        if (previous?.code_hash===hashed) return;
        prepare(`INSERT INTO accounts VALUES(?,?) ON CONFLICT(id) DO UPDATE SET code_hash=excluded.code_hash`).run(id,hashed);
        prepare('DELETE FROM sessions WHERE account=?').run(id);
      });
    },
    signIn(code) {
      return transaction(() => {
        const account = authCode(code) && byCode.get(digest(code))?.id;
        if (!account) throw new SandboxError('invalid_access_code',401);
        const now = clock();
        const token = randomBytes(32).toString('base64url');
        prepare('DELETE FROM sessions WHERE expires_at<=?').run(now);
        prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),account,now+sessionTtl);
        return {token, account:status(account,periodAt(now))};
      });
    },
    status: token => withOwner(token,status),
    // Restore reads the simulated store's authoritative history. Client data cannot install an entitlement.
    restore: token => withOwner(token,status),
    changePlan(token, tier, id) {
      if (!tierIds.includes(tier) || !requestId(id)) throw new SandboxError('invalid_checkout',400);
      return withOwner(token,(account,period) => {
        const previous = priorBilling.get(account,id);
        if (previous && previous.tier!==tier) throw new SandboxError('request_conflict',409);
        if (!previous) prepare('INSERT INTO simulated_billing(account,request_id,tier,period) VALUES(?,?,?,?)').run(account,id,tier,period);
        return status(account,period);
      });
    },
    reserve(token,id,boundMicros) {
      if (!requestId(id)) throw new SandboxError('invalid_scan',400);
      return withOwner(token,(account,period) => {
        const replay = priorScan.get(account,id);
        if (replay) return {account,replay:true,status:replay.status};
        if (!Number.isSafeInteger(boundMicros) || boundMicros<=0 || boundMicros>rules.perScanMicros) {
          throw new SandboxError('per_scan_limit',429);
        }
        const current = status(account,period);
        if (current.remaining<=0) throw new SandboxError('allowance_exhausted',429);
        if (current.estimatedMicros+boundMicros>rules.plans[current.tier].capMicros) throw new SandboxError('account_spend_limit',429);
        if ((totalSpend.get(period)?.amount ?? 0)+boundMicros>rules.siteMonthlyMicros) throw new SandboxError('sandbox_spend_limit',429);
        prepare('INSERT INTO scans VALUES(?,?,?,?,?)').run(account,id,period,boundMicros,'reserved');
        addTotal.run(period,boundMicros);
        return {account,replay:false,status:'reserved'};
      });
    },
    settle(account,id,actualMicros) {
      return transaction(() => {
        const request = priorScan.get(account,id);
        if (!request || request.status!=='reserved') throw new SandboxError('reservation_missing',409);
        const known = Number.isSafeInteger(actualMicros) && actualMicros>=0 && actualMicros<=request.amount;
        const amount = known ? actualMicros : request.amount;
        const state = known ? 'completed' : 'usage_unknown';
        prepare('UPDATE scans SET amount=?,status=? WHERE account=? AND attempt_id=?').run(amount,state,account,id);
        prepare('UPDATE spend_totals SET amount=amount+? WHERE period=?').run(amount-request.amount,request.period);
        return state;
      });
    },
    signOut(token) {
      withOwner(token,() => prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token)));
    },
    deleteAccount(token, code, confirmation) {
      withOwner(token,account => {
        const confirmed = confirmation==='DELETE' && authCode(code) && byCode.get(digest(code))?.id===account;
        if (!confirmed) throw new SandboxError('deletion_not_confirmed',403);
        prepare('INSERT INTO deleted_fixtures VALUES(?)').run(account);
        prepare('DELETE FROM accounts WHERE id=?').run(account);
      });
    },
    close: () => db.close(),
  };
}
