# La estela de los tiros propios: blanca, para que el juego la tina con el color de quien tiro. Solo necesita Pillow.
import os, json; from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','balas')
W,H=32,5; BAYER=((0,8,2,10),(12,4,14,6),(3,11,1,9),(15,7,13,5))
im=Image.new('RGBA',(W,H))
for x in range(W):
    lejos=(W-1-x)/W                              # 0 contra el tiro, 1 en la punta
    medio=0 if lejos>.62 else 1 if lejos>.2 else 2   # se afina hacia atras
    for y in range(H):
        if abs(y-H//2)>medio: continue
        # Tramado en vez de degrade, como el resto de los efectos.
        if (1-lejos)*1.5<(BAYER[y%4][x%4]+.5)/16: continue
        im.putpixel((x,y),(255,255,255,235 if y==H//2 else 170))
im.save(f'{OUT}/estela.png'); print('ok estela',im.size)
with open(f'{OUT}/estela.json','w',newline='\n') as a: json.dump(dict(ancho=W,alto=H,columnas=1,filas=1,ancla=[W,H//2+.5]),a,indent=1)
