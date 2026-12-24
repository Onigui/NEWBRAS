import bpy, sys, math, numpy as np
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import corpo
from mathutils import Vector
S=1.80/948
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r=.85):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    lin=[((x/255+.055)/1.055)**2.4 for x in c]; b.inputs['Base Color'].default_value=(*lin,1); b.inputs['Roughness'].default_value=r; return m
def tom(p,t):
    c=np.mean([p.v[i] for i in t],0); return int(abs(c[0])*1.7+c[1]*2.3+c[2]*3.1)%3
def monta(cores,x0=0,rot=0,alt=1.,y0=0,z0=0,pose=None,**k):
    ms=[mat('m%d'%i,tuple(min(255,q*k) for q in c)) for i,c in enumerate(cores) for k in ((.975,1,1.02) if i==1 else (.95,1,1.04))]; tris=0; obs=[]
    d=corpo.tudo(**k)
    if pose is not None: corpo.posa(d,**pose)
    for n,p in d.items():
        me=bpy.data.meshes.new(n); v=[(x*S,-f*S,(985-y)*S) for x,y,f in p.v]
        me.from_pydata(v,[],p.f); 
        for m in ms: me.materials.append(m)
        me.polygons.foreach_set('material_index',[q*3+tom(p,t) for t,q in zip(p.f,p.c)]); me.update()
        o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); o.rotation_euler[2]=rot; o.location=(x0,y0,z0); o.scale=(alt,alt,alt); tris+=len(p.f); obs.append(o)
        import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
    return tris,obs
def luz(e,en,rx,rz,cor=(1,1,1),ang=.1):
    l=bpy.data.lights.new('l','SUN'); l.energy=en; l.color=cor; l.angle=ang; o=bpy.data.objects.new('l',l); o.rotation_euler=(rx,0,rz); bpy.context.collection.objects.link(o)
def fundo(c,f):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*c,1); w.node_tree.nodes['Background'].inputs[1].default_value=f
def camera(alvo,dist,az,el,orto=None,lente=60):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el))); o.location=Vector(alvo)+d*dist; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    if orto: c.type='ORTHO'; c.ortho_scale=orto
    else: c.lens=lente
    bpy.context.scene.camera=o
def render(arq,w,h,am=24):
    s=bpy.context.scene
    bpy.ops.preferences.addon_enable(module='cycles'); s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=am; s.cycles.use_denoising=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=arq; s.view_settings.view_transform='Standard'; bpy.ops.render.render(write_still=True)
