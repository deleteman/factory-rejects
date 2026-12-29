# La estela y el brillo de los tiros propios: blancos, para que el juego los tina con el color de quien tiro. Solo necesita Pillow.
import os, json, math; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','balas')
BAYER=((0,8,2,10),(12,4,14,6),(3,11,1,9),(15,7,13,5))

def guarda(nombre,w,h,ancla,opaco):
    im=Image.new('RGBA',(w,h))
    for y in range(h):
        for x in range(w): im.putpixel((x,y),(255,255,255,opaco(x,y)))
    im.save(f'{OUT}/{nombre}.png'); print('ok',nombre,im.size)
    with open(f'{OUT}/{nombre}.json','w',newline='\n') as a: json.dump(dict(ancho=w,alto=h,columnas=1,filas=1,ancla=ancla),a,indent=1)

# Se afina hacia atras. El centro es macizo casi hasta la punta: a 10 px por cuadro, uno tramado no se ve.
W,H=64,9
def estela(x,y):
    lejos=(W-1-x)/W                              # 0 contra el tiro, 1 en la punta
    medio=4.5*(1-lejos)**.8; d=abs(y-H//2)
    if d>medio: return 0
    if (1-lejos)*3<(BAYER[y%4][x%4]+.5)/16: return 0
    return 255 if d<=medio*.5 else 150
guarda('estela',W,H,[W,H//2+.5],estela)

# El brillo: redondo, en tres escalones con tramado entre uno y otro.
L=32
def brillo(x,y):
    luz=1-math.hypot(x+.5-L/2,y+.5-L/2)/(L/2)
    if luz<=0: return 0
    s=luz*3; base=math.floor(s)
    return round(200*min(3,base+(s-base>(BAYER[y%4][x%4]+.5)/16))/3)
guarda('brillo',L,L,[L/2,L/2],brillo)
