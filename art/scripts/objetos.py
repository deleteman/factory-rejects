# Objetos que ningun pack trae: cinta, prensa, engranaje, huevos, tanque, horno, tolva y jaula. Correr despues de escenario.py
import os, math; from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados','escenario'); INK=(14,11,24,255)
PARED=Image.open(f'{OUT}/wall.png').convert('RGBA')
def hoja(w,h): i=Image.new('RGBA',(w,h)); return i,ImageDraw.Draw(i)
def sav(n,i): i.save(f'{OUT}/{NOM.get(n,n)}.png')
NOM={'cinta':'conveyor_belt','prensa':'press','engranaje':'gear','huevo0':'egg','huevo1':'egg_cracked','huevo2':'egg_open','tanque':'hatch_tank','horno':'furnace_mouth','tolva':'chute','jaula':'cage'}
# ---- piezas generadas ----
i,q=hoja(64,46)                                             # tramo de cinta
q.rectangle((0,0,63,45),fill=(70,60,74)); q.rectangle((0,0,63,4),fill=(150,112,62)); q.rectangle((0,4,63,5),fill=INK); q.rectangle((0,36,63,40),fill=(150,112,62)); q.rectangle((0,41,63,45),fill=(74,52,40)); q.rectangle((0,35,63,35),fill=INK)
for x in range(0,64,16): q.rectangle((x,6,x+1,34),fill=(50,42,56)); q.line((x+6,14,x+11,20),fill=(226,170,70),width=2); q.line((x+11,20,x+6,26),fill=(226,170,70),width=2); q.rectangle((x+7,1,x+9,3),fill=(90,66,44)); q.rectangle((x+7,37,x+9,39),fill=(90,66,44))
sav('cinta',i)
i,q=hoja(72,118)                                            # prensa: columna, cabezal con púas
q.rectangle((28,0,43,60),fill=(120,124,142)); q.rectangle((28,0,32,60),fill=(168,172,190)); q.rectangle((40,0,43,60),fill=(80,82,100)); [q.rectangle((26,y,45,y+3),fill=(70,70,88)) for y in(12,34,54)]
q.rectangle((0,58,71,92),fill=(104,108,128)); q.rectangle((0,58,71,64),fill=(160,164,184)); q.rectangle((0,92,71,104),fill=(222,170,50))
for x in range(-8,80,16): q.polygon([(x,104),(x+8,104),(x+16,92),(x+8,92)],fill=(38,32,44))
for x in range(2,70,12): q.polygon([(x,105),(x+9,105),(x+4,117)],fill=(196,200,214)); q.line((x,105,x+4,117),fill=(120,124,142))
[q.ellipse((x,72,x+5,77),fill=(64,64,82)) for x in(6,22,44,60)]; q.rectangle((0,58,71,104),outline=None); sav('prensa',i.crop((0,0,72,118)))
i,q=hoja(60,60)                                             # engranaje
c=30
for k in range(10): a=k*math.pi/5; q.polygon([(c+math.cos(a+s)*r,c+math.sin(a+s)*r) for s,r in((-.17,20),(-.11,29),(.11,29),(.17,20))],fill=(112,96,92))
q.ellipse((8,8,52,52),fill=(112,96,92)); q.ellipse((13,13,47,47),fill=(80,66,68)); q.ellipse((22,22,38,38),fill=(140,120,108)); q.ellipse((27,27,33,33),fill=INK); [q.ellipse((c+math.cos(a)*13-2,c+math.sin(a)*13-2,c+math.cos(a)*13+2,c+math.sin(a)*13+2),fill=(48,40,48)) for a in(.4,2,3.5,5.1)]; sav('engranaje',i)
def huevo(roto):
    i,q=hoja(30,38); q.ellipse((1,0,28,36),fill=(122,206,164)); q.ellipse((3,1,23,30),fill=(168,238,198)); q.ellipse((7,4,14,13),fill=(222,255,236)); [q.ellipse((x,y,x+s,y+s),fill=(62,148,116)) for x,y,s in((5,20,5),(19,10,4),(15,26,6),(22,20,3))]
    if roto==1: q.line([(2,16),(8,12),(13,18),(18,11),(23,17),(28,13)],fill=INK,width=2)
    if roto==2:
        q.rectangle((0,0,30,15),fill=(0,0,0,0)); q.polygon([(1,20),(5,13),(10,19),(15,12),(20,19),(25,13),(28,20)],fill=(122,206,164)); q.ellipse((4,16,25,24),fill=(34,70,62))
    return i
