"""Browser Canvas2D smoke test, not a full scene or WebGL capture."""
from pathlib import Path
from base64 import b64encode
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
def module(path):return 'data:text/javascript;base64,'+b64encode((root/path).read_bytes()).decode()
image='data:image/webp;base64,'+b64encode((root/'ambientes/brooklyn/imagenes/fachadas/fachada-ladrillo-ny.webp').read_bytes()).decode()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=browser.new_page()
    result=page.evaluate('''async ({atlas,snapshot,img})=>{
      const {buildShoreAtlas}=await import(atlas),{captureRenderedPNG}=await import(snapshot);
      const image=new Image();image.src=img;await image.decode();
      const canvas=document.createElement('canvas'),b=[-20,-27,-220,20,25,-205];
      const stats=buildShoreAtlas(canvas,[b],[{x:0,y:10,z:-205,kind:0}],[], -27,new Map([[b,{map:{image},emissiveMap:{image}}]]));
      let sig;const meta=await captureRenderedPNG(canvas,{async download(){},filename:'test.png'});
      return {stats,meta,webgl2:!!document.createElement('canvas').getContext('webgl2')};
    }''',{'atlas':module('ambientes/brooklyn/reflejos.js'),'snapshot':module('app/captura.js'),'img':image})
    assert result['stats']['texturedBuildings']==1,result
    assert result['meta']['width']==2048 and result['meta']['height']==512 and result['meta']['bytes']>1000,result
    print(result);browser.close()
