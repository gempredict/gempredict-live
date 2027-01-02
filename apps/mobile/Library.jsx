import 'react-native-url-polyfill/auto';
import React, {createContext, useContext, useEffect, useRef, useState} from 'react';
import { AppState, Platform, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {createClient, processLock} from '@supabase/supabase-js';
import {Action, Copy, Page, Panel, Title, useTheme} from './design';
import {libraryConfiguration, libraryStorageKey, readLibraryPage, readLibraryReport, secureSessionStorage, verifiedLibraryOwner} from './library.mjs';

const LibraryContext = createContext(null);
const deviceStorage = secureSessionStorage(SecureStore, {keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
const config = libraryConfiguration(Platform.OS, process.env.EXPO_PUBLIC_GEMPREDICT_LIBRARY_PREVIEW_KEY);

async function limitedFetch(url, init) {
  const controller = new AbortController();
  const parent = init?.signal;
  const abort = () => controller.abort();
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, {once:true});
  const timeout = setTimeout(abort, 8000);
  try { return await fetch(url,{...init,signal:controller.signal,redirect:'error'}); }
  finally {
    clearTimeout(timeout);
    parent?.removeEventListener('abort',abort);
  }
}

function makeClient() {
  return createClient(config.origin, config.publishableKey, {
    auth: {storage:deviceStorage, storageKey:libraryStorageKey, lock:processLock,
      persistSession:true, autoRefreshToken:false, detectSessionInUrl:false},
    global:{fetch:limitedFetch},
  });
}

export function LibraryProvider({children}) {
  const [client, setClient] = useState(() => config ? makeClient() : null);
  const [sessionOwner, setSessionOwner] = useState(null);
  const owner = sessionOwner?.id ?? null;
  const [status, setStatus] = useState('checking');
  const sequence = useRef(0);
  const signingOut = useRef(false);

  async function verify() {
    if(signingOut.current) return;
    const id = ++sequence.current;
    setSessionOwner(null);
    setStatus('checking');
    try {
      const {data, error} = await client.auth.getSession();
      if (error) throw error;
      const checked = data.session ? await verifiedLibraryOwner(client) : null;
      if (id !== sequence.current || AppState.currentState === 'background') return;
      const expiresAt = data.session?.expires_at;
      const valid = checked && Number.isFinite(expiresAt) && expiresAt * 1000 > Date.now();
      setSessionOwner(valid ? {id:checked,expiresAt} : null);
      setStatus(valid ? 'ready' : data.session ? 'unverified' : 'signedOut');
    } catch {
      if (id === sequence.current) setStatus('unverified');
    }
  }

  useEffect(() => {
    if (!client) return;
    verify();
    if (AppState.currentState === 'active') client.auth.startAutoRefresh();
    const {data} = client.auth.onAuthStateChange((event,session) => {
      if (event==='TOKEN_REFRESHED' && Number.isFinite(session?.expires_at)) {
        setSessionOwner(current => current?.id===session?.user?.id ? {...current,expiresAt:session.expires_at} : current);
      }
      if (event === 'SIGNED_OUT' && !signingOut.current && AppState.currentState === 'active') {
        ++sequence.current;
        setSessionOwner(null);
        setStatus('signedOut');
      }
    });
    const visibility = AppState.addEventListener('change', state => {
      if (state === 'active' && !signingOut.current) {
        client.auth.startAutoRefresh();
        verify();
      } else if (state === 'background') {
        client.auth.stopAutoRefresh();
        ++sequence.current;
        setSessionOwner(null);
        setStatus('checking');
      }
    });
    return () => {
      ++sequence.current;
      data.subscription.unsubscribe();
      visibility.remove();
      client.auth.stopAutoRefresh();
    };
  }, [client]);

  useEffect(() => {
    if (!sessionOwner) return;
    const expiry = setTimeout(verify, Math.max(0,sessionOwner.expiresAt*1000-Date.now()));
    return () => clearTimeout(expiry);
  }, [sessionOwner,client]);

  async function signIn(email, password) {
    setStatus('signingIn');
    try {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await verify();
    } catch {
      setStatus('failed');
    }
  }

  async function signOut() {
    if (signingOut.current) return;
    signingOut.current = true;
    ++sequence.current;
    setSessionOwner(null);
    setStatus('signingOut');
    client.auth.stopAutoRefresh();
    // Drop the old client after clearing its local session even if the
    // authenticated server logout is unavailable.
    try { await client.auth.signOut({scope:'local'}); } catch {}
    try {
      await deviceStorage.removeItem(libraryStorageKey);
      setClient(makeClient());
      return;
    } catch {
      setStatus('unableToClear');
    } finally {
      signingOut.current = false;
    }
  }

  return <LibraryContext.Provider value={client ? {client,owner,status,verify,signIn,signOut} : null}>
    {children}
  </LibraryContext.Provider>;
}

export const useLibrary = () => useContext(LibraryContext);
const statusCopy = {
  checking:'Verifying your Library session…',
  failed:'Could not sign in. Check your account details or try again when connected.',
  unverified:'Your Library session could not be verified. Try again when connected or sign out.',
  signingOut:'Signing out…',
  unableToClear:'The device could not clear this session. Try signing out again before switching accounts.',
};

function SignIn({library}) {
  const theme = useTheme();
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const submit = () => {
    setPassword('');
    library.signIn(email.trim(),password);
  };
  const field = {color:theme.ink,backgroundColor:theme.surface,borderColor:theme.border,
    borderWidth:1,borderRadius:10,minHeight:48,paddingHorizontal:12,fontSize:16};
  const retry = ['unverified','unableToClear'].includes(library.status);
  const showForm = ['signedOut','failed','signingIn'].includes(library.status);
  return <Page>
    <Title>Collection</Title>
    <Copy>GemPredict Preview Library</Copy>
    {showForm && <Panel>
      <Copy>Sign in with your existing Preview Library account.</Copy>
      <TextInput accessibilityLabel="Email" placeholder="Email" autoCapitalize="none" autoComplete="email"
        keyboardType="email-address" placeholderTextColor={theme.muted} style={field} value={email} onChangeText={setEmail}/>
      <TextInput accessibilityLabel="Password" placeholder="Password" autoComplete="current-password"
        secureTextEntry placeholderTextColor={theme.muted} style={field} value={password} onChangeText={setPassword}/>
      <Action disabled={!email.trim() || !password || library.status==='signingIn'} onPress={submit}>Sign in</Action>
    </Panel>}
    {!!statusCopy[library.status] && <View accessibilityLiveRegion="polite"><Copy>{statusCopy[library.status]}</Copy></View>}
    {retry && <>
      {library.status!=='unableToClear' && <Action secondary onPress={library.verify}>Verify session again</Action>}
      <Action secondary onPress={library.signOut}>Sign out</Action>
    </>}
  </Page>;
}

function OwnedReports({library,navigation}) {
  const [page,setPage] = useState(0);
  const [state,setState] = useState({});
  useEffect(() => {
    const request = new AbortController();
    setState({});
    readLibraryPage(library.client,library.owner,page,request.signal).then(
      result => { if (!request.signal.aborted) setState({result}); },
      () => { if (!request.signal.aborted) setState({error:true}); },
    );
    return () => request.abort();
  }, [library.client,library.owner,page]);

  return <Page>
    <Title>Collection</Title>
    <Copy>Reports saved in this Preview Library appear here. Native access is read-only.</Copy>
    {state.error ? <Copy>Reports could not be loaded.</Copy> : !state.result ?
      <Copy>Loading saved reports…</Copy> : !state.result.cards.length ?
      <Copy>No saved reports on this page.</Copy> : state.result.cards.map(card => <Panel key={card.id}>
      <Copy>{card.name}{card.number && ` · ${card.number}`}</Copy>
      <Action secondary onPress={() => navigation.navigate('Saved report',{id:card.id})}>Open {card.name}</Action>
    </Panel>)}
    {page>0 && <Action secondary onPress={() => setPage(page-1)}>Previous page</Action>}
    {state.result?.more && <Action secondary onPress={() => setPage(page+1)}>Next page</Action>}
    <Action secondary onPress={library.signOut}>Sign out</Action>
  </Page>;
}

export function ConnectedCollection({library,navigation}) {
  return library.owner ? <OwnedReports key={library.owner} navigation={navigation} library={library}/> :
    <SignIn library={library}/>;
}

function OwnedReport({client,owner,id}) {
  const [state,setState] = useState({});
  useEffect(() => {
    const request = new AbortController();
    setState({});
    readLibraryReport(client,owner,id,request.signal).then(
      card => { if (!request.signal.aborted) setState(card ? {card} : {error:'This report is unavailable.'}); },
      error => { if (!request.signal.aborted) setState({error:error.message==='unsupported_report_version' ?
        'This saved report version is unsupported.' : 'The report could not be opened.'}); },
    );
    return () => request.abort();
  }, [client,owner,id]);
  if (!state.card) return <Page><Title>Saved report</Title><Copy>{state.error || 'Loading saved report…'}</Copy></Page>;
  const {card} = state;
  return <Page><Title>{card.name}</Title>
    <Copy>{[card.set,card.category,card.date].filter(Boolean).join(' · ')}</Copy>
    <Panel><Copy>{card.grade ? `Saved preliminary PSA ${card.grade.range.join('–')}${['front','back'].includes(card.grade.scope) ? ` (${card.grade.scope} only)` : ''}` :
      'No preliminary grade available.'}</Copy>
    <Copy>Open the web report for full condition evidence, market research and economics.</Copy></Panel>
  </Page>;
}

export function SavedReport({route}) {
  const library = useLibrary();
  if (!library?.owner) return <Page><Title>Saved report</Title><Copy>Verify your Library session to open this report.</Copy></Page>;
  const id = route.params?.id;
  return <OwnedReport key={library.owner+':'+id} client={library.client} owner={library.owner} id={id}/>;
}
