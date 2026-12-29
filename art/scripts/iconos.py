# Un icono por pieza, en dos tamanos, y uno por chasis. Dibujados aca mismo, sin packs. Solo necesita Pillow.
# Cada familia tiene su color: los proyectiles, el de su bala; los modificadores, violeta; los disparadores, rojo.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','iconos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24)
# oscuro, medio, luz
HUESO=[(150,140,128),(214,206,186),(255,252,236)]; ACERO=[(100,108,138),(168,178,204),(236,242,252)]
VERDE=[(42,104,46),(98,190,60),(214,255,150)]; FUEGO=[(190,48,26),(250,130,36),(255,232,140)]
VIOLETA=[(92,58,178),(156,116,250),(222,204,255)]; ROJO=[(140,28,44),(228,62,62),(255,176,160)]

def nail(x,y):
    a,b=(x-y)*.7071,(x+y)*.7071
    if -8<a<-5.4 and abs(b)<4.2: return HUESO[1 if b<1 else 0]
    if -5.5<a<8.6 and abs(b)<min(1.6,(8.8-a)*.6): return HUESO[2 if b<.4 else 1]
def saw(x,y):
    r=math.hypot(x,y); d=(math.atan2(y,x)*8/math.tau)%1
    if r<1.7: return INK
    if r<4.8: return ACERO[0 if x+y>2 else 1]
    if r<5.4+2.7*(1-d): return ACERO[2]
def acid(x,y):
    r=5.6 if y>1.6 else 5.6*max(0,(y+8)/9.6)**.8
    if (math.hypot(x,y-1.9)<5.6 if y>1.6 else abs(x)<r):
        if math.hypot(x+2,y-2.4)<1.5: return VERDE[2]
        return VERDE[0 if math.hypot(x+1.2,y-.8)>5.2 else 1]
def lava(x,y):
    def llama(e,b):
        u,v=x/e,(y-b)/e
        if v>7.6 or v<-7.8: return False
        ancho=5.9*math.sin(min(1,(v+7.8)/11)*math.pi/2)**1.5*(1 if v<3.4 else math.sqrt(max(0,1-((v-3.4)/4.2)**2)))
        return abs(u-1.5*math.sin((v+1)*.62)*(v<3))<ancho
    if llama(.42,3.4): return FUEGO[2]
    if llama(.72,1.6): return FUEGO[1]
    if llama(1,0): return FUEGO[0]
def blast(x,y):
    r=math.hypot(x,y); t=math.atan2(y,x)*8/math.tau; pico=abs(t-round(t))*2; largo=8.2 if round(t)%2==0 else 6.8
    if r<2.4: return (255,255,255)
    if r<2.6+(largo-4.2)*(1-pico): return FUEGO[2]
    if r<3.6+(largo-3.6)*(1-pico): return FUEGO[1]
def segmento(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy))); return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def bounce(x,y):
    if 5.9<y<8 and abs(x)<7: return VIOLETA[0]
    if (3<x<7.6 and -7<y<-5) or (5.6<x<7.6 and -7<y<-2.4) : return VIOLETA[2]
    if segmento(x,y,(-.8,4),(6,-5.4))<1.15: return VIOLETA[2]
    if segmento(x,y,(-6.4,-3.4),(-.8,4))<1.15: return VIOLETA[1]
def flecha(x,y): return (abs(y)<1.1 and -7.6<x<3) or (1<=x<7.6 and abs(y)<(7.6-x)*.62)
def double(x,y):
    if flecha(x,y+4): return VIOLETA[2]
    if flecha(x,y-4): return VIOLETA[1]
def giant(x,y):
    if math.hypot(x+4.9,y-4.9)<2.2: return VIOLETA[1]
    if math.hypot(x-1.7,y+1.7)<6:
        return VIOLETA[2 if math.hypot(x-.2,y+3.4)<2.2 else 0 if math.hypot(x-.8,y+2.6)>5.6 else 1]
def magnet(x,y):
    r=math.hypot(x,y-1.4) if y>1.4 else abs(x)
    if 2.8<r<7 and y>-7.2: return ACERO[2] if y<-3.4 else VIOLETA[2 if x<-5 else 0 if y>1.4 and r>5.7 else 1]
def on_hit(x,y):
    r=math.hypot(x,y)
    if r<1.7: return (255,255,255)
    if 3.4<r<5.6: return ROJO[1 if x+y<3 else 0]
    if 4.4<r<8 and min(abs(x),abs(y))<1.1: return ROJO[2]
def on_kill(x,y):
    if math.hypot(abs(x)-2.9,y+1)<1.75: return ROJO[1]
    if abs(x)<.9 and 1.6<y<3.2: return INK
    if 4<y<7.4 and abs(x)<4: return INK if 1<abs(x)<2 and y>5 else HUESO[1]
    if math.hypot(x/6.8,(y+1.4)/5.9)<1: return HUESO[2 if y<-3 or x<0 else 1]

