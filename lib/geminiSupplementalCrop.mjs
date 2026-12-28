import {measureCaptureDetail} from './captureQuality.mjs';
import sharp from 'sharp';
import { detectCardFrame } from './detectCardFrame.mjs';
import { initializeOpenCv } from './openCvCapture.mjs';

const maxSourcePixels = 16_000_000;
const maxCropBytes = 3 * 1024 * 1024;
const protectiveMargin = .06;

export async function prepareGeminiSupplementalCrop({side,buffer},measure=false) {
  try {
    const source=sharp(buffer,{limitInputPixels:maxSourcePixels,failOn:'warning'});
    const metadata=await source.metadata();
    if((metadata.pages||1)!==1)return null;
    const {width,height}=metadata.autoOrient;
    if(!width||!height)return null;
    const {cv}=await initializeOpenCv();
    const {data,info}=await source.clone().autoOrient().resize(400,400,{fit:'inside',withoutEnlargement:true})
      .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const frame=detectCardFrame(cv,{data,width:info.width,height:info.height},width,height,false);
    if(!frame.contourVerified||frame.nearEdge)return null;
    const margin=Math.ceil(Math.min(frame.cardWidth,frame.cardHeight)*protectiveMargin);
    const x=frame.corners.map(point=>point.x*width);
    const y=frame.corners.map(point=>point.y*height);
    const left=Math.floor(Math.min(...x))-margin,top=Math.floor(Math.min(...y))-margin;
    const right=Math.ceil(Math.max(...x))+margin,bottom=Math.ceil(Math.max(...y))+margin;
    if(left<0||top<0||right>width||bottom>height)return null;
    const bounds={left,top,width:right-left,height:bottom-top};
    if(bounds.width<512||bounds.height<512||bounds.width*bounds.height>=width*height)return null;
    const crop=await source.autoOrient().extract(bounds).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
    if(crop.length>maxCropBytes)return null;
    let quality;
    if(measure){
      const raster=await source.clone().autoOrient().resize(960,960,{fit:'inside',withoutEnlargement:true})
        .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
      const detail=measureCaptureDetail({data:raster.data,width:raster.info.width,height:raster.info.height},frame.corners);
      quality={cardWidth:frame.cardWidth,cardHeight:frame.cardHeight,
        pixelArea:Math.round(frame.occupancy*width*height),detailScore:Math.round(detail.score*10)/10,
        rasterWidth:raster.info.width,rasterHeight:raster.info.height,lighting:detail.lighting};
    }
    return {side,buffer:crop,bounds,orientation:metadata.orientation||1,quality};
  } catch {
    // A supplemental image is optional. An unverified region never supplies
    // replacement evidence for its original.
    return null;
  }
}
