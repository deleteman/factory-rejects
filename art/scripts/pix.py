# Convierte un modelo 3D en pixel art: camara a 45 grados, 3 tonos planos y un color dominante por pixel
import bpy, math, numpy as np, os, tempfile
from mathutils import Vector, Matrix
SS=4
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.samples=1; c.use_denoising=False; c.use_adaptive_sampling=False
    c.max_bounces=0; c.pixel_filter_type='BOX'; c.filter_width=0.01
    s.render.film_transparent=True; s.render.use_persistent_data=True
    s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.render.threads_mode='AUTO'; s.render.dither_intensity=0
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera=cam
    cam.data.type='ORTHO'; return s,cam
def lin(c): return tuple(((x/255)/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4) for x in c)
L=Vector((-.45,-.55,.9)).normalized()
def toon(mat,ramp=None,tones=(.42,.72,1.0)):
    """flat stepped shading; ramp = 3 explicit RGB tones, else darkens the texture/base colour"""
    if ramp is None:
        tex=None; base=(200,200,200)
        if mat.node_tree:
            for n in mat.node_tree.nodes:
                if n.type=='TEX_IMAGE': tex=n.image
                if n.type=='BSDF_PRINCIPLED': b=n.inputs['Base Color'].default_value; basel=tuple(b)[:3]
    mat.use_nodes=True; nt=mat.node_tree; nt.nodes.clear(); N=nt.nodes.new; K=nt.links.new
    g=N('ShaderNodeNewGeometry'); d=N('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; d.inputs[1].default_value=L
    K(g.outputs['Normal'],d.inputs[0]); r=N('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'
    e=r.color_ramp.elements; e[0].position=0; e[1].position=.25; e.new(.72)
    K(d.outputs['Value'],r.inputs[0]); em=N('ShaderNodeEmission'); o=N('ShaderNodeOutputMaterial')
    if ramp:
        for i,c in enumerate(ramp): e[i].color=(*lin(c),1)
        K(r.outputs[0],em.inputs[0])
    else:
        for i,t in enumerate(tones): e[i].color=(t,t,t,1)
        m=N('ShaderNodeVectorMath'); m.operation='MULTIPLY'; K(r.outputs[0],m.inputs[0])
        if tex: t=N('ShaderNodeTexImage'); t.image=tex; t.interpolation='Closest'; K(t.outputs[0],m.inputs[1])
        else: m.inputs[1].default_value=basel
        K(m.outputs[0],em.inputs[0])
    K(em.outputs[0],o.inputs[0])
def aim(s,cam,w,h,ppu,center=(0,0,0),pitch=45):
    s.render.resolution_x=w*SS; s.render.resolution_y=h*SS
    cam.data.ortho_scale=max(w,h)/ppu
    a=math.radians(pitch); f=Vector((0,-math.cos(a),math.sin(a)))
    cam.location=Vector(center)+f*60; cam.rotation_euler=(math.pi/2-a,0,0); cam.data.clip_end=200
def shoot(s):
    p=os.path.join(tempfile.gettempdir(),'_fr_%d.png'%os.getpid()); s.render.filepath=p; bpy.ops.render.render(write_still=True)
    from PIL import Image
    im=np.array(Image.open(p).convert('RGBA')); H,W=im.shape[0]//SS,im.shape[1]//SS
    b=im.reshape(H,SS,W,SS,4).transpose(0,2,1,3,4).reshape(H,W,SS*SS,4).astype(np.int64)
    op=b[...,3]>127; key=(b[...,0]<<16|b[...,1]<<8|b[...,2]); key=np.where(op,key,-1)
    # dominant colour of every block, so pixels stay flat instead of blurred
    cnt=(key[...,:,None]==key[...,None,:]).sum(-1)*(key>=0); i=cnt.argmax(-1)[...,None]
    k=np.take_along_axis(key,i,-1)[...,0]; a=op.sum(-1)>=SS*SS*.45
    out=np.zeros((H,W,4),np.uint8); out[...,0]=k>>16&255; out[...,1]=k>>8&255; out[...,2]=k&255; out[...,3]=a*255; out[~a]=0
    return out
