import {geminiCapturePilotBranch} from './geminiCapturePilot.mjs';
import {catalogVariantKey} from './catalogNormalization.mjs';
import { catalogPreviewBranches } from './catalogPreviewConfiguration.mjs';
import { cardApiPilotPage, loadSavedForSales, catalogFoundationBranch, comparablesBranch, salesLookbackBranch, gradingEconomicsBranch, priceConfirmationRepairBranch, crosswalkBranch } from './cardApiSalesPilot.mjs';
import { deduplicateBrowseListings, safeEbayListingUrl } from './ebayListingProvenance.mjs';
import { fetchBrowsePage } from './marketIdentityEvidence.mjs';
import { diagnosticSession } from './scanDiagnosticsAuth.mjs';
import { compareScanSale, prepareScanSalesQuery } from './scanToSalesIdentity.mjs';
import { unofficialReasons } from './cardAuthenticity.mjs';
import { SALES_COHORTS } from './completedSales.mjs';

const limit = 20;

export function planActiveMarketSearch(prepared,cohort) {
  const identity=prepared.identity;
  const parallel=identity.category==='pokemon'&&catalogVariantKey(identity.parallel)==='special art'
    ?'Special Illustration Rare':identity.parallel;
  const grade=cohort==='Raw'?'Raw':cohort;
  const exact=[identity.subjects.join(' '),identity.year,identity.number,identity.set,parallel,grade]
    .filter(Boolean).join(' ').replace(/[^\p{L}\p{N}# '&+.,:/_-]/gu,' ').replace(/\s+/g,' ').trim();
  const fallback=prepared.q+' '+grade;
  const primary=exact.length<=100?exact:fallback.length<=100?fallback:null;
  const category = identity.category==='pokemon'?'183454':'261328';
  const filters = {category_ids:category,filter:`conditionIds:{${cohort==='Raw'?'4000':'2750'}}`};
  if (identity.category==='pokemon') filters.aspect_filter=`categoryId:${category},Game:{Pokémon TCG}`;
  // Sparse seller item specifics should not disqualify results from broader discovery.
  return {primary,filters,fallback:fallback.length<=100?fallback:null};
}

export function createActiveMarketHandler({env=process.env,fetchImpl=fetch,clock=Date.now,loadSaved=loadSavedForSales}={}) {
  let inFlight=false;
  return async (req,res) => {
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('Vary','Cookie, Origin, Authorization');
    res.setHeader('X-Content-Type-Options','nosniff');
    const now=clock();
    if (!cardApiPilotPage(req,env,now)?.unified) return res.status(404).json({error:'pilot_unavailable'});
    if (req.method!=='POST') return res.status(405).json({error:'method_not_allowed'});
    if (!diagnosticSession(req,env,now)) return res.status(403).json({error:'owner_authorization_required'});
    const body=req.body;
    if (!body || typeof body!=='object' || Array.isArray(body) ||
        Object.keys(body).some(key=>!['reportId','reviewedIdentity','confirmed','cohort'].includes(key)) ||
        typeof body.reportId!=='string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.reportId) ||
        !SALES_COHORTS.includes(body.cohort)) return res.status(400).json({error:'invalid_query'});
    if (inFlight) return res.status(429).json({error:'ebay_busy'});
    inFlight=true;
    let signal;
    try {
      const selected=await loadSaved(req,body.reportId,env);
      if (!selected.report) return res.status(selected.status).json({error:selected.error});
      const prepared=prepareScanSalesQuery(selected.report.payload,body.reviewedIdentity,body.confirmed);
      if (prepared.error) return res.status(400).json({error:prepared.error});
      const clientId=env.EBAY_PROD_CLIENT_ID, clientSecret=env.EBAY_PROD_CLIENT_SECRET;
      if (!clientId || !clientSecret) return res.status(503).json({error:'ebay_not_configured'});
      signal=AbortSignal.timeout(6000);
      const precision=env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch;
      const plan=precision?planActiveMarketSearch(prepared,body.cohort):{primary:prepared.q,fallback:null};
      if(!plan.primary)return res.status(400).json({error:'identity_query_too_long'});
      const fetchPage=async(query,pageLimit,searchFilters)=>{
        const browse=await fetchBrowsePage(query,{clientId,clientSecret,fetchImpl,signal,limit:pageLimit,maxBytes:262144,searchFilters});
        if(browse.error)return {error:browse.status===429?'ebay_quota':'ebay_unavailable'};
        const rows=browse.data?.itemSummaries??(browse.data?.total===0?[]:null);
        if(!Array.isArray(rows)||rows.length>pageLimit||rows.some(item=>!item||typeof item.title!=='string'||
            item.title.length>300||item.title.includes(clientSecret)||item.title.includes(clientId)))
          return {error:'ebay_invalid_response'};
        return {rows};
      };
      const strongMatch=item=>{
        const match=compareScanSale(prepared.identity,{title:item.title,condition:item.condition},body.cohort,{strictTitle:true});
        return (match.strongTitle||match.status==='exact_listing_evidence')&&!unofficialReasons(item).length;
      };
      const first=await fetchPage(plan.primary,plan.fallback?12:limit,plan.filters);
      if(first.error)return res.status(first.error==='ebay_quota'?429:502).json({error:first.error});
      const raw=[...first.rows];
      const searches=[{query:plan.primary,retrieved:raw.length}];
      if(plan.fallback&&!raw.some(strongMatch)&&!signal.aborted&&diagnosticSession(req,env,clock())){
        const fallback=await fetchPage(plan.fallback,limit-raw.length).catch(()=>({error:signal.aborted?'ebay_timeout':'ebay_unavailable'}));
        searches.push({query:plan.fallback,retrieved:fallback.rows?.length??0,...(fallback.error?{error:fallback.error}:{})});
        if(fallback.rows)raw.push(...fallback.rows);
      }
      const {items,duplicateCount,conflictingDuplicateCount}=deduplicateBrowseListings(raw);
      const rows=items.map(item=>{
        const condition=typeof item.condition==='string'?item.condition:'';
        const identityMatch=compareScanSale(prepared.identity,{title:item.title,condition},body.cohort,{strictTitle:true});
        const exclusions=unofficialReasons(item).map(result=>result.reason);
        if (exclusions.length) {
          identityMatch.status='mismatch';
          identityMatch.mismatches.push('unofficial_printing');
        }
        const amount=item.price?.value;
        const currency=item.price?.currency;
        const ask=Array.isArray(item.buyingOptions) && item.buyingOptions.includes('FIXED_PRICE') && typeof amount==='string' &&
          /^\d{1,10}(?:\.\d{1,4})?$/.test(amount) && Number(amount)>0 &&
          typeof currency==='string' && /^[A-Z]{3}$/.test(currency) ? {amount,currency} : null;
        return {title:item.title,ask,link:safeEbayListingUrl(item),identityMatch,exclusions};
      });
      return res.status(200).json({rows,...(precision?{searches,retrievedCount:raw.length}:{}),duplicateCount,conflictingDuplicateCount,cohort:body.cohort,
        ...([catalogFoundationBranch,comparablesBranch,salesLookbackBranch,gradingEconomicsBranch,priceConfirmationRepairBranch,crosswalkBranch,...catalogPreviewBranches].includes(env.VERCEL_GIT_COMMIT_REF)?{identityEvidence:prepared.identityEvidence}:{})});
    } catch {
      return res.status(signal?.aborted?504:502).json({error:signal?.aborted?'ebay_timeout':signal?'ebay_unavailable':'library_unavailable'});
    } finally { inFlight=false; }
  };
}
