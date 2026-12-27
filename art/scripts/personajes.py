# Filma los personajes y enemigos: 8 direcciones x 12 cuadros (0-3 quieto, 4-11 corriendo).
# Deja los cuadros crudos en art/.crudo; hojas.py los pinta y los junta en una hoja.
import sys, os; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from pix import *; from PIL import Image
PK=os.path.join(AQUI,'..','packs'); CR=os.path.join(AQUI,'..','.crudo'); os.makedirs(CR,exist_ok=True)
JOB=[(n,f'{PK}/quaternius/{n}.glb') for n in('blob_alien','slime_horned','demon','blob_bird','blob_yeti')]+[('migraine',f'{PK}/quaternius/blob_orc.glb')]
JOB+=[(n,f'{PK}/kaykit-skeletons/{n}.glb') for n in('Skeleton_Minion','Skeleton_Rogue','Skeleton_Warrior')]
only=sys.argv[1].split(',') if len(sys.argv)>1 else None; FULL=True
HGT={'migraine':33,'blob_yeti':42,'demon':46,'Skeleton_Minion':26,'Skeleton_Rogue':36,'Skeleton_Warrior':62,'blob_alien':36,'blob_bird':38,'slime_horned':34,'crab':34,'dino':42,'yeti':42,'orc_brute':42,'mushroom_king':42,'alien_big':42}
DROP=('Icosphere','Sword','Shield','Knife','Crossbow','Throwable','Wand','Staff','Spellbook','Axe','Mug','Trident','Halo','Weapon')
for n,p in JOB:
    if only and n not in only: continue
    s,cam=reset(); bpy.ops.import_scene.gltf(filepath=p)
    for o in list(bpy.data.objects):
        if o.type=='MESH' and (any(d in o.name for d in DROP) or (o.name=='Cube' and o.parent is None and len(o.data.polygons)==6)): bpy.data.objects.remove(o,do_unlink=True)
    if n=='demon':
        import bmesh
        o=bpy.data.objects['Demon']; bm=bmesh.new(); bm.from_mesh(o.data); seen=set(); X_=[v.co[:] for v in bm.verts]; lo_=np.min(X_,0); hi_=np.max(X_,0); rem=[]
        for v0 in bm.verts:
            if v0 in seen: continue
            st=[v0]; isl=[]; seen.add(v0)
            while st:
                v=st.pop(); isl.append(v)
                for e in v.link_edges:
                    w_=e.other_vert(v)
                    if w_ not in seen: seen.add(w_); st.append(w_)
            c_=np.mean([v.co[:] for v in isl],0); a_=np.min([v.co[:] for v in isl],0); b_=np.max([v.co[:] for v in isl],0); q_=(b_-a_)/(hi_-lo_)
            mt={o.data.materials[f.material_index].name for v in isl for f in v.link_faces}
            if mt=={'Black'} : pass
            if mt=={'Black'} and abs((c_-lo_)[0]/(hi_-lo_)[0]-.5)<.03 and ((c_-lo_)/(hi_-lo_)).max()>.85: rem+=isl
        bmesh.ops.delete(bm,geom=rem,context='VERTS'); bm.to_mesh(o.data)
    for m in bpy.data.materials: toon(m)
    arm=next((o for o in bpy.data.objects if o.type=='ARMATURE')); 
    if not arm.animation_data: arm.animation_data_create()
    for t in arm.animation_data.nla_tracks: t.mute=True
    A={a.name:a for a in bpy.data.actions}
    def pick(*k):
        for q in k:
            for a in A:
                if a.split('|')[-1].split('_Armature')[0]==q or a==q or a.split('|')[-1].startswith(q): return A[a]
    ARM_=False
    def brazos():
        # las manos van a donde el juego dibuja el arma
        pb=arm.pose.bones; BS={b.name:b.matrix_basis.copy() for b in pb}; arm.animation_data.action=None
        for b in pb: b.matrix_basis=BS[b.name]
        bpy.context.view_layer.update(); M0=arm.matrix_world.inverted()@piv.matrix_world; gy=(c[1]); up,lo_n=('UpperArm.%s','LowerArm.%s') if n=='demon' else ('upperarm.%s','lowerarm.%s')
        for sd,fw in((('L',12),('R',7)) if n=='demon' else (('L',12),('R',7))):
            S=sd if n=='demon' else sd.lower(); u,l=pb[up%S],pb[lo_n%S]; h=pb[('Middle1.%s' if n=='demon' else 'handslot.%s')%S]
            tg=M0@Vector((c[0]+(3.5 if sd=='L' else -3.5)/ppu,c[1]-fw/ppu,lo[2]+GH/ppu/.7071))
            p0=u.matrix.translation.copy(); p1=l.matrix.translation.copy(); p2=h.matrix.translation.copy(); a_,b_=(p1-p0).length,(p2-p1).length; v=tg-p0; D=max(abs(a_-b_)*1.05,min(v.length,(a_+b_)*.98)); v=v.normalized()
            dn=M0.to_3x3()@Vector(((1 if sd=='L' else -1)*.8,0,-.6)); dn=(dn-v*dn.dot(v)).normalized(); ca=max(-1,min(1,(a_*a_+D*D-b_*b_)/(2*a_*D))); e_=p0+v*a_*ca+dn*a_*math.sqrt(1-ca*ca); g_=p0+v*D
            def gira(b,o_,x0,x1): b.matrix=Matrix.Translation(o_)@(x0-o_).rotation_difference(x1-o_).to_matrix().to_4x4()@Matrix.Translation(-o_)@b.matrix; bpy.context.view_layer.update()
            gira(u,p0,p1,e_); gira(l,l.matrix.translation.copy(),h.matrix.translation.copy(),g_)
    def act(a,u):
        arm.animation_data.action=a
        if a.slots: arm.animation_data.action_slot=a.slots[0]
        f0,f1=a.frame_range; f=f0+(f1-f0)*u; s.frame_set(int(f),subframe=f%1); bpy.context.view_layer.update()
        if ARM_: brazos()
    idle=pick('Idle','Flying_Idle','Frog_Idle','Bat_Flying'); run=pick('Running_A','Run','Walk','Fast_Flying','Frog_Jump','Bat_Flying')
    piv=bpy.data.objects.new('piv',None); s.collection.objects.link(piv)
    for o in bpy.data.objects:
        if o.parent is None and o not in(piv,cam): o.parent=piv
    if n.startswith(('migraine','blob','slime','crab','mushroom_imp')):
        for a in bpy.data.actions:
            for ly in a.layers:
                for st in ly.strips:
                    for cb in st.channelbags:
                        for fc in list(cb.fcurves):
                            if fc.data_path.endswith('scale'): cb.fcurves.remove(fc)
        for pb in arm.pose.bones: pb.scale=(1,1,1)
    def bb():
        dg=bpy.context.evaluated_depsgraph_get(); P=[]
        for o in bpy.data.objects:
            if o.type=='MESH':
                e=o.evaluated_get(dg); me=e.to_mesh(); v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); M=np.array(e.matrix_world); v=v.reshape(-1,3); P.append(v@M[:3,:3].T+M[:3,3]); e.to_mesh_clear()
        P=np.concatenate(P); return P
    BLO=n.startswith(('migraine','blob','slime','crab','mushroom_imp')); act(run if BLO else idle,0)
    if n=='migraine':
        # dos cabezas: se copia el cuerpo ya posado y se pega inclinado
        dg=bpy.context.evaluated_depsgraph_get(); ms=[o for o in bpy.data.objects if o.type=='MESH']; P=bb(); wd=P[:,0].max()-P[:,0].min(); z0=P[:,2].min()
        for x,sc,ti in((-.17,.8,.2),(.2,.62,-.32)):
            T=Matrix.Translation((x*wd,0,z0+(.12*wd if x>0 else 0)))@Matrix.Rotation(-ti,4,'Y')@Matrix.Scale(sc,4)@Matrix.Translation((0,0,-z0))
            for o in ms:
                e=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e); q=bpy.data.objects.new('h',me); s.collection.objects.link(q); q.matrix_world=T@o.matrix_world
        for o in ms: bpy.data.objects.remove(o,do_unlink=True)
        for o in bpy.data.objects:
            if o.name.startswith('h') and o.type=='MESH': m=o.matrix_world.copy(); o.parent=piv; o.matrix_world=m
    P=bb(); lo,hi=P.min(0),P.max(0); y=(P[:,2]-0*P[:,1])*.7071+P[:,1]*-0; H=(hi[2]-lo[2])*.7071+min(hi[1]-lo[1],hi[2]-lo[2])*.35; ppu=HGT.get(n,36)/H; c=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]+(hi[2]-lo[2])/2)
    ARM_=n in('demon','Skeleton_Rogue'); GH={'demon':8,'Skeleton_Rogue':9}.get(n,0)
    w=h=96; piv.rotation_mode='XYZ'
    BL=n.startswith(('migraine','blob','slime','crab','mushroom_imp'))
    def rot(d): piv.matrix_world=Matrix.Translation(Vector((c[0],c[1],0)))@Matrix.Rotation(math.radians(d),4,'Z')@Matrix.Translation(Vector((-c[0],-c[1],0))); bpy.context.view_layer.update()
    def hop(d,k):
        if n=='slime_horned' and k>3:
            # se desliza: cuerpo estirado hacia adelante, sin saltar
            u=(k-4)/8*2*math.pi; sz=.86+.06*math.sin(u); g=Vector((c[0],c[1],lo[2])); piv.matrix_world=Matrix.Translation(g)@Matrix.Rotation(math.radians(d),4,'Z')@Matrix.Rotation(.12*math.sin(u),4,'Y')@Matrix.Rotation(.2,4,'X')@Matrix.Diagonal((.95,1.22+.08*math.cos(u),sz,1))@Matrix.Translation(-g); bpy.context.view_layer.update(); return
        # respira quieto; al moverse salta, se estira y se aplasta
        if k<4: sz,z,ti=1+.05*math.sin(k*math.pi/2),0,0
        else:
            u=(k-4)/8; j=max(0,math.sin(u*2*math.pi)); z=j*(hi[2]-lo[2])*.28; sz=1+.16*j if j>.05 else .84+.1*abs(u-.75)*4; ti=.16*math.cos(u*2*math.pi)
        sx=1/math.sqrt(sz); g=Vector((c[0],c[1],lo[2]))
        piv.matrix_world=Matrix.Translation(g+Vector((0,0,z)))@Matrix.Rotation(math.radians(d),4,'Z')@Matrix.Rotation(ti,4,'X')@Matrix.Diagonal((sx,sx,sz,1))@Matrix.Translation(-g); bpy.context.view_layer.update()
    aim(s,cam,w,h,ppu,c)
    if FULL: L=[(d,k) for d in range(8) for k in range(12)]
    else: L=[(1,0),(2,4),(0,6)]
    AR={}
    if ARM_:
        import bmesh
        for sd in'LR':
            if n=='demon':
                o=bpy.data.objects['Demon']; q=o.copy(); q.data=o.data.copy(); s.collection.objects.link(q)
                gi={g.index for g in q.vertex_groups if g.name.endswith('.'+sd) and g.name.split('.')[0].rstrip('123') in('LowerArm','Pinky','Middle','Index','Thumb')}
                bad=[v.index for v in q.data.vertices if sum(g.weight for g in v.groups if g.group in gi)<.5]
                bm=bmesh.new(); bm.from_mesh(q.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in bad],context='VERTS'); bm.to_mesh(q.data); q.hide_render=True; AR[sd]=q
            else: AR[sd]=bpy.data.objects['Skeleton_Rogue_Arm'+('Left' if sd=='L' else 'Right')]
    ALL_=[o for o in bpy.data.objects if o.type=='MESH']
    for d,k in L:
        act(run,0) if BL else act(idle if k<4 else run,(k/4) if k<4 else (k-4)/8); rot(d*45); BL and hop(d*45,k); Image.fromarray(shoot(s)).save(f'{CR}/{n}_{d}_{k}.png')
        if ARM_:
            vis_={0:'LR',1:'R',2:'R',3:'R',5:'L',6:'L',7:'L'}.get(d,''); hr={o.name:o.hide_render for o in ALL_}
            for o in ALL_: o.hide_render=True
            for z in vis_: AR[z].hide_render=False
            Image.fromarray(shoot(s)).save(f'{CR}/{n}_{d}_{k}_b.png')
            for o in ALL_: o.hide_render=hr[o.name]
    print('ok',n,round(ppu,2),idle.name,run.name,flush=True)
