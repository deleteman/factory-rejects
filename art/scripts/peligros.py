# La cinta en movimiento y la placa que marca donde cae la prensa. Usa conveyor_belt.png, que ya existe. Solo necesita Pillow.
import os, json; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','escenario')
def guardar(nombre,im,**datos):
    im.save(f'{OUT}/{nombre}.png'); print('ok',nombre,im.size)
    with open(f'{OUT}/{nombre}.json','w',newline='\n') as f: json.dump(datos,f,indent=1)

# Los listones se repiten cada 16 px: con un cuadro por pixel, la goma va justo a la velocidad del piso. La madera no se mueve.
ARRIBA,ABAJO,PASO,COL=6,35,16,4
base=Image.open(f'{OUT}/conveyor_belt.png').convert('RGBA'); W,H=base.size
hoja=Image.new('RGBA',(W*COL,H*(PASO//COL)))
for n in range(PASO):
    cuadro=base.copy()
    for y in range(ARRIBA,ABAJO):
        for x in range(W): cuadro.putpixel((x,y),base.getpixel(((x-n)%PASO,y)))
    hoja.paste(cuadro,(n%COL*W,n//COL*H))
guardar('conveyor_belt_run',hoja,ancho=W,alto=H,columnas=COL,ancla=[0,5],animaciones=dict(quieto=list(range(PASO))))

# La placa: chapa hundida con franjas de peligro en el borde y un agujero por cada pua.
INK,HIERRO,LUZ,HUECO=(14,11,24),(52,50,66),(74,72,92),(26,23,36); AMARILLO,NEGRO=(190,140,44),(36,31,41)
W,H,B=72,40,6; im=Image.new('RGBA',(W,H))
for y in range(H):
    for x in range(W):
        d=min(x,y,W-1-x,H-1-y)
        c=INK if d==0 else (AMARILLO if (x+y)//6%2 else NEGRO) if d<B else INK if d==B else HIERRO
        if d==B+1 and y==B+1: c=LUZ
        im.putpixel((x,y),c+(255,))
for i in range(6):
    for j in range(2):
        cx,cy=12+i*9.6,15+j*10
        for y in range(H):
            for x in range(W):
                if ((x-cx)/2.4)**2+((y-cy)/1.7)**2<=1: im.putpixel((x,y),HUECO+(255,))
guardar('press_plate',im,ancho=W,alto=H,columnas=1,ancla=[2,2])

# El brazo de la prensa: el mismo caño de press.png, repetido para arriba. Se puede encimar uno sobre otro sin que se note.
prensa=Image.open(f'{OUT}/press.png').convert('RGBA'); X0,X1,VUELTA,VUELTAS=26,46,22,10
brazo=Image.new('RGBA',(X1-X0,VUELTA*VUELTAS))
for y in range(brazo.height):
    # Se cuenta desde abajo, donde sigue el caño que ya trae la prensa.
    fila=12+(y+VUELTA-brazo.height-12)%VUELTA
    for x in range(X0,X1): brazo.putpixel((x-X0,y),prensa.getpixel((x,fila)))
guardar('press_arm',brazo,ancho=brazo.width,alto=brazo.height,columnas=1,ancla=[brazo.width/2,brazo.height])
