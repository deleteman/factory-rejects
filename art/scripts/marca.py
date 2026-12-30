# La marca de donde va a volver un caido: un ovalo en el piso con cuatro flechas que apuntan al medio. En blanco: el juego la tine con el color de quien la mueve. Solo necesita Pillow.
import os, json; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','hud'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24); BLANCO=(255,255,255); W,H=64,44; CX,CY=W/2,H/2; RX,RY=19,11

def cuadro(corrida):
    """`corrida` es cuanto se acercan las flechas al medio."""
    px=set()
    for j in range(H):
        for i in range(W):
            x,y=i+.5-CX,j+.5-CY; afuera=(x/RX)**2+(y/RY)**2; adentro=(x/(RX-2))**2+(y/(RY-2))**2
            if afuera<=1<adentro: px.add((i,j))
    for n in range(5):
        for a in range(-n,n+1):
            for lado in (-1,1):
                if n<4: px.add((int(CX+lado*(RX+3-corrida+n)-(lado<0)),int(CY+a)))      # de costado
                if n<4: px.add((int(CX+a),int(CY+lado*(RY+3-corrida+n)-(lado<0))))      # de arriba y de abajo
    return px
cuadros=[cuadro(c) for c in (0,1,2,1)]; im=Image.new('RGBA',(W*len(cuadros),H))
for n,px in enumerate(cuadros):
    borde={(x+dx,y+dy) for x,y in px for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))}-px
    for color,puntos in ((INK,borde),(BLANCO,px)):
        for x,y in puntos:
            if 0<=x<W and 0<=y<H: im.putpixel((n*W+x,y),color+(255,))
im.save(f'{OUT}/marca.png'); print('ok marca',im.size)
with open(f'{OUT}/marca.json','w',newline='\n') as f: json.dump(dict(ancho=W,alto=H,columnas=len(cuadros),ancla=[W//2,H//2],cuadrosPorSegundo=8),f,indent=1)
