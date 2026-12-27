# Lo que acompaña a los personajes y no sale de ningún modelo: la sombra. Solo necesita Pillow.
import os; from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','efectos'); os.makedirs(OUT,exist_ok=True)
INK=(14,11,24)
i=Image.new('RGBA',(22,10)); ImageDraw.Draw(i).ellipse((0,0,21,9),fill=INK+(110,)); i.save(f'{OUT}/sombra.png')
