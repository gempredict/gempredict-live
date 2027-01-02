import React, {useRef,useState} from 'react';
import {Platform,TextInput,View} from 'react-native';
import {createPreviewBilling} from './previewBilling.mjs';
import {defaultPlans,publicPlans} from '../commercial-sandbox/policy.mjs';
import {Action,Copy,Page,Panel,Title,useTheme} from './design';

const format = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const failureCopy = {
  invalid_access_code:'The sandbox code was rejected.',
  session_required:'The sandbox session ended. Sign in again to continue.',
  allowance_exhausted:'This account has used its included scans for the current period.',
  account_spend_limit:'The account’s simulated spend ceiling has been reached.',
  sandbox_spend_limit:'The simulator’s shared spend ceiling has been reached.',
  per_scan_limit:'This test scan exceeds the simulator’s per-scan ceiling.',
  deletion_not_confirmed:'Enter the sandbox access code again and type DELETE.',
};

function Field({label,value,onChange,secret=false}) {
  const theme = useTheme();
  return <View style={{gap:5}}>
    <Copy>{label}</Copy>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} secureTextEntry={secret}
      autoCapitalize="none" autoCorrect={false} maxLength={96} style={{minHeight:48,paddingHorizontal:12,
        color:theme.ink,backgroundColor:theme.surface,borderColor:theme.border,borderRadius:10,borderWidth:1,fontSize:16}}/>
  </View>;
}

const hostedRehearsal = Platform.OS==='web' && process.env.EXPO_PUBLIC_APP51_WEB_PREVIEW==='true';
const previewBilling = hostedRehearsal ? createPreviewBilling() : null;

const canConnect = () => Platform.OS==='web' && typeof window!=='undefined' &&
  window.location.origin==='http://127.0.0.1:3284';

async function request(action,{method='POST',data={},token}={}) {
  if (previewBilling) return previewBilling(action,{data,token});
  const headers = method==='GET' ? {} : {'Content-Type':'application/json'};
  if (token) headers.Authorization='Bearer '+token;
  const result = await fetch('/_commercial/'+action,{method,headers,body:method==='GET'?undefined:JSON.stringify(data),
    credentials:'omit',cache:'no-store',redirect:'error'});
  if (!(result.headers.get('content-type') || '').includes('application/json')) throw Error('sandbox_unavailable');
  const body = await result.json();
  if (!result.ok) throw Error(body.error || 'sandbox_unavailable');
  return body;
}

