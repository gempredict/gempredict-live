import React, { useEffect, useRef, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useIsFocused } from '@react-navigation/native';
import { AppState, Image, Linking, Platform, StyleSheet, View } from 'react-native';
import { prepareNativePair, scanCategories } from './nativeScan.mjs';
import { Action, Copy, Page, Panel, Title } from './design';

const sides = ['front', 'back'];
const capitalize = value => value[0].toUpperCase() + value.slice(1);
const styles = StyleSheet.create({
  camera: { height: 380, overflow: 'hidden', borderRadius: 16, backgroundColor: '#1f1b17' },
  guideArea: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  guide: { width: '67%', maxWidth: 200, aspectRatio: 5 / 7, borderRadius: 12, borderWidth: 2, borderColor: '#fff3d9' },
  review: { width: '100%', height: 260, backgroundColor: '#24211d', borderRadius: 10 },
});

function removeCameraFile(photo) {
  if (Platform.OS === 'web' || photo?.source !== 'camera' || !photo.uri.startsWith('file://')) return;
  try { new File(photo.uri).delete(); } catch {}
}

async function readOriginal(photo, cap) {
  if (Platform.OS==='web') {
    if (photo.file && photo.file.size <= cap) return new Uint8Array(await photo.file.arrayBuffer());
    const uri = photo.uri;
    if (!/^data:image\/[a-z]+;base64,/i.test(uri) || uri.length > Math.ceil(cap/3)*4+64) {
      throw Error('photo_needs_preparation');
    }
    return Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),character=>character.charCodeAt(0));
  }
  const file = new File(photo.uri);
  if (!file.size || file.size > cap) throw Error('photo_needs_preparation');
  return file.bytes();
}

const checkMessages = {
  distinct_photos_required:'Choose two different photos, one for each side.',
  photo_needs_preparation:'The originals exceed the direct upload limits. The accepted web scanner can prepare them without changing the originals.',
  unsupported_photo_format:'Choose a prepared JPEG, PNG or WebP, or use the accepted web scanner.',
  image_dimensions:'The image dimensions could not be checked. Try another photo.',
};

export default function Scan({navigation}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [photos, setPhotos] = useState({});
  const [category,setCategory] = useState('pokemon');
  const [cameraSide, setCameraSide] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const camera = useRef(null);
  const currentPhotos = useRef({});
  const pending = useRef(false);
  const mounted = useRef(false);
  const focused = useIsFocused();
  const focusState = useRef(focused);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  focusState.current = focused;

  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => {
      mounted.current = false;
      subscription.remove();
      Object.values(currentPhotos.current).forEach(removeCameraFile);
      currentPhotos.current = {};
    };
  }, []);

  useEffect(() => {
    if (!focused || !foreground) {
      setCameraSide(null);
      setReady(false);
    }
  }, [focused, foreground]);

  function setPhoto(side, next) {
    removeCameraFile(currentPhotos.current[side]);
    currentPhotos.current = { ...currentPhotos.current, [side]: next };
    setPhotos(currentPhotos.current);
    setMessage('');
  }

  async function run(operation, failure) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try { await operation(); }
    catch { if (mounted.current) setMessage(failure); }
    finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function openCamera(side) {
    run(async () => {
      const access = permission?.granted ? permission : await requestPermission();
      if (!mounted.current || !focusState.current) return;
      if (access.granted) {
        setReady(false);
        setCameraSide(side);
      } else {
        setMessage('Camera access is unavailable. You can choose a photo or review camera access in Settings.');
      }
    }, 'Camera could not open. You can choose a photo.');
  }

  function capture() {
    const side = cameraSide;
    const activeCamera = camera.current;
    if (!side || !activeCamera || !ready) return;
    run(async () => {
      const photo = await activeCamera.takePictureAsync({ quality: 1 });
      if (!photo?.uri) throw Error('Capture did not return a photo');
      const next = { ...photo, source: 'camera' };
      if (!mounted.current || !focusState.current || camera.current !== activeCamera) {
        removeCameraFile(next);
        return;
      }
      setPhoto(side, next);
      setCameraSide(null);
    }, 'The photo could not be captured. Try again or choose an existing photo.');
  }

  function pick(side) {
    setCameraSide(null);
    run(async () => {
      const selected = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
      const photo = selected.assets?.[0];
      if (!selected.canceled && photo?.uri && mounted.current && focusState.current) {
        setPhoto(side, { ...photo, source: 'library' });
      }
    }, 'The photo could not be opened. Try another photo.');
  }

  function reviewPair() {
    run(async () => {
      try {
        await prepareNativePair(currentPhotos.current,readOriginal);
        if (mounted.current && focusState.current) {
          setMessage('Photo pair fits the direct upload limits. The server would still verify the images and your authorization.');
        }
      } catch (error) {
        if (mounted.current) setMessage(checkMessages[error.code ?? error.message] ?? 'The selected photos could not be read on this device.');
      }
    }, 'The selected photos could not be read on this device.');
  }

  return <Page>
    <Title>Scan a card</Title>
    <Copy>Keep all four corners in view, hold the phone square to the card and move away from glare.</Copy>
    {focused && foreground && cameraSide && <Panel>
      <Copy>Camera · {capitalize(cameraSide)}</Copy>
      <View style={styles.camera}>
        <CameraView ref={camera} facing="back" mode="picture" style={StyleSheet.absoluteFill}
          onCameraReady={() => setReady(true)} onMountError={() => {
            setCameraSide(null);
            setReady(false);
            setMessage('Camera could not start. You can choose a photo.');
          }}/>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.guideArea}>
          <View style={styles.guide}/>
        </View>
      </View>
      <Action disabled={busy || !ready} onPress={capture}>Capture {cameraSide}</Action>
      <Action secondary disabled={busy} onPress={() => setCameraSide(null)}>Close camera</Action>
    </Panel>}
    {!!message && <Panel>
      <View accessibilityLiveRegion="polite"><Copy>{message}</Copy></View>
      {Platform.OS !== 'web' && permission?.canAskAgain === false && !permission.granted &&
        <Action secondary onPress={() => Linking.openSettings().catch(() => setMessage('Could not open Settings.'))}>Open settings</Action>}
    </Panel>}
    {sides.map(side => <Panel key={side}>
      <Copy>{capitalize(side)}</Copy>
      {photos[side] && <Image accessibilityLabel={`${capitalize(side)} card photo`} style={styles.review}
        source={{ uri: photos[side].uri }} resizeMode="contain" />}
      <Action disabled={busy} onPress={() => openCamera(side)}>{photos[side] ? 'Retake' : 'Take'} {side} photo</Action>
      <Action secondary disabled={busy} onPress={() => pick(side)}>Choose {side} photo</Action>
      {photos[side] && <Action secondary disabled={busy} onPress={() => setPhoto(side, null)}>Remove {side} photo</Action>}
    </Panel>)}
    <Copy>{photos.front && photos.back ? 'Both photos are ready for review. ' : ''}Photos stay on this device. Analysis submission is disabled.</Copy>
    {photos.front && photos.back && <Panel>
      <Action secondary disabled={busy} onPress={reviewPair}>Check photo upload limits</Action>
      <Copy>Choose a sample category. The rehearsal opens fixture evidence without using your photos.</Copy>
      {Object.entries(scanCategories).map(([key,label])=><Action key={key} selected={category===key}
        secondary={category!==key} onPress={()=>setCategory(key)}>{label}</Action>)}
      <Action disabled={busy} onPress={()=>navigation.navigate('Scan rehearsal',{category})}>Open offline scan rehearsal</Action>
    </Panel>}
  </Page>;
}
