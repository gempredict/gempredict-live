import {createHash} from 'node:crypto';
import {readExperimentalDefects} from './experimentalDefects.mjs';
import {cq5SurfaceEnabled} from './cq5Surface.mjs';
import { geminiCapturePilotBranch } from './geminiCapturePilot.mjs';
import {isCollectorGradeBranch,isMarketValuationBranch,collectorGradeMethod,evaluateCollectorGrade} from './collectorGrade.mjs';
import {evaluatePreliminaryPsa, evaluatePracticalPsa, practicalPsaDiagnostic, tentativePsaBranch, practicalPsaBranch, preliminaryPsaBranch} from './preliminaryPsa.mjs';
import { isCollectorReading } from './collectorReading.mjs';
import { compactRegions as regions, readCompactPhotoObservations } from './compactPhotoObservations.mjs';
import { safeGeminiRejection } from './geminiRejection.mjs';
import { inspectGeminiPricing } from './geminiPricing.mjs';
import { ApiError, GoogleGenAI, createPartFromBase64 } from '@google/genai';
import sharp from 'sharp';
import { identityReadingRejection, readIdentityReadings } from './visionIdentityEvidence.mjs';

export const GEMINI_MODEL = 'gemini-4-carbon';
export const GEMINI_MAX_OUTPUT = 4096;
export const GEMINI_TIMEOUT_MS = 45000;
const LIMITATIONS = ['blur', 'cropped', 'occluded', 'glare', 'sleeve', 'limited_resolution', 'perspective'];
const string = { type: 'string' };
const array = (items, maxItems) => ({ type: 'array', items, maxItems });
const object = (properties, required = Object.keys(properties)) => ({
  type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false,
});
const identityFields = [
  'identifiedSubject', 'identifiedManufacturer', 'identifiedSport', 'identifiedFranchise',
  'identifiedBrandSet', 'identifiedYear', 'identifiedCardNumber', 'identifiedLanguage',
  'identifiedRarity', 'identifiedTeam', 'identifiedSerialNumber', 'identifiedParallel',
  'subset', 'printedTitle', 'autographType', 'foilTreatment', 'identityNotes',
];
// Keep the wire schema compact. The byte envelope bounds these strings before
// local field-specific validation classifies any invalid length.
const identityText = { ...string, maxLength: 32768 };
const identityTextLimits = {
  identifiedYear: 4,
  identifiedCardNumber: 40,
  identifiedSerialNumber: 13,
  identityNotes: 240,
};
const maxIdentityLabel = 80;
const maxCombinedIdentityNotes = 400;
const maxSurfaceRows = 4;
const schemaFor = (sides, grading, defects=false, centering=false) => object({
  ...(centering?{centeringReferences:array(object({side:string,reference:{type:'string',enum:['continuous_printed_border','full_art','asymmetric_design','uncertain']}}),sides.length)}:{}),
  ...(defects?{defects:array(string,20)}:{}),
  identity: object({
    facts: array(object({ field: string, value: identityText }), identityFields.length),
    subjects: array(identityText, 4),
    alternatives: array(identityText, 3),
    readings: array(object({ field: string, text: identityText, certainty: string, side: string, area: string }), 12),
  }, []),
  photos: array(object({ side: string, status: string, limitations: array(string, LIMITATIONS.length) },
    ['side', 'status']), sides.length),
  observations: array(object({ side: string, region: string, status: string, evidence: string, location: string },
    ['side', 'region', 'status', 'evidence']), sides.length * (Object.keys(regions).length + maxSurfaceRows)),
  ...(grading?{grading:grading>=4?object({scope:string,summary:string,traits:array(object({area:string,status:string,text:string}),4),next:string,range:array({type:'integer'},2),concern:{type:'string',enum:['authenticity','photo_coverage','uncertainty']}},['scope']):object({range:array({type:'integer'},2),factors:array(string,6),concern:string,...(grading===3?{scopes:array(string,8)}:{})},[])}:{}),
}, ['identity','photos','observations']);

// Keep repetition limits in the local validator. Avoid expanding the provider
// grammar for counts that are also enforced after parsing.
function providerSchema({ maxItems, maxLength, items, properties, ...schema }) {
  if (items) return { ...schema, items: providerSchema(items) };
  if (properties) return { ...schema, properties: Object.fromEntries(
    Object.entries(properties).map(([key, child]) => [key, providerSchema(child)])) };
  return schema;
}

const prompt = `Identify the trading card and describe the supplied photos. Put known values in identity.facts as field/value pairs and omit unknown values. Allowed fields: ${identityFields.join(', ')}. Name every subject in identity.subjects. Keep the collector number separate from a serial stamp and observed foilTreatment separate from the proposed official identifiedParallel. Distinguish sticker from on-card autograph and paper from Chrome only when supported. Use optional identityNotes for uncertainty and at most three short alternative identity labels. Omit an unsupported alternative instead of providing a paragraph. Keep identityNotes at most 240 characters, with notes and alternatives together under 400 characters. Names, parallels, other identity labels, and each alternative are at most 80 characters. Use at most 4 characters for the release year, 40 for the collector number, and 13 for the serial number. Do not imply external catalog verification.
Use identity.readings only for literal visible text, with at most 80 characters per reading. Each reading names the front or back side, its field (subject, cardNumber, setCode, language, rarityMark, copyrightYear, serialNumber, subset, printedTitle, or foilMark), its certainty (clear, uncertain, unreadable), and its area (name, collector_line, set_mark, rarity_mark, body_text).
Return one photos row per supplied side (front or back), with status expected, mismatch, or uncertain and any limitations (blur, cropped, occluded, glare, sleeve, limited_resolution, perspective). Do not attribute readings or wear to a mismatched or uncertain side.
Return one combined observations list across primary and supplemental views. Each row must have nonblank side, region, status, and evidence strings. Location is only for surface. Do not add extra keys or duplicate fixed regions for alternate views. For each expected side return one observations row for each region: ${Object.keys(regions).join(', ')}. Add up to ${maxSurfaceRows} surface rows per side, where useful, with region surface and a nonblank location of at most 100 characters. Omit location on every other region. Use status apparent, possible, or not_assessable. Keep observation evidence at most 100 characters. Separate wear from artwork, printing, foil, glare and holder marks. Qualified no-obvious-wear observations are allowed. No grading, probabilities, prices, recommendations, coordinates or numeric defect confidence.`;