export default function Membership() {
  const theme = useTheme();
  const [plans,setPlans] = useState(() => publicPlans(defaultPlans));
  const [session,setSession] = useState(null);
  const [code,setCode] = useState('');
  const [deleteOpen,setDeleteOpen] = useState(false);
  const [confirmation,setConfirmation] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const actionActive = useRef(false);
  const scanKey = useRef(null);
  const planKey = useRef(null);
  const account = session?.account;

  function clearSession() {
    scanKey.current = null;
    planKey.current = null;
    setSession(null);
    setCode('');
    setDeleteOpen(false);
    setConfirmation('');
    setPlans(publicPlans(defaultPlans));
  }

  async function run(action) {
    if (actionActive.current) return;
    actionActive.current = true;
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) {
      if (error.message==='session_required') clearSession();
      setMessage(failureCopy[error.message] || 'The sandbox could not confirm this action. Try again in the simulator.');
    } finally {
      actionActive.current = false;
      setBusy(false);
    }
  }

  function signIn() {
    run(async () => {
      const entered=code;
      setCode('');
      // Fetch authoritative catalog before exposing simulation actions.
      const catalog=await request('plans',{method:'GET'});
      const current=await request('session',{data:{code:entered}});
      setPlans(catalog.plans);
      setSession(current);
      setMessage(hostedRehearsal?'Simulated account opened.':'Sandbox account connected.');
    });
  }

  function accountAction(action,data,onResult) {
    run(async () => {
      const result=await request(action,{data,token:session.token});
      onResult(result);
    });
  }

  function select(tier) {
    if (!planKey.current || planKey.current.tier!==tier) planKey.current={tier,id:globalThis.crypto.randomUUID()};
    accountAction('plan',planKey.current,current => {
      planKey.current=null;
      setSession({...session,account:current});
      setMessage('Simulated membership updated.');
    });
  }

  function scan() {
    scanKey.current ??= globalThis.crypto.randomUUID();
    accountAction('scan',{id:scanKey.current},result => {
      scanKey.current=null;
      setSession({...session,account:result.account});
      setMessage(result.replayed?'Existing scan status restored. No additional scan was used.':'Simulation complete. No provider was called.');
    });
  }

  function deleteAccount() {
    run(async () => {
      const entered=code;
      setCode('');
      await request('account',{method:'DELETE',token:session.token,data:{code:entered,confirmation}});
      clearSession();
      setMessage('Sandbox account and sessions deleted.');
    });
  }

  return <Page>
    <Panel banner>
      <Copy color={theme.gold}>GemPredict</Copy>
      <Title color={theme.bannerText}>Membership</Title>
      <Copy color={theme.bannerText}>Choose a monthly scan allowance. Reopen saved reports without using a scan.</Copy>
    </Panel>
    <Copy>Sandbox prices and allowances are illustrative. No purchase or provider request occurs here.</Copy>
    {account && <Panel>
      <Copy>{plans.find(plan=>plan.id===account.tier)?.name} · {account.period} UTC</Copy>
      <Title>{account.remaining} {account.remaining===1 ? 'scan' : 'scans'} left</Title>
      <Copy>{account.used} used this month · {format.format(account.estimatedMicros/1000000)} simulated analysis cost</Copy>
      <Action onPress={scan} disabled={busy || deleteOpen}>Simulate a scan</Action>
    </Panel>}
    {plans.map(plan=><Panel key={plan.id}>
      <Title>{plan.name}</Title>
      <Copy>{format.format(plan.priceCents/100)} per month · {plan.scans} scans included</Copy>
      {account && <Action secondary={account.tier!==plan.id} selected={account.tier===plan.id}
        disabled={busy || deleteOpen || account.tier===plan.id} onPress={()=>select(plan.id)}>
        {account.tier===plan.id?'Current sandbox plan':'Simulate '+plan.name}
      </Action>}
    </Panel>)}
    {hostedRehearsal && !account && <Action disabled={busy} onPress={signIn}>Start billing rehearsal</Action>}
    {!hostedRehearsal && canConnect() && !account && <Panel>
      <Copy>Use the access code from your local simulator setup.</Copy>
      <Field label="Sandbox access code" value={code} onChange={setCode} secret/>
      <Action disabled={busy || !code} onPress={signIn}>Enter billing sandbox</Action>
    </Panel>}
    {account && <Panel>
      <Title>Account</Title>
      <Action secondary disabled={busy || deleteOpen} onPress={()=>accountAction('restore',{},current=>{
        setSession({...session,account:current});setMessage('Membership restored from simulator records.');
      })}>Restore subscription</Action>
      <Action secondary disabled={busy || deleteOpen} onPress={()=>accountAction('sign-out',{},()=>{
        clearSession();setMessage('Signed out of the billing sandbox.');
      })}>Sign out</Action>
      {!deleteOpen ? <Action secondary disabled={busy} onPress={()=>setDeleteOpen(true)}>Delete sandbox account</Action> : <>
        <Copy>This clears the rehearsal account and its simulated history.</Copy>
        {!hostedRehearsal && <Field label="Confirm sandbox access code" value={code} onChange={setCode} secret/>}
        <Field label="Type DELETE to confirm" value={confirmation} onChange={setConfirmation}/>
        <Action disabled={busy || (!hostedRehearsal && !code) || confirmation!=='DELETE'} onPress={deleteAccount}>Permanently delete sandbox account</Action>
        <Action secondary disabled={busy} onPress={()=>{setDeleteOpen(false);setCode('');setConfirmation('');}}>Cancel deletion</Action>
      </>}
    </Panel>}
    {!!message && <View accessibilityLiveRegion="polite"><Copy>{message}</Copy></View>}
  </Page>;
}
