import {useEffect,useRef,useState} from 'react';
import {normalizeMobileImage} from '../../lib/mobileImages.mjs';

export default function SurfaceInspection({front,back,frontPreview,backPreview,alternate,onChange,disabled}){
 const [side,setSide]=useState('front');
 const [message,setMessage]=useState('');
 const [preview,setPreview]=useState(null);
 const version=useRef(0);
 useEffect(()=>{version.current++;return ()=>{version.current++;};},[front,back,side]);
 useEffect(()=>{
  setPreview(null);
  if(!alternate)return;
  const url=URL.createObjectURL(alternate.file);
  setPreview(url);
  return ()=>URL.revokeObjectURL(url);
 },[alternate]);
 async function select(event){
  const photo=event.target.files?.[0];
  event.target.value='';
  if(!photo)return;
  const attempt=++version.current;
  onChange(null);
  setMessage('Preparing alternate photo…');
  try{
   const file=await normalizeMobileImage(photo);
   if(version.current===attempt){
    setMessage('');
    onChange({side,file,front,back});
   }
  }catch{
   if(version.current===attempt)setMessage('Could not prepare the alternate photo. Retake it or skip this step.');
  }
 }
 function checkHighlight(event){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return;
  ctx.drawImage(event.currentTarget,0,0,64,64);
  const {data}=ctx.getImageData(12,12,40,40);
  let clipped=0;
  for(let i=0;i<data.length;i+=4)if(Math.min(data[i],data[i+1],data[i+2])>=249)clipped++;
  if(clipped>240)setMessage('A broad bright area may hide detail. Move the light sideways or tilt the card slightly and retake if it is a reflection.');
 }
 return <details>
  <summary>Optional surface inspection</summary>
  <p>Keep the same card and side in view. Move an ordinary lamp to one side, or tilt the card slightly until light travels across its surface. Keep all four edges visible and shift the angle if a reflection hides the area. You can skip this step.</p>
  <label>Card side <select value={side} disabled={disabled} onChange={event=>{version.current++;setSide(event.target.value);onChange(null);setMessage('');}}>
   <option value="front">Front</option><option value="back">Back</option>
  </select></label>
  <p><label>Take or retake an alternate photo <input type="file" accept="image/*" capture="environment" disabled={disabled} onChange={select}/></label></p>
  <p><label>Choose an alternate from Photos <input type="file" accept="image/*" disabled={disabled} onChange={select}/></label></p>
  {message&&<p role="status">{message}</p>}
  {preview&&<div style={{display:'flex',gap:'1rem',flexWrap:'wrap'}}>
   <figure><img src={side==='front'?frontPreview:backPreview} alt={`Standard ${side} photo`} width="140"/><figcaption>Standard photo</figcaption></figure>
   <figure><img src={preview} alt={`Alternate-angle ${side} photo`} width="140" onLoad={checkHighlight}/><figcaption>Alternate angle</figcaption></figure>
  </div>}
  {alternate&&<button type="button" disabled={disabled} onClick={()=>{version.current++;onChange(null);setMessage('');}}>Remove alternate photo</button>}
 </details>;
}
