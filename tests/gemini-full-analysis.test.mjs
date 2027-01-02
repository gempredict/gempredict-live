import {createHash} from 'node:crypto';
import {collectorGradeBranch,collectorGradeMethod} from '../lib/collectorGrade.mjs';
import {practicalDamageFindings} from '../lib/preliminaryPsa.mjs';
import {tentativePsaBranch,tentativePsaMethod} from '../lib/preliminaryPsa.mjs';
import {practicalPsaBranch, practicalPsaMethod} from '../lib/preliminaryPsa.mjs';
import {gemMintCenteringConcern, preliminaryPsaBranch} from '../lib/preliminaryPsa.mjs';
import {createSavedSnapshot,readSavedSnapshot} from '../lib/savedReportSnapshot.mjs';
import { retainSportsVisionEvidence } from '../lib/visionResponsePolicy.mjs';
import { renderReports } from './helpers/renderReports.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { ApiError, GoogleGenAI } from '@google/genai';
import { GEMINI_MODEL, GEMINI_MAX_OUTPUT, parseGeminiAnalysis, requestGeminiAnalysis } from '../lib/geminiFullAnalysis.mjs';
import { protectFinancialReport } from '../lib/financialSafety.mjs';
import { sportsIdentityEvidence } from '../lib/sportsIdentityEvidence.mjs';
import { providerFailure } from '../lib/scanFailures.mjs';
import { normalizeMobileImage } from '../lib/mobileImages.mjs';
import { validateAnalysisImage } from '../lib/uploadValidation.mjs';
import { authorizeDiagnosticOwner, readDiagnosticTicket, SCAN_HEADER, TICKET_HEADER } from '../lib/scanDiagnosticsAuth.mjs';
import { runScan } from './helpers/reconciliationPipeline.mjs';
import {nativePredictionForm,prepareNativePair} from '../apps/mobile/nativeScan.mjs';
import {readLibraryReport} from '../apps/mobile/library.mjs';

const countFetch = async () => Response.json({totalTokens:2621});
const env = {
  GEMPREDICT_GEMINI_PRICING_VERIFIED_THROUGH: new Date(Date.now()+86400000).toISOString().slice(0,10),
  VERCEL: '1', VERCEL_ENV: 'preview', GEMPREDICT_GEMINI_FULL_ANALYSIS: 'true',
  VISION_BENCH_GEMINI_KEY: 'synthetic-test-only',
  GEMPREDICT_GEMINI_INPUT_USD_PER_MILLION: '0.10',
  GEMPREDICT_GEMINI_OUTPUT_USD_PER_MILLION: '0.40',
  GEMPREDICT_GEMINI_MAX_SCAN_USD: '0.20',
};
const diagnosticsEnv = {
  VERCEL_GIT_COMMIT_REF: 'feature/gemini-primary-phase5a',
  VERCEL_GIT_COMMIT_SHA: 'b'.repeat(40),
  VERCEL_GIT_REPO_OWNER: 'gempredict', VERCEL_GIT_REPO_SLUG: 'gempredict-live',
  VERCEL_PROJECT_ID: 'prj_hu0Q2BybH0PskmTxFaEkz1NVtus4',
  GEMPREDICT_PREVIEW_SCAN_DIAGNOSTICS_ENABLED: 'true',
  GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY: 'ab'.repeat(32),
  GEMPREDICT_SCAN_DIAGNOSTICS_SIGNING_KEY: 'cd'.repeat(32),
};
const makePhoto = (width, height, color) => sharp({create:{width,height,channels:3,background:color}}).jpeg().toBuffer();
const front = await makePhoto(1152, 1536, '#abcdfe');
const back = await makePhoto(300, 400, '#fedcba');
const images = [{ side: 'front', buffer: front, mimeType: await validateAnalysisImage(front) },
  { side: 'back', buffer: back, mimeType: await validateAnalysisImage(back) }];
const observed = evidence => ({status:'apparent',evidence});
const notAssessed = evidence => ({status:'not_assessable',evidence});

function observations(side) {
  return [
    ...['top_left','top_right','bottom_left','bottom_right'].map(location =>
      ({side,region:'corner_'+location,...observed('No obvious corner wear visible.')})),
    ...['top','bottom','left','right'].map(location =>
      ({side,region:'edge_'+location,...observed('No obvious edge wear visible.')})),
    {side,region:'centering',...notAssessed('Camera angle limits border comparison.')},
  ];
}

function mark(payload, side, region, finding) {
  Object.assign(payload.observations.find(row=>row.side===side&&row.region===region),finding);
}

function output({ subjects, set, number, year, parallel, serial = null, foil = null, autograph = null, subset = null }) {
  const readings = subjects.map(text => ({field:'subject',text,certainty:'clear',side:'front',area:'name'}));
  readings.push({field:'cardNumber',text:number,certainty:'clear',side:'front',area:'collector_line'});
  if (serial) readings.push({field:'serialNumber',text:serial,certainty:'clear',side:'back',area:'body_text'});
  return {
    identity: {
      facts: Object.entries({
        identifiedSubject: subjects.join(' / '), identifiedBrandSet:set, identifiedCardNumber:number,
        identifiedLanguage:'English', identityNotes:'Proposed identity awaiting catalog reconciliation.',
        ...(year?{identifiedYear:year}:{}), ...(parallel?{identifiedParallel:parallel}:{}),
        ...(serial?{identifiedSerialNumber:serial}:{}), ...(subset?{subset}:{}),
        ...(autograph?{autographType:autograph}:{}), ...(foil?{foilTreatment:foil}:{}),
      }).map(([field,value])=>({field,value})),
      subjects, readings,
    },
    photos: ['front','back'].map(side=>({side,status:'expected'})),
    observations: ['front','back'].flatMap(observations),
  };
}
function response(payload, finishReason = 'STOP') {
  return {candidates:[{finishReason,content:{parts:[{text:JSON.stringify(payload)}]}}],
    usageMetadata:{promptTokenCount:1400,candidatesTokenCount:800,thoughtsTokenCount:130}};
}
const cards = [
  { subjects:['Fraxure'], set:'Unified Minds', number:'155/236', year:'2019', parallel:'Reverse Holo', category:'pokemon' },
  { subjects:['Snivy'], set:"McDonald's Collection", number:'5/25', year:'2021', parallel:'Confetti Holo', category:'pokemon' },
  { subjects:['Shohei Ohtani','Kyle Tucker'], set:'Topps Update', number:'US102', year:null, parallel:'Green Diamante Foil', serial:'96/99', foil:'Diamante pattern', category:'sports' },
  { subjects:['Josh Dix'], set:'Bowman University', number:'PA-JD', year:null, parallel:'Green Border', serial:'41/99', autograph:'sticker', subset:'Paper retail auto', category:'sports' },
];

for (const card of cards) {
  test(`synthetic ${card.subjects.join(' / ')} result retains identity and qualified condition without granting financial trust`, () => {
    const payload = output(card);
    mark(payload,'back','corner_bottom_right',observed('Corner whitening along the outline.'));
    if(card.number === '155/236') {
      mark(payload,'front','edge_right',observed('Edge chipping near the bottom.'));
      payload.observations.push({side:'front',region:'surface',location:'lower foil',status:'possible',evidence:'Fine surface scratches.'});
    }
    if (card.subjects.length > 1) {
      payload.photos[0].limitations=['sleeve'];
      payload.observations.push({side:'front',region:'surface',location:'center surface', ...notAssessed('Holder reflection obscures surface.')});
    }
    const analysis = parseGeminiAnalysis(response(payload), ['front','back'], card.category);
    const safe = protectFinancialReport({imageAnalysis:{...analysis,inspectedSides:['front','back']}});
    assert.equal(safe.imageAnalysis.identifiedSubject,card.subjects.join(' / '));
    assert.equal(safe.imageAnalysis.identifiedCardNumber,card.number);
    assert.equal(safe.imageAnalysis.identifiedBrandSet,card.set);
    assert.equal(safe.imageAnalysis.identifiedParallel,card.parallel);
    assert.equal(safe.imageAnalysis.identifiedSerialNumber,card.serial ?? null);
    assert.equal(safe.imageAnalysis.worthGrading,null);
    assert.equal(safe.financialDecision.allowed,false);
    assert.ok(safe.imageAnalysis.modelPhotoNotes.some(note=>note.side==='back'&&note.text.includes('whitening')));
    assert.equal(safe.imageAnalysis.visualObservations.length,0);
    if(card.subjects.length > 1) assert.ok(safe.imageAnalysis.imageLimitations.includes('sleeve'));
    if(card.category==='sports') {
      const evidence = sportsIdentityEvidence(analysis);
      assert.equal(evidence.subjectStatus,'supported_observations');
      assert.equal(evidence.serial.status,'observed_not_authenticated');
      assert.equal(evidence.exactParallel.status,'unverified');
    }
  });
}

test('unknown printing and serial remain null, with a warning for mislabeled photos', () => {
  const payload = output({...cards[0],parallel:null});
  payload.photos[1].status='mismatch';
  payload.observations=payload.observations.filter(row=>row.side==='front');
  const result = parseGeminiAnalysis(response(payload),['front','back'],'pokemon');
  assert.equal(result.identifiedParallel,null);
  assert.equal(result.identifiedSerialNumber,null);
  assert.deepEqual(result.photoSideUncertain,['back']);
  assert.ok(result.modelPhotoNotes.every(note=>note.side==='front'));
});

test('one call sets the deadline, image resolution, order, unchanged bytes and thinking configuration', async () => {
  let attempts = 0;
  const usage = [];
  const result = await requestGeminiAnalysis({ images, env, countFetch, cardType:'pokemon',
    diagnostics:{geminiAttempt(){},geminiUsage(value){usage.push(value);},providerLatency(){}},
    makeClient(options) {
      assert.equal(options.httpOptions.retryOptions.attempts,1);
      assert.equal(options.httpOptions.timeout,45000);
      assert.equal(options.httpOptions.baseUrl,'https://generativelanguage.googleapis.com');
      return {models:{async generateContent(request) {
        attempts++;
        assert.equal(request.model,GEMINI_MODEL);
        assert.equal(request.config.thinkingConfig.thinkingLevel,'LOW');
        assert.equal(request.config.maxOutputTokens,GEMINI_MAX_OUTPUT);
        assert.ok(request.config.abortSignal instanceof AbortSignal);
        const parts=request.contents[0].parts.filter(part=>part.inlineData);
        assert.deepEqual(parts.map(part=>Buffer.from(part.inlineData.data,'base64')),[front,back]);
        assert.ok(parts.every(part=>part.mediaResolution.level==='MEDIA_RESOLUTION_HIGH'));
        const data=output(cards[0]);
        data.photos[1].limitations=['glare'];
        return response(data);
      }}};
    },
  });
  assert.equal(attempts,1);
  assert.deepEqual(usage.map(value=>value.thoughtsTokenCount),[130]);
  assert.deepEqual(result.imageLimitations,['limited_resolution','glare']);
});

test('budget and credential configuration fail closed before client construction', async () => {
  const makeClient=()=>assert.fail('must not construct the client');
  const noCount=()=>assert.fail('must not contact Gemini');
  for (const [settings, message] of [
    [{VISION_BENCH_GEMINI_KEY:''},'GEMINI_CREDENTIAL_MISSING'],
    [{VERCEL_ENV:'production'},'GEMINI_MODEL_DISABLED'],
    [{GEMPREDICT_GEMINI_FULL_ANALYSIS:''},'GEMINI_MODEL_DISABLED'],
    [{GEMPREDICT_GEMINI_PRICING_VERIFIED_THROUGH:''},'GEMINI_PRICING_UNVERIFIED'],
    [{GEMPREDICT_GEMINI_PRICING_VERIFIED_THROUGH:'2000-01-01'},'GEMINI_PRICING_UNVERIFIED'],
    [{GEMPREDICT_GEMINI_INPUT_USD_PER_MILLION:''},'GEMINI_PRICING_UNVERIFIED'],
    [{GEMPREDICT_GEMINI_MAX_SCAN_USD:'0.001'},'GEMINI_BUDGET_EXCEEDED'],
  ]) {
    await assert.rejects(requestGeminiAnalysis({images,env:{...env,...settings},makeClient,countFetch:noCount}),{message});
    assert.equal(providerFailure(Error(message)).status,503);
  }
});

test('timeout and SDK rejection are fixed vocabulary with no retries or leaked upstream body', async () => {
  for (const [cause,code] of [[new DOMException('private','TimeoutError'),'ANALYSIS_PROVIDER_TIMEOUT'],
    [new ApiError({message:'private',status:401}),'ANALYSIS_PROVIDER_AUTH_FAILED']]) {
    let calls=0;
    await assert.rejects(requestGeminiAnalysis({images,env,countFetch,makeClient:()=>({models:{async generateContent(){calls++;throw cause;}}})}),
      error=>providerFailure(error).payload.code===code && !JSON.stringify(error).includes('private') && !error.message.includes('private'));
    assert.equal(calls,1);
  }
});