const gradingPrompt = `Optional grading is an experimental PSA screening interpretation only. Give the visible overall grade interval as grading.range (two integers 1–10, at most three points apart, never 10–10). Include 4–6 grading.factors strings formatted side/region/severity, using actual observation keys, both sides and all four attributes. Severity is favorable, minor, moderate, material or uncertain. Reference every visible defect and explicitly name its appearance and extent in that observation. Do not repeat the prose in grading. Withhold the range and use grading.concern for photo gaps, uncertain severity, material damage or suspected alteration/authenticity. Do not assume obscured areas are clean. PSA's Gem Mint guidance is virtually flawless, sharp corners and focus, original gloss, no staining, approximately 55/45 front and 75/25 reverse centering with professional discretion. Minor printing imperfections may be acceptable. Do not infer ratios, lower-grade official thresholds, probabilities, prices or guaranteed grades.`;

const practicalGradingPrompt = `Optional grading is experimental PSA photo screening. Return grading.range as two different integers 1–10, at most four points apart. Return 4–6 principal grading.factors as side/region/severity (favorable, minor, moderate, material), covering both sides and all four attributes. One reference can cover several surface observations. Describe visible defects and their extent in observations, without repeating them in grading. Evident damage can support a low range. Where glare or perspective is truly localized or slight, indicate which region remains fully visible in its observation. Never call obscured areas clean. Abstain with grading.concern only: photo_coverage, authenticity, or uncertainty. PSA Gem Mint guidance: virtually flawless, original gloss, sharp corners and focus, no stains, approx. 55/45 front and 75/25 reverse with discretion. No inferred ratios, official defect deductions, probabilities, prices or guarantees.`;

const tentativeGradingPrompt = practicalGradingPrompt.replace(
 'Where glare or perspective is truly localized or slight, indicate which region remains fully visible in its observation.',
 'For each affected side and area with slight/localized glare or perspective, add grading.scopes as side/code/attribute/extent/impact strings (attribute: centering, corners, edges, surface; extent: slight or localized; impact: inspectable_nonmaterial or inspectable_uncertain if it could affect the range). Use only when meaningful inspection remains possible. For extensive or obscuring limits, abstain.'
);

const collectorGradingPrompt = `Act as a trading card grading assistant. In grading return scope overall only if both sides are informative, otherwise front, back, or insufficient. When supported, include a condition summary (at most 180 characters), next inspection step (150), and four traits (area: centering, corners, edges, surface; status: favorable, visible, significant, possible, limited; text at most 125 characters). Name the main grade-limiting findings in the relevant traits. Distinguish visible damage from negation, uncertainty and photo limitations. Describe visible centering qualitatively; omit numeric ratios. Give an optional range of two different integer PSA-scale bounds 1–10, at most four points apart, only with meaningful evidence. With one informative side it is a side-only condition screen. Use grading.concern only as authenticity, photo_coverage, or uncertainty when abstaining, and omit the range whenever concern is present. Omit concern when proposing a range. Keep regional observations supporting the traits, without duplicating every region. No grade guarantees, probabilities or financial claims.`;

const pilotSurfacePrompt = `Explicitly evaluate the visible surface on both front and back when the side is expected. Within the existing surface rows, give a location and evidence for each reported area. Report observable condition on inspectable areas even when localized glare, reflections, blur or an obstruction hides another area. Mark the affected area not_assessable when needed and name the limitation. Mark the entire surface not_assessable only when no useful surface evidence is visible. Do not describe hidden areas as clean or infer defects that are not visible. Use limited_resolution only when insufficient visible detail limits inspection. In the relevant observation evidence, identify the affected region and the specific detail that cannot be resolved. Report glare, blur and obstruction as such when they explain the limitation. Propose a preliminary numerical range only when the visible evidence supports it. Otherwise omit the range and keep the condition observations and uncertainty.`;

function valid(schema, value) {
  if (schema.type === 'array') return Array.isArray(value) && value.length <= schema.maxItems &&
    value.every(item => valid(schema.items, item));
  if (schema.type === 'object') return value && typeof value === 'object' && !Array.isArray(value) &&
    (schema.required || []).every(key => Object.hasOwn(value, key)) &&
    Object.entries(value).every(([key, child]) => Object.hasOwn(schema.properties, key) && valid(schema.properties[key], child));
  return typeof value === 'string' && value.trim().length > 0 && value.length <= (schema.maxLength ?? 100);
}

