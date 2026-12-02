// Measurements come from collector-selected guides on the displayed photo.
// They are border proportions in that view, with no perspective correction.
export const centeringAxes = {
 horizontal: ['Left card edge', 'Left printed border', 'Right printed border', 'Right card edge'],
 vertical: ['Top card edge', 'Top printed border', 'Bottom printed border', 'Bottom card edge'],
};

export function measurePhotoBorders(points, axis, width, height) {
 if (!Object.hasOwn(centeringAxes,axis) || points?.length !== 4 ||
     !Number.isFinite(width) || !Number.isFinite(height) || Math.min(width,height)<512) return null;
 if (!points.every(point=>[point?.x,point?.y].every(value=>Number.isFinite(value)&&value>=0&&value<=1))) return null;
 const along = axis==='horizontal'?'x':'y';
 const across = axis==='horizontal'?'y':'x';
 const cross = points.map(point=>point[across]);
 if (Math.max(...cross)-Math.min(...cross)>0.03) return null;
 const positions = points.map(point=>point[along]*(along==='x'?width:height));
 if (!positions.slice(1).every((value,index)=>value>positions[index])) return null;
 const first = positions[1]-positions[0], second = positions[3]-positions[2];
 if (Math.min(first,second)<8) return null;
 const firstPercent = Math.round(100*first/(first+second));
 return [firstPercent,100-firstPercent];
}

// No verified current PSA standard or supported whole-card severity-to-grade
// mapping is available in this release. Neither manual ratios nor model
// observations grant eligibility for an overall grade.
export function psaEstimateEligibility(assessment) {
 const rows=assessment?.rows||[];
 const blockers=['current_psa_standards_unverified','condition_to_grade_mapping_unavailable'];
 if (!rows.length||rows.some(row=>row.front.needsInspection||row.back.needsInspection))
  blockers.unshift('incomplete_photo_evidence');
 return {
  eligible:false,
  range:null,
  blockers,
  explanation:blockers[0]==='incomplete_photo_evidence'
   ? 'Inspect the missing or obscured areas before estimating a PSA grade.'
   : 'An overall PSA range needs reliable centering and a supported way to judge defect severity against current PSA standards.',
 };
}