test('malformed and truncated output cannot produce a report', () => {
  const payload = output(cards[0]);
  payload.observations.shift();
  assert.throws(()=>parseGeminiAnalysis(response(payload),['front','back'],'pokemon'),{message:'ANALYSIS_RESPONSE_INVALID'});
  assert.throws(()=>parseGeminiAnalysis(response(payload,'MAX_TOKENS'),['front','back'],'pokemon'),{message:'ANALYSIS_RESPONSE_INCOMPLETE'});
});

test('unsigned Full Analysis stops before a provider call even with Preview configuration', async () => {
  const outcome=await runScan({env:{...env,...diagnosticsEnv,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'}});
  assert.equal(outcome.status,403);
  assert.equal(outcome.metrics.vision,0);
});

test('authorized multipart Full Analysis uses the real SDK serialization and protected diagnostics', async () => {
  const host='gempredict-live-unit123.vercel.app';
  const headers={host,origin:'https://'+host};
  const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
  headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
  let calls=0;
  let countedRequest;
  const result=await runScan({
    env:configuration,headers,frontBytes:front,backBytes:back,fields:{cardType:'sports'},items:[],
    geminiCountFetch: async(url,init)=>{
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-carbon:countTokens');
      assert.equal(init.redirect,'error');
      ({generateContentRequest:countedRequest}=JSON.parse(init.body));
      return Response.json({totalTokens:2621});
    },
    geminiClient: options=>new GoogleGenAI({...options,httpOptions:{...options.httpOptions,
      fetch:async (url, init)=>{
        calls++;
        const parsed=new URL(url);
        assert.equal(parsed.origin,'https://generativelanguage.googleapis.com');
        assert.equal(parsed.pathname,'/v1beta/models/gemini-4-carbon:generateContent');
        assert.equal(new Headers(init.headers).get('x-goog-api-key'),env.VISION_BENCH_GEMINI_KEY);
        assert.equal(parsed.search,'');
        const body=JSON.parse(init.body);
        assert.deepEqual(countedRequest,{model:'models/gemini-4-carbon',...body});
        const parts=body.contents[0].parts.filter(part=>part.inlineData);
        assert.deepEqual(parts.map(part=>Buffer.from(part.inlineData.data,'base64')),[front,back]);
        assert.ok(parts.every(part=>part.mediaResolution.level==='MEDIA_RESOLUTION_HIGH'));
        assert.equal(body.generationConfig.thinkingConfig.thinkingLevel,'LOW');
        return Response.json(response(output(cards[2])));
      },
    }}),
  });
  assert.equal(calls,1);
  assert.equal(result.metrics.vision,0);
  assert.equal(result.status,200);
  assert.equal(result.payload.financialDecision.allowed,false);
  assert.equal(result.payload.imageAnalysis.identifiedSubject,'Shohei Ohtani / Kyle Tucker');
  const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
  assert.equal(ticket.visionRequest.model,GEMINI_MODEL);
  assert.equal(ticket.images.front.width,1152);
  assert.equal(ticket.images.back.height,400);
  assert.equal(ticket.provider.usage.thinking,130);
  assert.equal(ticket.model.conditionFormat,'compact_photo_observations');
  assert.equal(ticket.model.compactPhotoObservations.count,18);
  assert.equal(ticket.model.compactPhotoObservations.received,18);
  assert.equal(ticket.finalPresentation.compactPhotoObservations.count,18);
  assert.equal(ticket.finalPresentation.states.corners,'model_observations_available');
  assert.equal(ticket.finalPresentation.observations,0);
  assert.ok(!JSON.stringify(ticket).includes('No obvious corner wear visible'));

  assert.ok(ticket.provider.estimatedCostUSD>0);
  assert.ok(!JSON.stringify({body:result.payload,ticket}).includes(env.VISION_BENCH_GEMINI_KEY));
});

test('sideways phone JPEG is prepared portrait without upscaling and sent without another JPEG encode', async () => {
  const original = await sharp({create:{width:4032,height:3024,channels:3,background:'#fbacaf'}})
    .jpeg().withMetadata({orientation:6}).toBuffer();
  assert.equal((await sharp(original).metadata()).orientation,6);
  let quality;
  const prepared = await normalizeMobileImage(new File([original],'sideways.jpg',{type:'image/jpeg'}), {
    decodeImage:async file=>{
      const oriented=await sharp(Buffer.from(await file.arrayBuffer())).autoOrient().toBuffer();
      const metadata=await sharp(oriented).metadata();
      return {width:metadata.width,height:metadata.height,source:oriented};
    },
    makeCanvas:()=>{
      let source;
      return {getContext:()=>({fillRect(){},drawImage(bytes){source=bytes;}}),
        toBlob(callback,mimeType,q){
          quality=q;
          sharp(source).resize(this.width,this.height).jpeg({quality:Math.round(q*100)}).toBuffer()
            .then(bytes=>callback(new Blob([bytes],{type:mimeType})),()=>callback(null));
        }};
    },
  });
  const bytes=Buffer.from(await prepared.arrayBuffer());
  const preparedMetadata=await sharp(bytes).metadata();
  assert.deepEqual([preparedMetadata.width,preparedMetadata.height,quality],[1920,2560,0.94]);
  const data=output(cards[3]);
  data.photos.pop();
  data.observations=data.observations.filter(row=>row.side==='front');
  data.identity.readings=data.identity.readings.filter(row=>row.side==='front');
  await requestGeminiAnalysis({images:[{side:'front',buffer:bytes,mimeType:await validateAnalysisImage(bytes)}],
    env,countFetch,cardType:'sports',makeClient:()=>({models:{async generateContent(request){
      assert.deepEqual(Buffer.from(request.contents[0].parts[1].inlineData.data,'base64'),bytes);
      return response(data);
    }}})});
});

test('verified request count must fit the ceiling before generation can start',async()=>{
 const makeClient=()=>assert.fail('generation cannot start');
 for(const [totalTokens,message] of [[1000000,'GEMINI_BUDGET_EXCEEDED'],[null,'GEMINI_INPUT_COUNT_FAILED']]){
  await assert.rejects(requestGeminiAnalysis({images,env:{...env,GEMPREDICT_GEMINI_MAX_SCAN_USD:'0.05'},makeClient,
    countFetch:async()=>Response.json({totalTokens})}),{message});
 }
});

test('authorized route reports missing pricing without provider attempts or sensitive values',async()=>{
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false',
  GEMPREDICT_GEMINI_INPUT_USD_PER_MILLION:''};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const result=await runScan({env:configuration,headers,
  geminiCountFetch:()=>assert.fail('count cannot start'),
  geminiClient:()=>assert.fail('generation cannot start')});
 assert.equal(result.status,503);
 assert.equal(result.payload.code,'GEMINI_PRICING_UNVERIFIED');
 assert.match(result.payload.error,/No generation request was sent/);
 assert.ok(!JSON.stringify(result.payload).includes(env.VISION_BENCH_GEMINI_KEY));
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.provider.sdkAttempts,0);
 assert.equal(ticket.visionStatus,'provider_not_configured');
});

test('real SDK HTTP 400 preserves only fixed Google status, field and schema hint in the encrypted export', async () => {
  const host='gempredict-live-unit123.vercel.app';
  const headers={host,origin:'https://'+host};
  const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
  headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
  const privateMarker='private-provider-marker';
  let attempts=0;
  const result=await runScan({
    env:configuration,headers,frontBytes:front,backBytes:back,geminiCountFetch:countFetch,
    geminiClient:options=>new GoogleGenAI({...options,httpOptions:{...options.httpOptions,
      fetch:async()=>{
        attempts++;
        return Response.json({error:{code:400,status:'INVALID_ARGUMENT',
          message:'The schema is too complex for serving. '+privateMarker,
          details:[{'@type':'type.googleapis.com/google.rpc.BadRequest',fieldViolations:[
            {field:'generationConfig.responseJsonSchema.properties.'+privateMarker,description:privateMarker},
            {field:'contents[0].parts[1].mediaResolution.level',description:privateMarker},
            {field:privateMarker,description:privateMarker},
          ]}]}},{status:400});
      },
    }}),
  });
  assert.equal(attempts,1);
  assert.equal(result.metrics.vision,0);
  assert.equal(result.status,502);
  const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
  assert.equal(ticket.provider.sdkAttempts,1);
  assert.equal(ticket.provider.rejection.upstreamHttpStatus,400);
  assert.deepEqual(ticket.provider.rejection.gemini,{
    googleStatus:'INVALID_ARGUMENT',fieldCategories:['response_schema','media_resolution'],messageHint:'schema_complexity',
  });
  assert.ok(!JSON.stringify({body:result.payload,ticket}).includes(privateMarker));
});

test('compact arrays reject duplicate identity facts and duplicate or misattributed observations', () => {
  const payload = output(cards[0]);
  const parse = value => parseGeminiAnalysis(response(value), ['front','back'], 'pokemon');
  for (const change of [
    data => data.identity.facts.push({...data.identity.facts[0]}),
    data => { data.observations[1].region=data.observations[0].region; },
    data => { data.observations[0].side='unknown'; },
    data => { data.photos[0].status='uncertain'; },
  ]) {
    const invalid=structuredClone(payload);
    change(invalid);
    assert.throws(()=>parse(invalid),{message:'ANALYSIS_RESPONSE_INVALID'});
  }
  const normalized=parse(payload);
  assert.equal(normalized.identityReadings[0].text,'Fraxure');
  assert.equal(normalized.identifiedManufacturer,null);
});

test('synthetic Fraxure condition preserves eight photo groups and localized notes without boosting trust',()=>{
 const data=output(cards[0]);
 for(const side of ['front','back']){
  mark(data,side,'centering',observed('Borders appear slightly uneven.'));
  data.observations.push({side,region:'surface',location:'lower edge',status:'possible',evidence:'Fine surface marks.'});
 }
 mark(data,'back','corner_bottom_right',observed('Corner whitening along the outline.'));
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon');
 assert.equal(parsed.modelPhotoNotes.length,8);
 const safe=protectFinancialReport({imageAnalysis:{...parsed,inspectedSides:['front','back']}});
 const restored=protectFinancialReport(JSON.parse(JSON.stringify(safe)));
 assert.deepEqual(restored,safe);
 assert.equal(safe.imageAnalysis.compactPhotoObservations.length,20);
 assert.equal(safe.imageAnalysis.conditionAssessments.corners.state,'model_observations_available');
 assert.equal(safe.imageAnalysis.conditionAssessments.corners.wholeAttributeVerified,false);
 assert.equal(safe.imageAnalysis.centeringGeometryVerified,false);
 assert.equal(safe.imageAnalysis.visualObservations.length,0);
 assert.equal(safe.financialDecision.allowed,false);
 assert.equal(safe.imageAnalysis.estimatedGrade,null);
 const html=renderReports(restored).upper;
 assert.match(html,/Back · Reported visible defect: bottom right corner: Corner whitening/);
 assert.match(html,/Back · Possible defect or limitation: surface, lower edge: Fine surface marks/);
 assert.match(html,/Visible defect reported|Photo observations available|No obvious defect in some inspected areas/);
});

test('synthetic Topps numeric-leading insert number preserves sports evidence and optional metadata',()=>{
 const data=output({subjects:['Bryce Harper'],set:'Topps',number:'8B-11',parallel:null,subset:'8-Bit Ballers'});
 data.identity.readings.push({field:'subset',text:'8-Bit Ballers',certainty:'clear',side:'back',area:'body_text'});
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'sports');
 assert.equal(parsed.identifiedCardNumber,'8B-11');
 assert.equal(parsed.identityReadings.find(row=>row.field==='cardNumber').text,'8B-11');
 assert.equal(parsed.sportsIdentity.subset,'8-Bit Ballers');
 assert.equal(parsed.sportsIdentity.subjects[0].certainty,'clear');
 assert.equal(parsed.sportsIdentity.serialNumber,null);
 assert.equal(parsed.identifiedParallel,null);
});

