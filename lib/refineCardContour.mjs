// Fit physical edges near a coarse OpenCV quadrilateral. Every fitted line
// needs independently supported transitions spanning the length of its side.
export function refineCardContour({data,width,height}, corners, trace) {
  const lines=[];
  for (let side=0; side<4; side++) {
    const a=corners[side], b=corners[(side+1)%4];
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    const dx=(b.x-a.x)/length, dy=(b.y-a.y)/length;
    const radius=Math.min(24,Math.max(6,Math.round(length*.07)));
    const probes=[];
    for (let i=0;i<21;i++) {
      const u=length*(.08+.84*i/20);
      const x=a.x+dx*u, y=a.y+dy*u;
      const offsets=[];
      function stripe(offset) {
        const rgb=[0,0,0];
        for (const shift of [-2,0,2]) {
          const px=Math.round(x+dx*shift-dy*offset), py=Math.round(y+dy*shift+dx*offset);
          if(px<0||py<0||px>=width||py>=height) return null;
          const start=4*(py*width+px);
          for(let channel=0;channel<3;channel++) rgb[channel]+=data[start+channel]/3;
        }
        return rgb;
      }
      const stripes=Array.from({length:2*radius+7},(_,j)=>stripe(j-radius-3));
      for (let offset=-radius;offset<=radius;offset++) {
        const left=stripes[offset+radius],right=stripes[offset+radius+6];
        if (!left || !right) continue;
        const delta=right.map((value,channel)=>value-left[channel]);
        const score=Math.max(...delta.map(Math.abs));
        if(score<24) continue;
        const nearLeft=stripes[offset+radius+2], nearRight=stripes[offset+radius+4];
        const peak=Math.max(...nearRight.map((value,channel)=>Math.abs(value-nearLeft[channel])));
        offsets.push({offset,score:score+peak*.35});
      }
      offsets.sort((p,q)=>q.score-p.score||Math.abs(p.offset)-Math.abs(q.offset));
      // A broad peak must not occupy both slots.
      const best=offsets[0], second=best&&offsets.find(p=>Math.abs(p.offset-best.offset)>5);
      probes.push({u,offsets:second?[best,second]:best?[best]:[]});
    }
    let best=null;
    for(let i=0;i<7;i++) for(let j=14;j<21;j++) {
      for(const first of probes[i].offsets) for(const last of probes[j].offsets) {
        const slope=(last.offset-first.offset)/(probes[j].u-probes[i].u);
        if(Math.abs(slope)>.18) continue;
        const intercept=first.offset-slope*probes[i].u;
        const support=probes.map(({u,offsets})=>offsets.find(p=>Math.abs(p.offset-u*slope-intercept)<=2));
        const coverage=[0,7,14].map(start=>support.slice(start,start+7).filter(Boolean).length);
        if(coverage.some(value=>value<5)) continue;
        const score=support.reduce((sum,p)=>sum+(p?Math.min(p.score,90)-Math.abs(p.offset)*1.5:0),0);
        if(!best||score>best.score) best={slope,intercept,coverage,score};
      }
    }
    if(trace) (trace.edgeRefinement??=[]).push(best?{side,coverage:best.coverage,slope:best.slope,offset:best.intercept}:{side,reason:'insufficient_distributed_edge_support'});
    if(!best) return null;
    lines.push({x:a.x-dy*best.intercept,y:a.y+dx*best.intercept,dx:dx-dy*best.slope,dy:dy+dx*best.slope});
  }
  const result=lines.map((b,i)=>{
    const a=lines[(i+3)%4], determinant=a.dx*b.dy-a.dy*b.dx;
    if(Math.abs(determinant)<.4) return null;
    const t=((b.x-a.x)*b.dy-(b.y-a.y)*b.dx)/determinant;
    return {x:a.x+t*a.dx,y:a.y+t*a.dy};
  });
  return result.every((p,i)=>p&&Math.hypot(p.x-corners[i].x,p.y-corners[i].y)<=32)?result:null;
}
