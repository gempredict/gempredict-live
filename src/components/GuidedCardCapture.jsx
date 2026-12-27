import { advanceCaptureQuality, captureQualityWindowMs, measureCaptureDetail } from '../../lib/captureQuality.mjs';
import {preparePilotJpeg} from '../../lib/capturePilotJpeg.mjs';
import {capturePilotFailure} from '../../lib/geminiCapturePilot.mjs';
import {verifyPilotOutline} from '../../lib/geminiCaptureHandoff.mjs';
import { useEffect, useRef, useState } from 'react';
import { trackCardFrame } from '../../lib/trackCardFrame.mjs';
import { detectCardFrame } from '../../lib/detectCardFrame.mjs';

import { stableCardWindow } from '../../lib/cardContour.mjs';
import { adjustCaptureBorders } from '../../lib/captureCentering.mjs';

import { requireOwnerDiagnosticAccess } from '../../lib/scanDiagnosticClient.mjs';
import { downloadScannerFile, drawScannerOutlines, scannerCapabilities } from '../../lib/scannerDiagnosticExport.mjs';

const scannerRevision = 'CP2.5';
let openCv;
function loadOpenCv() {
  openCv ||= import('../../lib/openCvCapture.mjs').then(({initializeOpenCv}) => initializeOpenCv()).catch(error => {
    openCv = null;
    throw error;
  });
  return openCv;
}