test('Gemini parser classifies invalid response rules without retaining failed values',()=>{
 const parse=value=>parseGeminiAnalysis(value,['front','back'],'sports');
 const base=output(cards[2]);
 for(const [rule, mutate] of [
  ['root_schema',data=>{delete data.photos;}],
  ['identity_schema',data=>{data.identity.unexpected='private-marker';}],
  ['photos_schema',data=>{data.photos=null;}],
  ['observations_schema',data=>{data.observations=null;}],
  ['identity_facts',data=>{data.identity.facts.push({...data.identity.facts[0]});}],
  ['identity_subject_length',data=>{data.identity.facts[0].value='x'.repeat(81);}],
  ['identity_identifier_length',data=>{data.identity.facts.find(f=>f.field==='identifiedCardNumber').value='1'.repeat(41);}],
  ['identity_alternative_length',data=>{data.identity.alternatives=['x'.repeat(81)];}],
  ['identity_note_length',data=>{data.identity.facts.find(f=>f.field==='identityNotes').value='x'.repeat(241);}],
  ['identity_note_length',data=>{
   data.identity.facts.find(f=>f.field==='identityNotes').value='x'.repeat(240);
   data.identity.alternatives=['a'.repeat(80),'b'.repeat(80),'c'.repeat(80)];
  }],
  ['identity_reading_length',data=>{data.identity.readings[0].text='x'.repeat(81);}],
  ['reading_side',data=>{data.identity.readings[0].side='private-marker';}],
  ['sports_collector_number',data=>{data.identity.readings.find(row=>row.field==='cardNumber').text='private-marker';}],
  ['identity_schema',data=>{data.identity.readings[0].area=null;}],
  ['identity_reading_unsafe_text',data=>{data.identity.readings[0].text='https://private-marker.invalid/';}],
  ['photo_side_coverage',data=>{data.photos[1].side='front';}],
  ['observation_side',data=>{data.observations[0].side='private-marker';}],
  ['observation_status',data=>{data.observations[0].status='private-marker';}],
  ['observation_region_or_location',data=>{data.observations[0].region='private-marker';}],
  ['photo_status_or_limitations',data=>{data.photos[0].limitations=['private-marker'];}],
  ['uncertain_side_has_evidence',data=>{data.photos[0].status='uncertain';}],
  ['regional_coverage',data=>{data.observations.shift();}],
  ['duplicate_region',data=>{data.observations[1].region=data.observations[0].region;}],
  ['surface_row_limit',data=>{
   data.observations.push(...Array.from({length:5},()=>({side:'front',region:'surface',status:'possible',location:'edge',evidence:'Possible scuff.'})));
  }],
 ]) {
  const data=structuredClone(base);
  mutate(data);
  assert.throws(()=>parse(response(data)),error=>error.message==='ANALYSIS_RESPONSE_INVALID'&&
    error.geminiValidationRule===rule&&!JSON.stringify(error).includes('private-marker'),rule);
 }
 for(const [content, rule] of [
  [{parts:[null]},'content_parts'],
  [{parts:[{text:'x'.repeat(32769)}]},'response_byte_limit'],
  [{parts:[{text:'private-marker'}]},'json_syntax'],
 ]) {
  assert.throws(()=>parse({candidates:[{finishReason:'STOP',content}]}),
    {message:'ANALYSIS_RESPONSE_INVALID',geminiValidationRule:rule});
 }
});

test('sports validation rule reaches safe runtime logs and owner diagnostics without entering the public response',async()=>{
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const data=output({subjects:['Synthetic Athlete'],set:'Synthetic Set',number:'private-marker',parallel:null});
 let attempts=0;
 const result=await runScan({
  env:configuration,headers,frontBytes:front,backBytes:back,fields:{cardType:'sports'},
  geminiCountFetch:countFetch,geminiClient:()=>({models:{async generateContent(){attempts++;return response(data);}}}),
 });
 assert.equal(attempts,1);
 assert.equal(result.payload.code,'ANALYSIS_RESPONSE_INVALID');
 assert.ok(!JSON.stringify(result.payload).includes('sports_collector_number'));
 const analysisLog=result.metrics.errors.find(([message])=>message==='[GemPredict] Image analysis failed');
 assert.equal(JSON.stringify(analysisLog),JSON.stringify([
  '[GemPredict] Image analysis failed','ANALYSIS_RESPONSE_INVALID',
  {provider:'gemini',validationRule:'sports_collector_number'},
 ]));
 assert.ok(!JSON.stringify(result.metrics.errors).includes('private-marker'));
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.deepEqual(ticket.geminiValidation,{rule:'sports_collector_number'});
 assert.equal(ticket.visionStatus,'gemini_response_rejected');
 assert.equal(ticket.normalization,null);
 assert.ok(!JSON.stringify(ticket).includes('private-marker'));
});

test('descriptive identity notes survive for a synthetic Harper insert and a Pokémon card',()=>{
 const notes='The visible insert title and collector number support this identification. The release year is uncertain because the copyright line is partly obscured. The photograph does not establish an official parallel.';
 assert.ok(notes.length>100&&notes.length<240);
 for(const item of [
  {...cards[0],category:'pokemon'},
  {subjects:['Bryce Harper'],set:'Topps',number:'8B-11',year:'2024',parallel:null,subset:'8-Bit Ballers',category:'sports'},
 ]) {
  const data=output(item);
  data.identity.facts.find(f=>f.field==='identityNotes').value=notes;
  const alternative='Another release year may apply if the obscured copyright line differs';
  data.identity.alternatives=[alternative];
  const parsed=parseGeminiAnalysis(response(data),['front','back'],item.category);
  assert.equal(parsed.identifiedCardNumber,item.number);
  assert.equal(parsed.identityReadings.find(row=>row.field==='cardNumber').text,item.number);
  assert.equal(parsed.identityNotes,notes+' Alternatives: '+alternative+'.');
  assert.ok(parsed.identityNotes.length>240);
  if(item.category==='sports'){
   const retained=retainSportsVisionEvidence(parsed,['front','back'],{extended:true});
   assert.equal(retained.originalIdentityObservation.identityNotes,parsed.identityNotes);
  }
 }
});

test('identifier limits remain strict even when descriptive notes are longer',()=>{
 const base=output({subjects:['Bryce Harper'],set:'Topps',number:'8B-11',year:'2024',parallel:'Blue',serial:'123/999',subset:'8-Bit Ballers'});
 for(const [field,value] of [
  ['identifiedYear','20242'],['identifiedSerialNumber','1234567/123456'],['identifiedParallel','x'.repeat(81)],
 ]) {
  const data=structuredClone(base);
  data.identity.facts.find(f=>f.field===field).value=value;
  assert.throws(()=>parseGeminiAnalysis(response(data),['front','back'],'sports'),
   {message:'ANALYSIS_RESPONSE_INVALID',geminiValidationRule:'identity_identifier_length'});
 }
});

function syntheticGradeOutput(card=cards[0]) {
 const data=output(card);
 for(const side of ['front','back']){
  mark(data,side,'centering',observed('Border looks even in this view.'));
  data.observations.push({side,region:'surface',location:'visible face',...observed('No obvious surface scratches.')});
 }
 data.grading={range:[9,10],factors:['front/centering/favorable','front/corner_top_left/favorable','back/edge_top/favorable','back/surface/favorable']};
 return data;
}

test('Phase 6B.1 uses the same counted single request, saves a validated range and renders it only in its Preview report',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:preliminaryPsaBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 let counted,attempts=0;
 const data=syntheticGradeOutput(cards[2]);
 const result=await runScan({env:configuration,headers,frontBytes:front,backBytes:front,items:[],
  geminiCountFetch:async(_url,options)=>{
   counted=JSON.parse(options.body).generateContentRequest;
   assert.ok(counted.generationConfig.responseJsonSchema.properties.grading);
   assert.ok(!counted.generationConfig.responseJsonSchema.required.includes('grading'));
   assert.match(counted.contents[0].parts.at(-1).text,/55\/45 front and 75\/25 reverse/);
   return Response.json({totalTokens:2800});
  },
  geminiClient:options=>({models:{async generateContent(request){
   attempts++;
   assert.equal(options.httpOptions.retryOptions.attempts,1);
   assert.equal(options.httpOptions.timeout,45000);
   assert.equal(request.config.maxOutputTokens,4096);
   assert.deepEqual(request.contents,counted.contents);
   assert.deepEqual(request.config.responseJsonSchema,counted.generationConfig.responseJsonSchema);
   return response(data);
  }}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts,1);
 assert.deepEqual(result.payload.imageAnalysis.preliminaryPsa.range,[9,10]);
 assert.equal(result.payload.financialDecision.allowed,false);
 assert.equal(result.payload.imageAnalysis.estimatedGrade,null);
 const payload=createSavedSnapshot(result.payload);
 const historical=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(payload))});
 const preview=renderReports(historical,null,{historical:true,gradingPreview:true}).upper;
 assert.match(preview,/Estimated PSA grade: 9–10/);
 assert.match(preview,/Uncalibrated/);
 assert.match(preview,/PSA estimate evidence/);
 assert.doesNotMatch(renderReports(historical,null,{historical:true}).upper,/Estimated PSA grade/);
});

test('referenced visible whitening permits a supported model range below 10 without exact deductions',()=>{
 const data=syntheticGradeOutput();
 mark(data,'front','corner_top_left',observed('Moderate whitening at top left.'));
 data.grading.range=[7,9];
 data.grading.factors[1]='front/corner_top_left/moderate';
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],true);
 assert.deepEqual(parsed.preliminaryPsa.range,[7,9]);
 const html=renderReports({imageAnalysis:{...parsed,inspectedSides:['front','back']}},null,{gradingPreview:true}).upper;
 assert.match(html,/Estimated PSA grade: 7–9/);
 assert.match(html,/Moderate whitening at top left/);
});

test('optional malformed, unlinked, obscured, altered, or contradictory grading preserves identity and observations',()=>{
 for(const mutate of [
  data=>{data.grading={range:[11,8],factors:data.grading.factors};},
  data=>{data.grading={range:[9,10]};},
  data=>{data.grading='PSA 10';},
  data=>{data.grading.factors[2]='back/wrong/favorable';},
  data=>{data.grading.range=[10,10];},
  data=>{data.photos[1].limitations=['sleeve','glare'];mark(data,'back','edge_top',notAssessed('Reflection obscures edge.'));},
  data=>{mark(data,'front','corner_top_left',observed('Possible trimming.'));},
  data=>{mark(data,'front','centering',observed('No obvious wear. Off-center border.'));},
  data=>{mark(data,'back','surface',observed('No obvious wear, but a large crease.'));},
 ]){
  const data=syntheticGradeOutput();
  mutate(data);
  const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],true);
  assert.equal(parsed.identifiedSubject,'Fraxure');
  assert.equal(parsed.compactPhotoObservations.length,20);
  assert.equal(parsed.preliminaryPsa.range,null);
 }
 const legacy=syntheticGradeOutput();
 delete legacy.grading;
 assert.equal(parseGeminiAnalysis(response(legacy),['front','back'],'pokemon',[],true).preliminaryPsa,undefined);
});

test('manual centering hints preserve PSA discretion and never set an exact grade cap',()=>{
 assert.equal(gemMintCenteringConcern('front',[60,40]),true);
 assert.equal(gemMintCenteringConcern('front',[56,44]),false);
 assert.equal(gemMintCenteringConcern('back',[74,26]),false);
 assert.equal(gemMintCenteringConcern('back',[80,20]),true);
 assert.equal(gemMintCenteringConcern('back',[120,-20]),false);
});

test('recoverable reading metadata is isolated while grading, condition and valid literal readings survive',()=>{
 const data=syntheticGradeOutput();
 data.identity.readings.push({field:'copyrightYear',text:'2019',side:'back',certainty:'clear',area:'unsupported-area-marker'});
 data.identity.readings.push({field:'foilMark',text:'printing-note-marker',side:'front',certainty:'unsupported-certainty-marker',area:'body_text'});
 const counts=[];
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],true,reasons=>counts.push(...reasons));
 assert.deepEqual(counts,['unsupported_area','unsupported_certainty']);
 assert.deepEqual(parsed.identityReadings.map(row=>row.field),['subject','cardNumber']);
 assert.equal(parsed.identityReadingsIncomplete,undefined);
 assert.equal(parsed.compactPhotoObservations.length,20);
 assert.deepEqual(parsed.preliminaryPsa.range,[9,10]);
 assert.doesNotMatch(JSON.stringify(parsed),/unsupported-area-marker|printing-note-marker|unsupported-certainty-marker/);
});

