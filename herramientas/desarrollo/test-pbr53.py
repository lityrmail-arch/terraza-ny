from pathlib import Path
from PIL import Image
import re
root=Path(__file__).resolve().parents[2]
folder=root/'ambientes/brooklyn/imagenes/pbr53'
files=list(folder.glob('*.webp'))
assert len(files)==16
catalog=(root/'ambientes/brooklyn/recursos.js').read_text()
for p in files:
    assert f'"{p.name}": "imagenes/pbr53/{p.name}"' in catalog
    with Image.open(p) as im:
        im.load(); assert im.size in [(512,512),(1024,1024)] and im.mode=='RGB'
        if '-normal-' in p.name: assert im.getchannel('B').getextrema()[1]>200
        if '-orm-' in p.name: assert im.getchannel('G').getextrema()[0]>0
print('16 mapas 5.3 decodificados, dimensiones y rutas correctas.')
