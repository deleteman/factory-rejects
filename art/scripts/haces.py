# La luz de lo que se agarra: el haz, su anillo y la mancha en el piso. Blancos: el juego los tine, los estira y los suma a lo que hay debajo.
# La luz baja de a escalones con tramado de Bayer, para que no parezca un degrade suave. Solo necesita Pillow.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','haces'); os.makedirs(OUT,exist_ok=True)
BAYER=((0,8,2,10),(12,4,14,6),(3,11,1,9),(15,7,13,5))

def tramado(x,y,luz,pasos):
    """La luz de 0 a 1 llevada a uno de los escalones; entre dos, los puntos se reparten."""
    s=max(0,min(1,luz))*pasos; base=math.floor(s)
    return min(pasos,base+(s-base>(BAYER[y%4][x%4]+.5)/16))/pasos

def guarda(nombre,w,h,ancla,luz,tope,pasos=4):
    im=Image.new('RGBA',(w,h))
    for y in range(h):
        for x in range(w): im.putpixel((x,y),(255,255,255,round(tope*tramado(x,y,luz(x+.5,y+.5),pasos))))
    im.save(f'{OUT}/{nombre}.png')
    json.dump(dict(ancho=w,alto=h,columnas=1,ancla=ancla),open(f'{OUT}/{nombre}.json','w'),indent=1)

# El haz: mas fuerte en el centro y al pie, y se abre un poco hacia arriba.
W,H=28,88
def haz(x,y):
    alto=1-y/H; medio=7+6*alto; d=abs(x-W/2)/medio
    return 0 if d>=1 else (1-d)**.7*(1-alto)**.8
guarda('haz',W,H,[W//2,H],haz,190)

# La mancha: un ovalo que se apaga hacia afuera.
W2,H2=68,40
def luz(x,y):
    r=math.hypot((x-W2/2)/(W2/2),(y-H2/2)/(H2/2)); return 0 if r>=1 else (1-r)**1.1
guarda('luz',W2,H2,[W2//2,H2//2],luz,170)

# El anillo rodea al haz: la mitad de atras es mas tenue.
W3,H3=36,14
def anillo(x,y):
    dx,dy=x-W3/2,y-H3/2; a,b=16,5; r=math.hypot(dx/a,dy/b)
    d=abs(r-1)*r/max(1e-6,math.hypot(dx/a**2,dy/b**2))
    return 0 if d>.95 else (1 if dy>-1 else .5)
guarda('anillo',W3,H3,[W3//2,H3//2],anillo,255,2)

# La luz de una antorcha: redonda y ancha, para que llegue de la pared al piso.
W4,H4=152,128
def antorcha(x,y):
    r=math.hypot((x-W4/2)/(W4/2),(y-H4/2)/(H4/2)); return 0 if r>=1 else (1-r)**1.6
guarda('antorcha',W4,H4,[W4//2,H4//2],antorcha,150,6)
