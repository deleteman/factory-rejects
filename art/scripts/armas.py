# Las tres armas estan modeladas aca mismo, sin packs. 32 angulos cada una, en sentido antihorario desde la derecha.
import sys, os, json; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from pix import *; from PIL import Image
OUT=os.path.join(AQUI,'..','..','sprites','generados','armas'); os.makedirs(OUT,exist_ok=True)
GREY=[(62,60,84),(112,116,140),(176,184,200)]; BLK=[(24,20,37),(24,20,37),(120,230,240)]; STEEL=[(58,68,102),(90,105,136),(139,155,180)]; GOLD=[(130,70,30),(200,130,40),(250,200,90)]
def mk(name,ramp):
    m=bpy.data.materials.new(name); m.use_nodes=True; toon(m,ramp); return m
def box(size,loc,mat,par=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; o.data.materials.append(mat); o.parent=par; return o
def cyl(r,h,loc,mat,par=None,rot=(0,0,0),v=12):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=loc,rotation=rot,vertices=v); o=bpy.context.object; o.data.materials.append(mat); o.parent=par; return o
s,cam=reset(); P=32/(4.0266*.7071)/1.25*1.15
piv=bpy.data.objects.new('piv',None); s.collection.objects.link(piv); st=mk('st',STEEL); go=mk('go',GOLD); gr=mk('gr',[(38,34,56),(62,60,84),(112,116,140)])
dk=mk('dk',[(38,43,68),(58,68,102),(90,105,136)]); re=mk('re',[(110,30,45),(190,50,55),(240,100,80)]); cy=mk('cy',[(20,90,120),(30,160,190),(110,235,240)])
piv.rotation_euler[2]=0
def ry(l): return (0,math.pi/2,0)
W={'pistola':[box((1.5,.55,.6),(.7,0,0),st,piv),box((.5,.45,.9),(.15,0,-.55),dk,piv),box((.5,.6,.2),(1.0,0,.35),go,piv)],
 'metralla':[box((1.7,.7,.7),(.4,0,0),dk,piv),cyl(.2,2.0,(2.0,.22,.1),st,piv,ry(0)),cyl(.2,2.0,(2.0,-.22,.1),st,piv,ry(0)),box((.6,.8,1.1),(.7,0,-.7),go,piv),box((.35,.9,.6),(2.4,0,.1),re,piv)],
 'canon':[cyl(.62,2.6,(1.0,0,0),st,piv,ry(0)),cyl(.8,.6,(2.3,0,0),re,piv,ry(0)),cyl(.55,.2,(2.55,0,0),gr,piv,ry(0)),box((.7,1.3,1.2),(-.3,0,0),dk,piv),cyl(.35,.7,(.8,0,.7),cy,piv,ry(0))]}
allw=sum(W.values(),[])
NOM={'pistola':'pistol','metralla':'smg','canon':'cannon'}
for n,parts in W.items():
    for o in allw: o.hide_render=o not in parts
    H=Image.new('RGBA',(64*8,64*4))
    for a in range(32):
        piv.rotation_euler[2]=math.radians(a*11.25); aim(s,cam,64,64,P,(0,0,0)); H.paste(Image.fromarray(shoot(s)),(a%8*64,a//8*64))
    H.save(f'{OUT}/{NOM[n]}.png'); json.dump({'ancho':64,'alto':64,'columnas':8,'angulos':32,'gradosPorCuadro':11.25,'ancla':[32,32]},open(f'{OUT}/{NOM[n]}.json','w'),indent=1); print('ok',NOM[n],flush=True)