const maxRecoveredObservationRows=2;

const unsafeIdentityText = /[\x00-\x1f\x7f]|https?:\/\/|data:|bearer\s|\bsk-[\w-]{16,}|\bAIza[\w-]{30,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;

function optionalIdentityIssue(value, limit) {
  if (typeof value !== 'string' || !value.trim()) return 'invalid_text';
  if (unsafeIdentityText.test(value)) return 'unsafe_text';
  return value.length > limit ? 'text_too_long' : null;
}

function observationShapeIssues(schema,value){
 if(!Array.isArray(value))return [{reason:'expected_array'}];
 if(value.length>schema.maxItems)return [{reason:'array_limit'}];
 const issues=[];
 for(const [index,row] of value.entries()){
  if(!row||typeof row!=='object'||Array.isArray(row)){
   issues.push({index,reason:'expected_row_object'});
   continue;
  }
  if(Object.keys(row).some(field=>!Object.hasOwn(schema.items.properties,field)))
   issues.push({index,reason:'unknown_field'});
  for(const [field,fieldSchema] of Object.entries(schema.items.properties)){
   if(!Object.hasOwn(row,field)){
    if(schema.items.required.includes(field))issues.push({index,field,reason:'missing_field'});
   }else if(!valid(fieldSchema,row[field])){
    const reason=typeof row[field]!=='string'?'expected_text':
      row[field].trim().length===0?'empty_text':'text_too_long';
    issues.push({index,field,reason});
   }
  }
 }
 return issues;
}

const validationRules = new Set([
  'content_parts', 'response_byte_limit', 'json_syntax', 'root_schema', 'identity_schema',
  'photos_schema', 'observations_schema', 'identity_facts', 'identity_identifier_length', 'identity_subject_length',
  'identity_alternative_length', 'identity_note_length', 'identity_reading_length',
  'reading_side', 'sports_collector_number', 'identity_reading', 'identity_reading_unsafe_text', 'photo_side_coverage',
  'observation_side', 'observation_status', 'observation_region_or_location',
  'photo_status_or_limitations', 'uncertain_side_has_evidence', 'regional_coverage',
  'duplicate_region', 'surface_row_limit',
]);
export function safeGeminiValidationRule(rule) {
  return validationRules.has(rule) ? rule : null;
}
function invalidResponse(rule) {
  const error = Error('ANALYSIS_RESPONSE_INVALID');
  error.geminiValidationRule = rule;
  throw error;
}

export function parseGeminiAnalysis(response, sides, cardType, lowResolution = [], grading = false, reportReadingRejections, reportGrading, defectViews=null, reportDefects, reportObservationValidation, reportIdentityValidation, centeringPilot=false) {
  const candidate = response?.candidates?.[0];
  if (response?.candidates?.length !== 1 || candidate?.finishReason !== 'STOP') {
    throw Error(candidate?.finishReason === 'SAFETY' || response?.promptFeedback?.blockReason
      ? 'ANALYSIS_PROVIDER_REFUSED' : 'ANALYSIS_RESPONSE_INCOMPLETE');
  }
  const contentParts = candidate.content?.parts;
  if (contentParts != null && !Array.isArray(contentParts)) invalidResponse('content_parts');
  const parts = contentParts?.filter(part => part?.thought !== true);
  if (!parts?.length) throw Error('ANALYSIS_EMPTY_RESPONSE');
  if (parts.some(part => typeof part?.text !== 'string')) invalidResponse('content_parts');
  const text = parts.map(part => part.text).join('');
  if (Buffer.byteLength(text) > 32768) invalidResponse('response_byte_limit');
  let payload;
  try { payload = JSON.parse(text); } catch { invalidResponse('json_syntax'); }
  const schema = schemaFor(sides,grading,defectViews!==null,centeringPilot);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      Object.keys(payload).some(key=>!Object.hasOwn(schema.properties,key)) ||
      !schema.required.every(key => Object.hasOwn(payload, key))) invalidResponse('root_schema');
  if (!valid(schema.properties.photos, payload.photos)) invalidResponse('photos_schema');
  const identitySchema = schema.properties.identity;
  const identityIssues = [];
  const wireIdentity = payload.identity;
  if (!wireIdentity || typeof wireIdentity !== 'object' || Array.isArray(wireIdentity))
    invalidResponse('identity_schema');
  const { alternatives: suppliedAlternatives, ...identityCore } = wireIdentity;
  if (!valid(identitySchema, identityCore)) invalidResponse('identity_schema');
  let alternatives = suppliedAlternatives ?? [];
  if (grading < 4) {
    if (!valid(identitySchema, wireIdentity)) invalidResponse('identity_schema');
  } else if (Object.hasOwn(wireIdentity, 'alternatives')) {
    if (!Array.isArray(suppliedAlternatives) || suppliedAlternatives.length > identitySchema.properties.alternatives.maxItems) {
      identityIssues.push({field:'alternatives',reason:'invalid_collection'});
      alternatives = [];
    } else {
      alternatives = suppliedAlternatives.filter((value, index) => {
        const reason = optionalIdentityIssue(value, maxIdentityLabel);
        if (reason) identityIssues.push({field:'alternatives',index,reason});
        return !reason;
      });
    }
  }
  const issues=observationShapeIssues(schema.properties.observations,payload.observations);
  const excludedRows=new Set(issues.map(item=>item.index));
  const observationEvidenceIncomplete=issues.length>0;
  const canRecover=grading>=4&&!excludedRows.has(undefined)&&excludedRows.size<=maxRecoveredObservationRows&&
    payload.observations.length>excludedRows.size&&issues.every(issue=>
      issue.reason==='unknown_field'||['evidence','location'].includes(issue.field));
  const observationDiagnostic={receivedRows:Array.isArray(payload.observations)?payload.observations.length:null,
    excludedRows:excludedRows.has(undefined)?0:excludedRows.size,issues:issues.slice(0,10)};
  if(observationEvidenceIncomplete){
    reportObservationValidation?.({...observationDiagnostic,status:canRecover?'pending_semantic_checks':'rejected'});
    if(!canRecover)invalidResponse('observations_schema');
  }
  const { facts = [], readings = [], subjects = [] } = identityCore;
  const values = new Map(facts.map(({ field, value }) => [field, value]));
  if (values.size !== facts.length || facts.some(({ field }) => !identityFields.includes(field))) {
    invalidResponse('identity_facts');
  }
  const identity = Object.fromEntries(identityFields.map(key => [key, values.get(key) ?? null]));
  if (subjects.some(value => value.length > maxIdentityLabel)) invalidResponse('identity_subject_length');
  if (alternatives.some(value => value.length > maxIdentityLabel)) invalidResponse('identity_alternative_length');
  if (grading < 4 && readings.some(row => row.text.length > maxIdentityLabel)) invalidResponse('identity_reading_length');
  for (const [field, value] of values) {
    if (grading >= 4 && field === 'identityNotes') {
      const reason = optionalIdentityIssue(value, identityTextLimits.identityNotes);
      if (reason) {
        identityIssues.push({field:'identityNotes',reason});
        identity.identityNotes = null;
      }
      continue;
    }
    if (value.length > (identityTextLimits[field] ?? maxIdentityLabel)) {
      invalidResponse(field === 'identityNotes' ? 'identity_note_length' :
        field === 'identifiedSubject' ? 'identity_subject_length' : 'identity_identifier_length');
    }
  }
  let identityNotes = [identity.identityNotes, alternatives.length ? `Alternatives: ${alternatives.join(', ')}.` : null]
    .filter(Boolean).join(' ');
  if (identityNotes.length > maxCombinedIdentityNotes) {
    if (grading < 4) invalidResponse('identity_note_length');
    identityIssues.push({field:'alternatives',reason:'combined_text_limit'});
    identityNotes = identity.identityNotes ?? '';
  }
  if (readings.some(row => !sides.includes(row.side))) invalidResponse('reading_side');
  if (readings.some(row => unsafeIdentityText.test(row.text)))
    invalidResponse('identity_reading_unsafe_text');
  if (cardType === 'sports' && readings.some(row => row.field === 'cardNumber' &&
      !isCollectorReading(row.text, cardType))) invalidResponse('sports_collector_number');
  const usableReadings = readings.filter((row, index) => {
    if (row.text.length <= maxIdentityLabel) return true;
    identityIssues.push({field:'readings',index,reason:'text_too_long'});
    return false;
  });
  if (identityIssues.length) reportIdentityValidation?.({count:identityIssues.length,issues:identityIssues.slice(0,10)});
  const rejected = usableReadings.flatMap(row=>{
    const reason=identityReadingRejection(row,cardType);
    return reason?[{row,reason}]:[];
  });
  const identityReadings = readIdentityReadings(usableReadings, cardType);
  const identityReadingsIncomplete = identityIssues.length > 0 || rejected.length>0&&(
    !['subject','cardNumber'].every(field=>identityReadings.some(row=>row.field===field&&row.certainty==='clear')) ||
    rejected.some(({row})=>row.certainty!=='unreadable'&&['subject','cardNumber','setCode','language'].includes(row.field)&&
     !identityReadings.some(accepted=>accepted.certainty==='clear'&&accepted.field===row.field&&accepted.text===row.text.trim()))
  );
  const modelPhotoNotes = [];
  const compactPhotoObservations = [];
  const photoSideUncertain = [];
  const imageLimitations = new Set(lowResolution.length ? ['limited_resolution'] : []);
  function add(attribute, side, observations) {
    for (const row of observations) {
      compactPhotoObservations.push({ side, region: row.region, status: row.status, text: `${row.location}: ${row.evidence}` });
    }
    const text = observations.filter(row => row.status !== 'not_assessable' || /glare|blur|sleeve|holder|obscur|crop/i.test(row.evidence))
      .map(row => `${row.location}: ${row.status === 'possible' ? 'possible — ' : row.status === 'not_assessable' ? 'not assessable — ' : ''}${row.evidence}`).join('; ');
    if (text) modelPhotoNotes.push({ attribute, side, text });
  }
  const photos = new Map(payload.photos.map(photo => [photo.side, photo]));
  if (payload.photos.length !== sides.length || sides.some(side => !photos.has(side))) invalidResponse('photo_side_coverage');
  const suppliedObservations = payload.observations;
  const observations = suppliedObservations.filter((_,index)=>!excludedRows.has(index));
  for (const [index,row] of suppliedObservations.entries()) {
    if (!sides.includes(row.side)) invalidResponse('observation_side');
    if (!['apparent', 'possible', 'not_assessable'].includes(row.status)) invalidResponse('observation_status');
    if (row.region === 'surface' ? (!row.location&&!excludedRows.has(index)) : !Object.hasOwn(regions, row.region) || row.location !== undefined) {
      invalidResponse('observation_region_or_location');
    }
  }
  for (const side of sides) {
    const photo = photos.get(side);
    const limitations = photo.limitations || [];
    if (!['expected', 'mismatch', 'uncertain'].includes(photo.status) ||
        limitations.some(code => !LIMITATIONS.includes(code))) invalidResponse('photo_status_or_limitations');
    limitations.forEach(code => imageLimitations.add(code));
    const suppliedRows=suppliedObservations.filter(row=>row.side===side);
    const rows = observations.filter(row => row.side === side);
    if (photo.status !== 'expected') {
      photoSideUncertain.push(side);
      if (suppliedRows.length || readings.some(reading => reading.side === side)) invalidResponse('uncertain_side_has_evidence');
      continue;
    }
    const fixed = rows.filter(row => row.region !== 'surface');
    const surface = rows.filter(row => row.region === 'surface');
    const suppliedFixed=suppliedRows.filter(row=>row.region!=='surface');
    if (new Set(suppliedFixed.map(row=>row.region)).size!==suppliedFixed.length) invalidResponse('duplicate_region');
    if (grading<4&&fixed.length !== Object.keys(regions).length) invalidResponse('regional_coverage');
    if (suppliedRows.length-suppliedFixed.length > maxSurfaceRows) invalidResponse('surface_row_limit');
    for (const attribute of ['corners', 'edges', 'centering']) {
      add(attribute, side, fixed.filter(row => regions[row.region][0] === attribute)
        .map(row => ({ ...row, location: regions[row.region][1] })));
    }
    add('surface', side, surface.map(row => ({ ...row, location: `surface, ${row.location}` })));
  }
  const readingIndices = (field, value) => identityReadings.flatMap((row, index) =>
    row.field === field && row.certainty === 'clear' && row.text.toLowerCase() === value?.toLowerCase()
      ? [index] : []);
  const compact = readCompactPhotoObservations({compactPhotoObservations, photoSideUncertain}, sides);
  if(observationEvidenceIncomplete){
    reportObservationValidation?.({...observationDiagnostic,status:compact.length?'recovered':'rejected',retainedRows:compact.length});
    if(!compact.length)invalidResponse('observations_schema');
  }
  const gradingPhotoLimits = Object.fromEntries([...photos].map(([side,photo])=>[side,photo.limitations||[]]));
  const gradingAnalysis = {
    gradingPhotoLimits,
    compactPhotoObservations:compact, inspectedSides:sides, photoSideUncertain, imageLimitations:[...imageLimitations],
  };
  const gradingIssues=new Set();
  let coverageEvidence, inconsistencyRule;
  const preliminaryPsa = observationEvidenceIncomplete&&grading
    ? {method:collectorGradeMethod,range:null,reason:'photo_coverage'}
    : grading && (grading>=4?evaluateCollectorGrade(payload.grading,gradingAnalysis,reason=>gradingIssues.add(reason),grading===5,reportGrading?evidence=>{coverageEvidence=evidence;}:undefined,rule=>{inconsistencyRule=rule;}):grading>=2?evaluatePracticalPsa(payload.grading,gradingAnalysis,grading):evaluatePreliminaryPsa(payload.grading,gradingAnalysis));
  if(grading>=4){
    const validBounds=Array.isArray(payload.grading?.range)&&payload.grading.range.length===2&&payload.grading.range.every(value=>Number.isInteger(value)&&value>=1&&value<=10);
    const formatFailure=['grading_object_shape','scope_invalid','concern_invalid','range_invalid','unsafe_grading_text','trait_conflict'].includes(preliminaryPsa?.reason);
    reportGrading?.({method:collectorGradeMethod,proposalStatus:payload.grading===undefined?'missing':formatFailure?'malformed':validBounds?'proposed':'abstained',
      presentationIssues:[...gradingIssues].slice(0,10),
      ...(inconsistencyRule?{inconsistencyRule}:{}),
      ...(coverageEvidence?{coverageEvidence:{...coverageEvidence,resolutionSources:{
        preparedShortSideBelow512:sides.filter(side=>lowResolution.includes(side)),
        reportedByGemini:sides.filter(side=>gradingPhotoLimits[side]?.includes('limited_resolution')),
      }}}:{}),
      proposedRange:validBounds?payload.grading.range:null,serverRange:preliminaryPsa?.range||null,
      serverStatus:preliminaryPsa?.range?'accepted':'withheld',reason:preliminaryPsa?.reason||null,
      scope:preliminaryPsa?.scope||null});
  }else if(grading>=2)reportGrading?.(practicalPsaDiagnostic(payload.grading,preliminaryPsa,gradingAnalysis,grading));
  if (rejected.length)reportReadingRejections?.(rejected.map(({reason})=>reason));
  const defectIssues = new Set();
  const defects=defectViews!==null?readExperimentalDefects(payload.defects,sides,defectViews,photoSideUncertain,
    reason=>defectIssues.add(reason)):null;
  if(defects)reportDefects?.({returnedRows:Array.isArray(payload.defects)?Math.min(payload.defects.length,32768):0,
    returnedField:payload.defects===undefined?'missing':Array.isArray(payload.defects)?'array':'invalid',
    parsedRecords:defects.length,...(defectIssues.size?{validationIssues:[...defectIssues]}:{})});
  return {
    ...identity,
    identifiedSubject: subjects.length ? subjects.join(' / ') : identity.identifiedSubject,
    identifiedAutoOrRelic: identity.autographType && /sticker|on.card|autograph/i.test(identity.autographType) ? 'auto' : null,
    identityNotes,
    identityReadings,
    ...(identityReadingsIncomplete?{identityReadingsIncomplete}:{}),
    ...(centeringPilot?{centeringReferences:payload.centeringReferences}:{}),
    visualEvidenceVersion: 4,
    ...(defectViews!==null?{experimentalDefects:{version:1,
      observations:defects}}:{}),
    modelPhotoNotes,
    compactPhotoRowsReceived: suppliedObservations.length,
    ...(observationEvidenceIncomplete?{observationEvidenceIncomplete:true}:{}),
    compactPhotoObservations:compact,
    ...(preliminaryPsa?{preliminaryPsa,...(grading>=2?{gradingPhotoLimits}:{})}:{}),
    photoSideUncertain,
    imageLimitations: [...imageLimitations],
    ...(cardType === 'sports' ? { sportsIdentity: {
      version: 1,
      subjects: subjects.map(name => {
        const indices = readingIndices('subject', name);
        return { name, readingIndices: indices, certainty: indices.length ? 'clear' : 'uncertain' };
      }),
      subset: identity.subset,
      printedTitle: identity.printedTitle,
      serialNumber: identity.identifiedSerialNumber,
      serialReadingIndex: readingIndices('serialNumber', identity.identifiedSerialNumber)[0] ?? null,
      foilTreatment: identity.foilTreatment,
    } } : {}),
  };
}

