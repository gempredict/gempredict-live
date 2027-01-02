import {defaultPolicy,publicPlans,tierIds} from '../commercial-sandbox/policy.mjs';

// Hosted design rehearsal. In-memory only. No account, receipt, credential,
// real pricing authority, storage or HTTP transport.
export function createPreviewBilling() {
  let account=null;
  const scanned=new Set(),plans=publicPlans(defaultPolicy.plans);
  const status=() => ({...account,remaining:Math.max(0,defaultPolicy.plans[account.tier].scans-account.used)});
  return (action,{data={},token}={})=>{
    if(action==='plans') return {plans,mode:'simulation'};
    if(action==='session'){
      account ??= {tier:'free',used:0,estimatedMicros:0,period:new Date().toISOString().slice(0,7),mode:'simulation'};
      return {token:'fixture',account:status()};
    }
    if(token!=='fixture'||!account) throw Error('session_required');
    switch(action){
      case 'plan':
        if (!tierIds.includes(data.tier)) throw Error('invalid_checkout');
        account.tier=data.tier;
        return status();
      case 'restore': return status();
      case 'scan': {
        const replayed=scanned.has(data.id);
        if(!replayed){
          const plan=defaultPolicy.plans[account.tier];
          if(account.used>=plan.scans) throw Error('allowance_exhausted');
          if(account.estimatedMicros+75000>plan.capMicros) throw Error('account_spend_limit');
          scanned.add(data.id);
          account.used++;
          account.estimatedMicros+=61917;
        }
        return {status:'completed',replayed,account:status()};
      }
      case 'sign-out': return {signedOut:true};
      case 'account':
        if(data.confirmation!=='DELETE') throw Error('deletion_not_confirmed');
        account=null;
        scanned.clear();
        return {deleted:true};
      default: throw Error('sandbox_unavailable');
    }
  };
}
