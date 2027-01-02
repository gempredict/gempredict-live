import assert from 'node:assert/strict';
import test from 'node:test';
import {MAX_IMAGE_BYTES, MAX_UPLOAD_BYTES} from '../../lib/analysisPhotoContract.mjs';
import {compareScanSale} from '../../lib/scanToSalesIdentity.mjs';
import {nativePredictionForm, prepareNativePair, rehearsalReport} from './nativeScan.mjs';
import {projectNativeReport} from './reportProjection.mjs';

const jpg = marker=>Uint8Array.of(255,216,255,marker,255,217);
const pair = {front:{uri:'file:///front.jpg',width:1200,height:1600},back:{uri:'file:///back.jpg',width:1200,height:1600}};
const read = photo=>Promise.resolve(photo.uri.includes('front')?jpg(1):jpg(2));

test('prepared native pair retains exact bytes and the existing multipart field names',async ()=>{
  const frontBack=await prepareNativePair(pair,read);
  const form=nativePredictionForm(frontBack,'sports');
  assert.deepEqual([...form.keys()],['mode','cardType','image','backImage']);
  assert.equal(form.get('mode'),'full');
  assert.deepEqual(new Uint8Array(await form.get('image').arrayBuffer()),jpg(1));
  assert.deepEqual(new Uint8Array(await form.get('backImage').arrayBuffer()),jpg(2));
  assert.ok((await new Response(form).arrayBuffer()).byteLength<MAX_UPLOAD_BYTES);
  assert.throws(()=>nativePredictionForm(frontBack,'unknown'),/category_required/);
});

test('native checks reject duplicates, unprepared photos and unsupported formats',async ()=>{
  await assert.rejects(prepareNativePair({...pair,back:pair.front},read),/distinct_photos_required/);
  await assert.rejects(prepareNativePair(pair,async()=>jpg(1)),/distinct_photos_required/);
  await assert.rejects(prepareNativePair({...pair,front:{...pair.front,width:3000}},read),/photo_needs_preparation/);
  await assert.rejects(prepareNativePair(pair,async()=>new Uint8Array(MAX_IMAGE_BYTES+1)),/photo_needs_preparation/);
  await assert.rejects(prepareNativePair(pair,async()=>Uint8Array.of(1,2,3)),/unsupported_photo_format/);
});

test('saved snapshot projection keeps only asking research and shows independent grade withholding',()=>{
  const card=projectNativeReport({id:'fixture',name:'Synthetic card'},{
    imageAnalysis:{inspectedSides:['front']},rawValue:100,completedSales:[{amount:200}],
    canonicalCard:{brandSet:'Fixture',parallel:'Numbered parallel'},
    savedListingView:{candidates:[{title:'Asking only',amount:40,currency:'USD'},{title:'Missing price',amount:null,currency:'USD'}],
      qualified:[{title:'Exclude',amount:999,currency:'USD'}]},
  });
  assert.equal(card.identity.printing,'Proposed: Numbered parallel — unverified');
  assert.deepEqual(card.asking,[{title:'Asking only',amount:40,currency:'USD'}]);
  assert.equal(card.grade,null);
  assert.equal(card.completedSales,undefined);
  assert.equal(card.rawValue,undefined);
  assert.match(card.condition[0].back,/photo unavailable/);
  assert.equal(rehearsalReport('pokemon').grade,null);
});

test('accepted sports matcher rejects a conflicting parallel or qualifier in native fixture context',()=>{
  const target={category:'sports',year:'2025',set:'Bowman Chrome Prospects',number:'BCP-79',
    subjects:['Kevin McGonigle'],parallel:'Reptilian Refractor'};
  const prefix='2025 Bowman Chrome Prospects Kevin McGonigle #BCP-79 ';
  const match=title=>compareScanSale(target,{title:prefix+title},'PSA 10',{strictTitle:true});
  assert.equal(match('Reptilian Refractor PSA 10').strongTitle,true);
  assert.equal(match('Refractor PSA 10').strongTitle,undefined);
  assert.ok(match('Blue Geo /150 PSA 10').mismatches.includes('parallel'));
  assert.ok(match('Reptilian Refractor PSA 10 (OC)').mismatches.includes('grade'));
});

test('accepted Pokémon matcher keeps collector fractions and foil treatments distinct',()=>{
  const target={category:'pokemon',year:'2019',set:'Unified Minds',number:'155/236',subjects:['Fraxure'],parallel:'Reverse Holo',finish:'reverse holo'};
  const match=title=>compareScanSale(target,{title:'2019 Unified Minds Fraxure '+title},'PSA 10',{strictTitle:true});
  assert.equal(match('#155/236 Reverse Holo PSA 10').status,'plausible_unverified');
  assert.ok(match('#155/0235 Reverse Holo PSA 10').mismatches.includes('card_number'));
  assert.ok(match('#155/236 Holo PSA 10').mismatches.includes('parallel'));
});
