const types=new Set(['none','scratch','smudge','fingerprint','staining','dent','print_line','whitening','edge_wear','corner_damage']);
const locations=new Set(['top_left','top','top_right','left','center','right','bottom_left','bottom','bottom_right']);
const extents=new Set(['point','localized','extended','unknown']);
const visibility=new Set(['visible','possible','unassessable']);
const confidence=new Set(['low','medium','high','unknown']);
const treatment=new Set(['residue_suspected','damage_suspected','uncertain','not_applicable']);
const treatmentsForResidue=new Set(['smudge','fingerprint','staining']);

export function readExperimentalDefects(rows,sides,alternateSides,uncertainSides=[],reportIssue){
 const groups=new Map();
 if(rows===undefined)return [];
 if(!Array.isArray(rows)||rows.length>20){
  reportIssue?.(Array.isArray(rows)?'defect_row_limit':'defect_collection_type');
  return [];
 }
 for(const row of rows){
  if(typeof row!=='string'||row.length>190){
   reportIssue?.('defect_row_text');
   continue;
  }
  const fields=row.split('|').map(value=>value.trim());
  if(fields.length!==10){
   reportIssue?.('defect_field_count');
   continue;
  }
  const [id,side,location,type,extent,visible,severity,certainty,kind,view]=fields;
  if(!/^[1-9]\d?$/.test(id)||!sides.includes(side)||uncertainSides.includes(side)||
    !locations.has(location)||!types.has(type)||!extents.has(extent)||!visibility.has(visible)||
    !confidence.has(certainty)||!treatment.has(kind)||!['primary','alternate'].includes(view)||
    (view==='alternate'&&!alternateSides.includes(side))||
    (kind==='residue_suspected'&&!treatmentsForResidue.has(type))){
   reportIssue?.('defect_metadata_or_provenance');
   continue;
  }
  const score=/^[0-4]$/.test(severity)?Number(severity):null;
  if((severity!=='unknown'&&score===null)||(visible!=='visible'&&score!==null)||
    (score===0&&type!=='none')||(type==='none'&&(score!==0||kind!=='not_applicable'))||
    (visible==='unassessable'&&certainty!=='unknown')){
   reportIssue?.('defect_severity_or_confidence');
   continue;
  }
  const key=JSON.stringify([id,side,location,type,extent,visible,score,certainty,kind]);
  const group=groups.get(key)||{markId:Number(id),side,location,type,extent,visibility:visible,
    severity:score,confidence:certainty,treatment:kind,supportingViews:[]};
  if(!group.supportingViews.includes(view))group.supportingViews.push(view);
  groups.set(key,group);
 }
 return [...groups.values()];
}
