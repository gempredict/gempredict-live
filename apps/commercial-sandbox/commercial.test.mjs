import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCommercialLedger} from './ledger.mjs';
import {createSandboxServer} from './server.mjs';
import {defaultPolicy,validatePolicy} from './policy.mjs';

const ownerCode = 'synthetic-owner-code-only-for-testing';
const otherCode = 'synthetic-other-code-only-for-testing';
const id = n => 'fixture-request-'+String(n);
const seeded = options => {
  const ledger=createCommercialLedger(options);
  ledger.addFixture('owner',ownerCode);
  ledger.addFixture('other',otherCode);
  return ledger;
};

test('policy validates all tiers and rejects invalid or incomplete caps', () => {
  const base=validatePolicy(defaultPolicy);
  assert.equal(base.plans.free.scans,2);
  assert.equal(base.plans.collector.priceCents,499);
  assert.equal(base.plans.pro.scans,25);
  assert.throws(()=>validatePolicy({...base,siteMonthlyMicros:-1}),/invalid_sandbox_policy/);
  assert.throws(()=>validatePolicy({...base,plans:{...base.plans,free:{...base.plans.free,priceCents:1}}}),/invalid_sandbox_policy/);
  assert.throws(()=>validatePolicy({...base,plans:{free:base.plans.free}}),/invalid_sandbox_policy/);
});

test('simulated checkout is idempotent and restore derives from authoritative history', t => {
  const ledger=seeded();
  t.after(()=>ledger.close());
  const owner=ledger.signIn(ownerCode).token;
  const other=ledger.signIn(otherCode).token;
  assert.equal(ledger.changePlan(owner,'collector',id(1)).remaining,10);
  ledger.changePlan(owner,'pro',id(2));
  assert.equal(ledger.changePlan(owner,'collector',id(1)).tier,'pro');
  assert.throws(()=>ledger.changePlan(owner,'free',id(1)),/request_conflict/);
  assert.equal(ledger.restore(owner).tier,'pro');
  assert.equal(ledger.restore(other).tier,'free');
  assert.throws(()=>ledger.restore('forged-session'),/session_required/);
});

test('changing tier preserves account usage and new UTC periods do not reopen old requests', t => {
  let now=Date.parse('2027-01-31T23:57:00Z');
  const ledger=seeded({clock:()=>now});
  t.after(()=>ledger.close());
  const owner=ledger.signIn(ownerCode).token;
  ledger.changePlan(owner,'collector',id(9));
  for (const n of [1,2]) {
    ledger.reserve(owner,id(n),75000);
    ledger.settle('owner',id(n),61917);
  }
  assert.equal(ledger.changePlan(owner,'free',id(8)).remaining,0);
  assert.throws(()=>ledger.reserve(owner,id(3),75000),/allowance_exhausted/);
  now=Date.parse('2027-02-01T00:01:00Z');
  assert.equal(ledger.status(owner).remaining,2);
  assert.equal(ledger.reserve(owner,id(1),75000).replay,true);
  assert.equal(ledger.status(owner).used,0);
  assert.equal(ledger.reserve(owner,id(3),75000).replay,false);
});

test('reservation is durable, counts pending spend across connections and releases only verified unused budget',t=>{
  const directory=mkdtempSync(join(tmpdir(),'gempredict-app4-test-'));
  const config={filename:join(directory,'lab.sqlite'),policy:{...defaultPolicy,siteMonthlyMicros:140000}};
  const a=seeded(config);
  const b=createCommercialLedger(config);
  t.after(()=>{a.close();b.close();rmSync(directory,{recursive:true,force:true});});
  const owner=a.signIn(ownerCode).token;
  const other=b.signIn(otherCode).token;
  assert.throws(()=>a.reserve(owner,id(0),75001),/per_scan_limit/);
  assert.equal(a.reserve(owner,id(1),75000).status,'reserved');
  assert.equal(b.reserve(owner,id(1),75000).replay,true);
  assert.throws(()=>b.reserve(other,id(1),75000),/sandbox_spend_limit/);
  assert.equal(b.settle('owner',id(1),61917),'completed');
  assert.throws(()=>b.settle('owner',id(1),0),/reservation_missing/);
  assert.equal(b.reserve(other,id(1),75000).replay,false);
  assert.equal(a.settle('other',id(1),null),'usage_unknown');
  assert.equal(a.status(other).estimatedMicros,75000);
});

