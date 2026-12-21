import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectCardFrame } from '../lib/cardCaptureGeometry.mjs';

// Synthetic color rasters with known outer and inner geometry. No provider
// requests, private card photos or claims of field accuracy.
const straight = [[94, 41], [314, 41], [314, 349], [94, 349]];
function synthetic({ corners = straight, border = [.08, .04, .04, .08], borderless = false,
  reflected = false, occluded = false, inverted = false, soft = false } = {}) {
  const width = 400, height = 400, data = new Uint8ClampedArray(width * height * 4);
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const at = (u, v) => mix(mix(corners[0], corners[1], u), mix(corners[3], corners[2], u), v);
  const [l, r, t, b] = border;
  const inner = [at(l,t),at(1-r,t),at(1-r,1-b),at(l,1-b)];
  const inside = (poly, x, y) => poly.every(([a, b], i) => {
    const [c, d] = poly[(i + 1) % 4];
    return (c - a) * (y - b) - (d - b) * (x - a) >= 0;
  });
  const background = inverted ? 220 : 25;
  const printing = inverted ? 52 : 214;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let shade = background + 9 * Math.sin(x / 90) + 5 * Math.sin(y / 54);
    if (inside(corners,x,y)) shade = printing;
    if (!borderless && inside(inner,x,y)) shade = inverted ? 135 : 82;
    if (reflected && (x-204)**2+(y-159)**2 < 22**2) shade = 255;
    if (occluded && x < 144 && y > 250) shade = background;
    if (soft) {
      const edge = Math.min(x - 94, 314 - x, y - 41, 349 - y);
      if (Math.abs(edge) <= 4) shade = background + (printing - background) * (edge + 4) / 8;
    }
    data.set([shade, shade, shade, 255], 4 * (y * width + x));
  }
  return { data, width, height };
}
const inspect = options => inspectCardFrame(synthetic(options), 1920, 1920, true);
const close = (value, target, tolerance) => assert.ok(Math.abs(value - target) <= tolerance, `${value} differs from ${target}`);
test('straight off-center printing yields independent ratios and measured outer geometry', () => {
  for (const inverted of [false, true]) {
    const result = inspect({ inverted });
    assert.equal(result.status, 'detected');
    result.corners.forEach(({x,y},i)=>{
      close(x * 400, straight[i][0], 2);
      close(y * 400, straight[i][1], 2);
    });
    close(result.occupancy, 220 * 308 / 160000, .012);
    close(result.cardWidth, 220 * 4.8, 12);
    close(result.cardHeight, 308 * 4.8, 12);
    close(result.centering?.horizontal?.[0], 67, 3);
    close(result.centering?.vertical?.[0], 33, 3);
    assert.equal(result.centering.border.length, 4);
  }
});
test('angled framing detects perspective and withholds border ratios', () => {
  const result = inspect({corners:[[118,45],[285,56],[320,348],[87,349]]});
  assert.equal(result.status, 'detected');
  assert.equal(result.tilted, true);
  assert.equal(result.centering, undefined);
});
test('bright patch warns without claiming reflection certainty or producing ratios', () => {
  const result = inspect({reflected:true});
  assert.equal(result.status, 'detected');
  assert.equal(result.brightPatch, true);
  assert.equal(result.centering, undefined);
});
test('a clipped or obscured frame withholds the full-card outline and centering', () => {
  for (const options of [{ occluded:true }, { corners:[[-15,41],[205,41],[205,349],[-15,349]] }]) {
    assert.deepEqual(inspect(options), { status:'unconfirmed' });
  }
});
test('borderless designs support framing independently of printed-border measurement', () => {
  const result = inspect({borderless:true});
  assert.equal(result.status, 'detected');
  assert.equal(result.centering, undefined);
});
test('diffuse boundaries either fail detection or withhold centering and flag soft edges', () => {
  const result = inspect({soft:true});
  assert.ok(result.status === 'unconfirmed' || result.softEdges, JSON.stringify(result));
  assert.equal(result.centering, undefined);
});