test('recovery preserves unresolved core identity and exposes only bounded reason codes to the owner',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:preliminaryPsaBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const data=syntheticGradeOutput();
 data.identity.readings.find(row=>row.field==='cardNumber').text='discarded-transcription-marker';
 const attempts=[];
 const result=await runScan({env:configuration,headers,frontBytes:front,backBytes:front,fields:{cardType:'pokemon'},
  geminiCountFetch:countFetch,geminiClient:()=>({models:{async generateContent(){attempts.push(1);return response(data);}}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts.length,1);
 assert.equal(result.payload.imageAnalysis.identityReadingsIncomplete,true);
 assert.equal(result.payload.imageAnalysis.compactPhotoObservations.length,20);
 assert.deepEqual(result.payload.imageAnalysis.preliminaryPsa.range,[9,10]);
 assert.equal(result.payload.identityReviewToken,null);
 assert.equal(result.payload.financialDecision.allowed,false);
 assert.notEqual(result.payload.pokemonIdentityStatus?.catalogVerified,true);
 assert.ok(result.payload.scanNotices.some(notice=>notice.code==='VERIFICATION_UNRESOLVED'));
 assert.match(renderReports(result.payload,null,{gradingPreview:true}).upper,/Identity needs review/);
 assert.equal(result.metrics.catalog,0);
 assert.deepEqual(result.metrics.internal,[]);
 assert.doesNotMatch(JSON.stringify(result.payload),/discarded-transcription-marker|geminiReadingRejections/);
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.deepEqual(ticket.geminiReadingRejections,{count:1,reasons:['collector_number_format']});
 assert.equal(ticket.visionStatus,'normalized');
 assert.doesNotMatch(JSON.stringify(ticket),/discarded-transcription-marker/);
});

test('recovery cannot turn a conflicting clear core reading into verified evidence or hide invalid side provenance',()=>{
 const data=syntheticGradeOutput();
 data.identity.readings.push({...data.identity.readings[0],text:'Different card',area:'unsupported-area-marker'});
 assert.equal(parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],true).identityReadingsIncomplete,true);
 data.identity.readings.at(-1).side='back';
 data.photos[1].status='uncertain';
 data.observations=data.observations.filter(row=>row.side!=='back');
 assert.throws(()=>parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],true),
  {geminiValidationRule:'uncertain_side_has_evidence'});
});

function damagedPracticalOutput(){
 const data=syntheticGradeOutput();
 for(const row of data.observations){
  if(row.region.startsWith('corner'))row.evidence='Significant corner whitening and rounding.';
  if(row.region.startsWith('edge'))row.evidence='Edge chipping and paper fraying.';
 }
 mark(data,'back','centering',observed('Slight perspective, borders still visible.'));
 mark(data,'front','surface',observed('Prominent crease; minor glare, surface still visible.'));
 data.observations.push({side:'front',region:'surface',location:'upper left',...observed('Second prominent crease.')});
 data.photos[0].limitations=['glare'];
 data.photos[1].limitations=['perspective'];
 data.grading={range:[1,5],factors:['back/centering/favorable','front/corner_top_left/material','back/edge_top/moderate','front/surface/material']};
 return data;
}

test('practical screen on the new protected branch saves a lower range despite many defects and qualified localized glare',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:practicalPsaBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 let attempts=0;
 const result=await runScan({env:configuration,headers,frontBytes:front,backBytes:front,items:[],fields:{cardType:'pokemon'},
  geminiCountFetch:countFetch,geminiClient:()=>({models:{async generateContent(request){
   attempts++;
   assert.equal(request.config.maxOutputTokens,4096);
   assert.match(request.contents[0].parts.at(-1).text,/Evident damage can support a low range/);
   return response(damagedPracticalOutput());
  }}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts,1);
 assert.equal(result.payload.imageAnalysis.preliminaryPsa.method,practicalPsaMethod);
 assert.deepEqual(result.payload.imageAnalysis.preliminaryPsa.range,[1,5]);
 assert.equal(result.payload.financialDecision.allowed,false);
 const historical=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(result.payload)))});
 const report=renderReports(historical,null,{historical:true,gradingPreview:true}).upper;
 assert.match(report,/Estimated PSA grade: 1–5/);
 assert.match(report,/Second prominent crease/);
 assert.match(report,/Reported localized glare and perspective/);
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.grading.proposalStatus,'proposed');
 for(const field of ['proposedRange','serverRange','normalizedRange','reportEligibleRange'])assert.deepEqual(ticket.grading[field],[1,5]);
 assert.equal(ticket.grading.reportStatus,'eligible_to_display');
 assert.equal(ticket.grading.coverage.front.apparent,11);
 assert.doesNotMatch(JSON.stringify(ticket.grading),/prominent crease/);
});

test('practical grade diagnostics distinguish missing, abstained, invalid, clean and withheld proposals',()=>{
 const cases=[
  ['missing',null,data=>{delete data.grading;}],
  ['abstained','model_abstained',data=>{data.grading={concern:'private-abstention-marker'};}],
  ['malformed','malformed_grading',data=>{data.grading={range:[0,15]};}],
  ['proposed',null,()=>{}],
  ['proposed','insufficient_precision',data=>{data.grading.range=[1,10];}],
  ['proposed','authenticity',data=>{mark(data,'back','surface',observed('Evidence of recolored printing.'));}],
  ['proposed','photo_coverage',data=>{data.photos[1].limitations=['sleeve','glare','blur'];mark(data,'back','surface',notAssessed('Reflection obscures surface.'));}],
  ['proposed','photo_coverage',data=>{mark(data,'back','corner_top_left',notAssessed('Holder obscures corner.'));}],
  ['proposed','photographic_limitations',data=>{data.grading.range=[5,8];data.photos[1].limitations=['glare'];}],
  ['proposed',null,data=>{mark(data,'back','surface',observed('No evidence of trimming. Check for restoration.'));}],
 ];
 for(const [status,reason,mutate] of cases){
  const data=syntheticGradeOutput();mutate(data);
  let diagnostic;
  const result=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],2,undefined,value=>{diagnostic=value;});
  assert.equal(diagnostic.proposalStatus,status);
  assert.equal(diagnostic.reason,reason);
  assert.equal(diagnostic.serverStatus,status==='proposed'&&!reason?'accepted':'withheld');
  assert.equal(result.compactPhotoObservations.length,20);
  assert.doesNotMatch(JSON.stringify(diagnostic),/private-abstention-marker|restoration/);
 }
});

test('significant physical damage blocks inconsistent high grades while retaining useful partial findings',()=>{
 const data=damagedPracticalOutput();
 data.photos.forEach(photo=>{photo.limitations=[];});
 data.grading.range=[8,9];
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],2);
 assert.equal(parsed.preliminaryPsa.reason,'material_damage_conflict');
 const html=renderReports({imageAnalysis:{...parsed,inspectedSides:['front','back']}},null,{gradingPreview:true}).upper;
 assert.match(html,/Significant condition concerns/);
 assert.match(html,/could materially reduce grading potential/);
 assert.doesNotMatch(html,/Estimated PSA grade/);
});

function tentativeJolteonFixture(){
 const data=damagedPracticalOutput();
 mark(data,'front','surface',observed('Prominent crease across glossy finish; glare in lower quadrant.'));
 mark(data,'back','centering',observed('Subtle border imbalance and camera angle.'));
 data.observations.push({side:'back',region:'surface',location:'upper left',...observed('Prominent crease near the corner.')});
 data.grading.range=[1,2];
 data.grading.scopes=['front/glare/surface/localized/inspectable_uncertain','back/perspective/centering/slight/inspectable_uncertain'];
 return data;
}

test('protected Phase 6B.3 accepts and saves a tentative lower range without exact visibility phrases',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:tentativePsaBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 let attempts=0,counted;
 const result=await runScan({env:configuration,headers,frontBytes:front,backBytes:front,items:[],fields:{cardType:'pokemon'},
  geminiCountFetch:async(_url,options)=>{
   counted=JSON.parse(options.body).generateContentRequest;
   assert.ok(counted.generationConfig.responseJsonSchema.properties.grading.properties.scopes);
   return Response.json({totalTokens:3709});
  },
  geminiClient:options=>({models:{async generateContent(request){
   attempts++;
   assert.equal(options.httpOptions.retryOptions.attempts,1);
   assert.equal(request.config.maxOutputTokens,4096);
   assert.deepEqual(request.contents,counted.contents);
   assert.deepEqual(request.config.responseJsonSchema,counted.generationConfig.responseJsonSchema);
   return response(tentativeJolteonFixture());
  }}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts,1);
 assert.equal(result.payload.imageAnalysis.preliminaryPsa.method,tentativePsaMethod);
 assert.equal(result.payload.imageAnalysis.preliminaryPsa.level,'tentative');
 assert.equal(result.payload.financialDecision.allowed,false);
 const historical=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(result.payload)))});
 const report=renderReports(historical,null,{historical:true,gradingPreview:true}).upper;
 assert.match(report,/Tentative PSA grade: 1–2/);
 assert.match(report,/Additional inspection may change this range/);
 assert.match(report,/Prominent crease/);
 assert.doesNotMatch(renderReports(historical,null,{historical:true}).upper,/Tentative PSA grade/);
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.grading.tentativeEligible,true);
 assert.equal(ticket.grading.preliminaryEligible,false);
 assert.equal(ticket.grading.reportAssessmentLevel,'tentative');
 assert.equal(ticket.grading.limitations.glare,'structured_inspectable_uncertain');
 assert.equal(ticket.grading.coverage.front.apparent,11);
 assert.equal(ticket.grading.coverage.back.apparent,11);
 for(const field of ['proposedRange','serverRange','normalizedRange','reportEligibleRange'])assert.deepEqual(ticket.grading[field],[1,2]);
 assert.doesNotMatch(JSON.stringify(ticket.grading),/Prominent crease/);
});

test('v3 keeps preliminary estimates and withholds unsupported tentative ranges and contradictory evidence',()=>{
 const cases=[
  ['limitation_scope_unverified',data=>{delete data.grading.scopes;}],
  ['limitation_scope_unverified',data=>{data.grading.scopes[0]='back/glare/surface/localized/inspectable_uncertain';}],
  ['photo_coverage',data=>{mark(data,'back','edge_top',notAssessed('Holder obscures edge.'));}],
  ['photographic_limitations',data=>{data.photos[1].limitations.push('sleeve','blur');}],
  ['material_damage_conflict',data=>{data.grading.range=[7,8];}],
  ['tentative_damage_support_insufficient',data=>{data.grading.range=[2,5];}],
  ['authenticity',data=>{mark(data,'back','edge_top',observed('Evidence of trimming.'));}],
 ];
 for(const [reason,mutate] of cases){
  const data=tentativeJolteonFixture();mutate(data);
  let diagnostic;
  const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],3,undefined,d=>{diagnostic=d;});
  assert.equal(parsed.preliminaryPsa.reason,reason);
  assert.equal(diagnostic.preliminaryEligible,false);
  assert.equal(diagnostic.tentativeEligible,false);
  assert.equal(diagnostic.serverRange,null);
  const html=renderReports({imageAnalysis:{...parsed,inspectedSides:['front','back']}},null,{gradingPreview:true}).upper;
  assert.doesNotMatch(html,/Tentative PSA grade|Estimated PSA grade/);
 }
 const clean=parseGeminiAnalysis(response(syntheticGradeOutput()),['front','back'],'pokemon',[],3);
 const saved=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot({
  success:true,prediction:{cardTitle:'Synthetic clean card'},financialDecision:{allowed:false},
  imageAnalysis:{...clean,inspectedSides:['front','back']},
 })))});
 assert.equal(saved.imageAnalysis.preliminaryPsa.level,'preliminary');
 assert.match(renderReports(saved,null,{historical:true,gradingPreview:true}).upper,/Estimated PSA grade: 9–10/);
});

function collectorFixture(scope='overall'){
 const data=syntheticGradeOutput();
 data.grading={scope,range:[8,9],summary:'The photographed areas appear generally clean.',next:'Inspect the card under even light.',
  traits:[
   {area:'centering',status:'favorable',text:'Borders appear approximately 55/45.'},
   {area:'corners',status:'favorable',text:'No obvious fraying or denting.'},
   {area:'edges',status:'favorable',text:'No significant whitening.'},
   {area:'surface',status:'favorable',text:'No visible scratches.'},
  ]};
 // The new assessment intentionally does not require exhausting every region.
 data.observations=data.observations.filter(row=>['corner_top_left','edge_top','centering','surface'].includes(row.region));
 if(scope==='front'||scope==='back'){
  data.photos=data.photos.filter(row=>row.side===scope);
  data.observations=data.observations.filter(row=>row.side===scope);
  data.identity.readings=data.identity.readings.filter(row=>row.side===scope);
 }
 return data;
}

