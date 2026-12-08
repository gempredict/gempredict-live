import { useEffect, useRef, useState } from 'react';
import { inspectCardFrame } from '../../lib/cardCaptureGeometry.mjs';

const scannerRevision = 'CP2.2';

function readFrame(canvas, source, width, height, review = false) {
  const scale = Math.min(1, 400 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return inspectCardFrame(ctx.getImageData(0, 0, canvas.width, canvas.height), width, height, review);
}

function guidance(frame) {
  if (frame?.status === 'failed') return 'Live measurements are unavailable. Use the white guide to capture manually, or reopen in Safari.';
  if (frame?.status === 'paused') return 'Return to the camera tab to resume feedback.';
  if (!frame) return 'Waiting for a readable camera frame. If this continues, reopen in Safari.';
  if (frame.status === 'unconfirmed') return 'Keep all four corners visible. Try a plain matte background that contrasts with the card edges.';
  if (frame.nearEdge) return 'Move back slightly to leave space around every edge.';
  if (frame.occupancy < .22) return 'Move closer while keeping every corner in view.';
  if (frame.tilted) return 'Hold the camera parallel to the card.';
  if (frame.softEdges) return 'Card edges look soft. Hold steady and let the camera focus.';
  if (frame.brightPatch) return 'Bright patch detected. Check for glare and move the light if needed.';
  return 'Framing looks ready. Check printed detail and reflections before capturing.';
}

function DetectorFeedback({ frame }) {
  const status = frame?.status;
  const title = status === 'detected' ? 'Detector active · card outline found' :
    status === 'unconfirmed' ? 'Detector active · card boundary unconfirmed' :
    status === 'failed' ? 'Detector processing failed' :
    status === 'paused' ? 'Detector paused' : 'Detector waiting for camera';
  return <div className="detector-feedback" data-detector-state={status || 'waiting'}>
    <strong role="status">{title}</strong>
    <p>{guidance(frame)}</p>
    <CaptureMetrics frame={frame} />
  </div>;
}

function FrameOverlay({ frame, showBorder = false }) {
  const points = corners => corners.map(({ x, y }) => `${x * 1000},${y * 1000}`).join(' ');
  if (frame?.status !== 'detected') return null;
  return <svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none"
    style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
    <polygon points={points(frame.corners)} fill="none" stroke="#52e5ad" strokeWidth="3" vectorEffect="non-scaling-stroke" />
    {frame.corners.map(({x,y}, i) => <circle key={i} cx={x*1000} cy={y*1000} r="8" fill="#52e5ad" stroke="#13372c" strokeWidth="2" />)}
    {showBorder && frame.centering && <polygon points={points(frame.centering.border)} fill="none" stroke="#ffd36a" strokeDasharray="5 4" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
  </svg>;
}

function CaptureMetrics({ frame }) {
  return frame?.status === 'detected' && <p><strong>Detected card</strong> · about {frame.cardWidth} × {frame.cardHeight} px · {Math.round(frame.occupancy * 100)}% of frame</p>;
}

export default function GuidedCardCapture({ disabled, onAccept }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState(null);
  const [shot, setShot] = useState(null);
  const [ready, setReady] = useState(false);
  const [frameRatio, setFrameRatio] = useState(3 / 4);
  const [capturing, setCapturing] = useState(false);
  const [frame, setFrame] = useState(null);
  const [confirmedBorder, setConfirmedBorder] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef(null);
  const videoRef = useRef(null);
  const session = useRef(0);
  const side = front ? 'back' : 'front';

  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: 'start' });
  }, [open]);

  useEffect(() => {
    if (!open || shot || disabled) return;
    const video = videoRef.current;
    let active = true;
    let stream;
    setReady(false);
    setFrame(null);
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

  useEffect(() => {
    if (!open || !ready || shot || disabled) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    function inspect() {
      const { videoWidth, videoHeight } = video;
      if (document.hidden) { setFrame({ status: 'paused' }); return; }
      if (!videoWidth || !videoHeight || video.readyState < 2) { setFrame(null); return; }
      setFrameRatio(videoWidth / videoHeight);
      try { setFrame(readFrame(canvas, video, videoWidth, videoHeight)); }
      catch { setFrame({ status: 'failed' }); }
    }
    inspect();
    const timer = window.setInterval(inspect, 250);
    return () => { window.clearInterval(timer); canvas.width = canvas.height = 1; };
  }, [open, ready, shot, disabled]);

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
    setFrame(null);
    setConfirmedBorder(false);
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
      const measurement = document.createElement('canvas');
      let review;
      try { review = readFrame(measurement, canvas, width, height, true); }
      catch { review = { status: 'failed' }; }
      finally { measurement.width = measurement.height = 1; }
      setConfirmedBorder(false);
      setShot({ file, url: URL.createObjectURL(file), width, height, review });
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

  if (!open) return <button type="button" className="guided-open" disabled={disabled} onClick={() => setOpen(true)}>Guided camera capture <small>· {scannerRevision}</small></button>;

  return <section ref={panelRef} className="guided-capture" aria-labelledby="guided-title">
    <div className="guided-heading">
      <h3 id="guided-title" aria-live="polite">{shot ? 'Review' : 'Photograph'} the {side} · {front ? '2' : '1'} of 2</h3>
      <button type="button" onClick={close}>Close guide</button>
      <small>Scanner {scannerRevision}</small>
    </div>
    {shot ? <>
      <div className="guided-review-frame" style={{ aspectRatio: shot.width / shot.height,
        width: `min(100%, ${420 * shot.width / shot.height}px, ${58 * shot.width / shot.height}vh)` }}>
        <img className="guided-review" src={shot.url} alt={`Captured card ${side}`} />
        <FrameOverlay frame={shot.review} showBorder />
      </div>
      <p><strong>Measured image size</strong> · {shot.width} × {shot.height} pixels</p>
      <CaptureMetrics frame={shot.review} />
      <p>{shot.review.status === 'failed'
        ? 'Photo measurement processing failed. You can review the photo and continue manually.'
        : guidance(shot.review)}</p>
      <div className="centering-check">
        <strong>On-device {side} centering</strong>
        {shot.review?.centering ? <>
          <label><input type="checkbox" checked={confirmedBorder} onChange={event => setConfirmedBorder(event.target.checked)} />
            The green line follows the card edge and the dashed gold line follows the printed border.</label>
          {confirmedBorder && <p>Approximate border ratios · left/right {shot.review.centering.horizontal.join(':')} · top/bottom {shot.review.centering.vertical.join(':')}</p>}
        </> : <p>Measurement unavailable for this frame. A clear printed border and a straight-on view are needed.</p>}
        <p>Camera review only. Gemini reports its own interpretation.</p>
      </div>
      <div className="guided-actions">
        <button type="button" onClick={() => { setReady(false); setShot(null); }}>Retake {side}</button>
        <button type="button" disabled={disabled} onClick={accept}>{front ? 'Use both photos' : 'Use front photo'}</button>
      </div>
    </> : <>
      {error && !ready ? <p role="alert">{error}</p> : <DetectorFeedback frame={ready ? frame : null} />}
      {front && <p>Turn the card over to capture the back.</p>}
      <div className="guided-viewfinder">
        <div className="guided-frame" style={{ aspectRatio: frameRatio, width: `min(100%, ${420 * frameRatio}px, ${58 * frameRatio}vh)` }}>
          <video ref={videoRef} muted playsInline onLoadedMetadata={event => {
            const { videoWidth, videoHeight } = event.currentTarget;
            if (videoWidth && videoHeight) setFrameRatio(videoWidth / videoHeight);
          }} aria-label={`Live camera for card ${side}`} />
          {ready && <div className="guided-outline" aria-hidden="true" />}
          <FrameOverlay frame={ready ? frame : null} />
        </div>
      </div>
      <button type="button" disabled={!ready || capturing || disabled} onClick={capture}>Take {side} photo</button>
    </>}
    {error && (ready || shot) && <p role="alert">{error}</p>}
    <p className="guided-note">White outline: alignment guide. Green outline: detected card. Hold the camera straight above the card, keep all edges in view and use even light.</p>
    <style jsx>{`
      .guided-capture { scroll-margin-top: 72px; margin: 12px 0; padding: 14px; border: 1px solid #d2b48c; border-radius: 12px; background: #fff; }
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
      .guided-review-frame { position:relative; margin:10px auto; overflow:hidden; border-radius:8px; background:#282019; }
      .guided-review { display:block; width:100%; height:100%; object-fit:contain; }
      .guided-capture :global(.detector-feedback),.centering-check { padding: 8px 10px; background:#f3efe7; border-radius:8px; }
      .guided-capture :global(.detector-feedback) { margin:8px 0; font-size:.85rem; }
      .guided-capture :global(.detector-feedback p) { margin:4px 0 0; }
      .guided-capture :global(.detector-feedback[data-detector-state="detected"]) { background:#e4f4ec; color:#174834; }
      .guided-capture :global(.detector-feedback[data-detector-state="failed"]) { background:#fff0e2; color:#743711; }
      .centering-check { margin:10px 0; font-size:.85rem; }
      .centering-check label { display:block; margin-top:6px; }
      .guided-note { color:#554b42; }
    `}</style>
  </section>;
}
