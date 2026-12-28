import {useEffect,useRef,useState} from 'react';
import {normalizeMobileImage} from '../../lib/mobileImages.mjs';
import {downloadScannerFile} from '../../lib/scannerDiagnosticExport.mjs';

function Angle({file,slot,side,onChange,disabled}){
 const [url,setUrl]=useState(null);
 const [message,setMessage]=useState('');
 const sequence=useRef(0);
 useEffect(()=>()=>{sequence.current++;},[]);
 useEffect(()=>{
  if(!file){setUrl(null);return;}
  const next=URL.createObjectURL(file.prepared);
  setUrl(next);
  return ()=>URL.revokeObjectURL(next);
 },[file]);
 async function select(event){
  const source=event.target.files?.[0];
  event.target.value='';
  if(!source)return;
  const run=++sequence.current;
  onChange(null);
  setMessage('Preparing photo…');
  try{
   const prepared=await normalizeMobileImage(source);
   if(run===sequence.current){onChange({original:source,prepared});setMessage('');}
  }catch{
   if(run===sequence.current)setMessage('Could not prepare this photo. Retake it or choose another.');
  }
 }
 const label=`${side} angle ${slot+1}`;
 return <fieldset>
  <legend>{label}</legend>
  <label>Capture or retake {label} <input type="file" accept="image/*" capture="environment" disabled={disabled} onChange={select}/></label>
  <label>Upload {label} <input type="file" accept="image/*" disabled={disabled} onChange={select}/></label>
  {url&&<img src={url} alt={label} width="140"/>}
  {file&&<>
    <button type="button" onClick={()=>downloadScannerFile(file.original,file.original.name)}>Download original {label}</button>
    <button type="button" disabled={disabled} onClick={()=>{sequence.current++;onChange(null);setMessage('');}}>Remove {label}</button>
  </>}
  {message&&<p role="status">{message}</p>}
 </fieldset>;
}