test('OpenCV verifies a quadrilateral and hands-free capture needs consecutive stable frames', async () => {
  const { default: module } = await import('@techstark/opencv-js');
  const { cardContour, stableCardWindow } = await import('../lib/cardContour.mjs');
  const { cv } = await new Promise(resolve => {
    if (typeof module.findContours === 'function') resolve({ cv:module });
    else module.onRuntimeInitialized = () => resolve({ cv:module });
  });
  const image = synthetic();
  const trace = {};
  const polygon = cardContour(cv, image, trace);
  assert.ok(trace.contourCount > 0);
  assert.ok(trace.contourReasons.candidate > 0);
  assert.equal(polygon?.length, 4);
  const frame = inspectCardFrame(image, 1920, 1920, true, polygon, trace);
  assert.equal(trace.geometry, 'passed');
  assert.equal(trace.printedBorders.status, 'measured');
  assert.deepEqual(frame, inspectCardFrame(image, 1920, 1920, true, polygon));
  assert.equal(frame.status, 'detected');
  assert.equal(cardContour(cv, synthetic({ occluded:true })), null);
  let window = null;
  for (const now of [0,250,500,750]) {
    window = stableCardWindow(window, frame, now);
    assert.equal(window?.ready, false);
  }
  assert.equal(stableCardWindow(window, frame, 1000)?.ready, true);
  assert.equal(stableCardWindow(window, frame, 1600)?.ready, false);
  assert.equal(stableCardWindow(window, {...frame, brightPatch:true}, 1000), null);
  const moved = {...frame, corners:frame.corners.map(p=>({...p,x:p.x+.02}))};
  assert.equal(stableCardWindow(window, moved, 1000, trace)?.frames, 1);
  assert.equal(trace.reset, 'corner_motion');
});

test('optional border adjustments recompute ratios and stay attached to the exact prepared photo', async () => {
  const { adjustCaptureBorders, rememberCaptureCentering, captureCenteringFor } = await import('../lib/captureCentering.mjs');
  const frame = inspect({});
  const updated = adjustCaptureBorders(frame, [.10,.05,.08,.08]);
  assert.deepEqual(updated.horizontal, [67,33]);
  assert.deepEqual(updated.vertical, [50,50]);
  const prepared = new Blob(['synthetic photo']);
  rememberCaptureCentering(prepared, updated);
  assert.equal(captureCenteringFor(prepared), updated);
  assert.equal(captureCenteringFor(prepared.slice()), undefined);
});

test('physical edge refinement repairs a bad coarse corner and withholds an obscured side', async () => {
  const {refineCardContour}=await import('../lib/refineCardContour.mjs');
  const coarse=straight.map(([x,y],i)=>({x:x+(i===3?-17:0),y:y+(i===2?-4:0)}));
  const trace={};
  const raster=synthetic();
  assert.equal(inspectCardFrame(raster,1920,1920,false,coarse).status,'unconfirmed');
  const refined=refineCardContour(raster,coarse,trace);
  assert.equal(refined?.length,4);
  refined.forEach(({x,y},i)=>{
    close(x,straight[i][0],3);
    close(y,straight[i][1],3);
  });
  assert.equal(inspectCardFrame(raster,1920,1920,false,refined,trace,true).status,'detected');
  assert.equal(refineCardContour(synthetic({occluded:true}),coarse),null);
});

test('opponent color recovers a card with an almost isoluminant background', async () => {
  const {initializeOpenCv}=await import('../lib/openCvCapture.mjs');
  const {detectCardFrame}=await import('../lib/detectCardFrame.mjs');
  const {cv}=await initializeOpenCv();
  const raster=synthetic({borderless:true});
  for (let y=0;y<raster.height;y++) for(let x=0;x<raster.width;x++) {
    const inside=x>=94&&x<=314&&y>=41&&y<=349;
    raster.data.set(inside?[98,100,210,255]:[118,118,118,255],4*(y*raster.width+x));
  }
  const trace={};
  const result=detectCardFrame(cv,raster,1920,1920,true,trace);
  assert.equal(result.contourVerified,true);
  assert.equal(trace.mode,'blue_green');
  assert.equal(result.centering,undefined);
});

