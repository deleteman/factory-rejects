# Modelo 3D del enemigo del hacha, hecho a partir de un dibujo a lapiz. Las medidas salen de la foto (1 unidad = 100 pixeles).
# Uso: python3 dibujo_axe.py   ->  art/packs/dibujos/axe.glb (fiel al dibujo) y axe_juego.glb (cabeza y hacha mas grandes, para que se lea chiquito)
import bpy,math,os,sys; import numpy as np; from mathutils import Vector,Matrix,Euler
AQ=os.path.dirname(os.path.abspath(__file__)); SAL=os.path.join(AQ,'..','packs','dibujos'); rad=math.radians
COL={'piel':(142,176,128),'pelo':(96,58,40),'remera':(176,72,62),'pantalon':(74,92,132),'cinto':(38,32,42),'lapiz':(34,28,40),'ojo':(20,16,26),'blanco':(246,244,236),'madera':(150,98,56),'metal':(136,148,168),'filo':(226,234,244)}
MAT=list(COL); BO={'raiz':((0,0,5),None),'torso':((0,0,5.6),'raiz'),'cabeza':((0,0,10.2),'torso')}
for s_,x in(('R',-1),('L',1)):
    BO.update({'brazo.'+s_:((1.02*x,0,9.4),'torso'),'codo.'+s_:((1.5*x,0,7.55),'brazo.'+s_),'mano.'+s_:((1.9*x,0,6.0),'codo.'+s_),'pierna.'+s_:((.6*x,0,4.9),'raiz'),'rodilla.'+s_:((.6*x,0,2.9),'pierna.'+s_),'pie.'+s_:((.6*x,0,1.35),'rodilla.'+s_)})
ESC,BRILLA=(),{}                                       # otros dibujos: huesos que cambian de tamano y colores que brillan
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
class Malla:
    def __init__(s): s.V=[]; s.F=[]; s.M=[]; s.W=[]
    def v(s,p,w): s.V.append(tuple(p)); s.W.append({w:1.} if isinstance(w,str) else w); return len(s.V)-1
    def f(s,i,m): s.F.append(tuple(i)); s.M.append(MAT.index(m))
    def rej(s,G,m,cierra=True):                       # une filas de puntos ya creados
        for a,b in zip(G,G[1:]):
            n=len(a)
            for k in range(n if cierra else n-1): s.f((a[k],a[(k+1)%n],b[(k+1)%n],b[k]),m)
    def tubo(s,P,R,w,m,n=14,tapas=True):              # P puntos, R radios, w(punto)->pesos
        P=[Vector(p) for p in P]; G=[]
        for i,(p,r) in enumerate(zip(P,R)):
            d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u=d.cross(Vector((0,1,0))); u=(u if u.length>.1 else d.cross(Vector((1,0,0)))).normalized(); q=u.cross(d)
            G.append([s.v(p+(u*math.cos(a)+q*math.sin(a))*r,w(p)) for a in(k*2*math.pi/n for k in range(n))])
        s.rej(G,m)
        if tapas:
            for g,p,o in((G[0],P[0],-1),(G[-1],P[-1],1)):
                c=s.v(p,w(p)); [s.f((g[k],g[(k+1)%n],c),m) for k in range(n)]
    def bola(s,c,r,w,m,n=16,h=10):
        G=[[s.v((c[0]+r[0]*math.sin(b)*math.sin(a),c[1]-r[1]*math.sin(b)*math.cos(a),c[2]+r[2]*math.cos(b)),w) for a in(k*2*math.pi/n for k in range(n))] for b in(math.pi*(j+.02)/(h+.04-.0) for j in range(h+1))]; s.rej(G,m)
def interp(A,x):                                       # A: lista (angulo,valor) que da la vuelta
    A=sorted(A); A=[(A[-1][0]-360,A[-1][1])]+A+[(A[0][0]+360,A[0][1])]
    for (a,u),(b,v) in zip(A,A[1:]):
        if a<=x<=b: return u+(v-u)*(x-a)/max(1e-6,b-a)
