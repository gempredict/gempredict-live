import {safeEbayListingUrl,deduplicateBrowseListings} from './ebayListingProvenance.mjs';
import {matchListing} from './ebayIdentityMatch.mjs';
import {scoreListing} from './pokemonListingMatch.mjs';
import {expandVariantAliases,matchesVariantValuation} from './variantVerification.mjs';
const imageUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.endsWith('.ebayimg.com')?u.href:null;}catch{return null;}};
const rejectionCategories={
 'Listing language not verified':'Language missing',
 'Conflicting card language':'Language conflicts',
 'Card number mismatch or missing':'Collector number missing or different',
 'wrong_or_missing_card_number':'Collector number missing or different',
 'conflicting_card_number':'Collector number missing or different',
 'Parallel mismatch or missing':'Printing or finish missing or different',
 'Holo finish mismatch':'Printing or finish missing or different',
 'Unexpected holo finish':'Printing or finish missing or different',
 'Conflicting parallel':'Printing or finish missing or different',
 'parallel_not_matched':'Printing or finish missing or different',
 'conflicting_parallel':'Printing or finish missing or different',
 'Product/set mismatch or unconfirmed':'Set or product missing or different',
 'Conflicting product/set evidence':'Set or product missing or different',
 'Conflicting product':'Set or product missing or different',
 'wrong_product':'Set or product missing or different',
 'conflicting_product':'Set or product missing or different',
 'Subject mismatch':'Subject or year differs',
 'Year mismatch':'Subject or year differs',
 'wrong_player':'Subject or year differs',
 'wrong_year':'Subject or year differs',
 'graded_not_raw':'Graded listing in a raw search',
};

export function reportListings(report={}){
 const m=report.marketData;if(m?.success!==true)return {qualified:[],candidates:[],rejectedCount:0,reason:'discovery_unavailable'};
 const c=report.canonicalCard||{},i=report.identityV2||{},identity={player:c.subject||i.subject,year:c.year||i.year,set:c.brandSet||i.set,cardNumber:c.cardNumber||i.collectorNumber,parallel:c.parallel||i.parallel,language:c.language||i.language,autoOrRelic:c.autoOrRelic||i.autograph,printRun:c.printRun,subset:i.category==='sports'?report.imageAnalysis?.sportsIdentity?.subset:null};
 const all=[m.items,m.rawComparableItems,m.rejectedItems].flatMap(v=>Array.isArray(v)?v:[]).filter(v=>v&&typeof v==='object'&&!Array.isArray(v)).slice(0,200);
 const dedup=deduplicateBrowseListings(all),qualified=[],candidates=[];let rejectedCount=dedup.conflictingDuplicateCount;
 const rejectionSummary=new Map();
 function reject(labels){
  rejectedCount++;
  for(const label of new Set(labels.length?labels:['Other qualification checks']))
   rejectionSummary.set(label,(rejectionSummary.get(label)||0)+1);
 }
 if(dedup.conflictingDuplicateCount)rejectionSummary.set('Conflicting duplicate listings',dedup.conflictingDuplicateCount);
 for(const item of dedup.items){
  const url=safeEbayListingUrl(item);if(!url||typeof item.title!=='string'||item.title.length>500){reject(['Listing link or title could not be verified']);continue;}
  if(item.accepted===false||item.rejectionReasons?.length){
   reject(Array.isArray(item.rejectionReasons)?item.rejectionReasons.slice(0,20).map(reason=>typeof reason==='string'&&Object.hasOwn(rejectionCategories,reason)?rejectionCategories[reason]:'Other qualification checks'):[]);
   continue;
  }
  if(!identity.player||!identity.year||!identity.set||!identity.cardNumber||!identity.parallel){reject(['Card identity or printing is incomplete']);continue;}
  const title=expandVariantAliases(item.title);
  const local=i.category==='pokemon'?scoreListing(title,'',identity,item).comparable:i.category==='sports'?matchListing(item.title,identity,item.condition).accepted:false;
  if(!local||!matchesVariantValuation({...item,title}, {subject:identity.player,year:identity.year,brandSet:identity.set,cardNumber:identity.cardNumber,parallel:identity.parallel,language:identity.language,autoOrRelic:identity.autoOrRelic,printRun:identity.printRun,...(c.variant?{variant:c.variant}:{})})){reject(['Card identity or printing could not be confirmed']);continue;}
  const price=item.price;const amount=price&&/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(String(price.value))&&Number(price.value)>0?Number(price.value):null;
  const currency=typeof price?.currency==='string'&&/^[A-Z]{3}$/.test(price.currency)?price.currency:null;
  const row={title:item.title,url,image:imageUrl(item.image),amount:currency?amount:null,currency,condition:typeof item.condition==='string'?item.condition.slice(0,120):null,status:'unverified_candidate'};
  // Current protected reports never establish physical printing. No score or
  // accepted flag can upgrade a row to an exact-printing match.
  const exact=false; // No reviewed physical-printing verifier exists on this branch.
  if(exact){row.status='exact_printing_match';qualified.push(row);}else candidates.push(row);
 }
 return {qualified,candidates,rejectedCount,...(rejectionSummary.size?{rejectionSummary:[...rejectionSummary].map(([label,count])=>({label,count}))}:{}),reason:candidates.length?'printing_unverified':'no_safely_classifiable_candidates'};
}
