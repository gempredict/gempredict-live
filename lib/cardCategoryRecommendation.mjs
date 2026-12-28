// The existing response already carries these fields. A proposal helps the
// collector review routing but never changes the category or verifies identity.
const key=value=>typeof value==='string'?value.normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase():'';
const sports=new Set(['baseball','basketball','football','american football','soccer','hockey','ice hockey','tennis','golf','wrestling','boxing','cricket','rugby','motorsport','mma','formula 1']);
const games=new Map([
 ['pokemon','pokemon'],['pokemon tcg','pokemon'],['pokemon trading card game','pokemon'],
 ['one piece','onepiece'],['one piece card game','onepiece'],
 ['magic: the gathering','mtg'],['magic the gathering','mtg'],
 ['yu-gi-oh!','yugioh'],['yu-gi-oh','yugioh'],['dragon ball super card game','dragonball'],
]);
export function recommendCardCategory(selected, vision){
 const sport=sports.has(key(vision?.identifiedSport));
 const game=games.get(key(vision?.identifiedFranchise));
 if(!sport&&!game)return null;
 if(sport&&game)return {selected,recommended:null,status:'confirmation_required'};
 const recommended=sport?'sports':game;
 return {selected,recommended,
  status:selected===recommended?'agreement':'confirmation_required'};
}
