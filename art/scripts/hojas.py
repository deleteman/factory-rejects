# Pinta los cuadros crudos y los junta en una hoja PNG por personaje, con su JSON.
import os, sys, json; import numpy as np; from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__)); CR=os.path.join(AQUI,'..','.crudo'); G=os.path.join(AQUI,'..','..','sprites','generados')
OSCURO=(14,11,24)
COLORES={'p1':[(20,70,120),(30,140,200),(110,220,250)],'p2':[(120,100,20),(222,196,40),(255,246,130)],'p3':[(125,40,15),(232,92,28),(255,158,82)],'p4':[(110,110,140),(190,195,215),(250,250,255)]}
BORDE={c:tuple(int(255*.55+v*.45) for v in t[2]) for c,t in COLORES.items()}
CLAVE=[*COLORES['p1'],BORDE['p1']]          # las hojas salen en celeste; el juego cambia estos 4 colores
JUG={'jitters':'blob_alien','skidmark':'slime_horned','tantrum':'demon','klepto':'blob_bird','dumpster':'blob_yeti','migraine':'migraine'}
ENE={'rat':('Skeleton_Minion',22,64),'gunner':('Skeleton_Rogue',37,64),'brick':('Skeleton_Warrior',57,96)}
def carga(n,d,k,b=''): return Image.open(f'{CR}/{n}_{d}_{k}{b}.png').convert('RGBA')
def pie(n): return max(carga(n,0,k).getbbox()[3] for k in range(4))-3
def tinte(i,h0,tol=.09):
    a=np.array(i); r=a[...,:3].astype(float)/255; mx,mn=r.max(-1),r.min(-1); df=mx-mn+1e-9
    h=np.where(mx==r[...,0],((r[...,1]-r[...,2])/df)%6,np.where(mx==r[...,1],(r[...,2]-r[...,0])/df+2,(r[...,0]-r[...,1])/df+4))/6
    return a,(a[...,3]>0)&(np.abs((h-h0+.5)%1-.5)<tol)&(df/(mx+1e-9)>.3),mx
def tono(n):
    import colorsys; H=np.zeros(36)
    for d in(0,2,4):
        a=np.array(carga(n,d,0))
        for p in a[a[...,3]>0]: q=colorsys.rgb_to_hsv(*(p[:3]/255.)); H[int(q[0]*36)%36]+=q[1]>.3
    return (H.argmax()+.5)/36
def celda(a,fy,top,w,h): o=Image.new('RGBA',(w,h)); i=Image.fromarray(a); o.paste(i,(w//2-i.width//2,top-fy)); return o
def borde(i,c):
    a=np.array(i); m=a[...,3]>0; e=np.zeros_like(m); e[1:]|=m[:-1]; e[:-1]|=m[1:]; e[:,1:]|=m[:,:-1]; e[:,:-1]|=m[:,1:]; a[e&~m]=(*c,255); return Image.fromarray(a)
def guarda(sub,n,C,w,h,ancla,extra):
    os.makedirs(f'{G}/{sub}',exist_ok=True); H=Image.new('RGBA',(w*12,h*8))
    for (d,k),i in C.items(): H.paste(i,(k*w,d*h))
    H.save(f'{G}/{sub}/{n}.png')
    json.dump({'ancho':w,'alto':h,'columnas':12,'filas':['abajo','abajo-derecha','derecha','arriba-derecha','arriba','arriba-izquierda','izquierda','abajo-izquierda'],'animaciones':{'quieto':[0,1,2,3],'correr':[4,5,6,7,8,9,10,11]},'ancla':ancla,**extra},open(f'{G}/{sub}/{n}.json','w'),indent=1); print('hoja',sub,n,H.size)
def jugador(n,o):
    fy,h0=pie(o),tono(o); V=np.concatenate([(lambda t:t[2][t[1]])(tinte(carga(o,d,0),h0)) for d in(0,2,4)]); q1,q2=np.quantile(V,[.12,.45]); R=np.array(COLORES['p1'])
    def pinta(i,aclara):
        a,m,v=tinte(i,h0); t=(v>q1+.001).astype(int)+(v>q2+.001); z=(a[...,3]>0)&~m
        if aclara: a[z,:3]=np.clip(a[z,:3]*1.45+22,0,255)
        for c in CLAVE: x=z&(a[...,:3]==c).all(-1); a[x,0]+=1        # nada mas puede usar un color clave
        a[m,:3]=R[t][m]; return a
    C={(d,k):borde(borde(celda(pinta(carga(o,d,k),1),fy,66,88,88),OSCURO),BORDE['p1']) for d in range(8) for k in range(12)}
    b=os.path.exists(f'{CR}/{o}_0_0_b.png'); guarda('personajes',n,C,88,88,[44,66],{'brazos':f'{n}_brazos.png'} if b else {})
    if b: guarda('personajes',n+'_brazos',{(d,k):borde(celda(pinta(carga(o,d,k,'_b'),0),fy,66,88,88),OSCURO) for d in range(8) for k in range(12)},88,88,[44,66],{})
def claro(i,e):
    a=np.array(i); op=a[...,3]>0; c=a[...,:3].astype(float); rojo=op&(c[...,0]>1.6*c[...,1])&(c[...,0]>1.2*c[...,2]); a[op,:3]=np.clip(c[op]*1.3+14,0,255)
    if e!='rat': v=c.max(-1); R=np.array([(92,50,130),(138,78,190),(186,120,235)] if e=='gunner' else [(120,40,60),(170,56,72),(215,84,90)]); a[rojo,:3]=R[(v>75).astype(int)+(v>120)][rojo]
    return a
def enemigo(n,o,top,w):
    fy=pie(o); top+=14; f=lambda b:{(d,k):borde(celda(claro(carga(o,d,k,b),n),fy,top,w,top+18),OSCURO) for d in range(8) for k in range(12)}
    b=n=='gunner'; guarda('enemigos',n,f(''),w,top+18,[w//2,top],{'brazos':n+'_brazos.png'} if b else {})
    if b: guarda('enemigos',n+'_brazos',f('_b'),w,top+18,[w//2,top],{})
if __name__=='__main__':
    only=sys.argv[1].split(',') if len(sys.argv)>1 else None; hay=lambda n,o:(not only or n in only) and os.path.exists(f'{CR}/{o}_7_11.png')
    for n,o in JUG.items(): hay(n,o) and jugador(n,o)
    for n,(o,t,w) in ENE.items(): hay(n,o) and enemigo(n,o,t,w)
    json.dump({'nota':'Las hojas de personajes salen con los colores de p1. Para otro jugador se cambia cada color de p1 por el de la misma posicion.','orden':['sombra','medio','luz','borde'],**{c:['#%02x%02x%02x'%x for x in [*t,BORDE[c]]] for c,t in COLORES.items()}},open(f'{G}/personajes/colores.json','w'),indent=1)