GRANDES=dict(nail=nail,saw=saw,acid=acid,lava=lava,blast=blast,bounce=bounce,magnet=magnet,giant=giant,double=double,onHit=on_hit,onKill=on_kill)
# Los chicos se dibujan a mano: achicar los grandes los vuelve una mancha. 1, 2 y 3 son los tonos; o es blanco y x, negro.
CHICOS=dict(
nail=(HUESO,'........3|.......33|......33.|.....33..|.2..33...|.2233....|..222....|...122...|.........'),
saw=(ACERO,'...3...3.|33.333.3.|.3322233.|..32223..|.332x233.|..32221..|.3322133.|.3.333.33|.3...3...'),
acid=(VERDE,'....2....|....2....|...222...|...222...|..23222..|.2332221.|.2322221.|.2222211.|..11111..'),
lava=(FUEGO,'...1.....|...11....|...121.1.|..122111.|.1123211.|.1233221.|.1233321.|.1233321.|..11111..'),
blast=(FUEGO,'2...2...2|.2..2..2.|..23332..|..3ooo3..|2.3ooo3.2|..3ooo3..|..23332..|.2..2..2.|2...2...2'),
bounce=(VIOLETA,'.....3333|.......33|2.....3.3|22...33.3|.22..3...|..2233...|...23....|.........|11111111.'),
magnet=(VIOLETA,'333...333|333...333|.........|222...222|222...221|222...221|.2222221.|..22211..|.........'),
giant=(VIOLETA,'...2222..|..233222.|..233222.|..222222.|..222222.|...2222..|22.......|22.......|.........'),
double=(VIOLETA,'.....3...|333333333|333333333|.....3...|.........|.....2...|222222222|222222222|.....2...'),
onHit=(ROJO,'....3....|..22322..|.2.....2.|.2..o..2.|33.ooo.33|.2..o..2.|.2.....2.|..22322..|....3....'),
onKill=(HUESO,'..33333..|.3333333.|.3333333.|.3xx3xx3.|.3xx3xx2.|.333x332.|..33322..|..3x3x2..|.........'))
# d es dorado y r, rojo: los mismos detalles que tiene cada arma en la mano.
ARMAS=dict(
pistol=(ACERO,'................|................|...333333dd3....|...22222222222..|...22222222222..|...1111.1.......|...111..1.......|...111111.......|...111..........|................'),
smg=(ACERO,'................|................|.111111333333rr.|.111111222222rr.|1111111......rr.|11111113333333rr|11.dd..222222rr.|...dd...........|...dd...........|................'),
cannon=(ACERO,'................|............rrr.|.11133333333rrr.|.11133333333rrr.|.11122222222rrr.|.11122222222rrr.|.11122222222rrr.|.11111111111rrr.|.111........rrr.|................'))

def de_formula(f,n=16):
    return {(x,y):c for x in range(n) for y in range(n) if (c:=f(x+.5-n/2,y+.5-n/2))}
def de_texto(tonos,filas):
    color={'1':tonos[0],'2':tonos[1],'3':tonos[2],'o':(255,255,255),'d':(226,160,56),'r':(214,64,60),'x':INK}
    return {(x,y):color[c] for y,fila in enumerate(filas.split('|')) for x,c in enumerate(fila) if c!='.'}

def hoja(nombre,w,h,dibujos):
    """Un cuadro por nombre, con un pixel de borde oscuro alrededor."""
    W,H=w+2,h+2; im=Image.new('RGBA',(W*len(dibujos),H))
    for i,puntos in enumerate(dibujos.values()):
        for x,y in puntos:
            assert 0<=x<w and 0<=y<h,(nombre,i,x,y)
            for bx,by in ((0,1),(2,1),(1,0),(1,2)): im.putpixel((i*W+x+bx,y+by),INK+(255,))
        for (x,y),c in puntos.items(): im.putpixel((i*W+x+1,y+1),tuple(c)+(255,))
    im.save(f'{OUT}/{nombre}.png')
    json.dump(dict(ancho=W,alto=H,columnas=len(dibujos),ancla=[W//2,H//2],cuadros={n:i for i,n in enumerate(dibujos)}),open(f'{OUT}/{nombre}.json','w',newline='\n'),indent=1); print('ok',nombre,im.size)

hoja('piezas',16,16,{n:de_formula(f) for n,f in GRANDES.items()})
hoja('piezas_chicas',9,9,{n:de_texto(*CHICOS[n]) for n in GRANDES})
hoja('armas',16,10,{n:de_texto(*d) for n,d in ARMAS.items()})
