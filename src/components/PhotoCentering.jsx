import {gemMintCenteringConcern} from '../../lib/preliminaryPsa.mjs';
import React, {useState} from 'react';
import {centeringAxes, measurePhotoBorders} from '../../lib/photoCentering.mjs';

import {reviewHybridCentering} from '../../lib/hybridCenteringGeometry.mjs';

export default function PhotoCentering({url,side,hybrid}) {
 const [confirmed,setConfirmed]=useState(false);
 const [axis,setAxis]=useState('horizontal');
 const [guides,setGuides]=useState({horizontal:[],vertical:[]});
 const [dimensions,setDimensions]=useState([]);
 const [cursor,setCursor]=useState({x:0.5,y:0.5});
 const points=guides[axis];
 const target=hybrid?2:4;
 const guideNames=hybrid?centeringAxes[axis].slice(1,3):centeringAxes[axis];
 function addPoint(event) {
  if (!confirmed || points.length>=target) return;
  const box=event.currentTarget.getBoundingClientRect();
  const point={x:(event.clientX-box.left)/box.width,y:(event.clientY-box.top)/box.height};
  recordPoint(point);
 }
 function recordPoint(point) {
  setGuides(current=>current[axis].length>=target?current:{...current,[axis]:[...current[axis],point]});
 }
 function moveGuide(event) {
  const shift={ArrowLeft:['x',-1],ArrowRight:['x',1],ArrowUp:['y',-1],ArrowDown:['y',1]}[event.key];
  if(event.key==='Enter'||event.key===' '){event.preventDefault();recordPoint(cursor);}
  if(!shift)return;
  event.preventDefault();
  const [key,direction]=shift;
  setCursor(current=>({...current,[key]:Math.max(0,Math.min(1,current[key]+direction*(event.shiftKey?0.05:0.005)))}));
 }
 return <details>
  <summary>Measure visible {side} borders</summary>
  <p>{hybrid?'Mark the two comparable printed borders near the middle of the card. The verified physical edges set the outer guides. Skip the measurement if the references are unclear.':'Use a straight-on photo of the full card with comparable printed borders. Skip borderless or asymmetric designs, tilted views, and edges hidden by a holder or reflections.'}</p>
  <label><input type="checkbox" checked={confirmed} onChange={event=>{setConfirmed(event.target.checked);setGuides({horizontal:[],vertical:[]});}}/> I can see comparable borders and card edges clearly.</label>
  {confirmed&&<>
   <p><label>Measurement direction <select value={axis} onChange={event=>setAxis(event.target.value)}><option value="horizontal">Left / right</option><option value="vertical">Top / bottom</option></select></label></p>
   <p role="status">{points.length<target?'Tap '+guideNames[points.length].toLowerCase()+' at the middle of this axis.':'Guide selection complete.'}</p>
   <button type="button" onClick={()=>setGuides(current=>({...current,[axis]:[]}))}>Clear current guides</button>
   <p>With a keyboard, focus the photo, move the guide with the arrow keys, and press Enter to place it. Hold Shift for larger steps.</p>
   <div style={{position:'relative',width:'fit-content',maxWidth:'100%',margin:'8px auto'}}>
    <img src={url} alt={side+' card photo for border measurement'} style={{display:'block',maxWidth:'100%',height:'auto',cursor:'crosshair'}}
     onLoad={event=>setDimensions([event.currentTarget.naturalWidth,event.currentTarget.naturalHeight])} onClick={addPoint} onKeyDown={moveGuide} tabIndex={0}/>
    <span aria-hidden="true" style={{position:'absolute',left:cursor.x*100+'%',top:cursor.y*100+'%',color:'#d5a84e',fontWeight:800,transform:'translate(-50%,-50%)',pointerEvents:'none'}}>+</span>
    {points.map(({x,y},index)=><span aria-hidden="true" key={index} style={{position:'absolute',left:x*100+'%',top:y*100+'%',width:8,height:8,borderRadius:'100%',background:'#fff5d9',border:'2px solid #171914',transform:'translate(-50%,-50%)',pointerEvents:'none'}}/>)}
   </div>
   {Object.entries(guides).filter(([,values])=>values.length===target).map(([direction,values])=>{
    const ratio=hybrid?reviewHybridCentering(hybrid,values,direction):measurePhotoBorders(values,direction,...dimensions);
    return <p key={direction} role="status">{direction==='horizontal'?'Left / right':'Top / bottom'} · {ratio?ratio.join(' / ')+(hybrid?' manually reviewed, perspective-corrected proportions':' approximate visible border proportions'):'Guides could not support a measurement. Check the order, alignment, and image detail.'}{!hybrid&&gemMintCenteringConcern(side,ratio)&&' This photo measurement suggests centering may limit Gem Mint potential. Guide accuracy and PSA discretion apply.'}</p>;
   })}
   <p>Measurements use your guides on this photo. Perspective, print design, and guide placement can change the result. They are neither verified PSA centering nor an overall grade.</p>
  </>}
 </details>;
}
