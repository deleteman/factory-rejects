# Los marcos de la interfaz: panel, slot y barra. En grises: el juego los tine. Solo necesita Pillow.
import os, json; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','marcos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24); FONDO=(30,25,46); BLANCO=(255,255,255); GRIS=(170,166,186)

def caja(w,h,capas,fondo,esquina=1):
    """Rectangulos uno adentro del otro, de afuera hacia adentro, con las esquinas comidas."""
    im=Image.new('RGBA',(w,h))
    for y in range(h):
        for x in range(w):
            dx,dy=min(x,w-1-x),min(y,h-1-y)
            if dx+dy<esquina: continue
            n=min(dx,dy,dx+dy-esquina); im.putpixel((x,y),capas[n] if n<len(capas) else fondo)
    return im

def guarda(nombre,cuadros,borde=None):
    """Con `borde`, el juego estira el medio y deja quietas las esquinas."""
    imagenes=list(cuadros.values()); w,h=imagenes[0].size; im=Image.new('RGBA',(w*len(imagenes),h))
    for i,c in enumerate(imagenes): im.paste(c,(i*w,0))
    datos=dict(ancho=w,alto=h,columnas=len(imagenes),ancla=[w//2,h//2],cuadros={n:i for i,n in enumerate(cuadros)})
    if borde: datos['borde']=borde
    im.save(f'{OUT}/{nombre}.png'); json.dump(datos,open(f'{OUT}/{nombre}.json','w',newline='\n'),indent=1); print('ok',nombre,im.size)

guarda('panel',dict(normal=caja(24,24,[INK+(255,),BLANCO+(255,),INK+(255,)],FONDO+(200,),2)),borde=6)

# El slot mide 24 y deja 18 para el icono. El proximo a reemplazar lleva una muesca abajo, para no depender del color; el juego lo tine con el del jugador.
S=24
def slot(linea,grosor,fondo,muesca=False,punteado=False):
    capas=[INK+(255,)]*(3-grosor)+[linea+(255,)]*grosor
    im=caja(S,S,capas,fondo,2)
    if punteado:
        for y in range(S):
            for x in range(S):
                if im.getpixel((x,y))[:3]==linea and (x+y)//3%2: im.putpixel((x,y),INK+(255,))
    if muesca:
        for k in range(4):
            for x in range(12-k-1,12+k+1): im.putpixel((x,S-5+k),linea+(255,))
    return im
guarda('slot',dict(
    vacio=slot((104,98,126),1,FONDO+(170,),punteado=True),
    pieza=slot(GRIS,1,(44,38,64,235)),
    marcada=slot(BLANCO,3,(74,64,104,245)),
    proximo=slot(BLANCO,2,(44,38,64,235),muesca=True)))

# La barra es un marco que se estira, y su relleno, que se estira aparte.
guarda('barra',dict(normal=caja(12,8,[INK+(255,)],(52,46,70,235),1)),borde=3)
relleno=Image.new('RGBA',(4,4))
for y,c in enumerate((BLANCO,(224,224,232),(224,224,232),(176,176,196))):
    for x in range(4): relleno.putpixel((x,y),c+(255,))
guarda('barra_relleno',dict(normal=relleno))
