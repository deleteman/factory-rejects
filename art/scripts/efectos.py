# Lo que no sale de ningún modelo: la sombra y el frente de las plataformas. Solo necesita Pillow.
import os; from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','efectos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24)
i=Image.new('RGBA',(22,10)); ImageDraw.Draw(i).ellipse((0,0,21,9),fill=INK+(110,)); i.save(f'{OUT}/sombra.png')

# El frente mide una fila del piso: es el pedazo de abajo de la pared, con un filo claro arriba para que se lea el borde.
ESC=os.path.join(OUT,'..','escenario')
i=Image.open(f'{ESC}/wall.png').convert('RGBA').crop((0,32,32,56)); d=ImageDraw.Draw(i)
d.rectangle((0,0,31,1),fill=(150,158,162,255)); d.line((0,2,31,2),fill=INK+(255,)); i.save(f'{ESC}/platform_front.png')
