from cena import *
limpa(); V=(205,38,40); B=(240,240,240); P=(45,45,48)
def J(pele,cab,ch=P): return [V,pele,B,V,ch,B,B,cab,(235,235,235)]
E=[(J((150,98,66),(38,28,24)),dict(cab='cacheado',alt=.93,larg=.94)),
   (J((232,184,152),(42,32,28)),dict(cab='coque',alt=1.09,larg=.90)),
   (J((112,72,50),(30,24,22)),dict(cab='careca',bar=9,alt=1.04,larg=1.17,ombro=1.06)),
   (J((92,60,44),(34,26,24)),dict(cab='black',alt=.98,larg=.96)),
   (J((214,160,118),(52,36,28)),dict(cab='comprido',fx=True,alt=1.0,larg=1.0)),
   (J((236,190,164),(150,150,152)),dict(cab='curto',bar=5,alt=.94,larg=1.12,barriga=17)),
   (J((170,116,80),(228,208,130),(236,90,150)),dict(cab='moicano',alt=.97,larg=.97)),
   (J((226,176,142),(96,58,34)),dict(cab='topete',alt=1.01,larg=1.0))]
n=0
for i,(c,k) in enumerate(E):
    t,_=monta(c,(i-3.5)*.92,.32,pose=dict(om=((-26,2),(-26,-2)),co=(14,14)),**k); n+=t
print('tris',n)
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mat('chao',(226,226,226)))
luz(0,2.4,.75,.75,(1,.95,.86),.05); luz(0,.45,1.2,-1.0,(.8,.88,1)); fundo((.86,.88,.92),.62); camera((0,0,.98),15,0,.05,lente=74); render('/tmp/elenco.png',1800,760,48)
