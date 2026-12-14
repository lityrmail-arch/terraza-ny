// Must run synchronously immediately after a successful renderer.render call.
// No synthetic image, second canvas, or preserveDrawingBuffer allocation.
export function captureRenderedPNG(canvas,{download,filename='Terraza-NY-captura.png'}={}){
  return new Promise((resolve,reject)=>{
    try{
      if(!canvas||canvas.width<1||canvas.height<1)throw Error('Lienzo sin imagen');
      const width=canvas.width,height=canvas.height;
      canvas.toBlob(blob=>{
        try{
          if(!blob||!blob.size||blob.type!=='image/png')throw Error('No se pudo codificar el PNG');
          download(blob,filename);
          resolve({width,height,bytes:blob.size});
        }catch(e){reject(e);}
      },'image/png');
    }catch(e){reject(e);}
  });
}
