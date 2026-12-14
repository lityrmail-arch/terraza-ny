from PIL import Image, ImageDraw, ImageFilter
import numpy as np,random,math
from pathlib import Path
W,H=4096,2048
rng=random.Random(20491213)
# Original 4096x2048 procedural render. No imported pixels, resize or upsampling of photographs.
y=np.arange(H,dtype=np.float32)[:,None]
x=np.arange(W,dtype=np.float32)[None,:]
t=(y/H)
noise=np.random.default_rng(20261213)
# Screen-space physically based colors: navy horizon haze, gradient into rooftops below viewer.
r=(5+22*np.power(np.clip((t-.10)/.62,0,1),1.7)).astype(np.float32)
g=(12+22*np.power(np.clip((t-.10)/.62,0,1),1.7)).astype(np.float32)
b=(31+27*np.power(np.clip((t-.10)/.63,0,1),1.5)).astype(np.float32)
# smooth horizon / amber light pollution in middle of image
hglow=np.exp(-((t-.52)/.19)**2)
r = np.broadcast_to(r+35*hglow,(H,W)).copy(); g = np.broadcast_to(g+19*hglow,(H,W)).copy(); b = np.broadcast_to(b+12*hglow,(H,W)).copy()
# cloud formations as layered procedural oscillations, native pixels at full res
swirl=(np.sin(x*.006 + np.sin(x*.0009)*8 + y*.022)+np.sin(x*.011-y*.028)+np.sin(x*.0031+y*.01))*0.333
cloud=np.clip((swirl-.33)*2,0,1)*np.exp(-((t-.24)/.18)**2)
r+=cloud*19;g+=cloud*20;b+=cloud*24
spark=noise.random((H,1)).astype(np.float32)*.8
r=np.clip(r+spark,0,255).astype(np.uint8)
g=np.clip(g+spark,0,255).astype(np.uint8)
b=np.clip(b+spark,0,255).astype(np.uint8)
a=np.empty((H,W,3),dtype=np.uint8);a[:,:,0]=r;a[:,:,1]=g;a[:,:,2]=b
img=Image.fromarray(a,'RGB');d=ImageDraw.Draw(img,'RGB')
# stars / airplane lights in night sky
for i in range(420):
    sx=rng.randrange(W);sy=rng.randrange(0,740)
    if rng.random()>.15:
        v=rng.randint(75,195)
        d.point((sx,sy),fill=(v,v, min(255,v+12)))