test('Phase 6C contextual estimates work without exhaustive regions and negated defects never become significant',()=>{
 for(const kind of ['clean','moderate','heavy']){
  const data=collectorFixture();
  if(kind==='moderate'){
   data.photos[0].limitations=['glare','perspective'];
   data.grading.traits[1]={area:'corners',status:'visible',text:'Minor whitening on the visible corner.'};
   mark(data,'front','corner_top_left',observed('Minor whitening on the corner.'));
   data.grading.range=[7,9];
  }
  if(kind==='heavy'){
   data.grading.traits[3]={area:'surface',status:'significant',text:'Prominent crease across the face.'};
   mark(data,'front','surface',observed('Prominent crease across the face.'));
   data.grading.range=[1,3];
  }
  if(kind==='clean'){
   data.grading.range=[9,10];
   mark(data,'back','corner_top_left',observed('No obvious fraying or denting; corners appear clean.'));
  }
  const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],4);
  assert.deepEqual(parsed.preliminaryPsa.range,data.grading.range);
  assert.equal(parsed.preliminaryPsa.method,collectorGradeMethod);
  const report={imageAnalysis:{...parsed,inspectedSides:['front','back']}};
  const html=renderReports(report,null,{gradingPreview:true}).upper;
  assert.match(html,new RegExp('Estimated PSA grade: '+data.grading.range.join('–')));
  assert.match(html,/Approximate visual estimate/);
  assert.match(html,/Inspect next/);
  assert.doesNotMatch(html,/Significant condition concerns/);
  if(kind==='clean')assert.deepEqual(practicalDamageFindings(report.imageAnalysis),[]);
 }
});

test('back-only upload retains the real side through one provider attempt and the saved partial report',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:collectorGradeBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 let attempts=0,counted;
 const result=await runScan({env:configuration,headers,front:false,backBytes:front,items:[],fields:{cardType:'pokemon',mode:'full'},
  geminiCountFetch:async(_url,options)=>{counted=JSON.parse(options.body).generateContentRequest;return Response.json({totalTokens:2500});},
  geminiClient:options=>({models:{async generateContent(request){
   attempts++;
   assert.equal(options.httpOptions.retryOptions.attempts,1);
   assert.equal(request.config.maxOutputTokens,4096);
   assert.equal(request.contents[0].parts[0].text,'Expected back photo:');
   assert.deepEqual(request.contents,counted.contents);
   assert.ok(request.config.responseJsonSchema.properties.grading.properties.traits);
   return response(collectorFixture('back'));
  }}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts,1);
 assert.deepEqual(result.payload.imageAnalysis.inspectedSides,['back']);
 assert.equal(result.payload.imageAnalysis.preliminaryPsa.scope,'back');
 assert.equal(result.payload.financialDecision.allowed,false);
 assert.deepEqual(result.metrics.internal,[]);
 const saved=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(result.payload)))});
 const html=renderReports(saved,null,{historical:true,gradingPreview:true}).upper;
 assert.match(html,/Back-only condition screening: 8–9/);
 assert.match(html,/No overall card grade/);
 assert.doesNotMatch(html,/Estimated PSA grade/);
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.grading.scope,'back');
 assert.deepEqual(ticket.grading.reportEligibleRange,[8,9]);
});

test('partial and invalid proposals cannot claim an overall grade or discard valid regional analysis',()=>{
 for(const change of [
  d=>{d.grading.scope='overall';},
  d=>{d.grading.range=[0,10];},
  d=>{d.grading.traits[1].status='significant';},
  d=>{d.grading.concern='authenticity';},
  d=>{d.grading.summary='Guaranteed profit';},
  d=>{mark(d,'front','surface',notAssessed('Glare obscures surface.'));},
  d=>{mark(d,'front','surface',observed('A deep crease across the card.'));},
 ]){
  const data=collectorFixture('front');change(data);
  const parsed=parseGeminiAnalysis(response(data),['front'],'pokemon',[],4);
  assert.equal(parsed.compactPhotoObservations.length,4);
  assert.equal(parsed.preliminaryPsa.range,null);
 }
 const d=collectorFixture('front');
 d.grading.scope='insufficient';delete d.grading.range;d.grading.summary='The holder obscures the overall condition.';
 const parsed=parseGeminiAnalysis(response(d),['front'],'pokemon',[],4);
 assert.match(renderReports({imageAnalysis:{...parsed,inspectedSides:['front']}},null,{gradingPreview:true}).upper,/photo evidence does not support a numerical range/);
});

test('Phase 6C recovers a supported range from optional formatting errors and persists it',async()=>{
 const host='gempredict-live-unit123.vercel.app',headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:collectorGradeBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const data=collectorFixture();
 data.photos[0].limitations=['glare'];
 data.grading.summary='A descriptive line. '.repeat(12)+'But some corners are uncertain.';
 data.grading.next={instruction:'untrusted-nested-text'};
 data.grading.traits[0].extra='discard-extra-marker';
 data.grading.traits[1].text='   ';
 data.grading.traits.pop();
 data.grading.extra='discard-extra-marker';
 let attempts=0,requests=0;
 const result=await runScan({env:configuration,headers,frontBytes:front,backBytes:front,items:[],fields:{cardType:'pokemon',mode:'full'},
  geminiCountFetch:async(_url,options)=>{
   requests++;
   const wire=JSON.parse(options.body).generateContentRequest;
   assert.deepEqual(wire.generationConfig.responseJsonSchema.properties.grading.required,['scope']);
   return Response.json({totalTokens:2500});
  },
  geminiClient:()=>({models:{async generateContent(){attempts++;return response(data);}}}),
 });
 assert.equal(result.status,200);
 assert.equal(attempts,1);
 assert.equal(requests,1);
 assert.deepEqual(result.payload.imageAnalysis.preliminaryPsa.range,[8,9]);
 assert.equal(result.payload.financialDecision.allowed,false);
 const saved=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(result.payload)))});
 const html=renderReports(saved,null,{historical:true,gradingPreview:true}).upper;
 assert.match(html,/Estimated PSA grade: 8–9/);
 assert.match(html,/The analysis reported uncertainty/);
 assert.equal(attempts,1);
 const ticket=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.grading.proposalStatus,'proposed');
 assert.deepEqual(ticket.grading.reportEligibleRange,[8,9]);
 assert.deepEqual(new Set(ticket.grading.presentationIssues),new Set([
  'unexpected_grading_fields','traits_format','unexpected_trait_fields','trait_text_format','summary_format','next_format',
 ]));
 assert.doesNotMatch(JSON.stringify(ticket.grading),/discard-extra-marker|untrusted-nested-text|descriptive line/);
 assert.doesNotMatch(JSON.stringify(saved),/discard-extra-marker|untrusted-nested-text|descriptive line/);
});

test('format recovery preserves safety and distinguishes formatting from insufficient photo evidence',()=>{
 for(const [reason,mutate,copy] of [
  ['scope_invalid',d=>{d.grading.scope='unsupported';},/format could not be safely interpreted/],
  ['range_invalid',d=>{d.grading.range=[9,8];},/invalid numerical range/],
  ['unsafe_grading_text',d=>{d.grading.next='https://private.invalid';},/format could not be safely interpreted/],
  ['trait_conflict',d=>{d.grading.traits.push({...d.grading.traits[0],status:'limited'});},/format could not be safely interpreted/],
  ['photo_coverage',d=>{mark(d,'back','surface',notAssessed('The holder obscures the surface.'));},/photo evidence does not support a numerical range/],
  ['photo_coverage',d=>{
   for(const photo of d.photos){
    photo.limitations=['limited_resolution'];
    mark(d,photo.side,'surface',notAssessed('Fine surface marks cannot be resolved.'));
   }
  },/photo evidence does not support a numerical range/],
  ['authenticity',d=>{d.grading.summary='A possible alteration is visible. '.repeat(8);},/possible alteration or authenticity/],
  ['inconsistent',d=>{d.grading.traits[3].status='visible';d.grading.traits[3].text='A crease runs across the face. '.repeat(5);},/conflicts with the reported condition/],
 ]){
  const d=collectorFixture();mutate(d);
  let diagnostic;
  const parsed=parseGeminiAnalysis(response(d),['front','back'],'pokemon',[],4,undefined,value=>{diagnostic=value;});
  assert.equal(parsed.preliminaryPsa.range,null);
  assert.equal(diagnostic.reason,reason);
  assert.match(renderReports({imageAnalysis:{...parsed,inspectedSides:['front','back']}},null,{gradingPreview:true}).upper,copy);
 }
});

test('qualified Gem Mint potential distinguishes lighting from damage and preserves the legacy grading path',()=>{
 const data=collectorFixture();
 data.grading.range=[9,10];data.photos[0].limitations=['glare','perspective'];
 const grade=fixture=>parseGeminiAnalysis(response(fixture),['front','back'],'pokemon',[],5);
 assert.equal(parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],4).preliminaryPsa.range,null);
 const accepted=grade(data);
 assert.deepEqual(accepted.preliminaryPsa.range,[9,10]);
 assert.equal(accepted.preliminaryPsa.conditionalGemMint,true);
 assert.match(renderReports({imageAnalysis:{...accepted,inspectedSides:['front','back']}},null,{gradingPreview:true}).upper,/Gem Mint potential is conditional/);
 mark(data,'front','surface',observed('Glare hides fine scratches.'));
 assert.equal(grade(data).preliminaryPsa.range,null);
 mark(data,'front','surface',observed('A visible crease crosses the surface.'));
 assert.equal(grade(data).preliminaryPsa.range,null);
});

test('APP3 native multipart reaches the existing capture pilot, then reopens the saved report without generation',async()=>{
 const {geminiCapturePilotBranch}=await import('../lib/geminiCapturePilot.mjs');
 const {createSavedReportsHandler}=await import('../lib/savedReportsServer.mjs');
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host,authorization:'Bearer owner-fixture'};
 const owner='67279ddd-cc3d-4cac-a6a9-ea2c42420150';
 const id='55ab8769-8351-4a28-b724-c2fbfb93b563';
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:geminiCapturePilotBranch,GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false',
  GEMPREDICT_LIBRARY_ENABLED:'true',GEMPREDICT_LIBRARY_PREVIEW_SUPABASE_URL:'https://fixture.supabase.co',
  GEMPREDICT_LIBRARY_PREVIEW_PUBLISHABLE_KEY:'sb_publishable_fixture',GEMPREDICT_LIBRARY_PREVIEW_SERVICE_ROLE_KEY:'fixture-writer',
  GEMPREDICT_GEMINI_INPUT_USD_PER_MILLION:'4',GEMPREDICT_GEMINI_OUTPUT_USD_PER_MILLION:'20',GEMPREDICT_GEMINI_MAX_SCAN_USD:'0.80',
 };
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const reverse=await makePhoto(1152,1536,'#345678');
 const pair=await prepareNativePair({front:{uri:'file:///front.jpg',width:1152,height:1536},
  back:{uri:'file:///back.jpg',width:1152,height:1536}}, photo=>Promise.resolve(photo.uri.includes('front')?front:reverse));
 const nativeBody=()=>nativePredictionForm(pair,'pokemon');
 const data=collectorFixture();
 data.grading.range=[9,10];
 data.photos[0].limitations=['glare','perspective'];
 let stored, generated=0, counted=0;
 const makeClient=(_url,key)=>{
  if(key==='fixture-writer')return {rpc:async(name,args)=>{
   assert.equal(name,'store_completed_saved_report');
   assert.equal(args.report_owner,owner);
   stored={id,owner_id:owner,scan_id:args.report_scan,schema_version:args.report_version,payload:structuredClone(args.report_payload)};
   return {error:null};
  }};
  return {auth:{getUser:async token=>({data:{user:token==='owner-fixture'?{id:owner}:null},error:null})},
   from:table=>{
    assert.equal(table,'saved_reports');
    const filter={};
    const query={select:()=>query,eq:(column,value)=>{filter[column]=value;return query;},abortSignal:()=>query,
     maybeSingle:async()=>({data:stored&&Object.entries(filter).every(([column,value])=>stored[column]===value)?stored:null,error:null})};
    return query;
   }};
 };
 const started=performance.now();
 const unauthenticated=await runScan({env:configuration,headers:{host,origin:'https://'+host,authorization:'Bearer owner-fixture'},
  preparedForm:nativeBody(),items:[]});
 assert.equal(unauthenticated.status,403);
 assert.match(unauthenticated.payload.error,/authorized Preview Scan Diagnostics session/);
 const overBudget=await runScan({env:{...configuration,GEMPREDICT_GEMINI_MAX_SCAN_USD:'0.01'},
  headers,preparedForm:nativeBody(),items:[]});
 assert.equal(overBudget.status,503);
 assert.match(overBudget.payload.error,/budget|cost|spending/i);
 const result=await runScan({env:configuration,headers,preparedForm:nativeBody(),items:[],libraryClient:makeClient,
  geminiCountFetch:async()=>{counted++;return Response.json({totalTokens:1400});},
  geminiClient:()=>({models:{generateContent:async({contents})=>{
   generated++;
   const parts=contents[0].parts;
   assert.match(parts[0].text,/front/);
   assert.match(parts[2].text,/back/);
   assert.equal(parts.length,5);
   const prompt=parts[4].text;
   assert.match(prompt,/visible surface on both front and back/);
   assert.match(prompt,/observable condition on inspectable areas even when localized glare, reflections, blur or an obstruction/);
   assert.match(prompt,/entire surface not_assessable only when no useful surface evidence is visible/);
   assert.match(prompt,/limited_resolution only when insufficient visible detail limits inspection.*specific detail that cannot be resolved/);
   assert.match(prompt,/only when the visible evidence supports it. Otherwise omit the range/);
   assert.deepEqual(Buffer.from(parts[1].inlineData.data,'base64'),front);
   assert.deepEqual(Buffer.from(parts[3].inlineData.data,'base64'),reverse);
   return response(data);
  }}}),
 });
 assert.equal(result.status,200);
 assert.deepEqual(result.payload.librarySave,{status:'saved',reportId:id});
 assert.deepEqual(result.payload.imageAnalysis.preliminaryPsa.range,[9,10]);
 assert.equal(result.payload.imageAnalysis.preliminaryPsa.conditionalGemMint,true);
 for(const attribute of ['centering','corners','edges','surface'])
  assert.ok(result.payload.imageAnalysis.compactPhotoObservations.some(row=>row.attribute===attribute));
 assert.ok(result.payload.originalIdentityObservation.identifiedSubject);
 const diagnostic=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.ok(Math.abs(diagnostic.provider.estimatedCostUSD-.0242)<1e-9);
 const reopened={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 await createSavedReportsHandler({env:configuration,makeClient})({method:'GET',query:{id},headers},reopened);
 assert.equal(reopened.code,200);
 assert.match(renderReports(reopened.body.report.payload,null,{historical:true,gradingPreview:true}).upper,/Gem Mint potential is conditional/);
 const savedNative=await readLibraryReport(makeClient('','sb_publishable_fixture'),owner,id,new AbortController().signal);
 assert.deepEqual(savedNative.grade.range,[9,10]);
 assert.equal(savedNative.asking.length,0);
 assert.equal(await readLibraryReport(makeClient('','sb_publishable_fixture'),'00000000-0000-4000-8000-000000000001',id,new AbortController().signal),null);
 assert.equal(counted,1);
 assert.equal(generated,1);
 console.log('Integrated mock analysis, save and reopen ms: '+Math.round(performance.now()-started));
});

