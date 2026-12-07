import { useEffect, useRef, useState } from 'react';

export default function GuidedCardCapture({ disabled, onAccept }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState(null);
  const [shot, setShot] = useState(null);
  const [ready, setReady] = useState(false);
  const [frameRatio, setFrameRatio] = useState(3 / 4);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef(null);
  const session = useRef(0);
  const side = front ? 'back' : 'front';

  useEffect(() => {
    if (!open || shot || disabled) return;
    const video = videoRef.current;
    let active = true;
    let stream;
    setReady(false);
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1920 } },
        });
        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (active) setReady(true);
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        if (active) setError('Camera unavailable. Check camera permission or close the guide and use the photo library.');
      }
    })();
    return () => {
      active = false;
      stream?.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    };
  }, [open, shot, disabled]);

  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);
  useEffect(() => () => { session.current++; }, []);

  function close() {
    session.current++;
    setOpen(false);
    setReady(false);
    setCapturing(false);
    setShot(null);
    setFront(null);
    setError('');
  }

  async function capture() {
    if (!ready || capturing || disabled) return;
    const video = videoRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) return;
    const current = session.current;
    setCapturing(true);
    setError('');
    const canvas = document.createElement('canvas');
    try {
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(video, 0, 0, width, height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.98));
      if (current !== session.current) return;
      if (blob?.type !== 'image/jpeg') throw Error();
      const file = new File([blob], `card-${side}.jpg`, { type: blob.type });
      setShot({ file, url: URL.createObjectURL(file), width, height });
    } catch {
      if (current === session.current) setError('Could not capture this frame. Try again or use the photo library.');
    } finally {
      canvas.width = canvas.height = 1;
      if (current === session.current) setCapturing(false);
    }
  }

  function accept() {
    if (!front) {
      setReady(false);
      setFront(shot.file);
      setShot(null);
      return;
    }
    onAccept(front, shot.file);
    close();
  }

  if (!open) return <button type="button" className="guided-open" disabled={disabled} onClick={() => setOpen(true)}>Guided camera capture</button>;

  return <section className="guided-capture" aria-labelledby="guided-title">
    <div className="guided-heading">
      <h3 id="guided-title" aria-live="polite">{shot ? 'Review' : 'Photograph'} the {side} · {front ? '2' : '1'} of 2</h3>
      <button type="button" onClick={close}>Close guide</button>
    </div>
    {shot ? <>
      <img className="guided-review" src={shot.url} alt={`Captured card ${side}`} />
      <p><strong>Measured image size</strong> · {shot.width} × {shot.height} pixels</p>
      <p>Zoom in with your browser if needed. Check all four corners, sharp printed details and reflections.</p>
      <div className="guided-actions">
        <button type="button" onClick={() => { setReady(false); setShot(null); }}>Retake {side}</button>
        <button type="button" disabled={disabled} onClick={accept}>{front ? 'Use both photos' : 'Use front photo'}</button>
      </div>
    </> : <>
      <p>{front ? 'Turn the card over. ' : ''}Hold the camera directly above the card. Move closer until the card nearly fills the outline, with all four edges and corners inside. Hold steady for focus. Use even light and move the light source if you see glare.</p>
      <div className="guided-viewfinder">
        <div className="guided-frame" style={{ aspectRatio: frameRatio, width: `min(100%, ${420 * frameRatio}px, ${58 * frameRatio}vh)` }}>
          <video ref={videoRef} muted playsInline onLoadedMetadata={event => {
            const { videoWidth, videoHeight } = event.currentTarget;
            if (videoWidth && videoHeight) setFrameRatio(videoWidth / videoHeight);
          }} aria-label={`Live camera for card ${side}`} />
          {ready && <div className="guided-outline" aria-hidden="true" />}
        </div>
      </div>
      {!ready && !error && <p role="status">Waiting for camera…</p>}
      <button type="button" disabled={!ready || capturing || disabled} onClick={capture}>Take {side} photo</button>
    </>}
    {error && <p role="alert">{error}</p>}
    <p className="guided-note">Check framing, focus, angle and glare yourself. The outline is a visual guide.</p>
    <style jsx>{`
      .guided-capture { margin: 12px 0; padding: 14px; border: 1px solid #d2b48c; border-radius: 12px; background: #fff; }
      .guided-heading,.guided-actions { display: flex; align-items:center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
      h3 { margin: 0; font-size: 1rem; }
      p { margin: 8px 0; font-size: .85rem; }
      button { min-height: 44px; padding: 8px 12px; border: 1px solid #856a45; border-radius: 8px; background:#fff; color:#282019; font-weight: 600; }
      button:disabled { opacity: .55; }
      .guided-viewfinder { position:relative; display:grid; place-items:center; min-height: 140px; background:#282019; border-radius:8px; overflow:hidden; margin: 10px 0; }
      .guided-frame { position:relative; display:grid; place-items:center; container-type:size; }
      video { position:absolute; width:100%; height:100%; object-fit:contain; }
      .guided-outline { position:absolute; box-sizing:border-box; height:78%; max-width:78%; aspect-ratio: 5 / 7; border:2px solid white; border-radius:6px; box-shadow:0 0 0 1px #282019; pointer-events:none; }
      @supports (width: 1cqh) { .guided-outline { height:auto; width:min(78cqw, 55.7cqh); } }
      .guided-review { display:block; width:100%; max-height:58vh; object-fit:contain; background:#282019; border-radius:8px; margin:10px 0; }
      .guided-note { color:#554b42; }
    `}</style>
  </section>;
}
