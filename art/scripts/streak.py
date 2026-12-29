# La calavera que vuela al sumar una baja, en dos tamanos, y el arma que sueltan los enemigos segun el nivel. Solo necesita Pillow.
# La calavera es blanca: el juego la tine con el color de quien la gano. Gira sobre si misma en 8 cuadros.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','streak'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24); TONOS=((150,150,160),(212,212,218),(255,255,255)); N=8

def guarda(nombre,w,h,dibujos,**datos):
    """Un cuadro por dibujo, con un pixel de borde oscuro alrededor."""
    W,H=w+2,h+2; im=Image.new('RGBA',(W*len(dibujos),H))
    for i,puntos in enumerate(dibujos):
        for x,y in puntos:
            for bx,by in ((0,1),(2,1),(1,0),(1,2)): im.putpixel((i*W+x+bx,y+by),INK+(255,))
        for (x,y),c in puntos.items(): im.putpixel((i*W+x+1,y+1),c+(255,))
    im.save(f'{OUT}/{nombre}.png'); print('ok',nombre,im.size)
    with open(f'{OUT}/{nombre}.json','w',newline='\n') as f: json.dump(dict(ancho=W,alto=H,columnas=len(dibujos),ancla=[W/2,H/2],**datos),f,indent=1)

def craneo(giro,n,ojo):
    """Una esfera achatada con dos ojos, y abajo la mandibula, vista de frente mientras gira."""
    puntos={}; frente=lambda x,z: (x*math.cos(giro)-z*math.sin(giro), x*math.sin(giro)+z*math.cos(giro))
    for j in range(n):
        for i in range(n):
            x,y=(i+.5-n/2)/(n/2),(j+.5-n/2)/(n/2); c=None
            u,v=x/.96,(y+.2)/.8; r=u*u+v*v
            if r<1:                                     # el craneo
                a,b=frente(u,math.sqrt(1-r))            # a es el costado de la cara, y b, cuanto mira al frente
                c=TONOS[0 if u*.5+v*.75>.5 else 2 if u*.6+v*.7<.1 else 1]
                if b>0 and math.hypot(abs(a)-.44,(v-.32)*.95)<ojo: c=INK
                elif b>0 and n>10 and abs(a)<.12 and .62<v<.9: c=INK
            else:                                       # la mandibula, mas angosta y corrida hacia la cara
                medio=.5*abs(math.cos(giro))+.36*abs(math.sin(giro)); m=x-.3*math.sin(giro)
                if .5<y<1 and abs(m)<medio:
                    c=TONOS[1]
                    if math.cos(giro)>.3 and y>.72 and int((m+1)*n/2)%3==1: c=INK
            if c: puntos[(i,j)]=c
    return puntos
giros=[math.tau*k/N for k in range(N)]
guarda('calavera',16,16,[craneo(g,16,.3) for g in giros],filas=1,cuadrosPorSegundo=16)
guarda('calavera_chica',9,9,[craneo(g,9,.32) for g in giros],filas=1,cuadrosPorSegundo=16)

# Un arma con sus tres lugares: llenos, los que mas salen en ese nivel. En x3, ademas, el brillo de las piezas raras.
ACERO={'1':(100,108,138),'2':(168,178,204),'3':(236,242,252)}
ARMA=('...333333333333','..2222222222222','..2222222222222','..11111.1......','..1111..1......','..111111.......','..111..........')
def botin(llenos):
    px={(x+3,y):ACERO[c] for y,f in enumerate(ARMA) for x,c in enumerate(f) if c!='.'}
    for k in range(3):
        for y in range(4):
            for x in range(6):
                borde=x in (0,5) or y in (0,3)
                if k<llenos: px[(k*7+x,9+y)]=(255,255,255) if y==0 else (226,212,176)
                elif borde: px[(k*7+x,9+y)]=(92,86,112)
                else: px[(k*7+x,9+y)]=(36,31,54)
    if llenos==3:
        for x,y in ((18,0),(17,1),(18,1),(19,1),(18,2)): px[(x,y)]=(255,232,140)
    return px
guarda('botin',20,13,[botin(k) for k in (1,2,3)],cuadros=dict(x1=0,x2=1,x3=2))