# Buildings: far to near, each with thousands of native-resolution windows.
colors=[(33,35,46),(39,42,53),(32,40,54),(43,39,43),(44,46,53),(36,35,42),(52,46,42)]
warm=[(255,181,92),(245,206,142),(244,163,91),(180,195,204),(228,191,140),(255,219,161)]
for layer in range(3):
    baseline=[1260,1480,1730][layer]
    interval=[14,27,48][layer]
    zz=[.52,.72,.94][layer]
    xcur=-110
    while xcur<W+100:
        bw=rng.randint(interval*2,interval*5)
        bh=rng.randint([125,200,260][layer],[350,500,670][layer]);
        if layer==0 and rng.random()>.91: bh+=rng.randint(190,340)
        top=baseline-bh
        col=colors[rng.randrange(len(colors))]; variation=rng.randint(-7,7)
        fill=tuple(max(0,int((q+variation)*(0.65+.25*zz))) for q in col)
        d.rectangle((xcur,top,xcur+bw,baseline),fill=fill)
        # architecture and facade edge highlights
        d.rectangle((xcur,top,xcur+1,baseline),fill=(round(fill[0]*1.1),round(fill[1]*1.08),round(fill[2]*1.06)))
        if bw>68:
            d.rectangle((xcur+bw-4,top,xcur+bw-2,baseline),fill=(max(0,fill[0]-12),max(0,fill[1]-12),max(0,fill[2]-13)))
        d.rectangle((xcur-3,top-3,xcur+bw+3,top+3),fill=tuple(int(q*.87) for q in fill))
        cols=max(2,bw//[10,13,17][layer]);rows=max(3,bh//[12,15,19][layer]);fw=bw/cols;fh=bh/rows
        winw=max(2,int(fw*.39));winh=max(3,int(fh*.52))
        for rr in range(rows-1):
            py=int(top+(rr+.42)*fh)
            for cc in range(cols):
                if rng.random()<[.64,.53,.50][layer]:
                    pc=warm[rng.randrange(len(warm))]
                    atten=.45+layer*.19+rng.random()*.10
                    c=tuple(min(255,int(p*atten)) for p in pc)
                    px=int(xcur+(cc+.30)*fw)
                    d.rectangle((px,py,px+winw,py+winh),fill=c)
                    if rng.random()<.15 and winw>=4:d.line((px+1,py,px+1,py+winh),fill=tuple(min(255,q+36) for q in c))
                elif rng.random()<.36:
                    px=int(xcur+(cc+.30)*fw)
                    d.rectangle((px,py,px+winw,py+winh),fill=(15,20,30))
        if rng.random()<.22:
            ax=xcur+int(bw*.5)
            d.line((ax,top-22,ax,top),fill=(140,121,106),width=1)
            d.point((ax,top-22),fill=(244,52,43))
        xcur+=int(bw*(.7+rng.random()*.3))
# landmark buildings integrated across 360 panorama
for X,top,bwid in [(890,450,94),(2110,380,112),(3025,535,79)]:
    base=1505
    d.rectangle((X,top,X+bwid,base),fill=(45,42,49))
    for yy in range(top+12,base-16,13):
        for xx in range(X+10,X+bwid-6,11):
            if rng.random()<.84:
                c=(rng.randrange(160,238),rng.randrange(123,202),rng.randrange(69,128))
                d.rectangle((xx,yy,xx+5,yy+7),fill=c)
    # crown setbacks, illuminated parapet and mast
    d.rectangle((X+18,top-35,X+bwid-16,top),fill=(74,68,62))
    d.rectangle((X+25,top-60,X+bwid-23,top-34),fill=(178,150,111))
    d.line((X+bwid//2,top-112,X+bwid//2,top-60),fill=(221,202,157),width=3)
    d.ellipse((X+bwid//2-2,top-115,X+bwid//2+2,top-110),fill=(244,65,54))
# 3D below rooftop perspective: vertical street corridors and headlights seen from above
for sx in [205,570,1180,1660,2420,2815,3430,3850]:
    vanx=sx; bottx=sx+rng.randint(-165,165)
    d.polygon([(vanx-7,1190),(vanx+7,1190),(bottx+115,2047),(bottx-115,2047)],fill=(20,23,28))
    for j in range(70):
        frac=(j/70)**1.5
        posy=int(1190+frac*857)
        posx=int(vanx+(bottx-vanx)*frac)
        sep=int(3+29*frac)
        rad=max(1,int(.5+frac*3))
        ww=(255,205,126) if j%3!=0 else (240,63,51)
        d.ellipse((posx+sep-rad,posy-rad,posx+sep+rad,posy+rad),fill=ww)
        d.ellipse((posx-sep-rad,posy-rad,posx-sep+rad,posy+rad),fill=ww)
# Buildings shadows in foreground
for j in range(115):
    sx=rng.randint(0,W-1);sy=rng.randint(1610,H-1)
    bw=rng.randint(40,145)
    d.rectangle((sx,sy,sx+bw,H),fill=(rng.randint(24,40),rng.randint(24,42),rng.randint(24,43)))
    for yy in range(sy+9,H,22):
        for xx in range(sx+7,sx+bw-3,16):
            if rng.random()<.50:d.rectangle((xx,yy,xx+6,yy+10),fill=rng.choice([(143,107,66),(214,176,111),(59,71,78)]))
# Soft fog overlay near horizon before image is exported, does not upscale image.
fog=Image.new('RGBA',(W,H),(0,0,0,0));fg=ImageDraw.Draw(fog,'RGBA')
for yy in range(1140,1450,4):
    opacity=int(19*math.exp(-((yy-1300)/140)**2))
    fg.rectangle((0,yy,W,yy+3),fill=(122,97,75,opacity))
img=Image.alpha_composite(img.convert('RGBA'),fog).convert('RGB')
out=Path(__file__).resolve().parent / 'ny-4k-native-render.webp'
img.save(out,format='WEBP',quality=93,method=5)
print('created:',out, img.size, out.stat().st_size)