// Reserve the full published model output limit for thinking separately until
// the relationship between maxOutputTokens and thinking is confirmed.
// Do not treat LOW as a numerical thinking cap.
const THINKING_RESERVE = 32768;
const API_ORIGIN = 'https://generativelanguage.googleapis.com';

export async function requestGeminiAnalysis({
  images, surfaceImages=[], surfaceQualification=[], surfacePlan, surfaceReview, cardType, diagnostics, env = process.env, makeClient = options => new GoogleGenAI(options),
  countFetch = fetch,
}) {
  if (env.VERCEL_ENV !== 'preview' || env.VERCEL !== '1' ||
      env.GEMPREDICT_GEMINI_FULL_ANALYSIS !== 'true') throw Error('GEMINI_MODEL_DISABLED');
  if (!env.VISION_BENCH_GEMINI_KEY?.trim()) throw Error('GEMINI_CREDENTIAL_MISSING');
  const { pricing: budget } = inspectGeminiPricing(env);
  if (!budget) throw Error('GEMINI_PRICING_UNVERIFIED');
  const outputReserve = THINKING_RESERVE + GEMINI_MAX_OUTPUT;
  if (outputReserve * budget.output / 1e6 >= budget.ceiling) throw Error('GEMINI_BUDGET_EXCEEDED');
  if (![1, 2].includes(images.length) || (images[0].side !== 'front' && !(images.length===1&&images[0].side==='back'&&isCollectorGradeBranch(env.VERCEL_GIT_COMMIT_REF))) ||
      (images.length === 2 && images[1].side !== 'back')) throw Error('ANALYSIS_PROVIDER_REQUEST_REJECTED');
  const sides = images.map(image => image.side);
  const lowResolution = [];
  const parts = [];
  const provenance=[];
  const receivedAlternates=[];
  function addProvenance(side,role,buffer,extra={}){
    if(diagnostics)provenance.push({partIndex:parts.length-1,side,role,
      bytes:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),...extra});
  }
  const useCrops=Boolean(diagnostics&&images.length===2&&
    env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch&&env.GEMPREDICT_GEMINI_SUPPLEMENTAL_CROPS==='true');
  const centeringPilot=Boolean(diagnostics&&env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch&&
    env.GEMPREDICT_HC1_CENTERING_PILOT==='true');
  const crops=[];
  const surfaceSelection=[];
  const defectPilot=useCrops&&cq5SurfaceEnabled(env)&&env.GEMPREDICT_GR2_DEFECT_PILOT==='true';
  const defectViews=defectPilot?[]:null;
  for (const { side, buffer, mimeType } of images) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) throw Error('ANALYSIS_PROVIDER_REQUEST_REJECTED');
    const { width, height } = await sharp(buffer).metadata();
    if (Math.min(width, height) < 512) lowResolution.push(side);
    parts.push({ text: useCrops ? `Expected ${side} photo (original full frame, primary evidence):` : `Expected ${side} photo:` },
      createPartFromBase64(buffer.toString('base64'), mimeType, 'MEDIA_RESOLUTION_HIGH'));
    addProvenance(side,'primary',buffer,{width,height});
  }
  const alternates=new Map(surfaceImages.map(image=>[image.side,image]));
  if(surfaceImages.length&&(!useCrops||!cq5SurfaceEnabled(env)||alternates.size!==surfaceImages.length||
    [...alternates.keys()].some(side=>!sides.includes(side))))
    throw Error('ANALYSIS_PROVIDER_REQUEST_REJECTED');
  if(useCrops){
    const {prepareGeminiSupplementalCrop}=await import('./geminiSupplementalCrop.mjs');
    for(const image of images){
      const surfaceImage=alternates.get(image.side);
      const compare=!!surfaceImage;
      let primaryReason=null;
      const crop=await prepareGeminiSupplementalCrop(image,true,reason=>{primaryReason=reason;});
      if(compare){
        const selection=surfaceQualification.find(result=>result.side===image.side);
        const included=selection?.included===true;
        const exclusionReason=included?null:selection?.reason??'surface_preflight_required';
        receivedAlternates.push({side:image.side,sha256:createHash('sha256').update(surfaceImage.buffer).digest('hex'),
          bytes:surfaceImage.buffer.length,included,exclusionReason});
        surfaceSelection.push({side:image.side,alternateIncluded:included,...(exclusionReason?{exclusionReason}:{})});
        diagnostics.cq5Comparison?.({side:image.side,primary:crop?.quality??null,alternate:selection?.metrics??null,alternateIncluded:included});
        if(included){
          if(defectViews)defectViews.push(image.side);
          parts.push({text:`Supplemental alternate-angle ${image.side} surface photo, linked to the primary ${image.side} image by matching visible features. It may show only part of the card. Compare only shared visible areas and ignore the alternate if it appears to show a different card or side. Moving highlights may be reflections. Report supported scratches, indentations, print lines or wear with uncertainty. Do not use this photo to replace primary grading coverage or prove card identity.`},
            createPartFromBase64(surfaceImage.buffer.toString('base64'),surfaceImage.mimeType,'MEDIA_RESOLUTION_HIGH'));
          addProvenance(image.side,'alternate_surface_photo',surfaceImage.buffer,{verification:'local_feature_alignment'});
          continue;
        }
      }
      if(!crop){
        if(primaryReason)provenance.push({side:image.side,role:'primary_crop',exclusionReason:primaryReason});
        continue;
      }
      crops.push({side:crop.side,bounds:crop.bounds,orientation:crop.orientation,quality:crop.quality});
      parts.push({text:`Supplemental ${crop.side} crop of the original ${crop.side} photo, not an additional photo. Use the original for overall coverage and compare this crop for visible detail. It cannot establish evidence outside its boundaries.`},
        createPartFromBase64(crop.buffer.toString('base64'),'image/png','MEDIA_RESOLUTION_HIGH'));
      addProvenance(image.side,'primary_crop',crop.buffer,{bounds:crop.bounds,orientation:crop.orientation});
    }
    diagnostics.geminiInputCrops?.(crops);
  }
  diagnostics?.geminiImageProvenance?.({images:provenance,alternateSubmissions:sides.map(side=>{
    const intent=surfaceReview?.[side]??'not_reported';
    const received=receivedAlternates.find(row=>row.side===side);
    return {side,intent,...(received||{included:false,exclusionReason:intent==='selected'?'selected_but_not_received':'not_submitted'})};
  })});
  diagnostics?.gr2Evidence?.({enabled:defectPilot});
  if(surfacePlan){
    const actual=provenance.filter(item=>Number.isInteger(item.partIndex))
      .map(({side,role})=>side+':'+(role==='alternate_surface_photo'?'alternate':role));
    const expected=surfacePlan.map(({side,role})=>side+':'+role);
    if(actual.join(',')!==expected.join(','))
      throw Error('ANALYSIS_PROVIDER_REQUEST_REJECTED');
  }
  const grading = isMarketValuationBranch(env.VERCEL_GIT_COMMIT_REF) ? 5 : isCollectorGradeBranch(env.VERCEL_GIT_COMMIT_REF) ? 4 : env.VERCEL_GIT_COMMIT_REF === tentativePsaBranch ? 3 : env.VERCEL_GIT_COMMIT_REF === practicalPsaBranch ? 2 : env.VERCEL_GIT_COMMIT_REF === preliminaryPsaBranch;
  const surfaceGuidance = env.VERCEL_GIT_COMMIT_REF === geminiCapturePilotBranch ? '\n'+pilotSurfacePrompt : '';
  const defectGuidance=defectPilot?`
Optional: at most 20 defect rows of at most 190 characters each. Use id|side|location|type|extent|visibility|severity|confidence|treatment|view. Use one row per supporting view, with shared numeric id only for the same physical mark. Side is front or back. Location is top_left, top, top_right, left, center, right, bottom_left, bottom, or bottom_right. Types are none, scratch, smudge, fingerprint, staining, dent, print_line, whitening, edge_wear, corner_damage. Extent is point, localized, extended or unknown. Visibility is visible, possible or unassessable. Severity is 0 for visibly clear areas (type none), 1 slight, 2 moderate, 3 substantial, 4 severe, or unknown if unsupported. A possible or unassessable mark has unknown severity. Confidence is low, medium, high or unknown (use unknown for unassessable). Treatment is residue_suspected, damage_suspected, uncertain or not_applicable. Do not claim removability or permanence from a photograph. Use primary or alternate as view, and only cite alternate when that side has an alternate-angle photo. A crop of the original still counts as primary. Only smudge, fingerprint or staining may use residue_suspected. Use an id from 1 through 99. Omit unsupported rows. Do not use this experimental scale to change the PSA proposal.`:'';
  const centeringGuidance=centeringPilot?'\nOptional centeringReferences: at most one row per expected primary side, with side and reference. Use continuous_printed_border only for clearly visible comparable bands framing the same printed design on all four edges. Use full_art for borderless artwork, asymmetric_design for intentionally unequal or unrelated design edges, and uncertain if obscured or ambiguous. Never use a holder, foil highlight, text box or decorative line as a border. Do not supply ratios or coordinates.': '';
  const contents = [{ role: 'user', parts: [...parts, { text: grading?prompt.replace('No grading,','No grading outside the grading field,')+'\n'+(grading>=4?collectorGradingPrompt+(grading===5?' Glare, shadows and perspective are photo limitations, not physical damage. An upper bound of 10 is conditional on available clear evidence and in-hand inspection. Separate visible grade-limiting defects from areas to inspect.':''):grading===3?tentativeGradingPrompt:grading===2?practicalGradingPrompt:gradingPrompt)+surfaceGuidance+defectGuidance+centeringGuidance:prompt }] }];
  const generationConfig = {
    candidateCount: 1, maxOutputTokens: GEMINI_MAX_OUTPUT,
    responseMimeType: 'application/json', responseJsonSchema: providerSchema(schemaFor(sides,grading,defectPilot,centeringPilot)),
    thinkingConfig: { thinkingLevel: 'LOW', includeThoughts: false },
  };
  const deadline = AbortSignal.timeout(GEMINI_TIMEOUT_MS);
  let inputTokens;
  const countStarted=Date.now();
  try {
    const counted = await countFetch(`${API_ORIGIN}/v1beta/models/${GEMINI_MODEL}:countTokens`, {
      method: 'POST', redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.VISION_BENCH_GEMINI_KEY },
      signal: AbortSignal.any([deadline, AbortSignal.timeout(8000)]),
      body: JSON.stringify({ generateContentRequest: { model: `models/${GEMINI_MODEL}`, contents, generationConfig } }),
    });
    if (!counted.ok) {
      if ([401, 403].includes(counted.status)) throw Error('GEMINI_COUNT_AUTH_FAILED');
      throw Error('GEMINI_INPUT_COUNT_FAILED');
    }
    inputTokens = (await counted.json()).totalTokens;
    if (!Number.isSafeInteger(inputTokens) || inputTokens < 1 || inputTokens > 1048576) throw Error('GEMINI_INPUT_COUNT_FAILED');
  } catch (cause) {
    throw Error(cause?.message === 'GEMINI_COUNT_AUTH_FAILED' ? 'GEMINI_COUNT_AUTH_FAILED' : 'GEMINI_INPUT_COUNT_FAILED');
  }
  diagnostics?.geminiAdmission?.({inputTokens,countLatencyMs:Date.now()-countStarted});
  const maximum = (inputTokens * budget.input + outputReserve * budget.output) / 1e6;
  if (!Number.isFinite(maximum) || maximum > budget.ceiling) throw Error('GEMINI_BUDGET_EXCEEDED');
  const client = makeClient({
    apiKey: env.VISION_BENCH_GEMINI_KEY, vertexai: false,
    httpOptions: {
      apiVersion: 'v1beta', baseUrl: API_ORIGIN,
      timeout: GEMINI_TIMEOUT_MS, retryOptions: { attempts: 1 },
      fetch: (url, init) => fetch(url, { ...init, redirect: 'error' }),
    },
  });
  const started = Date.now();
  diagnostics?.geminiAttempt(cardType);
  let response;
  try {
    response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: { ...generationConfig, abortSignal: deadline },
    });
  } catch (cause) {
    // Never propagate the SDK error body, URL, or headers.
    const error = Error(cause?.name === 'TimeoutError' || cause?.name === 'AbortError'
      ? 'ANALYSIS_PROVIDER_TIMEOUT' : 'GEMINI_REQUEST_FAILED');
    if (cause instanceof ApiError && Number.isInteger(cause.status)) error.status = cause.status;
    diagnostics?.providerRequestFailed(error, cause instanceof ApiError ? safeGeminiRejection(cause) : null);
    throw error;
  } finally {
    diagnostics?.providerLatency(Date.now() - started);
  }
  diagnostics?.geminiUsage(response.usageMetadata, budget);
  try {
    const parsed = parseGeminiAnalysis(response, sides, cardType, lowResolution, grading,
      reasons=>diagnostics?.geminiReadingRejections?.(reasons),
      diagnostics ? summary=>diagnostics.geminiGrading?.(summary) : undefined,defectViews,summary=>diagnostics?.gr2Evidence?.(summary),
      summary=>diagnostics?.geminiObservationValidation?.(summary),
      summary=>diagnostics?.geminiIdentityValidation?.(summary),centeringPilot);
    const {centeringReferences,...report}=parsed;
    if(centeringPilot){
      try{
        const {readCenteringReferences,measureHybridCentering}=await import('./hybridCentering.mjs');
        const references=readCenteringReferences(centeringReferences,sides);
        report.hybridCentering=await Promise.all(images.map(async ({side,buffer})=>({side,
          preparedSha256:createHash('sha256').update(buffer).digest('hex'),
          ...(parsed.photoSideUncertain.includes(side)?{status:'photo_side_unverified'}:
            await measureHybridCentering(buffer,references.get(side)))})));
      }catch{
        report.hybridCentering=sides.map(side=>({side,status:'measurement_unavailable'}));
      }
    }
    return { ...report, ...(surfaceSelection.length?{surfaceSelection}:{}), ...(typeof response.modelVersion === 'string' &&
      /^[a-z0-9._-]{1,80}$/i.test(response.modelVersion) ? { modelVersion: response.modelVersion } : {}) };
  } catch (error) {
    const rule = safeGeminiValidationRule(error?.geminiValidationRule);
    if (rule) diagnostics?.geminiValidation?.(rule);
    throw error;
  }
}
