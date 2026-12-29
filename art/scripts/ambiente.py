# Lo que le da ambiente a la sala: las juntas de las baldosas y la llama de las antorchas. Solo necesita Pillow.
import os, json; from PIL import Image, ImageDraw
GEN=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados')
INK=(14,11,24,255)

# Las juntas van encima de cada baldosa (32 x 24): linea oscura abajo y a la derecha, y brillo arriba.
# En grises: el juego las tine con el tono del piso.
W,H=32,24
i=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(i)
d.line((0,H-1,W-1,H-1),fill=(74,74,74,255)); d.line((W-1,0,W-1,H-1),fill=(74,74,74,255)); d.line((1,0,W-3,0),fill=(188,188,188,255))
i.save(f'{GEN}/escenario/floor_joint.png')

# La llama: cada cuadro, de abajo hacia arriba, con cuanto mide cada fila y cuanto se corre.
FUERA,DENTRO=(255,160,70,255),(255,245,200,255)
LLAMAS=[[(5,0),(5,0),(5,0),(3,0),(3,0),(3,1),(1,1),(1,1)],
        [(5,0),(5,0),(5,0),(5,0),(3,0),(3,0),(3,0),(1,0),(1,0),(1,1)],
        [(5,0),(5,0),(5,0),(3,0),(3,0),(3,-1),(1,-1),(1,-1),(1,-1)],
        [(5,0),(5,0),(3,0),(3,0),(3,0),(1,0),(1,-1)]]
CW,CH=9,13; tira=Image.new('RGBA',(CW*len(LLAMAS),CH))
for n,filas in enumerate(LLAMAS):
    c=Image.new('RGBA',(CW,CH)); m=CW//2
    for y,(ancho,dx) in enumerate(filas):
        for x in range(-(ancho//2),ancho//2+1): c.putpixel((m+dx+x,CH-2-y),DENTRO if abs(x)<ancho//2 and y<len(filas)-4 else FUERA)
    b=Image.new('RGBA',(CW,CH))
    for x in range(CW):
        for y in range(CH):
            if not c.getpixel((x,y))[3] and any(0<=x+a<CW and 0<=y+e<CH and c.getpixel((x+a,y+e))[3] for a,e in((1,0),(-1,0),(0,1),(0,-1))): b.putpixel((x,y),INK)
    b.alpha_composite(c); tira.paste(b,(n*CW,0))
tira.save(f'{GEN}/efectos/llama.png')
json.dump(dict(ancho=CW,alto=CH,columnas=len(LLAMAS),ancla=[CW//2,CH-1],cuadrosPorSegundo=9),open(f'{GEN}/efectos/llama.json','w'),indent=1)
