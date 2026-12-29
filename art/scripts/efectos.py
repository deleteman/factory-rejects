# Balas, charcos, salpicaduras, explosion, lava para Tiled y barriles rojos. Pixel art hecho por formula, sin packs.
# Correr despues de escenario.py (el barril rojo sale del barril comun).
import os, json, math; import numpy as np; from PIL import Image
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sprites','generados'); INK=(14,11,24); TAU=2*math.pi
for d in('balas','charcos','efectos','escenario'): os.makedirs(f'{G}/{d}',exist_ok=True)
# oscuro -> brillo
R={'acid':[(24,58,36),(42,104,46),(78,164,54),(136,222,72),(214,255,150)],'lava':[(74,22,30),(168,44,26),(238,96,28),(255,170,54),(255,238,160)]}
def grilla(w,h): y,x=np.mgrid[0:h,0:w]; return x+.5,y+.5
def lienzo(w,h): return np.zeros((h,w,4),np.uint8)
def pinta(a,m,c): a[m]=(*c,255)
def borde(a,c=INK):
    m=a[...,3]>0; p=np.pad(m,1); e=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~m; a[e]=(*c,255); return a
def hoja(sub,n,filas,**extra):
    """filas: lista de listas de cuadros del mismo tamano"""
    h,w=filas[0][0].shape[:2]; H=Image.new('RGBA',(w*max(map(len,filas)),h*len(filas)))
    for j,f in enumerate(filas):
        for i,c in enumerate(f): H.paste(Image.fromarray(c),(i*w,j*h))
    H.save(f'{G}/{sub}/{n}.png'); json.dump({'ancho':w,'alto':h,'columnas':H.width//w,'filas':len(filas),**extra},open(f'{G}/{sub}/{n}.json','w'),indent=1); print('ok',sub,n,H.size)
def ruido(S,n,seed):
    """ruido suave que se repite cada S pixeles"""
    g=np.random.default_rng(seed).random((n,n)); t=(np.arange(S)+.5)/S*n; i=t.astype(int); f=t-i; f=f*f*(3-2*f); j=(i+1)%n
    X=lambda a:a[:,i]*(1-f)+a[:,j]*f; return X(g[i])*(1-f[:,None])+X(g[j])*f[:,None]
# ---- balas: apuntan a la derecha, el codigo las gira
def sierra(k,s=18):
    x,y=grilla(s,s); x-=s/2; y-=s/2; r=np.hypot(x,y); t=np.arctan2(y,x)-k*TAU/8/4; d=(t*8/TAU)%1; a=lienzo(s,s)
    pinta(a,r<5.2+2.6*(1-d),(148,156,182)); pinta(a,(r<5.2+2.6*(1-d))&(r>5)&(d<.4),(232,238,250)); pinta(a,r<4.6,(196,204,224)); pinta(a,(r<4.6)&(x+y>1.5),(120,128,156)); pinta(a,r<1.6,INK); return borde(a)
def gota(m,k,w=18,h=12):
    x,y=grilla(w,h); f=k*TAU/4; cx,cy=12+.5*math.sin(f),6; a=lienzo(w,h); c=R[m]; r=3.6+.4*math.cos(f)
    cola=(x<cx)&(np.abs(y-cy-.8*np.sin(x*.8+f))<(x-1.5)/(cx-1.5)*r*.75); cu=np.hypot((x-cx)*.92,y-cy)<r
    pinta(a,cola,c[2]); pinta(a,cu,c[3]); pinta(a,cu&(np.hypot(x-cx+.8,y-cy-1)>r*.95),c[2]); pinta(a,np.hypot(x-cx-.8,y-cy+1)<1.4,c[4]); return borde(a,c[0])
def clavo():
    x,y=grilla(14,7); a=lienzo(14,7); pinta(a,(np.abs(y-3.5)<1.1)&(x>2)&(x<11),(232,226,206)); pinta(a,(np.abs(y-3.5)<.6)&(x>=11)&(x<13),(255,255,240)); pinta(a,(np.abs(y-3.5)<2.1)&(x>1)&(x<3),(168,160,150)); return borde(a)
def enemiga(k):
    x,y=grilla(14,14); r=np.hypot(x-7,y-7); a=lienzo(14,14); p=[0,.5][k%2]; pinta(a,r<5+p,(255,60,140)); pinta(a,r<3.4,(255,150,200)); pinta(a,r<2,(255,255,255)); return borde(a,(90,10,50))
hoja('balas','nail',[[clavo()]],ancla=[7,3]); hoja('balas','saw',[[sierra(k) for k in range(4)]],ancla=[9,9],cuadrosPorSegundo=30)
for m in R: hoja('balas',m,[[gota(m,k) for k in range(4)]],ancla=[12,6],cuadrosPorSegundo=12)
hoja('balas','enemy',[[enemiga(k) for k in range(2)]],ancla=[7,7],cuadrosPorSegundo=10)
# ---- charcos
def charco(m,w,h,k,esc,seed,ap=0):
    r_=np.random.default_rng(seed); W,H=w+6,h+6; x,y=grilla(W,H); u,v=(x-W/2)/(w/2),(y-H/2)/(h/2); t=np.arctan2(v,u); rr=np.hypot(u,v); L=1
    for n in(2,3,5): L=L+[.09,.07,.04][(2,3,5).index(n)]*np.sin(n*t+r_.random()*TAU)
    L=L*.86*esc; a=lienzo(W,H); c=R[m]; d=(L-rr)*h/2
    pinta(a,d>0,c[0]); pinta(a,d>1.2,c[3]); pinta(a,d>2.4,c[2]); g=np.sin(u*3.1+seed+k*TAU/6)+np.sin(v*4.3+u*2-k*TAU/6)
    pinta(a,(d>3)&(g>.75),c[3] if m=='lava' else c[1]); pinta(a,(d>3.6)&(g>1.45),c[4] if m=='lava' else c[2]); pinta(a,(d>1.2)&(d<2.6)&(t<-1.7)&(t>-2.7),c[4])
    for b in range(max(2,w//14)):                                   # burbujas que crecen y revientan
        an,q=r_.random()*TAU,math.sqrt(r_.random())*.55; f=(k+r_.integers(6))%6; bx,by=W/2+math.cos(an)*q*w/2,H/2+math.sin(an)*q*h/2; s=[1,1.6,2.3,2.9,3.2,0][f]; z=np.hypot(x-bx,y-by)
        if s and esc>.8: pinta(a,(z<s)&(d>2),c[3]); pinta(a,(z<s-1)&(d>2),c[1] if m=='acid' else c[2]); pinta(a,np.hypot(x-bx+s*.4,y-by+s*.4)<.75,c[4])
    if ap: a[(a[...,3]>0),:3]=np.clip(a[a[...,3]>0][:,:3]*.55,0,255)
    return a
for m in R:
    for n,w,h,s in(('small',30,18,3),('medium',46,27,8),('large',66,38,14)):
        C=[charco(m,w,h,k,e,s) for k,e in enumerate((.35,.7,1.08,1))]+[charco(m,w,h,k,1,s) for k in range(6)]+[charco(m,w,h,k,e,s,p) for k,(e,p) in enumerate(((1,1),(1,0),(.8,1),(.5,1)))]
        hoja('charcos',f'{m}_{n}',[C],animaciones={'aparecer':[0,1,2,3],'quieto':[4,5,6,7,8,9],'apagarse':[10,11,10,11,12,13]},cuadrosPorSegundo=10,ancla=[(w+6)//2,(h+6)//2])
# ---- salpicaduras: al pegar una bala o al reventar un enemigo
def splash(m,seed,W=56,H=44,N=8):
    r_=np.random.default_rng(seed); c=R[m]; cx,cy=W/2,H-9; x,y=grilla(W,H); P=[(r_.uniform(-1,1),r_.uniform(.45,1),r_.uniform(1.6,3.4)) for _ in range(15)]; F=[]
    for k in range(N):
        t=(k+.6)/N; a=lienzo(W,H); w=18*min(1,t*2.2); g=3.2*(1-t)
        if g>.7: e=np.abs(np.hypot((x-cx)/w,(y-cy)/(w*.42))-1)*w*.5; pinta(a,e<g,c[2]); pinta(a,(e<g*.5)&(y<cy),c[3])
        if k<3: q=np.hypot((x-cx)/(9-k*2),(y-cy+4+k*3)/(8+k*2)); pinta(a,q<1,c[2]); pinta(a,q<.7,c[3]); pinta(a,q<.38,c[4])
        for vx,vy,s in P:
            px,py=cx+vx*23*t**.8,cy-(vy*56*t-52*t*t); s2=s*(1-t*.7)
            if py>cy+3: continue
            q=np.hypot(x-px,(y-py)*(.8 if t<.4 else 1)); pinta(a,q<s2,c[2]); pinta(a,q<s2*.62,c[3]); pinta(a,np.hypot(x-px+.7,y-py+.7)<s2*.32,c[4])
        F.append(borde(a,c[0]) if k<N-1 else a)
    return F
for m in R: hoja('efectos',f'{m}_splash',[splash(m,s) for s in(5,11,23,42)],variantes=4,cuadrosPorSegundo=20,ancla=[28,35])
# ---- mancha que queda en el piso, sin dano
for m in R:
    V=[]
    for s in(1,2,3,4):
        r_=np.random.default_rng(s*7); x,y=grilla(40,26); a=lienzo(40,26); f=np.hypot((x-20)/9,(y-13)/5.5)<1
        for _ in range(9): an,q=r_.random()*TAU,r_.uniform(.7,1.7); z=r_.uniform(1.2,3.6)/q; f|=np.hypot((x-20-math.cos(an)*q*9.5),(y-13-math.sin(an)*q*6)*1.4)<z
        pinta(a,f,R[m][0]); e=f.copy(); e[1:]&=f[:-1]; e[:-1]&=f[1:]; e[:,1:]&=f[:,:-1]; e[:,:-1]&=f[:,1:]; pinta(a,e,R[m][1]); V.append(a)
    hoja('efectos',f'{m}_stain',[V],variantes=4,ancla=[20,13])
# ---- chispas de sierra y explosion
def chispa(k):
    a=lienzo(32,32); x,y=grilla(32,32); r_=np.random.default_rng(4)
    for i in range(9):
        an=i*TAU/9+r_.random()*.5; q0,q1=2+k*3,5+k*3.2+r_.random()*3
        for q in np.arange(q0,min(q1,15),.5): pinta(a,np.hypot(x-16-math.cos(an)*q,y-16-math.sin(an)*q)<(1.3 if k<2 else .8),(255,250,220) if k<2 else (254,200,70))
    return a
hoja('efectos','saw_spark',[[chispa(k) for k in range(4)]],ancla=[16,16],cuadrosPorSegundo=24)
def boom(k,S=80,N=9):
    x,y=grilla(S,S); r_=np.random.default_rng(9); t=k/(N-1); a=lienzo(S,S); C=[(58,46,62),(150,48,48),(247,118,34),(254,200,70),(255,244,190)]; f=np.full((S,S),-9.)
    for i in range(13):
        an,q=i*TAU/12,(0 if i==12 else 1)*(6+22*t**.6)*r_.uniform(.75,1.05); R0=(19 if i==12 else 12)*(.55+.75*math.sin(min(1,t*1.35)*math.pi*.62))*r_.uniform(.8,1.1); f=np.maximum(f,R0-np.hypot(x-S/2-math.cos(an)*q,y-S/2-math.sin(an)*q))
    hu=np.maximum(0,(t-.35)*26); f2=f-hu*.45                          # el humo se come el fuego desde afuera
    pinta(a,f>0,C[0] if t>.45 else C[1]); [pinta(a,f2>z,c) for z,c in((1.5,C[1]),(3,C[2]),(6.5,C[3]),(10,C[4]))]
    if t>.6: hueco=ruido(S,11,3)*.7+ruido(S,23,5)*.3>.74-(t-.6)*1.15; a[hueco]=0
    return borde(a) if t<.7 else a
hoja('efectos','blast',[[boom(k) for k in range(9)]],ancla=[40,40],cuadrosPorSegundo=20)
# ---- terreno de lava para Tiled: 16 combinaciones de esquinas x 4 cuadros, 32x32
def lava(b,k,S=32):
    x,y=grilla(S,S); u,v=x/S,y/S; no,ne,so,se=[(b>>i)&1 for i in range(4)]; f=(no*(1-u)+ne*u)*(1-v)+(so*(1-u)+se*u)*v
    f=f+4*f*(1-f)*(ruido(S,5,2)-.5)*.3; f=f if 0<b<15 else np.full_like(f,b/15.)
    a=lienzo(S,S); c=R['lava']; d=(f-.5)*26; p=k*TAU/4; g=(ruido(S,3,21)-.5)*2.6+(ruido(S,4,22)-.5)*2.2*math.cos(p)+(ruido(S,4,23)-.5)*2.2*math.sin(p)
    pinta(a,d>-2.2,INK); pinta(a,d>-1,c[0]); pinta(a,d>.8,c[1]); pinta(a,d>2.6,c[2]); pinta(a,(d>4)&(g>.6),c[3]); pinta(a,(d>4)&(g>1.2),c[4]); pinta(a,(d>4)&(g<-.95),c[1]); return a
hoja('escenario','lava_terrain',[[lava(b,k) for b in range(16)] for k in range(4)],nota='columna = esquinas con lava: 1 arriba-izq, 2 arriba-der, 4 abajo-izq, 8 abajo-der. Fila = cuadro de la animacion',cuadrosPorSegundo=5)
# ---- barriles rojos: entero, avisando y roto
def rojo(n):
    a=np.array(Image.open(f'{G}/escenario/{n}.png').convert('RGBA')); c=a[...,:3].astype(float); mx,mn=c.max(-1),c.min(-1); op=a[...,3]>0; mad=op&(c[...,0]>c[...,2]*1.25)&(mx-mn>18)
    v=mx/max(1,mx[mad].max()); ram=np.array([(92,20,34),(152,32,40),(206,50,46),(240,92,66)]); a[mad,:3]=ram[np.clip((v*4.4-.9).astype(int),0,3)][mad]; a[op&~mad,:3]=np.clip(c[op&~mad]*[1.1,1.0,.75],0,255); return a
for n in('barrel_small','barrel_large'):
    a=rojo(n); h,w=a.shape[:2]; cx,cy=w//2,int(h*.62); s=['.###.','#####','#.#.#','#####','.#.#.']                 # calavera de peligro
    for j,l in enumerate(s):
        for i,q in enumerate(l):
            if q=='#': a[cy-2+j,cx-2+i]=(255,226,120,255)
    b=a.copy(); o=b[...,3]>0; b[o,:3]=(b[o,:3]*.35+np.array([255,236,190])*.65).astype(np.uint8)
    x,y=grilla(w,h); z=a.copy(); corte=h*.52+3*np.sin(x*1.3)+2*np.sin(x*2.9); z[y<corte]=0; z[z[...,3]>0,:3]=(z[z[...,3]>0][:,:3]*.6).astype(np.uint8)
    hoja('escenario',n.replace('barrel','barrel_red'),[[a,b,z]],cuadros={'entero':0,'avisa':1,'roto':2},ancla=[w//2,h-2])
