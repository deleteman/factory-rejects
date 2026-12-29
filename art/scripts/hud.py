# Lo que acompana a cada jugador: por ahora, el ovalo de los pies y la recarga del arma. Solo necesita Pillow.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','hud'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24); W,H=48,28; A,B=20,10.5; CX,CY=W/2,H/2

def punto(x,y):
    """A cuantos pixeles del ovalo esta, y en que parte de la vuelta: de 0 a 1, desde el frente y en sentido horario."""
    dx,dy=x+.5-CX,y+.5-CY; r=math.hypot(dx/A,dy/B)
    d=(r-1)*r/max(1e-6,math.hypot(dx/A**2,dy/B**2))
    return d,(math.atan2(dy/B,dx/A)-math.pi/2)/(2*math.pi)%1

def anillo(medio,color,tinta,hasta=1):
    im=Image.new('RGBA',(W,H)); px=im.load()
    dentro={(x,y) for x in range(W) for y in range(H) if abs(punto(x,y)[0])<=medio and punto(x,y)[1]<=hasta}
    for x,y in dentro:
        px[x,y]=color
        for v in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if v not in dentro and 0<=v[0]<W and 0<=v[1]<H: px[v]=INK+(tinta,)
    return im

def hoja(nombre,cuadros,columnas):
    im=Image.new('RGBA',(W*columnas,H*math.ceil(len(cuadros)/columnas)))
    for i,c in enumerate(cuadros): im.paste(c,(i%columnas*W,i//columnas*H))
    im.save(f'{OUT}/{nombre}.png')
    json.dump(dict(ancho=W,alto=H,columnas=columnas,ancla=[W//2,H//2]),open(f'{OUT}/{nombre}.json','w'),indent=1)

hoja('anillo',[anillo(.55,(226,220,232,200),110)],1)
# La municion que queda: la misma linea fina, de un pedacito a la vuelta entera.
hoja('anillo_municion',[anillo(.55,(255,255,255,255),200,(i+1)/32) for i in range(32)],8)
# 32 cuadros: el primero es un pedacito y el ultimo, la vuelta entera.
hoja('anillo_recarga',[anillo(1.3,(255,255,255,255),255,(i+1)/32) for i in range(32)],8)
