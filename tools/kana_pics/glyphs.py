import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont('/tmp/zmg2.ttf'); gs=f.getGlyphSet(); cmap=f.getBestCmap()
H='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'
K=''.join(chr(ord(c)+0x60) for c in H)
out={}
for c in H+K:
    g=cmap[ord(c)]; p=SVGPathPen(gs); gs[g].draw(p); b=BoundsPen(gs); gs[g].draw(b)
    x0,y0,x1,y1=b.bounds; s=255/max(x1-x0,y1-y0,520)  # 작은 글자(ニ·ノ 등)도 너무 커지지 않게
    cx,cy=(x0+x1)/2,(y0+y1)/2
    out[c]={'d':p.getCommands(),'t':f'translate({256-s*cx:.1f},{256+s*cy:.1f}) scale({s:.4f},{-s:.4f})'}
json.dump(out,open('glyphs.json','w'),ensure_ascii=False)