export default function SurfaceInspection({front,back,frontPreview,backPreview,review,onChange,preflight,disabled,uploadStatus,originalFront,originalBack}){
 function change(side,patch){
  onChange(current=>{
   const same=current?.front===front&&current?.back===back;
   const initial=()=>({files:[null,null],reviews:[{},{}],selected:null});
   const sides=same?current.sides:{front:initial(),back:initial()};
   return {front,back,sides:{...sides,[side]:patch(sides[side])}};
  });
 }
 return <>
  {uploadStatus&&<p role="status">{uploadStatus}</p>}
  {preflight&&<div role="status">
   <p>Alternate photo check complete. Review these results before selecting Full Analysis again.</p>
   <p>Photos planned for Gemini:</p>
   <ol>{preflight.plan.map(item=><li key={item.side+item.role}>
    {item.side==='front'?'Front':'Back'} {item.role==='primary'?'primary photo (full-frame evidence)':item.role==='primary_crop'
     ?`crop from the primary photo (${item.selection==='manual'?'manual override':'no qualifying alternate selected'})`
     :`alternate angle ${item.slot} (${item.selection==='manual'?'manual override':'automatic selection'})`}
   </li>)}</ol>
   <ul>{preflight.results.map(item=><li key={item.side+item.slot}>
    {item.side==='front'?'Front':'Back'} angle {item.slot}: {item.selected?'Selected.':item.included?'Usable, but not selected.':({
     primary_reference_unverified:'Excluded. The primary photo could not provide a verified card reference.',
     insufficient_matching_detail:'Excluded. Keep more recognizable, focused detail in view.',
     card_side_link_unverified:'Excluded. Show more printed detail from the same card and side.',
     linked_region_too_small:'Excluded. Show a larger shared area of the card.',
     insufficient_illuminated_regions:'Excluded. Shift the light to reveal more of the surface.',
     insufficient_sharp_surface_detail:'Excluded. Let autofocus settle and retake.',
    })[item.reason]||'Excluded. The optional photo could not be checked.'}
    {item.included&&item.metrics&&` ${item.metrics.usableRegions} usable linked regions. ${item.metrics.complementaryRegions} sampled regions with clearer detail than the primary.`}
   </li>)}</ul>
   <p>Excluded photos remain available for manual review. This check has made no Gemini request.</p>
  </div>}
  <details>
  <summary>Optional surface inspection</summary>
  {!preflight&&<p>When any alternate exists, the first Full Analysis tap checks the photos without Gemini and chooses a usable supplement per side. Review the result before submitting the analysis.</p>}
  <p>Keep recognizable printing from the same side in view, even when you move closer to a mark. Move an ordinary lamp to one side or tilt the card gently. For a second angle, move the light in another direction to uncover areas hidden by reflections or shadows.</p>
  <p>Compare each angle with its standard photo. Override the automatic choice if another angle reveals the clearest additional areas or suspected marks. Check fine print for focus and look for even light around the area. If a different mark is visible only in the unsent angle, keep that photo for manual review. The current analysis has one supplemental slot per side.</p>
  {['front','back'].map(side=>{
   const state=review?.sides[side];
   const ranked=state?.reviews.flatMap((item,index)=>state.files[index]&&Object.keys(item).length?
    [{index,score:Number(!!item.additional)*4+Number(!!item.sharp)+Number(!!item.clearLight)}]:[])
    .sort((a,b)=>b.score-a.score)||[];
   const suggested=ranked[0]?.score>0&&ranked[0].score!==(ranked[1]?.score??0)?ranked[0].index:null;
   return <fieldset key={side}>
    <legend>{side==='front'?'Front':'Back'} comparison</legend>
    <figure><img src={side==='front'?frontPreview:backPreview} alt={`Standard ${side} photo`} width="140"/><figcaption>Primary photo</figcaption></figure>
    {(side==='front'?originalFront:originalBack)&&<button type="button" onClick={()=>{
      const original=side==='front'?originalFront:originalBack;
      downloadScannerFile(original,original.name);
    }}>Download original primary {side}</button>}
    {[0,1].map(slot=><div key={slot}>
      <Angle slot={slot} side={side} file={state?.files[slot]} disabled={disabled}
        onChange={file=>change(side,previous=>{
         const files=[...previous.files],reviews=[...previous.reviews];
         files[slot]=file;
         reviews[slot]={};
         return {...previous,files,reviews,selected:previous.selected===slot?null:previous.selected};
        })}/>
      {state?.files[slot]&&<fieldset>
       <legend>Review angle {slot+1}</legend>
       {[['sharp','Fine print is sharp'],['clearLight','The area is lit without a blocking reflection'],['additional','Shows an area or mark missing from the primary photo']].map(([criterion,label])=><label key={criterion}>
        <input type="checkbox" disabled={disabled} checked={!!state.reviews[slot][criterion]}
          onChange={event=>{
           const checked=event.target.checked;
           change(side,previous=>{
            const reviews=[...previous.reviews];
            reviews[slot]={...reviews[slot],[criterion]:checked};
            return {...previous,reviews};
           });
          }}/> {label}
       </label>)}
      </fieldset>}
    </div>)}
    {suggested!==null&&<p>Suggested from your review: angle {suggested+1}. Choose which angle to send.</p>}
    {state?.reviews.every(item=>item.additional)&&<p role="status">Both angles show additional evidence. Review the unsent angle manually before relying on this analysis.</p>}
    <label>Send supplemental {side} view <select disabled={disabled} value={state?.selected??''} onChange={event=>{
     const value=event.target.value;
     change(side,previous=>({...previous,selected:value===''?null:value==='primary'?'primary':Number(value)}));
    }}>
     <option value="">Choose automatically after review</option>
     <option value="primary">Use primary and its eligible crop only</option>
     {state?.files.map((file,slot)=>file&&<option key={slot} value={slot}>Angle {slot+1}</option>)}
    </select></label>
    {state?.files.some(Boolean)&&<p role="status">At most one alternate per side is sent after review. Other angles stay available here for review.</p>}
   </fieldset>;
  })}
 </details></>;
}
