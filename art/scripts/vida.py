# La vida que sueltan los enemigos: una cruz verde y gruesa, con borde blanco, vista desde 16 angulos mientras gira. Solo necesita Pillow.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','drops'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24); BLANCO=(255,255,255); VERDE=((38,122,54),(95,211,95),(176,255,164)); N,L=16,20; ALTO,BRAZO,FONDO=7,2.4,2.6

def cruz(giro):
    """De cada columna de la pantalla se ve la cara de adelante, o el canto si esta de perfil."""
    c,s=math.cos(giro),math.sin(giro); px={}
    for j in range(L):
        for i in range(L):
            x,y=i+.5-L/2,j+.5-L/2; mejor=None
            # Se corta el solido con el rayo de ese pixel: x = a*c - b*s, con a el ancho de la cruz y b su fondo.
            for k in range(-80,81):
                z=k/8; a=x*c+z*s; b=-x*s+z*c
                dentro=abs(b)<=FONDO and (abs(a)<=BRAZO and abs(y)<=ALTO or abs(a)<=ALTO and abs(y)<=BRAZO)
                if dentro: mejor=(z,a,b)
            if mejor:
                _,a,b=mejor; canto=abs(b)<FONDO-.3
                luz=0 if canto else 2 if (y<-ALTO+1.6 or (y<-BRAZO+1.4 and abs(a)>BRAZO)) else 1
                px[(i,j)]=VERDE[luz]
    return px
def con_borde(px,color):
    fuera={(x+dx,y+dy) for x,y in px for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))}-set(px)
    return {**{p:color for p in fuera},**px}
COL=8; im=Image.new('RGBA',(L*COL,L*(N//COL)))
for n in range(N):
    # Los cuadros van en sentido antihorario desde la derecha, como los de las armas: ahi la cruz esta de frente.
    for (x,y),c in con_borde(con_borde(cruz(math.tau*n/N),BLANCO),INK).items(): im.putpixel((n%COL*L+x,n//COL*L+y),c+(255,))
im.save(f'{OUT}/vida.png'); print('ok vida',im.size)
with open(f'{OUT}/vida.json','w',newline='\n') as f: json.dump(dict(ancho=L,alto=L,columnas=COL,angulos=N,ancla=[L/2,L/2]),f,indent=1)