test('tracking rechecks current edges, bounds the overlay, and resets on lost evidence or motion', async()=>{
  const {initializeOpenCv}=await import('../lib/openCvCapture.mjs');
  const {trackCardFrame}=await import('../lib/trackCardFrame.mjs');
  const {stableCardWindow}=await import('../lib/cardContour.mjs');
  const {cv}=await initializeOpenCv();
  let state=null, sequence=null;
  const shifts=[0,1,-1,2,0,1];
  for(const [i,shift] of shifts.entries()){
    const raster=synthetic({corners:straight.map(([x,y])=>[x+shift,y])});
    const trace={};
    const result=trackCardFrame(cv,raster,1920,1920,i*250,state,trace);
    assert.equal(result.frame.contourVerified,true);
    if(i>0&&i<4) assert.equal(trace.temporal.source,'refitted_prior');
    assert.ok(result.overlay.every((p,j)=>Math.hypot(p.x-result.frame.corners[j].x,p.y-result.frame.corners[j].y)<=.00901));
    state=result.state;
    sequence=stableCardWindow(sequence,result.frame,i*250);
    if(i<4)assert.equal(sequence?.ready,false);
  }
  assert.equal(sequence?.ready,true);
  const hidden=trackCardFrame(cv,synthetic({occluded:true}),1920,1920,1500,state);
  assert.equal(hidden.frame.contourVerified,false);
  assert.equal(hidden.state,null);
  const moved=trackCardFrame(cv,synthetic({corners:straight.map(([x,y])=>[x+24,y])}),1920,1920,1500,state);
  assert.equal(stableCardWindow(sequence,moved.frame,1500)?.ready??false,false);
  const expiredTrace={};
  trackCardFrame(cv,synthetic(),1920,1920,3000,state,expiredTrace);
  assert.equal(expiredTrace.temporal?.source,'global_contour');
});

test('pilot corners preserve physical aspect for a rotated card and discard changed scenes',async()=>{
 const {pilotCorners,samePilotScene}=await import('../lib/geminiCapturePilot.mjs');
 const angle=Math.PI/3;
 const points=[[330,260],[470,260],[470,456],[330,456]].map(([x,y])=>{
  const dx=x-400,dy=y-358;
  return [(358+dx*Math.sin(angle)+dy*Math.cos(angle))*1000/800,
    (400+dx*Math.cos(angle)-dy*Math.sin(angle))*1000/800];
 });
 const corners=pilotCorners(points,800,800);
 const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 assert.ok(Math.abs(distance(corners[0],corners[1])/distance(corners[1],corners[2])-5/7)<.001);
 assert.equal(pilotCorners(Array(4).fill(points[0]),800,800),null);
 const before=new Uint8ClampedArray(96*96*4).fill(90);
 const changed=before.slice();
 for(let y=12;y<24;y++)for(let x=12;x<24;x++)changed[4*(y*96+x)]=150;
 assert.equal(samePilotScene(before,before),true);
 assert.equal(samePilotScene(before,changed),false);
});

test('pilot JPEG preparation lowers quality before resizing and reports bounded payload failures',async()=>{
 const {preparePilotJpeg}=await import('../lib/capturePilotJpeg.mjs');
 const canvas=encode=>({width:0,height:0,getContext:()=>({drawImage(){}}),toDataURL(type,quality){
  return 'data:image/jpeg;base64,'+'A'.repeat(encode(this.width,quality));
 }});
 const video={videoWidth:1920,videoHeight:1920};
 const resized=preparePilotJpeg(video,canvas(()=>320004),()=>canvas(w=>w<800?280000:320004));
 assert.equal(resized.jpeg.length,280000);
 assert.equal(resized.detail.snapshotWidth,800);
 assert.deepEqual(resized.detail.attempts.map(x=>[x.width,x.quality,x.base64Length]),[
  [800,.86,320004],[800,.76,320004],[800,.66,320004],[680,.86,280000],
 ]);
 const failed=preparePilotJpeg(video,canvas(()=>320004),()=>canvas(()=>320004));
 assert.equal(failed.reason,'jpeg_exceeds_payload_limit');
 assert.equal(failed.detail.attempts.length,12);
 const bad=canvas(()=>1);
 bad.toDataURL=()=>{throw Error('camera failure');};
 assert.equal(preparePilotJpeg(video,bad).reason,'jpeg_encode_failed');
});

test('pilot localization distinguishes abstention, malformed JSON and invalid coordinates',async()=>{
 const {parseCapturePilotResponse}=await import('../lib/capturePilotResponse.mjs');
 const parse=text=>parseCapturePilotResponse({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]},800,800);
 assert.equal(parse('{"points_yx":null}').error,'corners_unavailable');
 assert.equal(parse('{').error,'malformed_json');
 assert.equal(parse('{"points_yx":[[200,200],[200,200],[400,400],[400,200]]}').error,'invalid_coordinates');
 const points=[[200,200],[200,400],[500,400],[500,200]];
 assert.deepEqual(parse(JSON.stringify({points_yx:points})),{points});
 assert.equal(parseCapturePilotResponse({candidates:[{finishReason:'MAX_TOKENS'}]},800,800).error,'generation_incomplete');
});
