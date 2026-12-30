// Pokemon catalogs can omit leading zero padding. Both parts of a printed
// fraction must agree. Keep alphanumeric and sports numbers literal.
export function marketCollectorNumberKey(value,category) {
 const compact=String(value??'').replace(/^#\s*/,'').replace(/\s/g,'').toUpperCase();
 return category==='pokemon'&&/^\d{1,4}\/\d{1,4}$/.test(compact)
  ?compact.split('/').map(part=>String(Number(part))).join('/')
  :compact;
}
