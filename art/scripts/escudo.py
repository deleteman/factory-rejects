# El escudo del Brick: una chapa curva que cubre 120 grados adelante, vista desde 32 angulos. Solo necesita Pillow.
# Va en dos hojas, para que el cuerpo quede en el medio: lo que pasa por adelante de el y lo que pasa por atras.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','enemigos')
N,COL,L,ANCLA=32,8,80,(40,54); R,ABAJO,ALTO,MEDIO=27,6,36,60; S=math.sqrt(.5)   # la camara mira a 45 grados, como las armas
BORDE=(28,24,32); ACERO=((74,80,96),(112,120,138),(158,168,184),(212,220,230)); ROJO=((122,28,40),(196,44,58)); ADENTRO=((72,76,94),(126,132,152))

def color(f,z,luz,afuera):
    """Una chapa con el canto claro, remaches y una franja roja en el medio."""
    canto=abs(f)>MEDIO-7 or z<2.5 or z>ALTO-2.5
    if not afuera: return ADENTRO[canto]
    if canto: return ACERO[3 if luz>.45 else 2]
    if abs(f)<9: return ROJO[luz>.45]
    if abs(abs(f)-42)<4 and min(abs(z-8),abs(z-ALTO+8))<1.6: return ACERO[3]
    return ACERO[2 if luz>.75 else 1 if luz>.3 else 0]

hojas=[Image.new('RGBA',(L*COL,L*(N//COL))) for _ in range(2)]
for n in range(N):
    a=2*math.pi*n/N; px={}
    # Justo de costado se ve de canto, y parece una espada: se lo gira un poco hacia la camara.
    a-=math.copysign(math.radians(24)*abs(math.cos(a)),math.cos(a))
    puntos=[(math.sin(a+math.radians(f/2)),f/2) for f in range(-2*MEDIO,2*MEDIO+1)]
    for lejos,f in sorted(puntos,reverse=True):        # de atras para adelante
        b=a+math.radians(f); x=ANCLA[0]+R*math.cos(b); piso=ANCLA[1]-R*lejos*S
        luz=max(0,min(1,.5-.35*math.sin(b)-.3*math.cos(b)))
        for m in range(ALTO*2+1):
            z=m/2; px[(int(x),int(round(piso-(ABAJO+z)*S)))]=(color(f,z,luz,math.sin(b)<=.05),lejos>.05)
    for (x,y),(_,atras) in list(px.items()):
        for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)): px.setdefault(q,(BORDE,atras))
    for (x,y),(c,atras) in px.items():
        hojas[atras].putpixel((n%COL*L+x,n//COL*L+y),c+(255,))
for nombre,hoja in zip(('escudo','escudo-atras'),hojas):
    hoja.save(f'{OUT}/{nombre}.png'); print('ok',nombre,hoja.size)
    with open(f'{OUT}/{nombre}.json','w',newline='\n') as f: json.dump(dict(ancho=L,alto=L,columnas=COL,angulos=N,ancla=list(ANCLA)),f,indent=1)
