import {MAX_IMAGE_BYTES, MAX_UPLOAD_BYTES, imageDimensions, imageKind} from '../../lib/analysisPhotoContract.mjs';
import {projectNativeReport} from './reportProjection.mjs';

export const scanCategories = Object.freeze({pokemon:'Pokémon',sports:'Sports'});
const formats = {jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};

export async function prepareNativePair(photos, readPhoto) {
  if (!photos?.front || !photos?.back || photos.front.uri === photos.back.uri) throw Error('distinct_photos_required');
  const prepared = {};
  for (const side of ['front','back']) {
    const photo = photos[side];
    const {width,height} = imageDimensions(photo.width,photo.height);
    if (width !== photo.width || height !== photo.height) throw Error('photo_needs_preparation');
    const bytes = await readPhoto(photo,MAX_IMAGE_BYTES);
    if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > MAX_IMAGE_BYTES) throw Error('photo_needs_preparation');
    const kind = imageKind(bytes.subarray(0,64));
    if (!Object.hasOwn(formats,kind)) throw Error('unsupported_photo_format');
    prepared[side] = {bytes, mimeType:formats[kind], filename:side+'.'+kind};
  }
  const {front,back} = prepared;
  if (front.bytes.length === back.bytes.length && front.bytes.every((byte,i) => byte===back.bytes[i])) {
    throw Error('distinct_photos_required');
  }
  return prepared;
}

export function nativePredictionForm(pair, category) {
  if (!Object.hasOwn(scanCategories,category)) throw Error('category_required');
  const form = new FormData();
  form.append('mode','full');
  form.append('cardType',category);
  form.append('image',new Blob([pair.front.bytes],{type:pair.front.mimeType}),pair.front.filename);
  form.append('backImage',new Blob([pair.back.bytes],{type:pair.back.mimeType}),pair.back.filename);
  if (pair.front.bytes.length + pair.back.bytes.length + 4096 > MAX_UPLOAD_BYTES) throw Error('photo_needs_preparation');
  return form;
}

// No origin, credentials, upload or marketplace call is registered for this build.
export function rehearsalReport(category) {
  if (!Object.hasOwn(scanCategories,category)) throw Error('category_required');
  const pokemon = category==='pokemon';
  return projectNativeReport({
    id:'rehearsal-'+category, name:pokemon?'Fraxure #155/236':'Kevin McGonigle #BCP-79',category,
  },{
    canonicalCard:{brandSet:pokemon?'Unified Minds':'Bowman Chrome Prospects',year:pokemon?'2019':'2025',
      parallel:pokemon?'Reverse Holo':'Reptilian Refractor'},
    identityV2:{category},imageAnalysis:{inspectedSides:['front','back'],compactPhotoObservations:[
      {side:'front',attribute:'surface',region:'surface',status:'not_assessable',text:'Glare limits inspection.'},
      {side:'back',attribute:'corners',region:'corner_top_left',status:'possible',text:'Possible whitening.'},
    ]},
  });
}
