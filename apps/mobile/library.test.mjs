import assert from 'node:assert/strict';
import test from 'node:test';
import { libraryConfiguration, libraryPreviewOrigin, readLibraryPage, readLibraryReport, secureSessionStorage, verifiedLibraryOwner } from './library.mjs';

const owner = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const id = '20000000-0000-4000-8000-000000000001';
const key = 'sb_publishable_NativeFixtureOnly_123456';
const signal = new AbortController().signal;
const row = {
  id, owner_id: owner, card_name:'Synthetic Card', category:'sports', schema_version: 1,
  payload:{success:true,imageAnalysis:{},financialDecision:{},savedListingView:{candidates:[],qualified:[]},secret:'excluded'},
};

function client(response) {
  const calls = [];
  const query = {
    then(ok,reject) { return Promise.resolve(response).then(ok,reject); },
    maybeSingle() { calls.push(['maybeSingle']); return Promise.resolve(response); },
  };
  for (const method of ['select','eq','order','range','abortSignal']) {
    query[method] = (...args) => { calls.push([method,...args]); return query; };
  }
  return { calls, from(name) { calls.push(['from',name]); return query; } };
}

test('native activation accepts only a publishable key for the pinned Preview project', () => {
  for (const platform of ['ios','android']) {
    assert.deepEqual(libraryConfiguration(platform,key),{origin:libraryPreviewOrigin,publishableKey:key});
    for (const invalid of [null,'sb_secret_abc','jwt.token.format',` ${key}`]) {
      assert.equal(libraryConfiguration(platform,invalid),null);
    }
  }
  assert.equal(libraryConfiguration('web',key),null);
});

test('read-only paging scopes the SELECT by owner and rejects a returned row from another account',async () => {
  const db=client({data:[row]});
  assert.equal((await readLibraryPage(db,owner,1,signal)).cards[0].id,id);
  assert.deepEqual(db.calls.find(call=>call[0]==='eq'),['eq','owner_id',owner]);
  assert.deepEqual(db.calls.find(call=>call[0]==='range'),['range',25,50]);
  assert.equal(db.calls.some(call=>call[0]==='select'&&call[1].includes('payload')),false);
  await assert.rejects(readLibraryPage(client({data:[{...row,owner_id:other}]}),owner,0,signal),/library_unavailable/);
});

test('opening a report requires ownership, exact ID and a valid saved-report schema',async () => {
  const db=client({data:row});
  const report=await readLibraryReport(db,owner,id,signal);
  assert.equal(report.name,'Synthetic Card');
  assert.equal(report.grade,null);
  assert.equal(report.payload,undefined);
  assert.equal(report.secret,undefined);
  assert.deepEqual(db.calls.filter(call=>call[0]==='eq'),[['eq','owner_id',owner],['eq','id',id]]);
  assert.equal(await readLibraryReport(client({data:{...row,owner_id:other}}),owner,id,signal),null);
  await assert.rejects(readLibraryReport(client({data:{...row,schema_version:2}}),owner,id,signal),/unsupported_report_version/);
});

test('owner verification uses the authenticated server response rather than a locally stored claim',async () => {
  assert.equal(await verifiedLibraryOwner({auth:{getUser:async()=>({data:{user:{id:owner}}})}}),owner);
  assert.equal(await verifiedLibraryOwner({auth:{getUser:async()=>({error:{status:401},data:{user:{id:owner}}})}}),null);
});

test('secure storage fails closed and clears the previous token when a write fails',async () => {
  const values=new Map();
  const storage = secureSessionStorage({
    getItemAsync:async name=>values.get(name)??null,
    setItemAsync:async (name,value)=>{
      if(value==='oversized')throw Error('too_large');
      values.set(name,value);
    },
    deleteItemAsync:async name=>values.delete(name),
  },{});
  await storage.setItem('session','synthetic-old');
  assert.equal(await storage.getItem('session'),'synthetic-old');
  await assert.rejects(storage.setItem('session','oversized'),/secure_storage_unavailable/);
  assert.equal(await storage.getItem('session'),null);
});