test('CQ4 counts and sends the same verified crops after the untouched primary photos',async()=>{
 const {prepareGeminiSupplementalCrop}=await import('../lib/geminiSupplementalCrop.mjs');
 const artwork=Buffer.from('<svg width="1200" height="1200"><rect width="1200" height="1200" fill="#262424"/><rect x="340" y="220" width="520" height="740" fill="#ddd"/><rect x="365" y="245" width="470" height="690" fill="#a04"/><path d="M390 380h360v18H390z" fill="#FFF"/></svg>');
 const upright=await sharp(artwork).jpeg().toBuffer();
 const sideways=await sharp(artwork).rotate(270).jpeg().withMetadata({orientation:6}).toBuffer();
 const supplied=[{side:'front',buffer:upright,mimeType:'image/jpeg'},{side:'back',buffer:sideways,mimeType:'image/jpeg'}];
 const verified=await prepareGeminiSupplementalCrop(supplied[1]);
 assert.equal(verified.orientation,6);
 const {left,top,width,height}=verified.bounds;
 assert.ok(left<340&&top<220&&left+width>860&&top+height>960);
 const oriented=await sharp(sideways).autoOrient().raw().toBuffer();
 const expected=await sharp(oriented,{raw:{width:1200,height:1200,channels:3}}).extract(verified.bounds).raw().toBuffer();
 assert.deepEqual(await sharp(verified.buffer).raw().toBuffer(),expected);
 assert.equal(await prepareGeminiSupplementalCrop(images[0]),null);
 const clipped=await sharp(artwork).extract({left:360,top:0,width:840,height:1200}).jpeg().toBuffer();
 assert.equal(await prepareGeminiSupplementalCrop({side:'front',buffer:clipped}),null);

 const configuration={...env,VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',GEMPREDICT_GEMINI_SUPPLEMENTAL_CROPS:'true'};
 const evidence=[];
 const diagnostics={geminiInputCrops:crops=>evidence.push(crops),geminiAttempt(){},providerLatency(){},geminiUsage(){}};
 let counted;
 let generated=0;
 const makeClient=()=>({models:{async generateContent(request){
  generated++;
  assert.deepEqual(request.contents,counted.contents);
  return response(output(cards[0]));
 }}});
 const run=(photos,observer,totalTokens,settings=configuration)=>requestGeminiAnalysis({
  images:photos,cardType:'pokemon',env:settings,diagnostics:observer,makeClient,
  countFetch:async(_url,init)=>{
   counted=JSON.parse(init.body).generateContentRequest;
   return Response.json({totalTokens});
  },
 });
 await run(supplied,diagnostics,2621);
 const parts=counted.contents[0].parts;
 assert.match(parts[0].text,/front photo \(original full frame, primary evidence\)/);
 assert.match(parts[2].text,/back photo \(original full frame, primary evidence\)/);
 assert.deepEqual(Buffer.from(parts[1].inlineData.data,'base64'),upright);
 assert.deepEqual(Buffer.from(parts[3].inlineData.data,'base64'),sideways);
 assert.match(parts[4].text,/Supplemental front crop.*not an additional photo/);
 assert.match(parts[6].text,/Supplemental back crop.*not an additional photo/);
 assert.equal(parts[5].inlineData.mimeType,'image/png');
 assert.deepEqual(Buffer.from(parts[7].inlineData.data,'base64'),verified.buffer);
 assert.deepEqual(evidence[0].map(({side,orientation})=>({side,orientation})),[{side:'front',orientation:1},{side:'back',orientation:6}]);
 assert.ok(evidence[0].every(item=>!Object.hasOwn(item,'buffer')));

 await run([supplied[0],images[1]],diagnostics,2621);
 assert.equal(counted.contents[0].parts.filter(part=>part.inlineData).length,3);
 await run(supplied,null,2621);
 assert.equal(counted.contents[0].parts.filter(part=>part.inlineData).length,2);
 await run(supplied,diagnostics,2621,{...configuration,VERCEL_GIT_COMMIT_REF:collectorGradeBranch});
 assert.equal(counted.contents[0].parts.filter(part=>part.inlineData).length,2);
 await assert.rejects(run(supplied,diagnostics,1500000),{message:'GEMINI_INPUT_COUNT_FAILED'});
 await assert.rejects(run(supplied,diagnostics,1000000,{...configuration,GEMPREDICT_GEMINI_MAX_SCAN_USD:'0.05'}),{message:'GEMINI_BUDGET_EXCEEDED'});
 assert.equal(counted.contents[0].parts.filter(part=>part.inlineData).length,4);
 assert.equal(generated,4);
});

test('GR1 reproduces the Harper resolution block and distinguishes other coverage rules',()=>{
 const data=output(cards[0]);
 for(const photo of data.photos)photo.limitations=['limited_resolution'];
 data.observations=data.observations.filter(row=>row.region!=='surface');
 for(const side of ['front','back']){
  data.observations.push(
   {side,region:'surface',location:'center',...observed('No obvious wear in this area.')},
   {side,region:'surface',location:'lower area',...notAssessed('Fine marks cannot be resolved.')});
 }
 data.grading={scope:'overall',range:[8,10],traits:['centering','corners','edges','surface'].map(area=>({area,status:'favorable'}))};
 let diagnostic;
 const parse=(low=[])=>parseGeminiAnalysis(response(data),['front','back'],'pokemon',low,5,undefined,value=>{diagnostic=value;});
 assert.equal(parse().preliminaryPsa.reason,'photo_coverage');
 assert.deepEqual(diagnostic.coverageEvidence.rules,['limited_resolution']);
 assert.deepEqual(diagnostic.coverageEvidence.resolutionSources,{preparedShortSideBelow512:[],reportedByGemini:['front','back']});
 assert.equal(diagnostic.coverageEvidence.sides.length,2);
 assert.ok(diagnostic.coverageEvidence.sides.every(side=>side.usableAttributes.includes('surface')));
 for(const photo of data.photos)photo.limitations=[];
 assert.equal(parse(['back']).preliminaryPsa.reason,'photo_coverage');
 assert.deepEqual(diagnostic.coverageEvidence.resolutionSources,{preparedShortSideBelow512:['back'],reportedByGemini:[]});
 assert.equal(parse().preliminaryPsa.reason,'inconsistent');
 data.observations.find(row=>row.side==='back'&&row.region==='surface').status='possible';
 assert.equal(parse().preliminaryPsa.reason,'photo_coverage');
 assert.deepEqual(diagnostic.coverageEvidence.rules,['fewer_than_three_usable_attributes_on_side','surface_not_usable_on_side']);
 assert.doesNotMatch(JSON.stringify(diagnostic),/Fine marks/);
});

test('GR1 holds mismatched category routing after one Gemini generation and preserves the report',async()=>{
 const {extractScanSalesIdentity}=await import('../lib/scanToSalesIdentity.mjs');
 const {recommendCardCategory}=await import('../lib/cardCategoryRecommendation.mjs');
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',
  GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const payload=output(cards[0]);
 payload.identity.facts=payload.identity.facts.filter(row=>!['identifiedSport','identifiedFranchise'].includes(row.field));
 payload.identity.facts.push({field:'identifiedSport',value:'Baseball'});
 let calls=0;
 const result=await runScan({env:configuration,headers,fields:{cardType:'pokemon'},frontBytes:front,backBytes:back,
  geminiCountFetch:countFetch,geminiClient:()=>({models:{generateContent:async()=>{
   calls++;
   return response(payload);
  }}})});
 assert.equal(result.status,200);
 assert.equal(calls,1);
 assert.deepEqual(result.payload.categoryRecommendation,{selected:'pokemon',recommended:'sports',status:'confirmation_required'});
 assert.equal(result.metrics.catalog,0);
 assert.equal(result.metrics.neutralEbay,0);
 assert.equal(result.metrics.internal.length,0);
 assert.equal(result.payload.financialDecision.allowed,false);
 assert.ok(result.payload.imageAnalysis.compactPhotoObservations.length);
 const snapshot=createSavedSnapshot(result.payload);
 assert.deepEqual(snapshot.categoryRecommendation,result.payload.categoryRecommendation);
 assert.equal(extractScanSalesIdentity(snapshot).identity.category,null);
 assert.match(renderReports(result.payload).upper,/Confirm Sports/);
 assert.equal(recommendCardCategory('sports',{identifiedFranchise:'Pokémon'}).recommended,'pokemon');
 assert.equal(recommendCardCategory('pokemon',{identifiedFranchise:'One Piece Card Game'}).recommended,'onepiece');
 assert.equal(recommendCardCategory('sports',{identifiedManufacturer:'Topps'}),null);
});

test('CQ5 replaces at most one supplemental slot and counts the exact payload',async()=>{
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',
  GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false',GEMPREDICT_GEMINI_SUPPLEMENTAL_CROPS:'true',GEMPREDICT_CQ5_SURFACE_PILOT:'true'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const image=async seed=>{
  const marks=Array.from({length:280},(_,i)=>{
   const n=(i*97+seed*331)**2;
   return `<circle cx="${370+n%455}" cy="${250+(n*181)%670}" r="${3+(n>>5)%7}" fill="${i%3?'#eaa':'#325'}"/>`;
  }).join('');
  return sharp(Buffer.from(`<svg width="1200" height="1200"><rect width="1200" height="1200" fill="#262424"/><rect x="340" y="220" width="520" height="740" fill="#ddd"/><rect x="365" y="245" width="470" height="690" fill="#945"/>${marks}</svg>`)).jpeg().toBuffer();
 };
 const frontBytes=await image(1),backBytes=await image(2);
 const surfaceBytes=await sharp(frontBytes).extract({left:350,top:230,width:478,height:705}).rotate(12).jpeg().toBuffer();
 const backSurface=await sharp(backBytes).extract({left:350,top:230,width:478,height:705}).rotate(-10).jpeg().toBuffer();
 let counted,calls=0,counts=0;
 const request={env:configuration,headers,fields:{cardType:'pokemon',surfaceSide:'front'},frontBytes,backBytes,surfaceBytes,
  geminiCountFetch:async(_url,init)=>{counts++;counted=JSON.parse(init.body).generateContentRequest;return Response.json({totalTokens:2621});},
  geminiClient:()=>({models:{generateContent:async input=>{
   calls++;
   assert.deepEqual(input.contents,counted.contents);
   return response(output(cards[0]));
  }}})};
 const verified=async options=>{
  const preflight=await runScan({...options,fields:{...options.fields,mode:'surface-preflight'}});
  assert.equal(preflight.status,200);
  return {preflight,result:await runScan({...options,fields:{...options.fields,surfacePreflightTicket:preflight.payload.ticket}})};
 };
 assert.equal((await runScan(request)).status,400);
 assert.equal(counts,0);
 const {preflight,result}=await verified(request);
 assert.equal(preflight.payload.results[0].included,true);
 assert.equal(result.status,200);
 assert.equal(calls,1);
 const parts=counted.contents[0].parts;
 const providerRows=counted.generationConfig.responseJsonSchema.properties.observations;
 assert.deepEqual(providerRows.items.required,['side','region','status','evidence']);
 assert.equal(providerRows.items.additionalProperties,false);
 assert.deepEqual(Object.keys(providerRows.items.properties),['side','region','status','evidence','location']);
 assert.match(parts.at(-1).text,/one combined observations list across primary and supplemental views/);
 assert.match(parts.at(-1).text,/up to 4 surface rows per side/);
 assert.match(parts.at(-1).text,/Omit location on every other region/);
 assert.match(parts.at(-1).text,/observation evidence at most 100 characters/);
 assert.equal(parts.filter(part=>part.inlineData).length,4);
 assert.deepEqual(Buffer.from(parts[1].inlineData.data,'base64'),frontBytes);
 assert.deepEqual(Buffer.from(parts[3].inlineData.data,'base64'),backBytes);
 assert.match(parts[4].text,/alternate-angle front surface photo/);
 assert.match(parts[6].text,/Supplemental back crop/);
 const diagnostic=readDiagnosticTicket({headers,method:'POST'},result.responseHeaders[TICKET_HEADER],result.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(diagnostic.cq5Comparison.alternateIncluded,true);
 assert.deepEqual(diagnostic.geminiImageProvenance.images.filter(row=>row.sha256).map(row=>[row.side,row.role,row.partIndex]),
   [['front','primary',1],['back','primary',3],['front','alternate_surface_photo',5],['back','primary_crop',7]]);
 assert.equal(diagnostic.geminiImageProvenance.alternateSubmissions[0].included,true);
 assert.equal(diagnostic.geminiImageProvenance.alternateSubmissions[1].exclusionReason,'not_submitted');
 assert.equal(diagnostic.provider.admission.inputTokens,2621);
 assert.equal(diagnostic.gr2.enabled,false);
 assert.ok(diagnostic.cq5Comparison.primary.cardWidth>500);
 assert.ok(diagnostic.cq5Comparison.alternate.usableRegions>=3);
 assert.deepEqual(Buffer.from(parts[5].inlineData.data,'base64'),surfaceBytes);
 assert.equal(JSON.stringify(diagnostic.cq5Comparison).includes('buffer'),false);
 const changed=await runScan({...request,surfaceBytes:backSurface,fields:{...request.fields,surfacePreflightTicket:preflight.payload.ticket}});
 assert.equal(changed.status,400);
 const {preflight:blocked,result:unverified}=await verified({...request,surfaceBytes:front});
 assert.equal(blocked.payload.results[0].included,false);
 assert.equal(unverified.status,200);
 assert.match(counted.contents[0].parts[4].text,/Supplemental front crop/);
 const excluded=readDiagnosticTicket({headers,method:'POST'},unverified.responseHeaders[TICKET_HEADER],unverified.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(excluded.geminiImageProvenance.alternateSubmissions[0].exclusionReason,'insufficient_matching_detail');
 assert.equal(calls,2);
 for(const overrides of [{headers:{host,origin:headers.origin}},{env:{...configuration,GEMPREDICT_CQ5_SURFACE_PILOT:'false'}},{fields:{cardType:'pokemon',surfaceSide:'unknown'}}]){
  const rejected=await runScan({...request,...overrides});
  assert.ok(rejected.status>=400);
 }
 assert.equal(counts,2);
 const {result:both}=await verified({...request,fields:{cardType:'pokemon'},surfaceBytes:null,frontSurfaceBytes:surfaceBytes,backSurfaceBytes:backSurface,
   env:{...configuration,GEMPREDICT_GR2_DEFECT_PILOT:'true'},
   geminiClient:()=>({models:{generateContent:async input=>{
     assert.deepEqual(input.contents,counted.contents);
     assert.equal(input.contents[0].parts.filter(part=>part.inlineData).length,4);
     assert.match(input.contents[0].parts[6].text,/alternate-angle back surface photo/);
     assert.ok(counted.generationConfig.responseJsonSchema.properties.defects);
     const data=output(cards[0]);
     data.defects=[
       '1|front|center|scratch|localized|visible|1|medium|damage_suspected|primary',
       '1|front|center|scratch|localized|visible|1|medium|damage_suspected|alternate',
       '2|back|bottom|fingerprint|localized|possible|unknown|low|residue_suspected|alternate',
       '3|back|top|dent|unknown|unassessable|4|high|damage_suspected|alternate',
     ];
     return response(data);
   }}})});
 assert.equal(both.status,200);
 const rows=both.payload.imageAnalysis.experimentalDefects.observations;
 assert.equal(rows.length,2);
 assert.deepEqual(rows[0].supportingViews,['primary','alternate']);
 assert.equal(rows[1].severity,null);
 assert.match(renderReports(both.payload).upper,/Experimental defect observations/);
 const gr2=readDiagnosticTicket({headers,method:'POST'},both.responseHeaders[TICKET_HEADER],both.responseHeaders[SCAN_HEADER],configuration);
 assert.deepEqual(gr2.gr2,{enabled:true,returnedRows:4,returnedField:'array',parsedRecords:2,validationIssues:['defect_severity_or_confidence'],normalizedRecords:2,reportRecords:2,librarySave:'not_requested'});
 const saved=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(both.payload)))});
 assert.deepEqual(saved.imageAnalysis.experimentalDefects.observations,rows);
 assert.equal(counts,3);
 const auto=await runScan({...request,surfaceBytes:null,fields:{mode:'surface-preflight',cardType:'pokemon'},
  surfaceCandidates:{frontAngle1:front,frontAngle2:surfaceBytes,backAngle1:backSurface}});
 assert.equal(auto.status,200);
 assert.equal(auto.payload.results.find(row=>row.side==='front'&&row.slot===1).included,false);
 assert.deepEqual(auto.payload.plan.filter(row=>row.role==='alternate').map(row=>[row.side,row.slot]),[['front',2],['back',1]]);
 assert.equal(counts,3);
 const automatic=await runScan({...request,surfaceBytes:null,frontSurfaceBytes:surfaceBytes,backSurfaceBytes:backSurface,
  fields:{cardType:'pokemon',surfaceReviewRequired:'true',surfacePreflightTicket:auto.payload.ticket}});
 assert.equal(automatic.status,200);
 const sent=counted.contents[0].parts.filter(part=>part.inlineData);
 assert.deepEqual(sent.map(part=>Buffer.from(part.inlineData.data,'base64')),[frontBytes,backBytes,surfaceBytes,backSurface]);

 const override=await runScan({...request,surfaceBytes:null,fields:{mode:'surface-preflight',frontSurfaceChoice:'primary'},
  surfaceCandidates:{frontAngle1:surfaceBytes}});
 assert.equal(override.status,200);
 assert.equal(override.payload.plan.find(row=>row.side==='front'&&row.role!=='primary').role,'primary_crop');
 const withoutReview=await runScan({...request,surfaceBytes:null,fields:{cardType:'pokemon',surfaceReviewRequired:'true'}});
 assert.equal(withoutReview.status,400);
 const reviewed=await runScan({...request,surfaceBytes:null,fields:{cardType:'pokemon',surfaceReviewRequired:'true',
  surfacePreflightTicket:override.payload.ticket}});
 assert.equal(reviewed.status,200);
 assert.equal(counts,5);
 const missing=await runScan({...request,fields:{cardType:'pokemon',frontSurfaceIntent:'selected',backSurfaceIntent:'not_selected'},surfaceBytes:null});
 const missingDiagnostic=readDiagnosticTicket({headers,method:'POST'},missing.responseHeaders[TICKET_HEADER],missing.responseHeaders[SCAN_HEADER],configuration);
 assert.deepEqual(missingDiagnostic.geminiImageProvenance.alternateSubmissions.map(row=>[row.intent,row.exclusionReason]),
   [['selected','selected_but_not_received'],['not_selected','not_submitted']]);
 const stagedFiles={front:frontBytes,back:backBytes,frontAngle1:front,frontAngle2:surfaceBytes,
  backAngle1:front,backAngle2:backSurface};
 const photos=Object.fromEntries(Object.entries(stagedFiles).map(([slot,bytes])=>[slot,createHash('sha256').update(bytes).digest('hex')]));
 const bundle='30b299cf-ef81-4ec9-bbf9-57e3b7410952';
 const owner='66d13051-7f25-425e-978f-622f4b115793';
 const stagedOptions={...request,textOnly:true,surfaceBytes:null,headers:{...headers,authorization:'Bearer library-fixture'},
  env:{...configuration,GEMPREDICT_LIBRARY_ENABLED:'true',GEMPREDICT_LIBRARY_PREVIEW_SUPABASE_URL:'https://fixture.supabase.co',
   GEMPREDICT_LIBRARY_PREVIEW_PUBLISHABLE_KEY:'sb_publishable_fixture',GEMPREDICT_LIBRARY_PREVIEW_SERVICE_ROLE_KEY:'writer-fixture'},
  libraryClient:(_url,key)=>key==='writer-fixture'?{
   from(){
    const where={};
    return {select(){return this;},eq(name,value){where[name]=value;return this;},gt(){return this;},
     async maybeSingle(){
      assert.equal(where.owner_id,owner);
      assert.equal(where.bundle_id,bundle);
      const buffer=stagedFiles[where.slot];
      return {data:{sha256:photos[where.slot],image_base64:buffer.toString('base64'),mime:'image/jpeg'}};
     }};
   },
   rpc:async()=>({error:null}),
  }:{auth:{getUser:async()=>({data:{user:{id:owner}}})}},
 };
 const beforeStaged=counts;
 const staged=await runScan({...stagedOptions,fields:{mode:'surface-preflight',stagedSurface:{bundle,photos}}});
 assert.equal(staged.status,200,JSON.stringify(staged.payload));
 assert.equal(staged.payload.results.length,4);
 assert.deepEqual(staged.payload.plan.filter(row=>row.role==='alternate').map(row=>[row.side,row.slot]),[['front',2],['back',2]]);
 assert.equal(counts,beforeStaged);
 const finalPhotos=Object.fromEntries(['front','back','frontAngle2','backAngle2'].map(slot=>[slot,photos[slot]]));
 const stagedFinal=await runScan({...stagedOptions,fields:{mode:'full',cardType:'pokemon',
  surfacePreflightTicket:staged.payload.ticket,stagedSurface:{bundle,photos:finalPhotos}}});
 assert.equal(stagedFinal.status,200);
 assert.equal(counts,beforeStaged+1);
 assert.deepEqual(counted.contents[0].parts.filter(part=>part.inlineData).map(part=>Buffer.from(part.inlineData.data,'base64')),
  [frontBytes,backBytes,surfaceBytes,backSurface]);

});


