# Lo que no sale de ningún modelo: la sombra y las plataformas. Solo necesita Pillow.
import os; from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','efectos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24)
i=Image.new('RGBA',(22,10)); ImageDraw.Draw(i).ellipse((0,0,21,9),fill=INK+(110,)); i.save(f'{OUT}/sombra.png')

# Sombra de las piezas redondas. Es grande porque el juego la achica al tamano de cada una.
i=Image.new('RGBA',(96,64)); ImageDraw.Draw(i).ellipse((0,0,95,63),fill=INK+(120,)); i.save(f'{OUT}/sombra_redonda.png')

# Plataformas, en piezas de una celda del piso (32 x 24): losas claras, contorno negro, frente oscuro y sombra corrida.
ESC=os.path.join(OUT,'..','escenario'); W,H=32,24
def tono(im,f): r,g,b,a=im.convert('RGBA').split(); return Image.merge('RGBA',[c.point(lambda v,k=k: min(255,int(v*k))) for c,k in zip((r,g,b),f)]+[a])
def guardar(im,n): im.save(f'{ESC}/platform_{n}.png')
# Una losa ocupa 2 x 2 celdas, asi que se corta en cuatro.
losa=tono(Image.open(f'{ESC}/floor_tile_large.png').crop((0,0,W*2,H*2-3)).resize((W*2,H*2),0),(1.24,1.2,1.14)); d=ImageDraw.Draw(losa)
d.line((0,0,W*2,0),fill=(92,82,78,255)); d.line((0,0,0,H*2),fill=(92,82,78,255))
for n,(x,y) in dict(top_nw=(0,0),top_ne=(W,0),top_sw=(0,H),top_se=(W,H)).items(): guardar(losa.crop((x,y,x+W,y+H)),n)
f=tono(Image.open(f'{ESC}/wall.png').crop((0,18,W,18+H)),(.62,.52,.52)); d=ImageDraw.Draw(f)
d.rectangle((0,0,W,2),fill=(222,204,184,255)); d.line((0,3,W,3),fill=INK+(255,)); d.line((0,H-1,W,H-1),fill=INK+(255,)); guardar(f,'front')
for n,l in dict(edge_left=(0,0,0,H),edge_right=(W-1,0,W-1,H),edge_top=(0,0,W,0)).items(): i=Image.new('RGBA',(W,H)); ImageDraw.Draw(i).line(l,fill=INK+(255,)); guardar(i,n)
guardar(Image.new('RGBA',(W,H),INK+(120,)),'shadow')

# Clavo: apunta a la derecha y el juego lo gira. La cabeza va atras y la punta, mas clara, adelante.
i=Image.new('RGBA',(16,6)); d=ImageDraw.Draw(i)
d.rectangle((0,0,3,5),fill=INK+(255,)); d.rectangle((2,1,13,4),fill=INK+(255,)); d.rectangle((14,2,15,3),fill=INK+(255,))
d.rectangle((1,1,2,4),fill=(255,236,190,255)); d.line((3,2,13,2),fill=(255,250,235,255)); d.line((3,3,12,3),fill=(176,196,216,255)); i.save(f'{OUT}/clavo.png')