function readFrame(canvas, source, width, height, review = false, cv = null, trace, tracking) {
  const scale = Math.min(1, 400 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  if (trace) { trace.stage='canvas'; trace.raster={width:canvas.width,height:canvas.height}; }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const frame = tracking
    ? trackCardFrame(cv,pixels,width,height,tracking.now,tracking.previous,trace)
    : detectCardFrame(cv, pixels, width, height, review, trace);
  if (trace) { trace.stage='complete'; trace.result=tracking?frame.frame:frame; }
  return frame;
}

function guidance(frame) {
  if (frame?.status === 'failed') return 'Live measurements are unavailable. Use the white guide to capture manually, or reopen in Safari.';
  if (frame?.status === 'paused') return 'Return to the camera tab to resume feedback.';
  if (!frame) return 'Waiting for a readable camera frame. If this continues, reopen in Safari.';
  if (frame.status === 'unconfirmed') return 'Keep all four corners visible. Try a plain matte background that contrasts with the card edges.';
  if (frame.nearEdge) return 'Move back slightly to leave space around every edge.';
  if (frame.occupancy < .22 || frame.cardWidth < 600 || frame.cardHeight < 840) return 'Move closer while keeping every corner in view.';
  if (frame.tilted) return 'Hold the camera parallel to the card.';
  if (frame.softEdges) return 'Card edges look soft. Hold steady and let the camera focus.';
  if (frame.brightPatch) return 'Bright patch detected. Check for glare and move the light if needed.';
  if (frame.darkFrame) return 'Add even light or move the card out of shadow.';
  return 'Framing looks ready. Check printed detail and reflections before capturing.';
}

function DetectorFeedback({ frame, auto, stable, detector }) {
  const status = frame?.status;
  const title = status === 'detected' ? 'Detector active · card outline found' :
    status === 'unconfirmed' ? 'Detector active · card boundary unconfirmed' :
    status === 'failed' ? 'Detector processing failed' :
    status === 'paused' ? 'Detector paused' : 'Detector waiting for camera';
  return <div className="detector-feedback" data-detector-state={status || 'waiting'}>
    <strong role="status">{title}</strong>
    <p>{guidance(frame)}</p>
    {auto && <p>{detector === 'failed' ? 'Automatic capture unavailable. Use manual capture or the photo library.' :
      detector === 'loading' ? 'Loading on-device automatic capture…' :
      stable ? 'Hold still for automatic capture.' : 'Automatic capture waits for a stable, clear frame.'}</p>}
    <CaptureMetrics frame={frame} />
  </div>;
}

function FrameOverlay({ frame, showBorder = false, onAdjust }) {
  const points = corners => corners.map(({ x, y }) => `${x * 1000},${y * 1000}`).join(' ');
  if (frame?.status !== 'detected') return null;
  function drag(event, index) {
    const line = event.currentTarget;
    if (!line.hasPointerCapture(event.pointerId)) return;
    const rect = line.ownerSVGElement.getBoundingClientRect();
    const [tl, tr, br, bl] = frame.corners;
    const horizontal = index < 2;
    const midpoint = (a, b) => ({ x:(a.x+b.x)/2, y:(a.y+b.y)/2 });
    const a = horizontal ? midpoint(tl,bl) : midpoint(tl,tr);
    const b = horizontal ? midpoint(tr,br) : midpoint(bl,br);
    const dx = b.x-a.x, dy = b.y-a.y;
    const x = (event.clientX-rect.left)/rect.width;
    const y = (event.clientY-rect.top)/rect.height;
    const position = ((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy);
    onAdjust(index, Math.max(.02, Math.min(.24, index % 2 ? 1-position : position)));
  }
  return <svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none"
    style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
    <polygon points={points(frame.corners)} fill="none" stroke="#52e5ad" strokeWidth="3" vectorEffect="non-scaling-stroke" />
    {frame.corners.map(({x,y}, i) => <circle key={i} cx={x*1000} cy={y*1000} r="8" fill="#52e5ad" stroke="#13372c" strokeWidth="2" />)}
    {showBorder && frame.centering && <polygon points={points(frame.centering.border)} fill="none" stroke="#ffd36a" strokeDasharray="5 4" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
    {onAdjust && frame.centering && [[0,3],[1,2],[0,1],[3,2]].map(([a,b], index) => {
      const start=frame.centering.border[a], end=frame.centering.border[b];
      return <line key={index} x1={start.x*1000} y1={start.y*1000} x2={end.x*1000} y2={end.y*1000}
        stroke="transparent" strokeWidth="24" vectorEffect="non-scaling-stroke"
        style={{pointerEvents:'stroke',touchAction:'none',cursor:index<2?'ew-resize':'ns-resize'}}
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={event => drag(event,index)} />;
    })}
  </svg>;
}

function CaptureMetrics({ frame }) {
  return frame?.status === 'detected' && <p><strong>Detected card</strong> · about {frame.cardWidth} × {frame.cardHeight} px · {Math.round(frame.occupancy * 100)}% of frame</p>;
}

export default function GuidedCardCapture({ disabled, onAccept, pilot=false }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState(null);
  const [shot, setShot] = useState(null);
  const [ready, setReady] = useState(false);
  const [frameRatio, setFrameRatio] = useState(3 / 4);
  const [capturing, setCapturing] = useState(false);
  const [qualityMessage, setQualityMessage] = useState('');
  const [qualityAttempt, setQualityAttempt] = useState(0);
  const [frame, setFrame] = useState(null);
  const [detector, setDetector] = useState('loading');
  const [diagnosticEnabled, setDiagnosticEnabled] = useState(false);
  const [diagnosticMessage, setDiagnosticMessage] = useState('');
  const [candidateOutline, setCandidateOutline] = useState(null);
  const diagnostics = useRef(null);
  const lifecycle = useRef({});
  const [auto, setAuto] = useState(true);
  const [stable, setStable] = useState(false);
  const [adjustments, setAdjustments] = useState(null);
  const [confirmedBorder, setConfirmedBorder] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef(null);
  const videoRef = useRef(null);
  const session = useRef(0);
  const cameraCv = useRef(null);
  const captureLock = useRef(false);
  const frontCentering = useRef(null);
  const pilotRequest=useRef(null);
  const pilotAttempts=useRef({});
  const pilotLabel=pilot?'CQ3.1 Gemini Pilot · adaptive capture':scannerRevision;
  const pilotEvents=useRef([]);
  const [pilotOwner,setPilotOwner]=useState(false);
  const [pilotStatus,setPilotStatus]=useState('Awaiting localization');
  const [pilotMetrics,setPilotMetrics]=useState(null);
  const side = front ? 'back' : 'front';

  function currentDiagnostics() {
    const log=diagnostics.current;
    return log && log.expiresAt > Date.now() ? log : null;
  }

  async function enableDiagnostics() {
    const current=session.current;
    try {
      const access=await requireOwnerDiagnosticAccess();
      if (current!==session.current) return;
      diagnostics.current={expiresAt:access.expiresAt, deploymentRevision:access.revision,
        scannerRevision:pilotLabel, startedAt:new Date().toISOString(), capabilities:scannerCapabilities(videoRef.current),
        lifecycle:{...lifecycle.current}, counts:{ticks:0,newVideoSamples:0,processed:0,errors:0,waiting:0,duplicateTime:0,paused:0},
        frames:[], reviews:[]};
      setDiagnosticEnabled(true);
      setDiagnosticMessage('Diagnostics recording. Hold the camera over the card for several seconds.');
    } catch { setDiagnosticMessage('Authorize Preview Scan Diagnostics first, then enable scanner diagnostics.'); }
  }

  function lifecycleEvent(key, detail) {
    lifecycle.current[key]=detail;
    const log=currentDiagnostics();
    if (log) log.lifecycle[key]=detail;
  }

  async function exportDiagnostics(withPhoto) {
    const log=currentDiagnostics();
    if (!log) { diagnostics.current=null; setDiagnosticEnabled(false); setCandidateOutline(null); setDiagnosticMessage('Diagnostic authorization expired. Enable diagnostics again.'); return; }
    const video=videoRef.current;
    const trace={side,kind:'export_review'};
    const canvas=document.createElement('canvas');
    const raster=document.createElement('canvas');
    try {
      if (shot || video?.readyState >= 2) {
        const source=shot ? new Image() : video;
        if (shot) { source.src=shot.url; await source.decode(); }
        try {
          canvas.width=shot?.width || video.videoWidth;
          canvas.height=shot?.height || video.videoHeight;
          if (!canvas.width || !canvas.height) throw Error();
          canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
          try { readFrame(raster,canvas,canvas.width,canvas.height,true,cameraCv.current,trace); }
          catch (error) { trace.error=error?.name || 'Error'; }
          if (withPhoto) {
            drawScannerOutlines(canvas,trace);
            const photo=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
            if (!photo) throw Error();
            if (currentDiagnostics()===log) downloadScannerFile(photo,'gempredict-scanner-overlay.png');
          }
        } finally { if (shot) source.removeAttribute('src'); }
      } else if (withPhoto) {
        setDiagnosticMessage('No readable photo is available yet.');
        return;
      }
      if (!withPhoto && currentDiagnostics()===log) {
        const report={...log, ...(pilot?{geminiPilot:pilotEvents.current}:{}), exportReview:trace};
        delete report.expiresAt;
        downloadScannerFile(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'gempredict-scanner-diagnostics.json');
      }
    } catch { setDiagnosticMessage('Could not export this camera frame. Try exporting JSON from the live camera.'); }
    finally { canvas.width=canvas.height=raster.width=raster.height=1; }
  }

  function recordPilot(stage,detail={}) {
    pilotEvents.current=[...pilotEvents.current.slice(-79),{side,stage,at:new Date().toISOString(),...detail}];
  }

  function pilotFailure(code, detail={}) {
    const failure=capturePilotFailure(code);
    recordPilot('failed',{...detail,reason:failure.reason});
    setPilotStatus(failure.message);
    return failure.message;
  }

  async function localize() {
    if(!shot||pilotAttempts.current[side]||pilotRequest.current)return;
    const request={side,started:performance.now()};
    const canvas=document.createElement('canvas');
    pilotRequest.current=request;
    setPilotStatus('Checking authorization…');
    setPilotMetrics(null);
    let httpStatus;
    try {
      const access=await fetch('/api/capture-pilot',{credentials:'same-origin',cache:'no-store',redirect:'error'});
      const authorization=await access.json();
      if(pilotRequest.current!==request)return;
      setPilotOwner(access.ok);
      recordPilot('authorization',{httpStatus:access.status,allowed:access.ok&&authorization.live===true});
      if(!access.ok||authorization.live!==true){
        pilotFailure(authorization.error||'pilot_spending_not_authorized');
        return;
      }
      setPilotStatus('Preparing the captured photo…');
      const image=new Image();
      image.src=shot.url;
      await image.decode();
      if(pilotRequest.current!==request)return;
      const prepared=preparePilotJpeg(image,canvas);
      recordPilot('image_preparation',{...prepared.detail,result:prepared.reason??'prepared'});
      if(prepared.error){
        pilotFailure(prepared.error,{preparationReason:prepared.reason});
        return;
      }
      pilotAttempts.current[side]=true;
      recordPilot('localization_sent');
      setPilotStatus('Finding card edges…');
      const response=await fetch('/api/capture-pilot',{method:'POST',redirect:'error',credentials:'same-origin',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({side,jpeg:prepared.jpeg})});
      httpStatus=response.status;
      const result=await response.json();
      if(pilotRequest.current!==request)return;
      const metrics={httpStatus,latencyMs:Math.round(performance.now()-request.started),
        providerLatencyMs:result.latencyMs??null,tokens:result.tokens??null,
        estimatedUsd:result.estimatedUsd??null,stages:result.stages??[]};
      setPilotMetrics(metrics);
      recordPilot('localization_response',metrics);
      if(!response.ok||!result.points){
        pilotFailure(result.error||'corners_unavailable',{httpStatus});
        return;
      }
      // The photo used for grading is the same immutable file shown for review.
      // The smaller Gemini JPEG is never used as condition evidence.
      const scale=Math.min(1,400/Math.max(shot.width,shot.height));
      canvas.width=Math.round(shot.width*scale);
      canvas.height=Math.round(shot.height*scale);
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const trace={};
      const review=verifyPilotOutline(result.points,ctx.getImageData(0,0,canvas.width,canvas.height),
        shot.width,shot.height,trace,true);
      recordPilot('edge_verification',{verified:!!review,reason:trace.reason});
      if(!review){pilotFailure(trace.reason);return;}
      setAdjustments(null);
      setConfirmedBorder(false);
      setShot(current=>current?.file===shot.file?{...current,review}:current);
      setPilotStatus('Card outline verified.');
    } catch {
      if(pilotRequest.current===request)
        pilotFailure('request_failed',{httpStatus:httpStatus??null,latencyMs:Math.round(performance.now()-request.started)});
    } finally {
      canvas.width=canvas.height=1;
      if(pilotRequest.current===request)pilotRequest.current=null;
    }
  }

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
    lifecycleEvent('camera',{status:'requesting'});
    lifecycleEvent('openCv',{status:'loading'});
    const cvStarted=performance.now();
    loadOpenCv().then(({cv}) => {
      if (active) { cameraCv.current = cv; setDetector('ready'); lifecycleEvent('openCv',{status:'ready',durationMs:Math.round(performance.now()-cvStarted)}); }
    }).catch(error => { if (active) { setDetector('failed'); lifecycleEvent('openCv',{status:'failed',phase:error?.message==='Detector startup timed out'?'initialization_timeout':error?.name==='ChunkLoadError'?'bundle_load':'load_or_initialization',error:error?.name}); } });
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
        if (active) {
          setReady(true);
          const videoTrack=stream.getVideoTracks()[0];
          const track=videoTrack?.getSettings?.();
          let controls=null;
          try {
            const capabilities=videoTrack?.getCapabilities?.();
            const modes=['none','manual','single-shot','continuous'];
            if(capabilities)controls=Object.fromEntries(['focusMode','exposureMode','whiteBalanceMode'].map(key=>[
              key,{available:Array.isArray(capabilities[key])?capabilities[key].filter(mode=>modes.includes(mode)):[],
                active:modes.includes(track?.[key])?track[key]:null},
            ]));
          } catch {
            // Camera capture still works when Safari withholds camera controls.
          }
          lifecycleEvent('camera',{status:'playing',width:video.videoWidth,height:video.videoHeight,
            track:{width:track?.width,height:track?.height,frameRate:track?.frameRate,facingMode:track?.facingMode},controls});
        }
      } catch (error) {
        stream?.getTracks().forEach(track => track.stop());
        if (active) lifecycleEvent('camera',{status:'failed',error:error?.name});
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
    const qualityCanvas = pilot ? document.createElement('canvas') : null;
    let quality = null;
    let retained = null;
    let qualityFinished = false;
    function clearRetained() {
      if(retained)retained.width=retained.height=1;
      retained=null;
    }
    function resetQuality() {
      clearRetained();
      quality=null;
      qualityFinished=false;
      setQualityMessage('');
    }
    if(pilot)resetQuality();
    let sequence = null;
    let tracking = null;
    let lastTime = -1;
    function inspect() {
      const { videoWidth, videoHeight } = video;
      const log=currentDiagnostics();
      if (log) {
        log.counts.ticks++;
        const presented=video.getVideoPlaybackQuality?.()?.totalVideoFrames;
        if (Number.isFinite(presented)) {
          if (presented >= (log.video?.presentedFrames ?? presented))
            log.counts.presentedFrameDelta=(log.counts.presentedFrameDelta || 0)+presented-(log.video?.presentedFrames ?? presented);
        }
        log.video={width:videoWidth,height:videoHeight,readyState:video.readyState,presentedFrames:presented ?? null};
      }
      if (document.hidden) { if (log) { log.counts.paused++; log.lastReset='tab_hidden'; } sequence = tracking = null; if(pilot)resetQuality(); setStable(false); setFrame({ status: 'paused' }); return; }
      if (!videoWidth || !videoHeight || video.readyState < 2) { if (log) { log.counts.waiting++; log.lastReset='frame_unreadable'; } sequence = tracking = null; if(pilot)resetQuality(); setStable(false); setFrame(null); return; }
      if (video.currentTime === lastTime) {
        if(log)log.counts.duplicateTime++;
        if(pilot&&quality&&!qualityFinished&&performance.now()-quality.startedAt>=captureQualityWindowMs){
          clearRetained();
          qualityFinished=true;
          setQualityMessage('The camera stopped delivering fresh frames. Try automatic capture again or reopen the camera.');
        }
        return;
      }
      lastTime = video.currentTime;
      setFrameRatio(videoWidth / videoHeight);
      const trace=log ? {side,mediaTime:video.currentTime} : null;
      const started=trace && performance.now();
      if (log) log.counts.newVideoSamples++;
      try {
        const now=performance.now();
        const observed=readFrame(canvas,video,videoWidth,videoHeight,false,cameraCv.current,trace,
          {now,previous:tracking});
        const next=observed.frame;
        tracking=observed.state;
        if (trace) {
          log.counts.processed++;
          setCandidateOutline(trace.candidate?.map(({x,y})=>({x:(x+.5)/trace.raster.width,y:(y+.5)/trace.raster.height})) || null);
        }
        setFrame(observed.overlay ? {...next,corners:observed.overlay} : next);
        // CQ3 measures lighting in the card region. Leave the legacy
        // frame-wide clipping heuristic in place for the other scanner.
        const readinessFrame=pilot?{...next,brightPatch:false,darkFrame:false}:next;
        sequence=auto&&next.contourVerified?stableCardWindow(pilot?null:sequence,readinessFrame,now,trace):null;
        if (trace) trace.stability=sequence ? {frames:sequence.frames,durationMs:sequence.last-sequence.start,ready:sequence.ready,reset:trace.reset} :
          {reset:trace.reset || (!auto?'manual_mode':trace.openCv==='candidate_rejected'?'geometry_rejected':trace.openCv)};
        setStable(!!sequence);
        if(!pilot && sequence?.ready)void capture(true);
        if(pilot&&auto&&!qualityFinished&&!captureLock.current){
          let detail=null;
          if(sequence){
            const scale=Math.min(1,960/Math.max(videoWidth,videoHeight));
            qualityCanvas.width=Math.round(videoWidth*scale);
            qualityCanvas.height=Math.round(videoHeight*scale);
            const ctx=qualityCanvas.getContext('2d',{willReadFrequently:true});
            ctx.drawImage(video,0,0,qualityCanvas.width,qualityCanvas.height);
            detail=measureCaptureDetail(ctx.getImageData(0,0,qualityCanvas.width,qualityCanvas.height),next.corners);
          }
          quality=advanceCaptureQuality(quality,sequence?next:null,detail,now);
          if(!quality.best)clearRetained();
          if(quality.retain){
            retained ||= document.createElement('canvas');
            retained.width=videoWidth;
            retained.height=videoHeight;
            retained.getContext('2d').drawImage(video,0,0,videoWidth,videoHeight);
          }
          if(trace)trace.captureQuality={...detail,retained:quality.retain,expired:quality.expired,early:quality.early};
          if(quality.capture||quality.expired){
            qualityFinished=true;
            if(quality.capture&&retained){
              const selected=retained;
              retained=null;
              void capture(true,selected);
            }else{
              clearRetained();
              setQualityMessage((quality.issue||guidance(next))+' Try automatic capture again or take the photo manually.');
            }
          }else{
            setQualityMessage(!sequence?guidance(next):quality.best
              ? detail?.issue||detail?.warning||'Ready to capture. Comparing the clearest frames.'
              : quality.issue||'Checking focus and adjusting to the light. Natural hand movement is OK.');
          }
        }
      } catch (error) {
        if (trace) { log.counts.errors++; trace.error=error?.name || 'Error'; trace.stability={reset:'processing_failure'}; setCandidateOutline(null); }
        sequence = tracking = null;
        if(pilot){clearRetained(); qualityFinished=true; setQualityMessage('Automatic quality checks failed. Try again or take the photo manually.');}
        setStable(false);
        setFrame({ status: 'failed' });
      } finally {
        if (trace) {
          trace.durationMs=Math.round((performance.now()-started)*10)/10;
          log.frames.push(trace);
          if (log.frames.length>100) log.frames.shift();
        }
      }
    }
    inspect();
    const timer = window.setInterval(inspect, 250);
    return () => {
      window.clearInterval(timer);
      canvas.width=canvas.height=1;
      if(qualityCanvas)qualityCanvas.width=qualityCanvas.height=1;
      clearRetained();
    };
  }, [open, ready, shot, disabled, auto, qualityAttempt, pilot]);

  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot?.url]);
  useEffect(() => () => { session.current++; }, []);

  function close() {
    session.current++;
    pilotRequest.current=null;

    setPilotStatus('Awaiting localization');
    setPilotMetrics(null);
    diagnostics.current=null;
    lifecycle.current={};
    setDiagnosticEnabled(false);
    setDiagnosticMessage('');
    setCandidateOutline(null);
    setOpen(false);
    setReady(false);
    setCapturing(false);
    setShot(null);
    setFront(null);
    frontCentering.current = null;
    setStable(false);
    setFrame(null);
    setConfirmedBorder(false);
    setError('');
  }

  async function capture(automatic = false, selected = null) {
    if (!ready || captureLock.current || disabled) return;
    const video = videoRef.current;
    const width = selected?.width ?? video.videoWidth;
    const height = selected?.height ?? video.videoHeight;
    if (!width || !height) return;
    const current = session.current;
    pilotRequest.current=null;
    if(pilot)recordPilot(automatic?'automatic_capture_started':'manual_capture_started');
    captureLock.current = true;
    setCapturing(true);
    setError('');
    const canvas = selected || document.createElement('canvas');
    try {
      if(!selected){
        canvas.width=width;
        canvas.height=height;
        canvas.getContext('2d').drawImage(video,0,0,width,height);
      }
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.98));
      if (current !== session.current) return;
      if (blob?.type !== 'image/jpeg') throw Error();
      if(pilot)recordPilot(automatic?'automatic_capture_completed':'manual_capture_completed');
      const file = new File([blob], `card-${side}.jpg`, { type: blob.type });
      const measurement = document.createElement('canvas');
      let review;
      const log=currentDiagnostics();
      const trace=log ? {side,kind:automatic?'automatic_capture':'manual_capture'} : null;
      try { review = readFrame(measurement, canvas, width, height, true, cameraCv.current, trace); }
      catch (error) { review = {status:'failed'}; if (trace) trace.error=error?.name || 'Error'; }
      if (trace && log.reviews.length<12) log.reviews.push(trace);
      measurement.width = measurement.height = 1;
      setConfirmedBorder(false);
      setAdjustments(null);
      setShot({ file, url: URL.createObjectURL(file), width, height, review, automatic });
    } catch {
      if (current === session.current) setError('Could not capture this frame. Try again or use the photo library.');
    } finally {
      canvas.width = canvas.height = 1;
      captureLock.current = false;
      if (current === session.current) setCapturing(false);
    }
  }

  const measured = shot?.review?.centering && adjustCaptureBorders(shot.review, adjustments || shot.review.centering.insets);
  function adjustBorder(index, value) {
    const next = [...(adjustments || shot.review.centering.insets)];
    next[index] = value;
    setAdjustments(next);
    setConfirmedBorder(false);
  }

  function accept() {
    pilotRequest.current=null;
    const centering = confirmedBorder && measured ? {
      horizontal: measured.horizontal, vertical: measured.vertical,
      adjusted: !!adjustments,
      method: 'Reviewed camera border geometry',
    } : null;
    if (!front) {
      frontCentering.current = centering;
      setReady(false);

      setPilotStatus('Awaiting localization');
      setPilotMetrics(null);
      setFront(shot.file);
      setShot(null);
      return;
    }
    onAccept(front, shot.file, {front:frontCentering.current, back:centering});
    close();
  }

  if (!open) return <button type="button" className="guided-open" disabled={disabled} onClick={() => setOpen(true)}>{pilot?'Open Gemini Pilot scanner':'Guided camera capture'} <small>· {pilotLabel}</small></button>;

  return <section ref={panelRef} className="guided-capture" aria-labelledby="guided-title">
    <div className="guided-heading">
      <h3 id="guided-title" aria-live="polite">{shot ? 'Review' : 'Photograph'} the {side} · {front ? '2' : '1'} of 2</h3>
      <button type="button" onClick={close}>Close guide</button>
      <small>Scanner {pilotLabel}</small>
    </div>
    {(!pilot || pilotOwner) && <details open={diagnosticEnabled || undefined}>
      <summary>Owner scanner diagnostics</summary>
      {!diagnosticEnabled && <button type="button" onClick={enableDiagnostics}>Enable diagnostics</button>}
      {diagnosticEnabled && <>
        <button type="button" onClick={()=>exportDiagnostics(false)}>Export diagnostic JSON</button>
        <button type="button" onClick={()=>exportDiagnostics(true)}>Export photo with overlays</button>
        <p>Magenta shows the OpenCV candidate. Green shows the geometry accepted by the scanner. Exports stay local.</p>
      </>}
      {diagnosticMessage && <p role="status">{diagnosticMessage}</p>}
    </details>}
    {shot ? <>
      {shot.automatic && <p role="status">Photo captured automatically.</p>}
      <div className="guided-review-frame" style={{ aspectRatio: shot.width / shot.height,
        width: `min(100%, ${420 * shot.width / shot.height}px, ${58 * shot.width / shot.height}vh)` }}>
        <img className="guided-review" src={shot.url} alt={`Captured card ${side}`} />
        <FrameOverlay frame={measured ? {...shot.review,centering:measured} : shot.review} showBorder onAdjust={measured ? adjustBorder : undefined} />
      </div>
      {!pilot && <><p><strong>Measured image size</strong> · {shot.width} × {shot.height} pixels</p>
        <CaptureMetrics frame={shot.review} /></>}
      {pilot && <div className="guided-pilot-status">
        <button type="button" onClick={()=>downloadScannerFile(shot.file,`gempredict-${side}-${shot.width}x${shot.height}.jpg`)}>Download full-resolution photo</button>
        <button type="button" disabled={!!pilotRequest.current||!!pilotAttempts.current[side]} onClick={localize}>Find card edges with Gemini</button>
        <p role="status">{pilotStatus==='Awaiting localization'?'Review the photo or find its edges with Gemini.':pilotStatus}</p>
        {diagnosticEnabled && pilotMetrics && <p>Localization took {(pilotMetrics.latencyMs/1000).toFixed(2)} s.
          {pilotMetrics.estimatedUsd!==null && ` Estimated cost $${pilotMetrics.estimatedUsd.toFixed(5)}.`}</p>}
      </div>}
      <p>{shot.review.status === 'failed'
        ? 'Photo measurement processing failed. You can review the photo and continue manually.'
        : guidance(shot.review)}</p>
      <div className="centering-check">
        <strong>On-device {side} centering</strong>
        {measured ? <>
          <label><input type="checkbox" checked={confirmedBorder} onChange={event => setConfirmedBorder(event.target.checked)} />
            The green line follows the card edge and the dashed gold line follows the printed border.</label>
          <p>Approximate border ratios · left/right {measured.horizontal.join(':')} · top/bottom {measured.vertical.join(':')}</p>
          <details><summary>Adjust printed border lines</summary>
            {['Left','Right','Top','Bottom'].map((edge, index) => <label key={edge}>{edge} border
              <input type="range" aria-label={edge + ' border'} min=".02" max=".24" step=".002"
                value={(adjustments || shot.review.centering.insets)[index]} onChange={event => adjustBorder(index, Number(event.target.value))} />
            </label>)}
          </details>
        </> : <p>Measurement unavailable for this frame. A clear printed border and a straight-on view are needed.</p>}
        <p>Camera review only. Gemini reports its own interpretation.</p>
      </div>
      <div className="guided-actions">
        <button type="button" onClick={() => { pilotRequest.current=null; setReady(false); setPilotStatus('Awaiting localization'); setPilotMetrics(null); setShot(null); }}>Retake {side}</button>
        <button type="button" disabled={disabled} onClick={accept}>{front ? 'Use both photos' : 'Use front photo'}</button>
      </div>
    </> : <>
      {error && !ready ? <p role="alert">{error}</p> : pilot
        ? <p role="status">{ready?(auto&&qualityMessage||guidance(frame)):'Starting the camera…'}</p>
        : <DetectorFeedback frame={ready ? frame : null} auto={auto} stable={stable} detector={detector} />}
      {front && <p>Turn the card over to capture the back.</p>}
      <div className="guided-viewfinder">
        <div className="guided-frame" style={{ aspectRatio: frameRatio, width: `min(100%, ${420 * frameRatio}px, ${58 * frameRatio}vh)` }}>
          <video ref={videoRef} muted playsInline onLoadedMetadata={event => {
            const { videoWidth, videoHeight } = event.currentTarget;
            if (videoWidth && videoHeight) setFrameRatio(videoWidth / videoHeight);
          }} aria-label={`Live camera for card ${side}`} />
          {ready && (!pilot || frame?.status!=='detected') && <div className="guided-outline" aria-hidden="true" />}
          <FrameOverlay frame={ready ? frame : null} />
          {!pilot && ready && diagnosticEnabled && candidateOutline && <svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none"
            style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
            <polygon points={candidateOutline.map(({x,y})=>`${x*1000},${y*1000}`).join(' ')} fill="none" stroke="#ff64ff" strokeDasharray="5 4" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>}
        </div>
      </div>
      <div className="guided-actions">
        <label><input type="checkbox" checked={auto} onChange={event => { const log=currentDiagnostics(); if (log) log.lastReset='auto_mode_changed'; setAuto(event.target.checked); setStable(false); }} /> Automatic capture</label>
        {pilot&&auto&&qualityMessage.includes('Try automatic capture again')&&<button type="button" disabled={!ready || capturing || disabled} onClick={()=>setQualityAttempt(attempt=>attempt+1)}>Try automatic capture again</button>}
        <button type="button" disabled={!ready || capturing || disabled} onClick={() => capture()}>Take {side} photo manually</button>
      </div>
    </>}
    {error && (ready || shot) && <p role="alert">{error}</p>}
    <p className="guided-note">White outline: alignment guide. Green outline: detected card. Hold the camera straight above the card, keep all edges in view and use even light.</p>
    <style jsx>{`
      .guided-capture { scroll-margin-top: 72px; margin: 12px 0; padding: 14px; border: 1px solid #d2b48c; border-radius: 12px; background: #f8f6f1; }
      .guided-heading,.guided-actions { display: flex; align-items:center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
      h3 { margin: 0; font-size: 1rem; }
      p { margin: 8px 0; font-size: .85rem; }
      button { min-height: 44px; padding: 8px 12px; border: 1px solid #856a45; border-radius: 8px; background:#fff; color:#282019; font-weight: 600; }
      button:disabled { opacity: .55; }
      .guided-pilot-status { padding:10px; margin:8px 0; border-radius:8px; background:#e4f4ec; }
      .guided-viewfinder { box-shadow:0 6px 20px #28201933; position:relative; display:grid; place-items:center; min-height: 140px; background:#282019; border-radius:8px; overflow:hidden; margin: 10px 0; }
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
