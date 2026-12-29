import { measurePhotoBorders } from './photoCentering.mjs';

export function projectCenteringPoint(matrix, {x,y}) {
 const [a,b,c,d,e,f,g,h,i] = matrix;
 const w = g*x+h*y+i;
 return {x:(a*x+b*y+c)/w,y:(d*x+e*y+f)/w};
}

export function reviewHybridCentering(reading, points, axis) {
 if (!reading?.transform || !['automatic','printed_border_unconfirmed'].includes(reading.status)) return null;
 // The verified physical frame supplies the outer edges. The reviewer
 // supplies only the two comparable printed references.
 if (points?.length!==2 || !points.every(point=>[point.x,point.y].every(value=>
  Number.isFinite(value)&&value>=0&&value<=1))) return null;
 const inner=points.map(point=>projectCenteringPoint(reading.transform,point));
 const across=axis==='horizontal'?'y':'x';
 const along=axis==='horizontal'?'x':'y';
 if(inner.some(point=>point[across]<.35||point[across]>.65))return null;
 const outer=value=>({[along]:value,[across]:(inner[0][across]+inner[1][across])/2});
 return measurePhotoBorders([outer(0),...inner,outer(1)],axis,reading.cardWidth,reading.cardHeight);
}
