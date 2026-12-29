# Lo que se ve al tirar un arma y al comer su pieza: destello, onda, brasas y mordisco. Solo necesita Pillow.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','efectos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24,255); BAYER=((0,8,2,10),(12,4,14,6),(3,11,1,9),(15,7,13,5))

def hoja(nombre,w,h,cuadros,porSegundo):
    """Cada cuadro es una funcion que dice el color de un pixel, contado desde el centro, o None."""
    im=Image.new('RGBA',(w*len(cuadros),h))
    for i,f in enumerate(cuadros):
        for y in range(h):
            for x in range(w):
                c=f(x+.5-w/2,y+.5-h/2,x,y)
                if c: im.putpixel((i*w+x,y),c)
    im.save(f'{OUT}/{nombre}.png'); print('ok',nombre,im.size)
    with open(f'{OUT}/{nombre}.json','w',newline='\n') as a: json.dump(dict(ancho=w,alto=h,columnas=len(cuadros),filas=1,ancla=[w//2,h//2],cuadrosPorSegundo=porSegundo),a,indent=1)

def con_borde(f):
    """Le suma un pixel de borde oscuro."""
    def g(x,y,px,py): return f(x,y) or (INK if any(f(x+a,y+b) for a,b in ((1,0),(-1,0),(0,1),(0,-1))) else None)
    return g

# El destello: luz redonda que se apaga hacia afuera, con tramado. Se suma a lo que hay debajo.
def destello(fuerza):
    def f(x,y,px,py):
        r=math.hypot(x,y)/64
        if r>=1: return None
        s=(1-r)**1.2*fuerza*5; base=math.floor(s); luz=min(5,base+(s-base>(BAYER[py%4][px%4]+.5)/16))
        return (255,255,255,luz*42) if luz else None
    return f
hoja('destello',128,128,[destello(1),destello(.8),destello(.55),destello(.35),destello(.18)],30)

# La onda corre por el piso y se afina. Blanca: el juego la tine con el color de quien tiro.
def onda(t):
    radio=10+44*(1-(1-t)**2); grosor=5*(1-t)+.8
    def f(x,y,px,py):
        d=radio-math.hypot(x,y/.6)
        return (255,255,255,255) if 0<d<grosor else None
    return f
hoja('onda',112,68,[onda(k/7) for k in range(8)],24)

# Una brasa que se achica en el aire.
def brasa(r,colores):
    def f(x,y):
        d=math.hypot(x,y); return colores[0]+(255,) if d<r*.5 else colores[1]+(255,) if d<r else None
    return con_borde(f)
FUEGO=((255,238,160),(255,170,54)); FRIO=((238,96,28),(168,44,26))
hoja('brasa',8,8,[brasa(2.6,FUEGO),brasa(2.1,FUEGO),brasa(1.6,FRIO),brasa(1,FRIO)],10)

# El mordisco: dos filas de colmillos que se cierran, y las migas que saltan.
def dientes(abre):
    def f(x,y):
        a=abs(x); lado=1 if y>0 else -1; v=abs(y)-abre
        encia=11.5-(a/15)**2*4
        if a>15 or v<0: return None
        largo=6.5 if lado<0 else 5.5; corre=0 if lado<0 else 2.5
        punta=abs((x+corre)%5-2.5)/2.5*largo
        if punta<v<encia-3: return (255,252,236,255) if v<encia-5 else (214,206,186,255)
        if encia-3<=v<encia: return (190,50,70,255)
        return None
    return con_borde(f)
def migas(t):
    puntos=[(math.cos(i*math.tau/9+.3)*(12+9*t),math.sin(i*math.tau/9+.3)*(9+7*t)) for i in range(9)]
    def f(x,y): return (255,252,236,255) if any(math.hypot(x-a,y-b)<2*(1-t)+.7 for a,b in puntos) else None
    return con_borde(f)
hoja('mordisco',48,48,[dientes(9),dientes(10),dientes(4),dientes(-3),dientes(-3),dientes(-2),migas(.1),migas(.5),migas(.9)],22)