for r in range(3): sav('huevo%d'%r,huevo(r))
i,q=hoja(40,72)                                             # tanque de incubación
q.ellipse((2,54,37,70),fill=(66,76,92)); q.rectangle((2,52,37,62),fill=(66,76,92)); q.ellipse((2,46,37,60),fill=(104,118,134)); q.rectangle((6,12,33,53),fill=(46,150,112)); q.ellipse((6,46,33,58),fill=(46,150,112)); q.rectangle((8,14,13,50),fill=(130,240,190)); q.rectangle((28,14,31,52),fill=(30,104,84))
q.ellipse((13,26,27,42),fill=(24,78,68)); q.ellipse((16,20,26,31),fill=(24,78,68)); q.rectangle((18,24,19,25),fill=(255,250,200)); q.rectangle((23,24,24,25),fill=(255,250,200)); [q.ellipse((x,y,x+2,y+2),fill=(190,255,225)) for x,y in((16,16),(25,46),(22,12),(15,46))]
q.ellipse((2,2,37,18),fill=(104,118,134)); q.ellipse((6,2,33,12),fill=(150,164,178)); q.rectangle((17,0,22,6),fill=(66,76,92)); sav('tanque',i)
i,q=hoja(64,56)                                             # boca de horno
i.paste(PARED,(0,0)); q=ImageDraw.Draw(i); q.pieslice((8,14,55,66),180,360,fill=(58,42,44)); q.pieslice((12,18,51,64),180,360,fill=(255,110,30)); q.rectangle((8,40,55,52),fill=(58,42,44)); q.rectangle((12,40,51,50),fill=(255,110,30)); q.ellipse((18,28,45,58),fill=(255,190,60)); q.ellipse((24,38,39,56),fill=(255,246,190)); q.rectangle((8,51,55,55),fill=(58,42,44)); [q.rectangle((x,20 if 20<x<42 else 28,x+2,51),fill=(34,24,30)) for x in(17,25,33,41,48)]; sav('horno',i)
i,q=hoja(64,56)                                             # tolva: por acá caen los fallados
i.paste(PARED,(0,0)); q=ImageDraw.Draw(i); q.rectangle((10,14,53,50),fill=(96,102,124)); q.rectangle((14,18,49,50),fill=(16,13,26)); q.polygon([(10,50),(53,50),(60,55),(3,55)],fill=(130,136,158)); [q.ellipse((x,y,x+2,y+2),fill=(48,50,66)) for x,y in((11,16),(50,16),(11,44),(50,44))]; q.rectangle((14,18,49,21),fill=(222,170,50)); [q.polygon([(x,22),(x+4,22),(x+8,18),(x+4,18)],fill=INK) for x in range(14,46,9)]; sav('tolva',i)
i,q=hoja(44,66)                                             # jaula colgante
q.rectangle((21,0,22,14),fill=(120,124,142)); q.ellipse((4,10,39,22),fill=(96,100,120)); q.ellipse((8,12,35,20),fill=(56,58,76)); q.ellipse((4,52,39,64),fill=(96,100,120)); q.ellipse((8,53,35,61),fill=(44,44,60)); [q.rectangle((x,16,x+1,58 if 8<x<34 else 56),fill=(136,140,160)) for x in(5,12,19,25,32,37)]; sav('jaula',i)