test('collector concern contract preserves explicit abstention and rejects unsupported concerns',()=>{
 for(const [concern,reason] of [['photo_coverage','photo_coverage'],['uncertainty','model_abstained'],['authenticity','authenticity'],['other','concern_invalid']]){
  const data=collectorFixture();
  data.grading.concern=concern;
  let diagnostic;
  const result=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5,undefined,value=>{diagnostic=value;});
  assert.equal(result.preliminaryPsa.reason,reason);
  assert.equal(result.preliminaryPsa.range,null);
  assert.equal(diagnostic.proposalStatus,reason==='concern_invalid'?'malformed':'proposed');
 }
});

test('bounded observation recovery preserves independent findings and withholds a range',()=>{
 const data=collectorFixture();
 data.observations[0].evidence='private-marker '.repeat(10);
 data.observations[1].unrecognized_private_key='private-marker';
 const original=data.observations.length;
 let detail,grading;
 const parsed=parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5,undefined,
  value=>{grading=value;},null,undefined,value=>{detail=value;});
 assert.equal(parsed.observationEvidenceIncomplete,true);
 assert.equal(parsed.compactPhotoRowsReceived,original);
 assert.equal(parsed.compactPhotoObservations.length,original-2);
 assert.equal(parsed.preliminaryPsa.range,null);
 assert.equal(grading.serverRange,null);
 assert.deepEqual(detail,{status:'recovered',receivedRows:original,excludedRows:2,retainedRows:original-2,
  issues:[{index:0,field:'evidence',reason:'text_too_long'},{index:1,reason:'unknown_field'}]});
 assert.doesNotMatch(JSON.stringify({parsed,detail}),/private-marker|unrecognized_private_key/);
 for(const [mutate,expectedRule,expectedShape] of [
  [d=>{d.observations={};},'observations_schema','expected_array'],
  [d=>{d.observations=Array(27).fill(d.observations[0]);},'observations_schema','array_limit'],
  [d=>{d.observations[0].side=null;},'observations_schema','expected_text'],
  [d=>{d.observations[2].evidence=null;},'observations_schema','text_too_long'],
  [d=>{d.observations[0].region=d.observations[2].region;},'duplicate_region','text_too_long'],
  [d=>{d.photos[0].status='uncertain';},'uncertain_side_has_evidence','text_too_long'],
 ]){
  const variant=structuredClone(data);
  mutate(variant);
  assert.throws(()=>parseGeminiAnalysis(response(variant),['front','back'],'pokemon',[],5,undefined,
   undefined,null,undefined,value=>{detail=value;}),{geminiValidationRule:expectedRule});
  assert.equal(detail.issues[0].reason,expectedShape);
  assert.doesNotMatch(JSON.stringify(detail),/private-marker|unrecognized_private_key/);
 }
});

