import React,{useState,useEffect} from 'react';
import {captureCenteringFor} from '../../lib/captureCentering.mjs';
import PhotoCentering from './PhotoCentering.jsx';
export default function ReportPhotos({photos,hybridCentering}){
 const [side,setSide]=useState(photos?.front||!photos?.back?'front':'back'),[urls,setUrls]=useState({}),[failed,setFailed]=useState({}),[verified,setVerified]=useState({});
 const hybrid=hybridCentering?.find(row=>row.side===side);
 useEffect(()=>{
  const next={};
  for(const view of ['front','back']){
   if(photos?.[view] instanceof Blob&&photos[view].type==='image/jpeg')next[view]=URL.createObjectURL(photos[view]);
  }
  setUrls(next);
  setFailed({});
  let active=true;
  async function bindReviewPhotos(){
   const matches={};
   for(const row of hybridCentering??[]){
    const photo=photos?.[row.side];
    if(!photo||!row.transform||!row.preparedSha256||!globalThis.crypto?.subtle)continue;
    try{
     const digest=await crypto.subtle.digest('SHA-256',await photo.arrayBuffer());
     const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
     if(hash===row.preparedSha256)matches[row.side]={photo,row};
    }catch{
     // The independent photo-guide tool remains available without HC1.
    }
   }
   if(active)setVerified(matches);
  }
  if(hybridCentering?.length)void bindReviewPhotos();
  return ()=>{
   active=false;
   Object.values(next).forEach(url=>URL.revokeObjectURL(url));
  };
 },[photos,hybridCentering]);
 const centering=captureCenteringFor(photos?.[side]);
 const available=urls[side]&&!failed[side];
 if(!photos)return <section className="gp-report-photo gp-photo-empty" aria-label="Submitted card photographs" style={{padding:14,background:'#f5f3ee',border:'1px solid #e3e0d8',borderRadius:14,color:'#66695f'}}><p style={{fontSize:13,margin:0}}>Photo unavailable</p><details style={{fontSize:11,marginTop:8}}><summary>Photo availability</summary><p>Submitted photos are not retained in saved or restored reports. Re-upload to view them. No catalog artwork is substituted.</p></details></section>;
 return <section className={available?'gp-report-photo':'gp-report-photo gp-photo-empty'} aria-label="Submitted card photographs" style={{padding:14,background:'#f5f3ee',border:'1px solid #e3e0d8',borderRadius:14,color:'#171914'}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:available?12:4}}><span style={{fontSize:11,color:'#66695f'}}>Your photograph</span><div style={{display:'flex',gap:4}}>{['front','back'].map(s=><button type="button" key={s} aria-pressed={side===s} onClick={()=>setSide(s)} style={{padding:'8px 12px',minHeight:44,border:side===s?'1px solid #7b6740':'1px solid transparent',borderRadius:8,background:side===s?'#fff5d9':'transparent',color:side===s?'#835419':'#5e6355',fontSize:12}}>{s==='front'?'Front':'Back'}</button>)}</div></div>
  {available?<img src={urls[side]} alt={`${side==='front'?'Front':'Back'} submitted card photograph`} onError={()=>setFailed(f=>({...f,[side]:true}))} style={{display:'block',width:'100%',maxHeight:360,objectFit:'contain',imageOrientation:'from-image',borderRadius:8}}/>:<p style={{fontSize:14,margin:'10px 0',color:'#62675b'}}>Photo unavailable</p>}
  {hybrid&&<p><strong>Experimental hybrid centering</strong> · {hybrid.status==='automatic'
   ?`Automatic · left/right ${hybrid.horizontal.join(':')} · top/bottom ${hybrid.vertical.join(':')}`
   : 'Automatic measurement unavailable.'} Separate from grade eligibility.</p>}
  {centering && <p><strong>Confirmed camera centering</strong> · {centering.method} · {centering.adjusted?'Owner-adjusted borders':'Automatic borders reviewed by owner'} · left/right {centering.horizontal.join(':')} · top/bottom {centering.vertical.join(':')}. Session only. Separate from Gemini and PSA eligibility.</p>}
  {Object.entries(urls).filter(([view])=>!failed[view]).map(([view,url])=>{
   const binding=verified[view];
   const row=hybridCentering?.find(result=>result.side===view);
   const review=binding?.photo===photos?.[view]&&binding?.row===row?row:null;
   return <div key={url} hidden={view!==side}><PhotoCentering key={review?.preparedSha256??'legacy'}
    url={url} side={view} hybrid={review}/></div>;
  })}
  <details style={{fontSize:11}}><summary>Photo privacy &amp; availability</summary><p>{photos?.[side]?'Your submitted photograph · session only.':photos?'This photograph was not supplied.':'Submitted photos are not retained in saved or restored reports. Re-upload to view them.'} No catalog artwork is substituted.</p></details>
 </section>;
}