test('account and site limits are separate and deletion cannot free shared spend',t=>{
  const plans={...defaultPolicy.plans,free:{...defaultPolicy.plans.free,capMicros:74000}};
  const ledger=seeded({policy:{...defaultPolicy,plans,siteMonthlyMicros:75000}});
  t.after(()=>ledger.close());
  const owner=ledger.signIn(ownerCode).token;
  assert.throws(()=>ledger.reserve(owner,id(1),75000),/account_spend_limit/);
  ledger.changePlan(owner,'collector',id(2));
  ledger.reserve(owner,id(1),75000);
  ledger.settle('owner',id(1),75000);
  const sibling=ledger.signIn(ownerCode).token;
  const other=ledger.signIn(otherCode).token;
  assert.throws(()=>ledger.deleteAccount(owner,otherCode,'DELETE'),/deletion_not_confirmed/);
  assert.throws(()=>ledger.deleteAccount(owner,ownerCode,'delete'),/deletion_not_confirmed/);
  ledger.deleteAccount(owner,ownerCode,'DELETE');
  for (const token of [owner,sibling]) assert.throws(()=>ledger.status(token),/session_required/);
  ledger.addFixture('owner',ownerCode);
  assert.throws(()=>ledger.signIn(ownerCode),/invalid_access_code/);
  ledger.changePlan(other,'pro',id(2));
  assert.throws(()=>ledger.reserve(other,id(1),75000),/sandbox_spend_limit/);
});

test('expired, signed-out and rotated sessions cannot read the account',t=>{
  let now=Date.now();
  const ledger=seeded({clock:()=>now});
  t.after(()=>ledger.close());
  const owner=ledger.signIn(ownerCode).token;
  const sibling=ledger.signIn(ownerCode).token;
  ledger.signOut(owner);
  assert.throws(()=>ledger.status(owner),/session_required/);
  assert.equal(ledger.status(sibling).tier,'free');
  const rotated=ledger.signIn(ownerCode).token;
  ledger.addFixture('owner',ownerCode+'-rotated');
  assert.throws(()=>ledger.status(rotated),/session_required/);
  const valid=ledger.signIn(ownerCode+'-rotated').token;
  now+=60*60000;
  assert.throws(()=>ledger.status(valid),/session_required/);
});

test('HTTP simulator ignores caller cost/owner claims and concurrent retries spend once',async t=>{
  const ledger=seeded();
  const server=createSandboxServer({ledger});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));ledger.close();});
  const api=(action,{method='POST',token,data={},source=origin}={})=>fetch(origin+'/_commercial/'+action,{
    method,headers:{'Content-Type':'application/json',Origin:source,...(token?{Authorization:'Bearer '+token}:{})},
    body:method==='GET'?undefined:JSON.stringify(data),
  });
  assert.equal((await api('session',{source:'https://elsewhere.test',data:{code:ownerCode}})).status,403);
  const signIn=await api('session',{data:{code:ownerCode}});
  assert.equal(signIn.headers.get('cache-control'),'no-store');
  const {token}=await signIn.json();
  assert.equal((await api('restore',{data:{tier:'pro'}})).status,401);
  assert.equal((await (await api('restore',{token,data:{tier:'pro'}})).json()).tier,'free');
  const responses=await Promise.all(Array.from({length:5},()=>api('scan',{token,data:{id:id(1),cost:0,owner:'other'}})));
  const values=await Promise.all(responses.map(r=>r.json()));
  assert.equal(values.filter(v=>!v.replayed).length,1);
  assert.ok(values.every(v=>v.account.used===1&&v.account.estimatedMicros===61917));
  assert.equal((await api('scan',{token,data:{id:id(2)}})).status,200);
  const over=await api('scan',{token,data:{id:id(3)}});
  assert.equal(over.status,429);
  assert.equal((await over.json()).error,'allowance_exhausted');
  assert.equal((await api('account',{method:'DELETE',token,data:{code:ownerCode,confirmation:'DELETE'}})).status,200);
  assert.equal((await api('restore',{token})).status,401);
});
