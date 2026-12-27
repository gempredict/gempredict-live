import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceCaptureQuality, measureCaptureDetail} from '../lib/captureQuality.mjs';

const corners=[{x:.2,y:.1},{x:.8,y:.1},{x:.8,y:.9},{x:.2,y:.9}];
const frame={corners};
const clear={luminance:120,score:20,issue:null};
test('waits for focus and exposure, retains the sharpest frame through natural movement',()=>{
  let state;
  for(let at=0;at<=4500;at+=250){
    const shifting={corners:corners.map(point=>({...point,x:point.x+(at%500?.025:0)}))};
    const detail={...clear,luminance:at<750?90+at/10:120,score:20+at/500};
    state=advanceCaptureQuality(state,shifting,detail,at);
    if(at<=750)assert.equal(state.retain,false);
    if(at<4500)assert.equal(state.capture,false);
  }
  assert.equal(state.capture,true);
  assert.equal(state.best.at,4500);
});
test('never freezes a uniformly soft or underlit image',()=>{
  for(const value of [15,120]){
    const detail=measureCaptureDetail({data:new Uint8ClampedArray(96*96*4).fill(value),width:96,height:96},corners);
    assert.match(detail.issue,value===15?/shadow/:/focus/);
    let state;
    for(let at=0;at<=4500;at+=250)state=advanceCaptureQuality(state,frame,detail,at);
    assert.equal(state.capture,false);
    assert.equal(state.expired,true);
  }
});
test('invalidates a retained image when the latest card disappears or jumps',()=>{
  let state;
  for(let at=0;at<=4250;at+=250)state=advanceCaptureQuality(state,frame,clear,at);
  assert.ok(state.best);
  const jump={corners:corners.map(point=>({...point,y:point.y+.18}))};
  for(const current of [null,jump]){
    const end=advanceCaptureQuality(state,current,current?clear:null,4500);
    assert.equal(end.capture,false);
    assert.equal(end.best,null);
  }
});

test('keeps detailed dark and bright art eligible and flags local detail loss',()=>{
  function raster(kind){
    const width=144,height=144;
    const data=new Uint8ClampedArray(width*height*4);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const texture=(x%4<2)!==(y%4<2);
      const value=kind==='dark'?(texture?20:54):kind==='bright'?(texture?213:253)
        :kind==='white'?255
        :kind==='glare'&&x>74&&y>74?255
        :kind==='shadow'&&x<69?12
        :texture?80:180;
      data.fill(value,4*(y*width+x),4*(y*width+x)+3);
    }
    return measureCaptureDetail({data,width,height},corners);
  }
  assert.equal(raster('dark').issue,null);
  assert.equal(raster('bright').issue,null);
  assert.equal(raster('white').lighting.overexposed,true);
  assert.match(raster('glare').issue,/Reduce reflection/);
  assert.match(raster('shadow').issue,/even light/);
});


test('exits early only after sustained quality without requiring stationary corners',()=>{
  for(const [score,expected] of [[24,1250],[20,1750]]){
    let state;
    for(let at=0;at<=expected;at+=250){
      const moving={corners:corners.map(point=>({...point,x:point.x+(at%500?.025:0)}))};
      state=advanceCaptureQuality(state,moving,{...clear,score},at);
      assert.equal(state.capture,at===expected);
    }
    assert.equal(state.early,true);
    assert.equal(state.expired,false);
  }
});

test('waits through exposure and lighting changes before using a late plateau',()=>{
  let state;
  for(let at=0;at<=2750;at+=250){
    const detail={...clear,score:24,luminance:at<=1000?100+at/50:130,
      issue:at===1500?'Reduce reflection.':null,warning:at===1750?'Check for shadows.':null};
    state=advanceCaptureQuality(state,frame,detail,at);
    assert.equal(state.capture,at===2750);
  }
  assert.equal(state.early,true);
  assert.equal(state.difficult,true);
});

test('sparse samples and continuing exposure drift cannot establish an early plateau',()=>{
  for(const [interval,drift] of [[500,0],[250,4]]){
    let state;
    for(let at=0;at<4500;at+=interval){
      state=advanceCaptureQuality(state,frame,{...clear,score:24,luminance:120+drift*at/interval},at);
      assert.equal(state.early,false);
    }
  }
});
