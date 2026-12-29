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

# La prensa y su brazo, con la luz del piso y el contorno de tinta de las cajas: lo que tiene que resaltar es la placa, no ella.
TAPA,FILO,FRENTE,BAJO,REMACHE=(86,85,102),(108,107,124),(66,65,80),(48,46,60),(34,31,44)
OXIDO,GASTADO=(82,60,56),(150,112,62)
def rect(im,x0,y0,x1,y1,c):
    for y in range(y0,y1):
        for x in range(x0,x1): im.putpixel((x,y),c+(255,))
W,H=72,60; im=Image.new('RGBA',(W,H))
rect(im,0,0,W,47,INK)
rect(im,1,1,W-1,11,TAPA); rect(im,1,1,W-1,2,FILO)   # la tapa, vista desde arriba
rect(im,1,11,W-1,38,FRENTE); rect(im,1,11,W-1,12,FILO); rect(im,1,33,W-1,38,BAJO)
for x in (1,W-4): rect(im,x,12,x+3,38,BAJO)
for x in (24,47): rect(im,x,13,x+1,38,BAJO)          # juntas de las chapas
for x in (9,17,31,40,54,62):
    for y in (17,29): rect(im,x,y,x+2,y+2,REMACHE); rect(im,x,y+2,x+2,y+3,TAPA)
for x,y,largo in ((10,20,5),(32,32,4),(55,20,7),(63,32,3),(41,20,3)): rect(im,x,y,x+1,y+largo,OXIDO)
rect(im,1,38,W-1,39,INK)
for y in range(39,46):
    for x in range(1,W-1): im.putpixel((x,y),(GASTADO if (x+y)//7%2 else NEGRO)+(255,))
for x,y,l in ((13,41,4),(14,42,3),(37,44,5),(52,40,3),(53,41,4),(27,40,2)): rect(im,x,y,x+l,y+1,BAJO)   # pintura saltada
for i in range(6):                                    # una pua por cada agujero de la placa
    cx=round(12+i*9.6)
    for y in range(47,H):
        m=(H-1-y)//3
        for x in range(cx-m-1,cx+m+2):
            im.putpixel((x,y),(INK if abs(x-cx)>m or y==H-1 else FILO if x<cx else TAPA if x==cx else BAJO)+(255,))
rect(im,24,3,48,9,INK); rect(im,25,4,47,8,BAJO)       # donde entra el brazo
guardar('press_head',im,ancho=W,alto=H,columnas=1,ancla=[W/2,H])

# El brazo se repite para arriba: un caño con un collar cada 22 px. Se puede encimar uno sobre otro sin que se note.
W,VUELTA,VUELTAS=20,22,10; im=Image.new('RGBA',(W,VUELTA*VUELTAS))
for n in range(VUELTAS):
    y=n*VUELTA
    rect(im,2,y,W-2,y+VUELTA,INK); rect(im,3,y,W-3,y+VUELTA,FRENTE); rect(im,4,y,7,y+VUELTA,TAPA); rect(im,13,y,W-3,y+VUELTA,BAJO)
    rect(im,0,y+15,W,y+22,INK); rect(im,1,y+16,W-1,y+21,BAJO); rect(im,1,y+16,W-1,y+17,TAPA); rect(im,4,y+17,7,y+21,FRENTE)
guardar('press_arm',im,ancho=W,alto=im.height,columnas=1,ancla=[W/2,im.height])