def rueda(A,n): return sorted({round(a%360,3) for a,_ in A}|{k*360/n for k in range(n)})
def arma(cab=1.,hac=1.):
    m=Malla(); X=lambda px,c,r:max(-.985,min(.985,(px-c)/r)); ang=lambda px,c,r:math.degrees(math.asin(X(px,c,r))); Z=lambda py:(1485-py)/100
    # ---- cuerpo
    To=[(9.98,.3,.3),(9.88,.72,.45),(9.66,1.02,.6),(9.1,1.12,.68),(8.,1.13,.7),(6.8,1.18,.72),(5.8,1.24,.76),(5.1,1.22,.78),(4.6,.9,.7)]
    wt=lambda z:{'torso':sm(5.2,6.2,z),'raiz':1-sm(5.2,6.2,z)}
    n=24; G=[[m.v((rx*math.sin(a),-ry*math.cos(a),z),wt(z)) for a in(k*2*math.pi/n for k in range(n))] for z,rx,ry in To]; m.rej(G,'piel'); c=m.v((0,0,4.5),'raiz'); [m.f((G[-1][k],G[-1][(k+1)%n],c),'piel') for k in range(n)]
    m.tubo([(0,0,9.7),(0,0,10.9)],[.3,.3],lambda p:{'torso':1-sm(9.8,10.7,p.z),'cabeza':sm(9.8,10.7,p.z)},'piel')
    m.bola((-.12,-.755,6.1),(.06,.04,.06),'torso','lapiz',8,4)        # ombligo
    def ropa(filas,dob,hem,mat,w,ns=36,gro=.07):                      # filas (z,rx,ry); el borde de abajo sigue el zigzag del dibujo
        A=rueda(hem,ns); G=[]; z0=filas[0][0]; E=lambda z:[np.interp(-z,[-f[0] for f in filas],[f[i] for f in filas]) for i in(1,2)]
        for o in(0,-gro):
            Q=[]
            for j in range(17):
                fila=[]
                for a in A:
                    zh=interp(hem,a); z=z0+(zh-z0)*(j/16)**1.7; rx,ry=E(z); r=rad(a); p=((rx+o)*math.sin(r),-(ry+o)*math.cos(r),z); fila.append(m.v(p,w(p)))
                Q.append(fila)
            m.rej(Q,mat); G.append(Q[-1])
        m.rej(G,mat)
    hem=[(ang(px,562,125),Z(py)) for px,py in((440,825),(515,722),(570,785),(600,778),(615,800),(684,765))]+[(110,6.5),(135,7.3),(160,6.7),(185,7.5),(210,6.6),(235,7.2),(258,6.45)]
    ropa([(z+.03,rx+.1,ry+.1) for z,rx,ry in To[:7]],0,[(a%360,z) for a,z in hem],'remera',lambda p:wt(p[2]))
    hem=[(ang(px,577,140),Z(py)) for px,py in((440,1010),(548,1160),(583,1095),(630,1225),(641,1060),(680,1110),(717,1040))]+[(112,3.5),(135,4.3),(158,2.9),(182,4.),(205,2.75),(230,4.1),(252,3.4)]
    def wp(p): k=sm(5.,3.4,p[2])if 0 else 1-sm(3.2,5.,p[2]); l=sm(-.5,.5,p[0]); return {'raiz':1-.8*k,'pierna.L':.8*k*l,'pierna.R':.8*k*(1-l)}
    ropa([(5.75,1.31,.85),(5.,1.36,.92),(4.2,1.36,.95),(2.5,1.42,1.02)],0,[(a%360,z) for a,z in hem],'pantalon',wp)
    G=[[m.v((rx*math.sin(a),-ry*math.cos(a),z),'raiz') for a in(k*2*math.pi/n for k in range(n))] for z,rx,ry in((5.98,1.24,.78),(5.96,1.36,.9),(5.66,1.38,.92),(5.62,1.24,.78))]; m.rej(G,'cinto')
    # ---- brazos y piernas
    for S,x in(('R',-1),('L',1)):
        a,b,c=[Vector(BO[k+S][0]) for k in('brazo.','codo.','mano.')]; d=(c-b).normalized(); tip=c+d*.95
        def w(p,S=S): e,f=sm(8.0,7.1,p.z) if 0 else 1-sm(7.1,8.,p.z),1-sm(5.7,6.3,p.z); return {'brazo.'+S:1-e,'codo.'+S:e*(1-f),'mano.'+S:e*f}
        P=[a+Vector((-.12*x,0,.34)),a+Vector((0,0,.2)),a]+[a.lerp(b,t) for t in(.3,.6,.85,1)]+[b.lerp(c,t) for t in(.2,.5,.8,1)]+[c+d*t for t in(.2,.45,.7,.88)]+[tip]
        m.tubo(P,[.16,.32,.38,.36,.34,.33,.33,.33,.32,.31,.33,.4,.43,.38,.24,.08],w,'piel')
        L_=[a+Vector((-.16*x,0,.42)),a+Vector((-.02*x,0,.27)),a]+[a.lerp(b,t) for t in(.3,.6,.85)]; R_=[.2,.4,.47,.45,.44,.45]; k0=len(m.V); nn=16; G=[]
        for i,(p,r) in enumerate(zip(L_,R_)):
            dd=(L_[min(i+1,5)]-L_[max(i-1,0)]).normalized(); u=dd.cross(Vector((0,1,0))).normalized(); q=u.cross(dd); G.append([m.v(p+(u*math.cos(t)+q*math.sin(t))*r,w(p)) for t in(k*2*math.pi/nn for k in range(nn))])
        dd=(b-a).normalized(); u=dd.cross(Vector((0,1,0))).normalized(); q=u.cross(dd); L2=[.95,.25,.6,.1,.8,.3,1.,.2,.55,.15,.9,.35,.7,.1,.85,.4]; p0=L_[-1]      # manga rota
        G.append([m.v(p0+dd*L2[k]*(.9 if S=='R' else .6)+(u*math.cos(k*2*math.pi/nn)+q*math.sin(k*2*math.pi/nn))*.46,w(p0+dd*L2[k]*.8)) for k in range(nn)]); m.rej(G,'remera')
        h,r,f=[Vector(BO[k+S][0]) for k in('pierna.','rodilla.','pie.')]
        def w(p,S=S): e,g=1-sm(2.4,3.4,p.z),1-sm(1.1,1.6,p.z); return {'pierna.'+S:1-e,'rodilla.'+S:e*(1-g),'pie.'+S:e*g}
        m.tubo([h+Vector((0,0,.3)),h,h.lerp(r,.5),r,r.lerp(f,.5),f,f+Vector((0,0,-.3))],[.45,.54,.52,.48,.42,.37,.4],w,'piel'); m.bola((f.x+.04*x,-.2,.62),(.53,.78,.62),'pie.'+S,'piel')
    # ---- cabeza
    hc=(0,0,11.8); hr=(1.24,1.12,1.25); H0=len(m.V); m.bola(hc,hr,'cabeza','piel',24,16)
    def cara(x,z,o=.03): return (x,-(hr[1]+o)*math.sqrt(max(.02,1-(x/hr[0])**2-((z-hc[2])/hr[2])**2)),z)
    def disco(x,z,rx,rz,mat,o,corte=None):
        G=[]
        for q in(.02,.5,1):
            fila=[]
            for k in range(18):
                a=k*2*math.pi/18; px,pz=x+rx*q*math.cos(a),z+rz*q*math.sin(a); pz=min(pz,corte(px)) if corte else pz; fila.append(m.v(cara(px,pz,o),'cabeza'))
            G.append(fila)
        m.rej(G,mat)
    def trazo(P,an,o=.05):
        Q=[]
        for (x0,z0),(x1,z1) in zip(P,P[1:]): Q+=[(x0+(x1-x0)*t,z0+(z1-z0)*t) for t in np.linspace(0,1,6)]
        G=[[],[]]
        for i,(x,z) in enumerate(Q):
            a,b=Q[max(0,i-1)],Q[min(len(Q)-1,i+1)]; dx,dz=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dz) or 1; k=an*(.45+.55*math.sin(math.pi*i/(len(Q)-1)))
            for j,sg in enumerate((1,-1)): G[j].append(m.v(cara(x-dz/l*k*sg,z+dx/l*k*sg,o),'cabeza'))
        m.rej(G,'lapiz',False)
    cR=lambda x:12.06-(x+.5)*.35; cL=lambda x:12.08+(x-.46)*.35
    for x,ct in((-.5,cR),(.46,cL)): disco(x+(.03 if x>0 else -.03),11.86,.27,.3,'blanco',.025,ct); disco(x,11.93,.225,.215,'ojo',.045,ct)
    trazo([(-.84,12.3),(-.5,12.12),(-.17,11.93)],.065); trazo([(.84,12.32),(.46,12.14),(.13,11.93)],.065); trazo([(.08,11.55),(.12,11.32)],.035); trazo([(-.43,11.08),(-.2,10.98),(.1,10.92)],.045)
    # ---- pelo: casco con el pico en la frente y los costados caidos
    L=[(0,12.45),(20,12.62),(38,12.5),(50,12.2),(56,11.4),(62,10.25),(75,9.95),(88,10.45),(100,9.9),(115,10.4),(130,9.8),(147,10.3),(163,9.75),(180,10.25),(197,9.7),(214,10.35),(230,9.8),(246,10.4),(260,9.95),(273,10.5),(287,10.),(299,10.3),(304,11.4),(310,12.2),(322,12.5),(340,12.66)]
    A=rueda(L,40); G=[]
    for o in(.1,.02):
        Q=[]
        for j in range(13):
            fila=[]
            for a in A:
                zh=interp(L,a); zt=hc[2]+hr[2]+o; z=zt+(zh-zt)*(1-math.cos(math.pi/2*j/12)); e=(z-hc[2])/(hr[2]+o); k=math.sqrt(max(0,1-e*e)) if e>0 else 1-.05*min(1.6,-e*1.2); r=rad(a); fila.append(m.v(((hr[0]+o)*k*math.sin(r),-(hr[1]+o)*k*math.cos(r),z),'cabeza'))
            Q.append(fila)
        m.rej(Q,'pelo'); G.append(Q[-1])
    m.rej(G,'pelo')
    for P in([(-.95,.1,12.7),(-1.15,0,12.98),(-1.4,-.1,12.75),(-1.55,-.1,12.3),(-1.8,-.1,12.1)],[(.7,.1,13.),(1.1,0,13.1),(1.35,-.1,12.9),(1.65,-.1,12.65)],[(-1.25,-.1,11.7),(-1.55,-.1,11.4),(-1.42,-.1,11.15),(-1.65,-.1,10.75)],[(1.2,.1,11.9),(1.45,0,11.4),(1.38,0,10.9),(1.6,0,10.5)],[(-.85,-.72,12.45),(-.95,-.86,12.),(-.98,-.8,11.6)],[(.8,-.74,12.5),(.93,-.86,12.05),(.95,-.82,11.65)]):
        m.tubo(P,[.09,.1,.08,.07,.02][-len(P):],lambda p:'cabeza','pelo',7)
    for i in range(H0,len(m.V)): x,y,z=m.V[i]; m.V[i]=(x*cab,y*cab,10.45+(z-10.45)*cab)
    # ---- hacha, en la mano derecha, acostada como en el dibujo
    H0=len(m.V); hm=Vector((-2.02,-.02,5.5)); w='mano.R'
    def caja(x0,x1,z0,z1,g,mat): 
        I=[m.v(hm+Vector((x,y,z)),w) for x in(x0,x1) for y in(-g,g) for z in(z0,z1)]; [m.f([I[k] for k in f],mat) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    caja(-2.02,.72,-.13,.17,.13,'madera')
    B=[(-1.92,.5),(-1.36,.5),(-1.4,.02),(-1.25,-.24),(-.85,-.42)]; C=[(-1.1,-.66),(-1.38,-.76),(-1.68,-.78),(-2.1,-.7),(-2.4,-.46)]; D=[(-2.08,-.28),(-1.95,-.02)]; I2=[(-1.0,-.38),(-1.18,-.5),(-1.42,-.6),(-1.67,-.62),(-2.04,-.55),(-2.24,-.4)]
    cu=B[:4]+I2+D
    for sg in(-1,1):
        c=m.v(hm+Vector((-1.66,sg*.17,0)),w); q=[m.v(hm+Vector((x,sg*(.17 if z>-.1 else .11 if z>-.3 else .08),z)),w) for x,z in cu]; [m.f((q[k],q[(k+1)%len(q)],c),'metal') for k in range(len(q))]
        ex=[B[4]]+C; a_=[m.v(hm+Vector((x,sg*.08,z)),w) for x,z in I2]; b_=[m.v(hm+Vector((x,0,z)),w) for x,z in ex]; [m.f((a_[k],a_[k+1],b_[k+1],b_[k]),'filo') for k in range(5)]
        if sg<0: q0=q
        else: [m.f((q0[k],q0[(k+1)%len(q)],q[(k+1)%len(q)],q[k]),'metal') for k in range(len(q))]
    for i in range(H0,len(m.V)): m.V[i]=tuple(hm+(Vector(m.V[i])-hm)*hac)
    return m
def pose(P,**k):                                       # angulos en grados por hueso; x negativo = hacia adelante
    R={}
    for b,v in k.items(): R[b.replace('_','.')]=v
    return R
def anim():
    A={}; S=math.sin; T=2*math.pi
    base=dict(brazo_R=(-18,38,0),codo_R=(-66,0,0),mano_R=(0,0,68),brazo_L=(-8,-26,0),codo_L=(-22,0,0),mano_L=(0,0,0),torso=(5,0,-8),cabeza=(-2,0,8),pierna_R=(4,2,0),pierna_L=(-8,-3,0),rodilla_R=(4,0,0),rodilla_L=(8,0,0),raiz=(0,0,0))
    sm_=lambda d,**k:{**{b:tuple(d.get(b,(0,0,0))) for b in d},**{b:tuple(np.add(d.get(b,(0,0,0)),v)) for b,v in k.items()}}
    A['Idle']=[(i*6,sm_(base,torso=(2.5*S(i/8*T),0,0),cabeza=(-2*S(i/8*T+.6),0,4*S(i/8*T)),brazo_R=(-5*S(i/8*T),0,0),codo_R=(-7*S(i/8*T-.5),0,0),brazo_L=(4*S(i/8*T),-3*S(i/8*T),0)),-.05-.07*S(i/8*T)) for i in range(9)]
    R=[]
    for i in range(9):
        a=i/8*T; s=S(a); c=math.cos(a)
        R.append((i*2,dict(raiz=(0,0,9*s),torso=(15,0,-16*s),cabeza=(-8,0,7*s),pierna_R=(-46*s-6,0,0),rodilla_R=(20+42*max(0,c),0,0),pie_R=(-10*c,0,0),pierna_L=(46*s-6,0,0),rodilla_L=(20+42*max(0,-c),0,0),pie_L=(10*c,0,0),brazo_R=(-60+16*s,52,0),codo_R=(-78+8*c,0,0),mano_R=(0,0,70),brazo_L=(-40*s+8,-34,0),codo_L=(-48,0,0)),.32*abs(c)-.12))
    A['Run']=R
    alto=lambda k:sm_(base,torso=(-10*k,0,10),cabeza=(6,0,-6),brazo_R=(-150-8*k,-30,0),codo_R=(48,0,0),mano_R=(0,-62,22),brazo_L=(-60,10,0),codo_L=(-20,0,0),pierna_L=(-22,0,0),rodilla_L=(14,0,0),pierna_R=(14,0,0),raiz=(-4*k,0,0))
    baja=lambda t,b,m:sm_(base,torso=(t,0,-4),cabeza=(-t*.6,0,2),brazo_R=(b,-34,0),codo_R=(58,0,0),mano_R=(0,m,22),brazo_L=(44,-6,0),pierna_L=(-42,0,0),rodilla_L=(36,0,0),pierna_R=(30,0,0),rodilla_R=(12,0,0))
    A['Attack']=[(0,base,-.05),(4,alto(.6),.1),(9,alto(1.3),.18),(11,baja(24,-72,-62),-.45),(13,baja(38,-34,-62),-.62),(16,baja(36,-30,-62),-.6),(22,base,-.05)]
    A['Hit']=[(0,base,-.05),(3,sm_(base,torso=(-20,0,14),cabeza=(-14,0,-10),brazo_R=(-20,26,0),brazo_L=(-34,-34,0),pierna_L=(-20,0,0)),-.1),(9,base,-.05)]
    cae=lambda x,z,**k:(dict(base,**k),z,x)
    A['Death']=[(0,base,-.05),(4,sm_(base,raiz=(-22,0,0),torso=(-22,0,10),cabeza=(-18,0,0),brazo_R=(-60,40,0),brazo_L=(-80,-40,0),pierna_L=(-40,0,0)),.5),(10,sm_(base,raiz=(-62,0,6),torso=(-12,0,0),cabeza=(-10,0,0),brazo_R=(-110,40,0),brazo_L=(-120,-40,0),pierna_L=(-30,0,0),pierna_R=(-24,0,0)),-1.5),(15,sm_(base,raiz=(-90,0,10),torso=(-3,0,0),cabeza=(4,0,0),brazo_R=(6,60,0),codo_R=(50,0,0),brazo_L=(4,-50,0),pierna_L=(-12,-6,0),pierna_R=(-6,8,0)),-4.0),(18,sm_(base,raiz=(-84,0,10),torso=(4,0,0),cabeza=(12,0,0),brazo_R=(0,60,0),codo_R=(50,0,0),brazo_L=(-6,-50,0),pierna_L=(-26,-6,0),pierna_R=(-16,8,0)),-3.8),(22,sm_(base,raiz=(-90,0,10),torso=(-3,0,0),cabeza=(2,0,6),brazo_R=(12,64,0),codo_R=(54,0,0),brazo_L=(6,-54,0),pierna_L=(-4,-8,0),pierna_R=(-2,10,0)),-4.05),(30,sm_(base,raiz=(-90,0,10),torso=(-3,0,0),cabeza=(2,0,6),brazo_R=(12,64,0),codo_R=(54,0,0),brazo_L=(6,-54,0),pierna_L=(-4,-8,0),pierna_R=(-2,10,0)),-4.05)]
    # quieto con la pose del dibujo, para la ficha
    A['Dibujo']=[(0,dict(brazo_R=(0,-9,0),codo_R=(0,-4,0),mano_R=(0,10,0),brazo_L=(0,-21,0),codo_L=(0,-14,0),cabeza=(0,-3,0),pierna_L=(0,-5,0),pierna_R=(0,1,0)),0),(10,dict(brazo_R=(0,-9,0),codo_R=(0,-4,0),mano_R=(0,10,0),brazo_L=(0,-21,0),codo_L=(0,-14,0),cabeza=(0,-3,0),pierna_L=(0,-5,0),pierna_R=(0,1,0)),0)]
    return A
def construye(archivo,cab,hac):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.fps=24; m=arma(cab,hac)
    me=bpy.data.meshes.new('Cuerpo'); me.from_pydata(m.V,[],m.F); ob=bpy.data.objects.new('Cuerpo',me); s.collection.objects.link(ob)
    for n in MAT:
        t=bpy.data.materials.new(n); t.use_nodes=True; c=[((x/255+.055)/1.055)**2.4 for x in COL[n]]; b=t.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.6; t.use_backface_culling=False; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=BRILLA.get(n,0); me.materials.append(t)
    for p,i in zip(me.polygons,m.M): p.material_index=i; p.use_smooth=MAT[i] not in('madera','metal','filo')
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me)
    ar=bpy.data.armatures.new('Esqueleto'); ao=bpy.data.objects.new('Esqueleto',ar); s.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for n,(h,pa) in BO.items(): e=ar.edit_bones.new(n); e.head=h; e.tail=Vector(h)+Vector((0,.4,0)); e.roll=0; e.parent=ar.edit_bones[pa] if pa else None
    bpy.ops.object.mode_set(mode='OBJECT'); Gs={n:ob.vertex_groups.new(name=n) for n in BO}
    for i,w in enumerate(m.W): [Gs[n].add([i],v,'REPLACE') for n,v in w.items() if v>.001]
    ob.parent=ao; ob.modifiers.new('a','ARMATURE').object=ao; ao.animation_data_create()
    for n,K in anim().items():
        a=bpy.data.actions.new(n); a.use_fake_user=True; ao.animation_data.action=a
        for f,P,z in K:
            for b in BO:
                pb=ao.pose.bones[b]; pb.rotation_mode='QUATERNION'; v=P.get(b.replace('.','_'),P.get(b,(0,0,0))); pb.rotation_quaternion=Euler([rad(x) for x in v],'XYZ').to_quaternion(); pb.keyframe_insert('rotation_quaternion',frame=f)
                if b=='raiz': pb.location=(0,0,z); pb.keyframe_insert('location',frame=f)
                if b in ESC: q=b.replace('.','_'); pb.scale=P.get(q+'_s',(1,1,1)); pb.location=P.get(q+'_l',(0,0,0)); pb.keyframe_insert('scale',frame=f); pb.keyframe_insert('location',frame=f)
        t=ao.animation_data.nla_tracks.new(); t.name=n; t.strips.new(n,0,a); t.mute=True
    ao.animation_data.action=None; bpy.ops.export_scene.gltf(filepath=os.path.join(SAL,archivo),export_format='GLB',export_animation_mode='NLA_TRACKS',export_yup=True); print('ok',archivo,len(m.V),'vertices',len(m.F),'caras',flush=True)
if __name__=='__main__': construye('axe.glb',1.,1.); construye('axe_juego.glb',1.42,1.75)
