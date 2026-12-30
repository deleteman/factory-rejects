# Filma axe_juego.glb en 8 direcciones y arma sprites/generados/enemigos/axe.png + axe.json
import sys,os,json; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ)
from pix import *; from PIL import Image
G=os.path.join(AQ,'..','..','sprites','generados','enemigos'); os.makedirs(G,exist_ok=True)
ALTO=50; TOPE=(14,11,24); C,AX,AY=120,60,80                          # celda, y donde pisa dentro de la celda
AN=[('quieto','Idle',[0,12,24,36],6),('correr','Run',[0,2,4,6,8,10,12,14],14),('atacar','Attack',[2,4,9,11,13,18],None),('golpe','Hit',[3,6],12),('morir','Death',[4,8,12,15,18,22],12)]
s,cam=reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(AQ,'..','packs','dibujos','axe_juego.glb'))
for m in list(bpy.data.materials): toon(m)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); [setattr(t,'mute',True) for t in arm.animation_data.nla_tracks]
piv=bpy.data.objects.new('piv',None); s.collection.objects.link(piv); arm.parent=piv
ppu=ALTO/(14.9*.7071); aim(s,cam,C,C,ppu,(0,0,(AY-C/2)/ppu/.7071)); H=Image.new('RGBA',(C*26,C*8)); mal=0
from PIL import ImageDraw; from bpy_extras.object_utils import world_to_camera_view
def filo(f):                                          # donde estan la punta y el nacimiento del filo en ese cuadro, en pixeles
    e,q=divmod(f,1); s.frame_set(int(e),subframe=q); b=arm.pose.bones['mano.R']; M=arm.matrix_world@b.matrix@b.bone.matrix_local.inverted(); r=[]
    for x,z in((-2.02-2.4*1.75,5.5-.5*1.75),(-2.02-.85*1.75,5.5-.45*1.75)): v=world_to_camera_view(s,cam,M@Vector((x,0,z))); r.append((v.x*C,(1-v.y)*C))
    return r
def estela(i,f,d):                                    # media luna clara que deja el hacha al bajar, ya pintada en el PNG
    if f not in(11,13): return i
    T=[filo(v) for v in np.linspace(9.2,11,14)] if f==11 else [filo(v) for v in np.linspace(10.4,13,14)]; n=len(T); L=Image.new('RGBA',(C,C)); D=ImageDraw.Draw(L)
    for k in range(n-1):
        c=(255,255,255,255) if k>n*.6 and f==11 else (206,224,248,255) if k>n*.35 else (134,156,200,255); g=lambda q,j:(T[q][0][0]+(T[q][1][0]-T[q][0][0])*j,T[q][0][1]+(T[q][1][1]-T[q][0][1])*j); a_,b_=[.75*(v/(n-1))**1.3*(1 if f==11 else .55) for v in(k,k+1)]
        D.polygon([g(k,0),g(k+1,0),g(k+1,b_),g(k,a_)],fill=c); D.line([g(k,0),g(k+1,0)],fill=c,width=1)
    o=Image.fromarray(i); A,B=(o,L) if d not in(3,4,5) else (L,o); A=A.copy(); A.alpha_composite(B)
    if d not in(3,4,5): A.alpha_composite(solo_hacha(i))
    return np.array(A)
def solo_hacha(i):                                    # el hacha va por delante de su estela
    a=i.copy(); c=a[...,:3].astype(int); gris=(a[...,3]>0)&(c.max(-1)-c.min(-1)<60)&(c.max(-1)>95); a[~gris]=0; return Image.fromarray(a)
for d in range(8):
    c=0; piv.rotation_euler=(0,0,math.radians(d*45))
    for _,n,F,_ in AN:
        a=next(x for x in bpy.data.actions if x.name.split('_')[0]==n); arm.animation_data.action=a
        if a.slots: arm.animation_data.action_slot=a.slots[0]
        for f in F:
            s.frame_set(f); i=shoot(s); op=i[...,3]>0; i[op,:3]=np.clip(i[op,:3]*1.32+14,0,255); m=op; mal+=bool(m[0].any()|m[-1].any()|m[:,0].any()|m[:,-1].any())
            e=np.zeros_like(m); e[1:]|=m[:-1]; e[:-1]|=m[1:]; e[:,1:]|=m[:,:-1]; e[:,:-1]|=m[:,1:]; i[e&~m]=(*TOPE,255); i=estela(i,f,d) if n=='Attack' else i; H.paste(Image.fromarray(i),(c*C,d*C)); c+=1
H.save(f'{G}/axe.png'); q,A=0,{}
for n,_,F,v in AN: A[n]=list(range(q,q+len(F))); q+=len(F)
json.dump({'ancho':C,'alto':C,'columnas':26,'filas':['abajo','abajo-derecha','derecha','arriba-derecha','arriba','arriba-izquierda','izquierda','abajo-izquierda'],'animaciones':A,'cuadrosPorSegundo':{n:v for n,_,_,v in AN if v},'duracionAtacar':[.06,.08,.24,.05,.14,.1],'cuadroDelGolpe':A['atacar'][3],'ancla':[AX,AY]},open(f'{G}/axe.json','w'),indent=1); print('hoja axe',H.size,'cortados',mal)