test('owner diagnostic export records observation recovery without exposing rejected content',async()=>{
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,
  VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const data=collectorFixture();
 delete data.observations[0].evidence;
 data.observations[1].evidence='private-value '.repeat(12);
 data.identity.alternatives=['private-value '.repeat(9)];
 let generations=0;
 const scan=await runScan({headers,env:configuration,fields:{cardType:'pokemon'},frontBytes:front,backBytes:front,
  geminiCountFetch:countFetch,geminiClient:()=>({models:{generateContent:async()=>{generations++;return response(data);}}})});
 assert.equal(scan.status,200);
 assert.equal(generations,1);
 assert.equal(scan.payload.imageAnalysis.observationEvidenceIncomplete,true);
 assert.equal(scan.payload.imageAnalysis.preliminaryPsa.range,null);
 assert.equal(scan.payload.geminiObservationValidation,undefined);
 const ticket=readDiagnosticTicket({headers,method:'POST'},scan.responseHeaders[TICKET_HEADER],scan.responseHeaders[SCAN_HEADER],configuration);
 assert.equal(ticket.geminiObservationValidation.status,'recovered');
 assert.equal(scan.payload.geminiIdentityValidation,undefined);
 assert.deepEqual(ticket.geminiIdentityValidation,{count:1,issues:[{field:'alternatives',index:0,reason:'text_too_long'}]});
 assert.equal(scan.payload.imageAnalysis.identityReadingsIncomplete,true);
 assert.deepEqual(ticket.geminiObservationValidation.issues.map(row=>row.reason),['missing_field','text_too_long']);
 assert.equal(ticket.grading.reportEligibleRange,null);
 assert.doesNotMatch(JSON.stringify({ticket,payload:scan.payload}),/private-value/);
 const saved=readSavedSnapshot({schema_version:1,payload:JSON.parse(JSON.stringify(createSavedSnapshot(scan.payload)))});
 assert.equal(saved.imageAnalysis.observationEvidenceIncomplete,true);
 assert.equal(saved.imageAnalysis.preliminaryPsa.range,null);
 assert.match(renderReports(saved,{},{historical:true,gradingPreview:true}).upper,/Some condition observations could not be validated/);
});

test('GR3 replays the independent and cascading live length failures with 21 synthetic observations', () => {
 for (const [observationFailure, alternativeFailure] of [[true, false], [false, true], [true, true]]) {
  const data = collectorFixture();
  data.observations = syntheticGradeOutput().observations;
  assert.equal(data.observations.length, 20);
  data.observations.push({side:'back',region:'surface',location:'upper half',...observed('Possible faint surface mark.')});
  if (observationFailure) data.observations[0].evidence = 'private-observation '.repeat(12);
  if (alternativeFailure) data.identity.alternatives = ['Another possible edition','private-alternative '.repeat(8)];
  let observationDiagnostic, identityDiagnostic;
  const parsed = parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5,undefined,undefined,
   null,undefined,value=>{observationDiagnostic=value;},value=>{identityDiagnostic=value;});
  assert.equal(parsed.compactPhotoRowsReceived,21);
  assert.equal(parsed.compactPhotoObservations.length,observationFailure ? 20 : 21);
  assert.ok(parsed.identifiedSubject);
  assert.equal(Boolean(parsed.identityReadingsIncomplete),alternativeFailure);
  if (observationFailure) {
   assert.equal(parsed.preliminaryPsa.range,null);
   assert.equal(observationDiagnostic.status,'recovered');
  } else {
   assert.deepEqual(parsed.preliminaryPsa.range,[8,9]);
  }
  if (alternativeFailure) {
   assert.match(parsed.identityNotes,/Another possible edition/);
   assert.deepEqual(identityDiagnostic,{count:1,issues:[{field:'alternatives',index:1,reason:'text_too_long'}]});
  }
  assert.doesNotMatch(JSON.stringify({parsed,observationDiagnostic,identityDiagnostic}),/private-/);
 }
});

test('GR3 contract matrix distinguishes unavailable optional data from invalid evidence',()=>{
 const cases = [
  ['optional alternatives container',d=>{d.identity.alternatives={};},null,'invalid_collection'],
  ['optional unsafe alternative',d=>{d.identity.alternatives=['https://example.test/private'];},null,'unsafe_text'],
  ['optional overall note',d=>{d.identity.facts.find(row=>row.field==='identityNotes').value='x'.repeat(241);},null,'text_too_long'],
  ['combined notes and alternatives',d=>{d.identity.facts.find(row=>row.field==='identityNotes').value='x'.repeat(240);d.identity.alternatives=Array(3).fill('a'.repeat(80));},null,'combined_text_limit'],
  ['optional reading length',d=>{d.identity.readings[0].text='x'.repeat(81);},null,'text_too_long'],
  ['unsafe reading',d=>{d.identity.readings[0].text='https://example.test/private';},'identity_reading_unsafe_text'],
  ['invalid reading side',d=>{d.identity.readings[0].side='unknown';},'reading_side'],
  ['overlong primary identifier',d=>{d.identity.facts.find(row=>row.field==='identifiedCardNumber').value='x'.repeat(41);},'identity_identifier_length'],
  ['duplicate identity fact',d=>{d.identity.facts.push(d.identity.facts[0]);},'identity_facts'],
  ['missing identity object',d=>{delete d.identity;},'root_schema'],
  ['unknown confidence claim',d=>{d.confidence='verified';},'root_schema'],
  ['invalid photo status',d=>{d.photos[0].status='verified';},'photo_status_or_limitations'],
  ['uncertain side with evidence',d=>{d.photos[0].status='uncertain';},'uncertain_side_has_evidence'],
  ['numeric centering evidence',d=>{d.observations.find(row=>row.region==='centering').ratio=[55,45];},null],
  ['invalid numerical range',d=>{d.grading.range=[8,20];},null,undefined,'range_invalid'],
  ['limited resolution',d=>{d.photos[0].limitations=['limited_resolution'];},null,undefined,'photo_coverage'],
  ['authenticity concern',d=>{d.grading.concern='authenticity';},null,undefined,'authenticity'],
  ['missing grading',d=>{delete d.grading;},null,undefined,'missing'],
 ];
 for(const [label,change,fatal,identityIssue,gradeReason] of cases){
  const data=collectorFixture();
  change(data);
  let diagnostic;
  const parse=()=>parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5,undefined,undefined,
   null,undefined,undefined,value=>{diagnostic=value;});
  if(fatal){assert.throws(parse,{geminiValidationRule:fatal},label);continue;}
  const parsed=parse();
  assert.ok(parsed.compactPhotoObservations.length,label);
  if(identityIssue){
   assert.equal(diagnostic.issues[0].reason,identityIssue,label);
   assert.equal(parsed.identityReadingsIncomplete,true,label);
  }
  if(gradeReason==='missing') assert.equal(parsed.preliminaryPsa,undefined,label);
  else if(gradeReason){
   assert.equal(parsed.preliminaryPsa.range,null,label);
   assert.equal(parsed.preliminaryPsa.reason,gradeReason,label);
  }
 }
});

test('GR3 preserves independently supported findings when optional defects or grade prose fail',()=>{
 const data=collectorFixture();
 const validDefect='1|front|center|smudge|localized|visible|1|medium|residue_suspected|primary';
 data.defects=[validDefect, 'private-defect',validDefect.replace('primary','alternate'),
  validDefect.replace('visible|1','possible|4')];
 data.grading.summary='Unnecessary presentation text. '.repeat(10);
 let defects,grading;
 const parse=()=>parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5,undefined,
  value=>{grading=value;},[],value=>{defects=value;});
 const result=parse();
 assert.deepEqual(result.preliminaryPsa.range,[8,9]);
 assert.ok(grading.presentationIssues.includes('summary_format'));
 assert.equal(result.experimentalDefects.observations.length,1);
 assert.deepEqual(defects.validationIssues,['defect_field_count','defect_metadata_or_provenance','defect_severity_or_confidence']);
 assert.doesNotMatch(JSON.stringify(defects),/private-defect/);
 data.defects=Array(21).fill(validDefect);
 assert.deepEqual(parse().experimentalDefects.observations,[]);
 assert.deepEqual(defects.validationIssues,['defect_row_limit']);
});

test('HC1 adds optional design references to the same counted owner request',async()=>{
 const data=collectorFixture();
 data.centeringReferences=[{side:'front',reference:'full_art'},{side:'back',reference:'asymmetric_design'}];
 const pilot={...env,VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',
  GEMPREDICT_HC1_CENTERING_PILOT:'true'};
 let counted,attempts=0;
 const parsed=await requestGeminiAnalysis({images,env:pilot,cardType:'pokemon',diagnostics:{geminiAttempt(){},geminiUsage(){},providerLatency(){}},
  countFetch:async(_url,options)=>{
   counted=JSON.parse(options.body).generateContentRequest;
   return Response.json({totalTokens:1400});
  },
  makeClient:()=>({models:{generateContent:async request=>{
   attempts++;
   assert.deepEqual(request.contents,counted.contents);
   assert.deepEqual(request.config.responseJsonSchema,counted.generationConfig.responseJsonSchema);
   assert.ok(request.config.responseJsonSchema.properties.centeringReferences);
   assert.deepEqual(request.contents[0].parts.filter(part=>part.inlineData)
    .map(part=>Buffer.from(part.inlineData.data,'base64')),[front,back]);
   return response(data);
  }}}),
 });
 assert.equal(attempts,1);
 assert.deepEqual(parsed.hybridCentering.map(({side,status})=>[side,status]),
  [['front','design_reference_unavailable'],['back','design_reference_unavailable']]);
 assert.equal(parsed.centeringReferences,undefined);
 assert.throws(()=>parseGeminiAnalysis(response(data),['front','back'],'pokemon',[],5),{geminiValidationRule:'root_schema'});
});

test('GR5.1 owner pilot Full Analysis returns separate unresolved evidence without another model call',async()=>{
 const host='gempredict-live-unit123.vercel.app';
 const headers={host,origin:'https://'+host};
 const configuration={...env,...diagnosticsEnv,VERCEL_URL:host,
  VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',GEMPREDICT_FULL_ANALYSIS_CLAUDE_ROLLBACK:'false',
  GEMPREDICT_HC1_CENTERING_PILOT:'true',GEMPREDICT_GR51_GRADING_PILOT:'true'};
 headers.cookie=authorizeDiagnosticOwner({headers,method:'POST'},configuration.GEMPREDICT_SCAN_DIAGNOSTICS_OWNER_KEY,configuration).split(';')[0];
 const data=collectorFixture();
 data.centeringReferences=[{side:'front',reference:'full_art'}];
 let attempts=0;
 const scan=await runScan({headers,env:configuration,fields:{cardType:'pokemon'},frontBytes:front,backBytes:front,
  geminiCountFetch:countFetch,geminiClient:()=>({models:{generateContent:async()=>{
   attempts++;return response(data);
  }}})});
 assert.equal(scan.status,200);
 assert.equal(attempts,1);
 const research=scan.payload.imageAnalysis.pilotGradingReview;
 assert.ok(research.blockerCodes.includes('independent_condition_review_missing'));
 assert.equal(research.verifiedGradeLimits,null);
 assert.doesNotMatch(JSON.stringify(research),/preparedSha256|transform/);
});
