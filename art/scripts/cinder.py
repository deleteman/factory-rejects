# Filma cinder_juego.glb en 8 direcciones -> sprites/generados/enemigos/cinder.png, y pinta el aro que vuela -> sprites/generados/balas/cinder_ring.png
import sys,os,json; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ)
from pix import *; from PIL import Image
G=os.path.join(AQ,'..','..','sprites','generados'); os.makedirs(G+'/enemigos',exist_ok=True); os.makedirs(G+'/balas',exist_ok=True)
ALTO=54; TOPE=(14,11,24); C,AX,AY=152,76,102
AN=[('flotar','Idle',[0,6,12,18],8),('mover','Run',[0,2,4,6,8,10,12,14],14),('lanzar','Attack',[3,6,10,11,12,16],None),('sin_aro','SinAro',[0,2,4,6,8,10,12,14],10),('atrapar','Catch',[3,6,9],14),('golpe','Hit',[3,6],12),('morir','Death',[4,8,12,15,18,24],12)]
s,cam=reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(AQ,'..','packs','dibujos','cinder_juego.glb'))
FUEGO={'brasa':(255,138,44),'ojo':(255,232,120),'aro':(150,40,38),'aro2':(255,236,170),'rojo':(230,66,34),'naranja':(255,142,38),'amarillo':(255,226,112)}; AP={'rojo':(92,48,58),'naranja':(140,66,54),'amarillo':(190,92,52),'brasa':(176,84,52)}
MA={m.name.split('.')[0]:m for m in bpy.data.materials}; [toon(m) for n,m in MA.items() if n not in FUEGO]
def prende(on): [toon(MA[n],ramp=[tuple(int(v*k) for v in (c if on or n not in AP else AP[n])) for k in((.84,1,1) if n!='aro' else (.6,.85,1))]) for n,c in FUEGO.items()]
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); [setattr(t,'mute',True) for t in arm.animation_data.nla_tracks]
piv=bpy.data.objects.new('piv',None); s.collection.objects.link(piv); arm.parent=piv
ppu=ALTO/(13.6*.7071); aim(s,cam,C,C,ppu,(0,0,(AY-C/2)/ppu/.7071)); N=sum(len(a[2]) for a in AN); H=Image.new('RGBA',(C*N,C*8)); mal=0; c=0
for _,n,F,_ in AN:
    a=next(x for x in bpy.data.actions if x.name.split('_')[0]==n); arm.animation_data.action=a
    if a.slots: arm.animation_data.action_slot=a.slots[0]
    for f in F:
        prende(not(n=='SinAro' or (n=='Death' and f>=12) or (n=='Attack' and f>=16)))
        for d in range(8):
            piv.rotation_euler=(0,0,math.radians(d*45)); s.frame_set(f); i=shoot(s); m=i[...,3]>0; i[m,:3]=np.clip(i[m,:3]*1.15+10,0,255); mal+=bool(m[0].any()|m[-1].any()|m[:,0].any()|m[:,-1].any())
            e=np.zeros_like(m); e[1:]|=m[:-1]; e[:-1]|=m[1:]; e[:,1:]|=m[:,:-1]; e[:,:-1]|=m[:,1:]; i[e&~m]=(*TOPE,255); H.paste(Image.fromarray(i),(c*C,d*C))
        c+=1
H.save(f'{G}/enemigos/cinder.png'); q,A=0,{}
for n,_,F,_ in AN: A[n]=list(range(q,q+len(F))); q+=len(F)
json.dump({'ancho':C,'alto':C,'columnas':N,'filas':['abajo','abajo-derecha','derecha','arriba-derecha','arriba','arriba-izquierda','izquierda','abajo-izquierda'],'animaciones':A,'cuadrosPorSegundo':{n:v for n,_,_,v in AN if v},'duracionLanzar':[.08,.1,.16,.12,.1,.14],'cuadroDelTiro':A['lanzar'][4],'ancla':[AX,AY]},open(f'{G}/enemigos/cinder.json','w'),indent=1); print('hoja cinder',H.size,'cortados',mal)
# ---- el aro volando: acostado, girando, con llamas y borde rosa de bala enemiga
W_,H_,K=60,44,8; R=Image.new('RGBA',(W_*K,H_)); y,x=np.mgrid[0:H_,0:W_]; x=x+.5-W_/2; y=(y+.5-H_/2-2)/.56; rr=np.hypot(x,y); t=np.arctan2(y,x)
for k in range(K):
    f=k/K*2*np.pi/3; a=np.zeros((H_,W_,4),np.uint8); g=(((t-f)*3/(2*np.pi))%1); le=2.2+5.5*(1-g)**1.6+.8*np.sin(t*9+k*2)          # tres lenguas de fuego que giran
    P=lambda m,c: a.__setitem__(m,(*c,255))
    P((rr>15.5)&(rr<20+le),(226,62,34)); P((rr>16)&(rr<19+le*.62),(255,142,38)); P((rr>14.2)&(rr<19.4),(150,40,34)); P((rr>15)&(rr<18.4),(255,204,92)); P((rr>15.6)&(rr<17.6)&(g<.45),(255,250,214))
    m=a[...,3]>0
    for c_ in((255,60,140),): e=np.zeros_like(m); e[1:]|=m[:-1]; e[:-1]|=m[1:]; e[:,1:]|=m[:,:-1]; e[:,:-1]|=m[:,1:]; a[e&~m]=(*c_,255)
    R.paste(Image.fromarray(a),(k*W_,0))
R.save(f'{G}/balas/cinder_ring.png'); json.dump({'ancho':W_,'alto':H_,'columnas':K,'filas':1,'ancla':[W_//2,H_//2+2],'cuadrosPorSegundo':24,'nota':'no se gira por codigo: ya da vueltas solo'},open(f'{G}/balas/cinder_ring.json','w'),indent=1); print('aro',R.size)
