# Modelo 3D de Cinder, el elfo de fuego del aro, hecho a partir de un dibujo a lapiz (1 unidad = 100 pixeles de la foto).
# Uso: python3 dibujo_cinder.py   ->  art/packs/dibujos/cinder.glb (fiel) y cinder_juego.glb (cabeza, manos y lineas mas grandes)
import dibujo_axe as B; from dibujo_axe import *
B.COL={'oreja':(196,120,124),'piel':(170,166,186),'traje':(76,70,106),'traje2':(108,98,136),'brasa':(255,132,40),'lapiz':(34,26,40),'ojo':(255,226,110),'aro':(206,58,34),'aro2':(255,196,84),'rojo':(226,62,34),'naranja':(255,136,36),'amarillo':(255,222,104)}
B.MAT=list(B.COL); B.BRILLA={'brasa':1.6,'ojo':1.2,'aro':.55,'aro2':1.4,'rojo':.8,'naranja':1.1,'amarillo':1.3}
Z=lambda py:(1610-py)/100; XX=lambda px,c=556:(px-c)/100
B.BO=BO={'raiz':((0,0,6.1),None),'torso':((0,0,6.7),'raiz'),'cabeza':((0,0,10.3),'torso'),'aro':((0,.25,11.95),'cabeza'),'pelo.1':((-.5,0,12.6),'cabeza'),'pelo.2':((0,0,12.8),'cabeza'),'pelo.3':((.5,0,12.6),'cabeza')}
for S,x in(('R',-1),('L',1)): BO.update({'brazo.'+S:((.88*x,0,9.45),'torso'),'codo.'+S:((1.18*x,0,7.75),'brazo.'+S),'mano.'+S:((1.48*x,0,6.1),'codo.'+S),'pierna.'+S:((.5*x,0,6.),'raiz'),'rodilla.'+S:((.5*x,0,4.),'pierna.'+S),'pie.'+S:((.5*x,0,2.3),'rodilla.'+S),'bolas.'+S:((.5*x,0,1.5),'pie.'+S)})
B.ESC=('aro','pelo.1','pelo.2','pelo.3','bolas.R','bolas.L')
INC=0
def arma(cab=1.,gr=1.):
    m=Malla(); wt=lambda z:{'torso':sm(6.2,7.3,z),'raiz':1-sm(6.2,7.3,z)}; n=24; an=.052*gr
    To=[(10.05,.24,.24),(9.93,.5,.36),(9.72,.82,.5),(9.2,.92,.58),(8.2,.86,.58),(7.2,.88,.57),(6.4,.94,.6),(5.9,.96,.62),(5.5,.75,.55)]
    G=[[m.v((rx*math.sin(a),-ry*math.cos(a),z),wt(z)) for a in(k*2*math.pi/n for k in range(n))] for z,rx,ry in To]; m.rej(G,'traje'); c=m.v((0,0,5.4),'raiz'); [m.f((G[-1][k],G[-1][(k+1)%n],c),'traje') for k in range(n)]
    m.tubo([(0,0,9.8),(0,0,10.9)],[.25,.24],lambda p:{'torso':1-sm(9.8,10.6,p.z),'cabeza':sm(9.8,10.6,p.z)},'piel')
    E=lambda z,i:np.interp(-z,[-q[0] for q in To],[q[i] for q in To])
    def linea(P,sup,w,mat='brasa',g=1.,ce=False):          # trazo del dibujo pegado a la superficie sup(x,z,cuanto sale)
        Q=[]
        for (a,b),(c,d) in zip(P,P[1:]): k=max(2,int(math.hypot(c-a,d-b)/.12)); Q+=[(a+(c-a)*t,b+(d-b)*t) for t in np.linspace(0,1,k,endpoint=False)]
        Q.append(P[-1]); G=[[],[],[]]
        for i,(x,z) in enumerate(Q):
            a,b=Q[max(0,i-1)],Q[min(len(Q)-1,i+1)]; dx,dz=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dz) or 1
            for j,sg in enumerate((1,0,-1)): p=sup(x-dz/l*an*g*sg,z+dx/l*an*g*sg,.035 if sg==0 else .012); G[j].append(m.v(p,w(Vector(p))))
        m.rej(G,mat,False)
    def curva(P): 
        P=[(XX(a),Z(b)) for a,b in P]
        if len(P)<3: return P
        o=[]
        for i in range(len(P)-1):
            p0,p1,p2,p3=[np.array(P[min(max(j,0),len(P)-1)]) for j in(i-1,i,i+1,i+2)]
            o+=[tuple(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)) for t in np.linspace(0,1,6,endpoint=False)]
        return o+[P[-1]]
    pecho=[[(480,620),(552,738),(600,615)],[(462,640),(562,790),(632,625)]]; arcos=[[(470,770),(520,790),(563,793),(610,770),(645,738)],[(485,865),(520,822),(563,795),(610,808),(642,840)],[(563,800),(530,890),(482,980)],[(563,800),(600,880),(655,950)],[(567,893),(530,960),(485,1005)],[(567,893),(610,950),(652,980)]]
    for sg in(-1,1):
        sup=lambda x,z,o,sg=sg:(x,sg*(E(z,2)*math.sqrt(max(.03,1-(x/E(z,1))**2))+o),z)
        for P in pecho: linea([(XX(a),Z(b)) for a,b in P],sup,lambda p:wt(p.z))
        for P in arcos: linea(curva(P),sup,lambda p:wt(p.z))
    G=[[m.v(((rx)*math.sin(a),-(ry)*math.cos(a),z),'raiz') for a in(k*2*math.pi/n for k in range(n))] for z,rx,ry in((6.3,.94,.6),(6.28,1.0,.66),(6.12,1.01,.67),(6.1,.94,.6))]; m.rej(G,'brasa')
    def aro_(p,d,r,w,mat='brasa',g=.05):                     # banda alrededor de brazo o pierna
        d=d.normalized(); m.tubo([p-d*g*gr,p-d*g*.8*gr,p+d*g*.8*gr,p+d*g*gr],[r,r+.045,r+.045,r],w,mat,14,False)
    for S,x in(('R',-1),('L',1)):
        a,b,c=[Vector(BO[k+S][0]) for k in('brazo.','codo.','mano.')]; d=(c-b).normalized(); da=(b-a).normalized()
        def w(p,S=S): e,f=1-sm(7.35,8.15,p.z),1-sm(5.85,6.3,p.z); return {'brazo.'+S:1-e,'codo.'+S:e*(1-f),'mano.'+S:e*f}
        m.tubo([a+Vector((-.14*x,0,.3)),a+Vector((0,0,.17)),a]+[a.lerp(b,t) for t in(.3,.6,.85,1)]+[b.lerp(c,t) for t in(.2,.5,.8,1)],[.14,.27,.31,.29,.27,.26,.255,.25,.24,.22,.22],w,'traje')
        for t in(.22,.64): p=a.lerp(b,t); aro_(p,da,.285,w)
        k0=len(m.V); wm=lambda p,S=S:'mano.'+S; gu=[c-d*.55]+[c-d*.2,c,c+d*.12]; nn=14; u=d.cross(Vector((0,1,0))).normalized(); q=u.cross(d); G=[]      # guante con el borde en zigzag
        for i,(p,r) in enumerate(zip([c-d*.45,c-d*.2,c],[.29,.27,.25])): G.append([m.v(p-d*((.28 if k%2 else 0) if i==0 else 0)+(u*math.cos(k*2*math.pi/nn)+q*math.sin(k*2*math.pi/nn))*r,{'mano.'+S:1.} if i else {'mano.'+S:.6,'codo.'+S:.4}) for k in range(nn)])
        m.rej(G,'traje2'); m.bola(tuple(c+d*.18),(.27,.2,.27),'mano.'+S,'traje2',12,8)
        for k in range(5):                                     # cinco dedos largos: con punta de flecha en una mano, planos en la otra
            an_=(k-2)*.24; v=(d*math.cos(an_)+Vector((1,0,0))*math.sin(an_)).normalized(); p=c+d*.3+Vector((1,0,0))*(k-2)*.095; l=(.72 if k in(1,2,3) else .6)*(1 if S=='R' else 1.1)
            if k==(4 if S=='R' else 0): p-=d*.12; v=(v+Vector((-x,0,0))*.45).normalized()
            m.tubo([p,p+v*l*.5,p+v*l],[.075,.07,.062],wm,'traje2',7)
            m.tubo([p+v*l,p+v*(l+.02),p+v*(l+.3)],[.06,.115,.01],wm,'brasa',7) if S=='R' else m.tubo([p+v*l,p+v*(l+.16)],[.075,.07],wm,'brasa',7)
        for i in range(k0,len(m.V)): m.V[i]=tuple(c+(Vector(m.V[i])-c)*(1+(gr-1)*.45))
        h,r,f=[Vector(BO[k+S][0]) for k in('pierna.','rodilla.','pie.')]
        def w(p,S=S): e,g=1-sm(3.5,4.5,p.z),1-sm(2.1,2.6,p.z); return {'pierna.'+S:1-e,'rodilla.'+S:e*(1-g),'pie.'+S:e*g}
        L=[(6.2,.4),(6.,.44),(5.,.42),(4.,.39),(3.5,.37),(2.8,.35),(2.45,.36),(2.2,.42),(1.9,.45),(1.65,.38),(1.52,.2)]; m.tubo([(h.x,-.0 if z>2.4 else -.1,z) for z,_ in L],[r_ for _,r_ in L],w,'traje'); aro_(Vector((h.x,0,Z(1265))),Vector((0,0,1)),.36,w)
        R_=lambda z:np.interp(-z,[-q[0] for q in L],[q[1] for q in L]); cx=517 if S=='R' else 622
        for sg in(-1,1):
            sup=lambda X_,z,o,sg=sg:(h.x+max(-.95*R_(z),min(.95*R_(z),X_)),sg*(R_(z)*math.sqrt(max(.03,1-min(.97,(X_/R_(z))**2)))+o),z)
            for P in ([[(483,1062),(512,1068),(545,1052)],[(483,1070),(518,1085),(536,1148)],[(483,1096),(506,1130),(536,1150)],[(536,1150),(504,1163),(482,1196)]] if S=='R' else [[(570,1030),(612,1062),(664,1082)],[(664,1082),(612,1092),(584,1124)],[(664,1102),(640,1140),(580,1156)],[(580,1156),(630,1166),(660,1214)]]): linea([(a_+(556-cx)/100,b_) for a_,b_ in curva(P)],sup,w)
        m.tubo([(h.x,-.42,1.85),(h.x,-.54,1.84),(h.x,-.56,1.84)],[.27,.27,.2],lambda p,S=S:'pie.'+S,'brasa',14)      # propulsor
        for z,r_,mt in((1.12,.33,'naranja'),(.62,.21,'amarillo'),(.22,.135,'amarillo')): m.bola((h.x+.05*x,0,z),(r_,r_,r_*.85),'bolas.'+S,mt,12,8)
    # ---- cabeza: cara en punta hacia el menton
    H0=len(m.V); hc=11.8; rx,ry,rz=.98,1.,1.3; ta=lambda z:1-.34*max(0,(hc-z)/rz)**1.6
    nn=24; G=[[m.v((rx*math.sin(b)*math.sin(a)*ta(hc+rz*math.cos(b)),-ry*math.sin(b)*math.cos(a)*ta(hc+rz*math.cos(b)),hc+rz*math.cos(b)),'cabeza') for a in(k*2*math.pi/nn for k in range(nn))] for b in(math.pi*(j+.02)/16.04 for j in range(17))]; m.rej(G,'piel')
    cara=lambda x,z,o:(x,-(ry*ta(z)*math.sqrt(max(.02,1-(x/(rx*ta(z)))**2-((z-hc)/rz)**2))+o),z)
    def poli(P,mat,o):
        P=[(XX(a,540),Z(b)) for a,b in P]; c=np.mean(P,0); G=[]
        for q in(.03,.5,1): G.append([m.v(cara(*(c+(np.array(p)-c)*q),o),'cabeza') for a,b in zip(P,P[1:]+P[:1]) for p in(a,tuple((np.array(a)+b)/2))])
        m.rej(G,mat)
    ag=lambda P,k:[tuple(np.mean(P,0)+(np.array(p)-np.mean(P,0))*k) for p in P]
    for P,pu in(([(474,430),(533,443),(531,470),(485,462)],[(503,437),(516,440),(514,467),(503,465)]),([(556,443),(600,420),(604,442),(569,468)],[(576,433),(587,427),(592,450),(581,458)])): P=ag(P,1.15); poli(ag(P,1.3),'lapiz',.03); poli(P,'ojo',.05); poli(pu,'lapiz',.065)
    fs=lambda x,z,o:cara(x,z,o+.03); wc=lambda p:'cabeza'
    linea([(XX(537,540),Z(480)),(XX(534,540),Z(505))],fs,wc,'lapiz',.8); linea([(XX(524,546),Z(529)),(XX(568,546),Z(530))],fs,wc,'lapiz',.9)
    # base del pelo, con la linea curva de la frente
    H=[(0,12.3),(25,12.24),(50,12.05),(70,11.8),(85,11.5),(110,11.2),(145,10.9),(180,10.8),(215,10.9),(250,11.2),(275,11.5),(290,11.8),(310,12.05),(335,12.24)]; A=rueda(H,30); G=[]
    for j in range(11):
        fila=[]
        for a in A: zh=interp(H,a); zt=hc+rz+.06; z=zt+(zh-zt)*(1-math.cos(math.pi/2*j/10)); e=(z-hc)/(rz+.06); k=math.sqrt(max(0,1-e*e)); t_=rad(a); fila.append(m.v(((rx+.07)*k*math.sin(t_),-(ry+.07)*k*math.cos(t_),z),'cabeza'))
        G.append(fila)
    m.rej(G,'rojo')
    def llama(p,h,r,inc,fase,hu,colores):                     # una lengua de fuego que se afina y ondula
        n_=9; k=8; G=[]
        for j in range(8):
            t=j/7; ce=Vector(p)+Vector(inc)*t*h*.5+Vector((math.sin(t*4.5+fase)*.13*h*t,math.cos(t*4+fase)*.08*h*t,t*h)); q=r*(1-t)**.75*(1+.55*math.sin(math.pi*min(1,t*1.6))); G.append([m.v(ce+Vector((math.cos(a)*q,math.sin(a)*q,0)),{hu:1.}) for a in(i*2*math.pi/k for i in range(k))])
        for j in range(7): m.rej(G[j:j+2],colores[min(2,j//2 if j<5 else 2)])
    rnd=np.random.default_rng(3)
    for i in range(26):
        q=math.sqrt((i+.5)/26); a=i*2.39996; x,y=q*.98*math.cos(a),q*.95*math.sin(a); z=hc+rz*math.sqrt(max(0,1-min(.97,x*x/rx**2+y*y/ry**2)))-.08; h=(1.75-.7*q)*rnd.uniform(.8,1.15); llama((x,y,z),h,.2,(x*.55,y*.4,0),rnd.uniform(0,6),'pelo.'+str(1 if x<-.3 else 3 if x>.3 else 2),('amarillo','naranja','rojo') if q<.75 else ('naranja','naranja','rojo'))
    for i in range(15):                                        # llamas de la nuca
        a=math.radians(95+170*(i%5+.5*(i//5%2))/4.5); z=11.0+.55*(i//5); k=math.sqrt(1-((z-hc)/rz)**2); llama((rx*k*math.sin(a),-ry*k*math.cos(a),z),rnd.uniform(.8,1.1),.21,(.25*math.sin(a),-.35*math.cos(a),0),rnd.uniform(0,6),'pelo.2' if abs(math.sin(a))<.4 else 'pelo.3' if math.sin(a)>0 else 'pelo.1',('naranja','naranja','rojo'))
    for S,x in(('R',-1),('L',1)):                              # orejas de elfo
        P=[(.8,.05,11.55),(1.15,.08,11.72),(1.6,.12,11.98),(2.05,.16,12.3),(2.5,.2,12.72)]; R_=[.2,.27,.23,.14,.015]; G=[]
        for (a,b_,c_),r_ in zip(P,R_): G.append([m.v((x*(a+(-.45*r_*math.cos(t))),b_+.38*r_*math.sin(t),c_+r_*math.cos(t)),'cabeza') for t in(k*2*math.pi/10 for k in range(10))])
        m.rej(G,'piel')
        G=[[m.v((x*(a-.45*r_*math.cos(t)*.5),b_-.4*r_-.0,c_+r_*math.cos(t)*.5),'cabeza') for t in(0,math.pi)] for (a,b_,c_),r_ in zip(P[1:4],R_[1:4])]; m.rej([list(z) for z in zip(*G)],'oreja',False)
    # ---- el aro
    def toro(R,r,mat,dz=0,y=.25,N=40,M_=10): m.rej([[m.v(((R+r*math.cos(b))*math.sin(a),y+r*.9*math.sin(b),11.95+(R+r*math.cos(b))*math.cos(a)*1.06),'aro') for b in(j*2*math.pi/M_ for j in range(M_))] for a in(i*2*math.pi/N for i in range(N+1))],mat)
    toro(1.6,.23,'aro'); toro(1.6,.07*gr**.5,'aro2',y=.25-.18); toro(1.6,.07*gr**.5,'aro2',y=.25+.18)
    for i in range(H0,len(m.V)): x,y,z=m.V[i]; m.V[i]=(x*cab,y*cab,10.4+(z-10.4)*cab)
    return m
def anim():
    A={}; S=math.sin; T=2*math.pi; ad=lambda d,**k:{**d,**{b:tuple(np.add(d.get(b,(0,0,0)),v)) for b,v in k.items()}}
    base=dict(brazo_R=(-14,20,0),codo_R=(-30,0,0),mano_R=(-6,0,0),brazo_L=(-14,-26,0),codo_L=(-30,0,0),mano_L=(-6,0,0),torso=(3,0,0),pierna_R=(-6,2,0),pierna_L=(6,-2,0),rodilla_R=(16,0,0),rodilla_L=(24,0,0),pie_R=(20,0,0),pie_L=(20,0,0))
    def fuego(d,i,n,p=1.,b=1.,aro=1.,giro=0):               # pelo y propulsores titilan en bucle; p agranda el pelo
        a=i/n*T; e={}
        for k in(1,2,3): v=p*(1+.16*S(a*2+k*2.1)); e['pelo_%d_s'%k]=(p**.35,p**.35,v); e['pelo_%d'%k]=(5*S(a+k),8*S(a*2+k*1.7),0)
        for q,f in(('R',0),('L',2)): v=b*(1+.14*S(a*2+f)); e['bolas_%s_s'%q]=(b,b,v)
        c_=d.get('cabeza',(0,0,0)); e['cabeza']=(c_[0]+INC,c_[1],c_[2]); e['aro_s']=(aro,)*3; e['aro']=(0,giro,0); return {**d,**e}
    A['Idle']=[(i*3,fuego(ad(base,torso=(2*S(i/8*T),0,0),brazo_R=(3*S(i/8*T),4*S(i/8*T),0),brazo_L=(3*S(i/8*T),-4*S(i/8*T),0),rodilla_L=(5*S(i/8*T+1),0,0)),i,8),.22*S(i/8*T)) for i in range(9)]
    vuela=ad(base,raiz=(18,0,0),torso=(4,0,0),cabeza=(-16,0,0),brazo_R=(44,10,0),brazo_L=(44,-10,0),pierna_R=(18,0,0),pierna_L=(26,0,0),rodilla_R=(14,0,0))
    A['Run']=[(i*2,fuego(ad(vuela,raiz=(0,0,4*S(i/8*T)),pierna_R=(7*S(i/8*T),0,0),pierna_L=(-7*S(i/8*T),0,0)),i,8,1.1,1.2),.16*S(i/8*T)) for i in range(9)]
    hu=ad(base,torso=(16,0,0),cabeza=(8,0,0),brazo_R=(-22,10,0),brazo_L=(-22,-10,0),codo_R=(-20,0,0),codo_L=(-20,0,0))
    A['SinAro']=[(i*2,fuego(ad(hu,torso=(3*S(i/8*T),0,5*S(i/8*T))),i,8,.32,.8,.001),-.3+.12*S(i/8*T)) for i in range(9)]
    def con(d,l,rx,s): d=dict(d); d['aro_l']=l; d['aro']=(rx,0,0); d['aro_s']=(s,)*3; return d
    sube=ad(base,torso=(-8,0,0),cabeza=(4,0,0),brazo_R=(-138,2,0),brazo_L=(-138,-2,0),codo_R=(-6,0,0),codo_L=(-6,0,0)); tira=ad(base,torso=(26,0,0),raiz=(10,0,0),cabeza=(-22,0,0),brazo_R=(-62,-10,0),brazo_L=(-62,10,0),codo_R=(24,0,0),codo_L=(24,0,0),pierna_R=(26,0,0),pierna_L=(34,0,0))
    A['Attack']=[(0,fuego(base,0,8),0),(3,con(fuego(ad(base,brazo_R=(-80,0,0),brazo_L=(-80,0,0)),2,8,1.3),(0,0,1.2),35,1.05),.15),(6,con(fuego(sube,4,8,1.75,1.3),(0,-.1,3.3),82,1.15),.45),(10,con(fuego(sube,6,8,2.05,1.4),(0,-.1,3.5),84,1.25),.55),(11,con(fuego(sube,7,8,1.9,1.4),(0,-.1,3.5),84,1.25),.5),(12,fuego(tira,1,8,.8,1,.001),-.15),(15,fuego(tira,3,8,.45,.9,.001),-.25),(20,fuego(hu,0,8,.32,.8,.001),-.3)]
    A['Catch']=[(0,fuego(hu,0,8,.32,.8,.001),-.3),(3,con(fuego(ad(sube,torso=(-10,0,0)),2,8,1.2,1.2),(0,0,3.2),80,1.2),.2),(6,con(fuego(ad(base,brazo_R=(-80,0,0),brazo_L=(-80,0,0)),4,8,1.5,1.2),(0,0,1.1),35,1.05),.25),(9,fuego(base,6,8,1.25),.1)]
    A['Hit']=[(0,fuego(base,0,8),0),(3,fuego(ad(base,torso=(-24,0,12),cabeza=(-12,0,-8),brazo_R=(-24,24,0),brazo_L=(-24,-24,0)),3,8,.7),.1),(9,fuego(base,6,8),0)]
    cae=lambda g,z,p,b,i,ab=50:(fuego(ad(base,raiz=(g,0,8),torso=(-6,0,0),cabeza=(-4,0,0),brazo_R=(8,ab,0),brazo_L=(8,-ab,0),pierna_R=(4,6,0),pierna_L=(-6,-6,0),rodilla_R=(-10,0,0),rodilla_L=(-18,0,0)),i,8,p,b,.001),z)
    A['Death']=[(0,fuego(base,0,8,1,1,.001),0)]+[(f,)+cae(*v) for f,v in((4,(-24,.4,1.7,.9,2,60)),(8,(-55,-1.6,1.2,.5,4,70)),(12,(-90,-5.35,.7,.1,5)),(15,(-84,-5.1,.5,.02,6)),(18,(-90,-5.4,.35,.001,7)),(22,(-90,-5.4,.12,.001,8)),(30,(-90,-5.4,.02,.001,8)))]
    q=dict(brazo_R=(0,-2,0),brazo_L=(0,-14,0),codo_L=(0,-4,0)); A['Dibujo']=[(0,fuego(q,0,8),0),(10,fuego(q,0,8),0)]
    return A
B.arma,B.anim=arma,anim
if __name__=='__main__': construye('cinder.glb',1.,1.); INC=-20; construye('cinder_juego.glb',1.36,1.9)          # en el juego mira un poco hacia arriba: la camara esta alta y si no el pelo le tapa la cara
