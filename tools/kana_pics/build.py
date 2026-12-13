import json, sys, art, importlib
G = json.load(open('glyphs.json'))
def svg(c, art_d):
    g = G[c]; s = float(g['t'].split('scale(')[1].split(',')[0])
    glyph = (f'<path d="{g["d"]}" transform="{g["t"]}" fill="#fff" stroke="#fff" stroke-width="{28/s:.0f}" stroke-linejoin="round" opacity=".85"/>'
             f'<path d="{g["d"]}" transform="{g["t"]}" fill="#F97316" stroke="#9A3412" stroke-width="{5/s:.0f}" stroke-linejoin="round"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#fff"/>{art_d}{glyph}</svg>'
P = dict(art.P); P.update(getattr(art, 'PK', {}))
import os; os.makedirs('out', exist_ok=True)
for c, d in P.items(): open(f'out/{ord(c):x}.svg', 'w').write(svg(c, d))
print(len(P))
