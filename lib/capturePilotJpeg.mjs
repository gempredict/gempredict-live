export const pilotMaxEncodedLength = 300000;
export const pilotMinDimension = 160;
export const pilotMaxDimension = 800;

export function preparePilotJpeg(video, canvas, makeCanvas=()=>document.createElement('canvas')){
  const sourceWidth=video.videoWidth??video.naturalWidth, sourceHeight=video.videoHeight??video.naturalHeight;
  const detail={sourceWidth,sourceHeight,attempts:[]};
  const fail=reason=>({error:'invalid_frame',reason,detail});
  if(!Number.isFinite(sourceWidth)||!Number.isFinite(sourceHeight)||sourceWidth<1||sourceHeight<1)
    return fail('camera_dimensions_unavailable');
  const factor=Math.min(1,pilotMaxDimension/Math.max(sourceWidth,sourceHeight));
  canvas.width=Math.round(sourceWidth*factor);
  canvas.height=Math.round(sourceHeight*factor);
  detail.snapshotWidth=canvas.width;
  detail.snapshotHeight=canvas.height;
  if(Math.min(canvas.width,canvas.height)<pilotMinDimension)return fail('frame_dimensions_below_minimum');
  const context=canvas.getContext('2d');
  if(!context)return fail('snapshot_context_unavailable');
  try{context.drawImage(video,0,0,canvas.width,canvas.height);}
  catch{return fail('snapshot_draw_failed');}

  let resized;
  try{
    for(const scale of [1,.85,.70,.55]){
      const width=Math.round(canvas.width*scale),height=Math.round(canvas.height*scale);
      if(Math.min(width,height)<pilotMinDimension)break;
      let input=canvas;
      if(scale!==1){
        resized??=makeCanvas();
        resized.width=width;
        resized.height=height;
        const ctx=resized.getContext('2d');
        if(!ctx)return fail('resize_context_unavailable');
        try{ctx.drawImage(canvas,0,0,width,height);}
        catch{return fail('resize_draw_failed');}
        input=resized;
      }
      // Keep recognition detail by trying JPEG quality before reducing pixels.
      for(const quality of [.86,.76,.66]){
        const attempt={width,height,quality,base64Length:null,jpegBytes:null};
        detail.attempts.push(attempt);
        let encoded;
        try{encoded=input.toDataURL('image/jpeg',quality);}
        catch{return fail('jpeg_encode_failed');}
        const prefix='data:image/jpeg;base64,';
        if(!encoded.startsWith(prefix))return fail('jpeg_encoding_unsupported');
        const jpeg=encoded.slice(prefix.length);
        if(!jpeg)return fail('jpeg_encoding_empty');
        attempt.base64Length=jpeg.length;
        attempt.jpegBytes=Math.floor(jpeg.length*3/4)-(jpeg.endsWith('==')?2:jpeg.endsWith('=')?1:0);
        if(jpeg.length<=pilotMaxEncodedLength)return {jpeg,detail};
      }
    }
    return fail('jpeg_exceeds_payload_limit');
  }finally{if(resized)resized.width=resized.height=1;}
}
