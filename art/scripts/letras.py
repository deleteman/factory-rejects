# Las letras del juego, desde Pixel Operator (CC0). Una celda por letra, blancas con borde oscuro: el juego las tine. Solo necesita Pillow.
import os, json, math; from PIL import Image, ImageDraw, ImageFont
AQUI=os.path.dirname(os.path.abspath(__file__)); PACK=os.path.join(AQUI,'..','packs','pixel-operator')
OUT=os.path.join(AQUI,'..','..','sprites','generados','letras'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24,255); COLUMNAS=16
# Todo el latin de Europa occidental, y lo que agrega el idioma de prueba. El espacio duro separa miles en algunos idiomas.
LETRAS=''.join(map(chr,[*range(32,127),*range(0xa0,0x100)]))+'ŠšŽžŒœŸ–—‘’“”„…•™€'

def dibujo(fuente,letra):
    """Que pixeles prende la letra, contados desde su punto de partida y el borde de arriba."""
    im=Image.new('1',(64,64)); ImageDraw.Draw(im).text((16,16),letra,font=fuente,fill=1); px=im.load()
    return {(x-16,y-16) for x in range(64) for y in range(64) if px[x,y]}

def hoja(nombre,archivo,cuerpo):
    fuente=ImageFont.truetype(os.path.join(PACK,archivo),cuerpo); falta=dibujo(fuente,'\uffff')
    letras=[(c,dibujo(fuente,c)) for c in LETRAS]; letras=[(c,d) for c,d in letras if d!=falta]
    todo=[p for _,d in letras for p in d]; x0=min(x for x,_ in todo)-1; y0=min(y for _,y in todo)-1
    w=max(x for x,_ in todo)+2-x0; h=max(y for _,y in todo)+2-y0
    im=Image.new('RGBA',(w*COLUMNAS,h*math.ceil(len(letras)/COLUMNAS)))
    for i,(_,d) in enumerate(letras):
        ox,oy=i%COLUMNAS*w-x0,i//COLUMNAS*h-y0
        for x,y in d:
            for bx in (-1,0,1):
                for by in (-1,0,1): im.putpixel((ox+x+bx,oy+y+by),INK)
        for x,y in d: im.putpixel((ox+x,oy+y),(255,255,255,255))
    im.save(f'{OUT}/{nombre}.png')
    datos=dict(ancho=w,alto=h,columnas=COLUMNAS,ancla=[-x0,-y0],cuerpo=cuerpo,letras=''.join(c for c,_ in letras),avances=[round(fuente.getlength(c)) for c,_ in letras])
    with open(f'{OUT}/{nombre}.json','w',encoding='utf-8',newline='\n') as f: json.dump(datos,f,ensure_ascii=False)
    print('ok',nombre,im.size,len(letras),'letras')

hoja('chica','PixelOperator8.ttf',8)
hoja('grande','PixelOperator-Bold.ttf',16)
