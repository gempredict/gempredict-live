export function scannerCapabilities(video) {
  return {
    userAgent:navigator.userAgent, secureContext:window.isSecureContext,
    embedded:window.top!==window, standalone:navigator.standalone===true,
    viewport:{width:window.innerWidth,height:window.innerHeight,pixelRatio:window.devicePixelRatio},
    mediaDevices:typeof navigator.mediaDevices?.getUserMedia==='function',
    videoFrameCallback:typeof video?.requestVideoFrameCallback==='function',
    videoPlaybackQuality:typeof video?.getVideoPlaybackQuality==='function',
    webAssembly:typeof WebAssembly==='object', pointerEvents:typeof PointerEvent==='function',
  };
}

export function downloadScannerFile(blob, name) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 60000);
}

export function drawScannerOutlines(canvas, trace) {
  const context=canvas.getContext('2d');
  const lines=[
    [trace.candidate?.map(({x,y})=>({x:(x+.5)/trace.raster.width,y:(y+.5)/trace.raster.height})), '#ff64ff'],
    [trace.result?.corners, '#52e5ad'],
    [trace.result?.centering?.border, '#ffd36a'],
  ];
  for (const [points,color] of lines) {
    if (!points?.length) continue;
    context.beginPath();
    points.forEach(({x,y},i)=>context[i?'lineTo':'moveTo'](x*canvas.width,y*canvas.height));
    context.closePath();
    context.strokeStyle=color;
    context.lineWidth=Math.max(3,canvas.width/250);
    context.stroke();
  }
}
