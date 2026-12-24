from cena import *
import random
limpa(); R=random.Random(5); rg=np.random.default_rng(5)
def malha(n,v,f,mi=None,mats=()):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f)
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    me.update(); o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); return o
def caixas(n,L,mats):
    v=[];f=[];mi=[]
    for (x,y,z,a,b,h,k) in L:
        i=len(v)
        for dz in (0,h):
            for dx,dy in ((-a,-b),(a,-b),(a,b),(-a,b)): v.append((x+dx,y+dy,z+dz))
        for q in ((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)): f.append(tuple(i+t for t in q)); mi.append(k)
    return malha(n,v,f,mi,mats)
# ---- gramado: faixas de corte + pixel bem fino
W,H=1260,816; img=bpy.data.images.new('g',W,H); px=np.ones((H,W,4),np.float32)
X=np.arange(W)/W*126-63; Y=np.arange(H)/H*81.6-40.8
fa=(np.floor((X+52.5)/5.25).astype(int)%2)[None,:]; fb=(np.floor((Y+34)/6.8).astype(int)%2)[:,None]
t=.92+.10*fa+.045*fb; ru=np.kron(rg.uniform(-1,1,(H//2,W//2)),np.ones((2,2)))
t=t+ru*.028
for k,c in enumerate((.36,.52,.20)): px[...,k]=c*t
img.pixels.foreach_set(px.ravel()); img.update()
g=malha('grama',[(-63,-40.8,0),(63,-40.8,0),(63,40.8,0),(-63,40.8,0)],[(0,1,2,3)]); u=g.data.uv_layers.new(); 
for l,c in zip(u.data,((0,0),(1,0),(1,1),(0,1))): l.uv=c
m=mat('grama',(255,255,255),1); n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; n.interpolation='Closest'; m.node_tree.links.new(n.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); g.data.materials.append(m)
# ---- linhas oficiais
br=mat('linha',(246,246,240)); L=[]
def lin(x0,y0,x1,y1,w=.07): L.append(((x0+x1)/2,(y0+y1)/2,.004,abs(x1-x0)/2+w,abs(y1-y0)/2+w,.004,0))
lin(-52.5,-34,52.5,-34);lin(-52.5,34,52.5,34);lin(52.5,-34,52.5,34);lin(0,-34,0,34)
lin(36,-20.16,36,20.16);lin(36,-20.16,52.5,-20.16);lin(36,20.16,52.5,20.16)
lin(47,-9.16,47,9.16);lin(47,-9.16,52.5,-9.16);lin(47,9.16,52.5,9.16); L.append((41.5,0,.004,.13,.13,.004,0))
caixas('linhas',L,[br])
def arco(cx,cy,r,a0,a1,n=60):
    v=[];f=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n
        for q in (r-.07,r+.07): v.append((cx+q*math.cos(a),cy+q*math.sin(a),.008))
    for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
    malha('arco',v,f,None,[br])
arco(41.5,0,9.15,math.pi-.925,math.pi+.925); arco(0,0,9.15,-math.pi/2,math.pi/2); arco(52.5,34,1,math.pi,1.5*math.pi,12); arco(52.5,-34,1,math.pi/2,math.pi,12)
# ---- gol e rede fechada
tr=mat('trave',(250,250,250),.4); caixas('gol',[(52.5,-3.72,0,.06,.06,2.5,0),(52.5,3.72,0,.06,.06,2.5,0),(52.5,0,2.44,.06,3.78,.12,0),(54.6,-3.72,0,.03,.03,1.9,0),(54.6,3.72,0,.03,.03,1.9,0)],[tr])
def rede(p,nx,ny):
    p=[Vector(q) for q in p]; v=[];f=[]
    for j in range(ny+1):
        for i in range(nx+1):
            a,b=i/nx,j/ny; v.append((p[0]*(1-a)+p[1]*a)*(1-b)+(p[3]*(1-a)+p[2]*a)*b)
    for j in range(ny):
        for i in range(nx): k=j*(nx+1)+i; f.append((k,k+1,k+nx+2,k+nx+1))
    o=malha('rede',v,f,None,[tr]); w=o.modifiers.new('w','WIREFRAME'); w.thickness=.022
rede([(54.6,-3.66,0),(54.6,3.66,0),(54.6,3.66,1.9),(54.6,-3.66,1.9)],36,10); rede([(52.5,-3.66,2.44),(52.5,3.66,2.44),(54.6,3.66,1.9),(54.6,-3.66,1.9)],36,11)
for s in (-3.66,3.66): rede([(52.5,s,0),(54.6,s,0),(54.6,s,1.9),(52.5,s,2.44)],10,11)
# ---- arquibancada, placas, torcida, bandeiras
con=mat('con',(150,148,146)); esc=mat('esc',(52,54,60)); AZ=[]; T=[]
cor=[mat('t%d'%i,c) for i,c in enumerate(((176,52,50),(196,74,66),(206,198,188),(150,44,48),(120,108,104),(84,92,112)))]; pel=[mat('p%d'%i,c) for i,c in enumerate(((206,160,128),(150,104,76),(104,74,56)))]
FL=22
def torcedor(x,y,z,dx,dy):
    if R.random()<.05: return
    k=R.choices(range(6),(5,3,2.4,3,1.2,1))[0]; j=R.uniform(-.06,.06); h=R.uniform(.62,.76)
    a,b=(.20,.13) if dy else (.13,.20); T.append((x+j*abs(dy),y+j*abs(dx),z,a,b,h,k)); T.append((x+j*abs(dy),y+j*abs(dx),z+h,.10,.10,.23,6+R.choice((0,0,1,1,2))))
    if R.random()<.16:
        for s in (-1,1): T.append((x+s*.24*abs(dy),y+s*.24*abs(dx),z+h*.8,.05,.05,.5,6+R.choice((0,1,2))))
for r in range(FL):
    y=41+r*.85; z=1.5+r*.46; AZ.append((4,y+.42,0,62,.42,z,0))
    x=-20.
    while x<62:
        if not any(abs(x-c)<.75 for c in (-8,8,24,40,56)): torcedor(x,y+.35,z,0,1)
        x+=.62
    xx=61.5+r*.85; AZ.append((xx+.42,0,0,.42,40,z,0)); yy=-38.
    while yy<40:
        if not any(abs(yy-c)<.75 for c in (-24,-8,8,24)): torcedor(xx+.35,yy,z,1,0)
        yy+=.62
caixas('arq',AZ,[con]); caixas('tor',T,cor+pel)
pl=[mat('pl%d'%i,c) for i,c in enumerate(((34,40,62),(176,48,46),(226,222,214),(32,92,84)))]
P=[(-24+i*6,38,0,2.95,.08,.95,(0,2,1,0,3)[i%5]) for i in range(14)]+[(58.6,-36+i*6,0,.08,2.95,.95,(0,1,2,3)[i%4]) for i in range(13)]; caixas('placas',P,pl)
fl=[mat('b0',(196,40,42)),mat('b1',(240,238,232))]
for i in range(26):
    if i<18: x,y,z,a=R.uniform(-6,58),0,0,0; q=R.randrange(3,FL-2); y=41+q*.85; z=1.5+q*.46+1.5
    else: q=R.randrange(3,FL-3); x=61.5+q*.85; y=R.uniform(-20,36); z=1.5+q*.46+1.5; a=-math.pi/2
    w,h=R.uniform(1.8,3.2),R.uniform(1.1,1.8); v=[];f=[];mi=[]; ph=R.uniform(0,6); ti=R.randrange(3)
    for c in range(9):
        for d in range(4): v.append((w*c/8,.22*math.sin(ph+c*.9)*(c/8+.2),h*d/3+.12*math.sin(ph+c*.7)))
    for c in range(8):
        for d in range(3): k=c*4+d; f.append((k,k+4,k+5,k+1)); mi.append((0,(d%2),int(c in(3,4)))[ti])
    o=malha('band',v,f,mi,fl); o.location=(x,y,z); o.rotation_euler=(0,0,a+R.uniform(-.3,.3)); o2=caixas('mastro',[(0,0,-1.4,.025,.025,h+1.5,0)],[esc]); o2.location=(x,y,z)
# ---- bandeirinha e bola
caixas('esc',[(52.5,34,0,.03,.03,1.5,0)],[fl[1]]); malha('flag',[(52.5,34,1.15),(52.1,34,1.32),(52.5,34,1.5)],[(0,1,2)],None,[fl[0]])
# ---- jogadores em posições de jogo, medidas reais
V=(205,38,40);B=(242,242,242);A=(38,84,170);K=(45,45,48);VG=(34,140,72)
time={'c':lambda p,c,ch=K:[V,p,B,V,ch,B,B,c,B],'f':lambda p,c,ch=K:[B,p,A,B,ch,A,A,c,B],'g':lambda p,c,ch=K:[VG,p,VG,VG,ch,VG,VG,c,B],'j':lambda p,c,ch=K:[(236,200,50),p,K,K,ch,(236,200,50),K,c,B]}
PO=dict(corre=dict(om=((-30,-42),(-30,38)),co=(85,80),qu=((-24,2),(44,2)),jo=(58,42),tn=(20,0),tronco=12,giro=10),
 corre2=dict(om=((-30,36),(-30,-40)),co=(80,85),qu=((42,2),(-26,2)),jo=(38,66),tn=(0,22),tronco=11,giro=-10),
 conduz=dict(om=((-14,-30),(-10,30)),co=(60,55),qu=((-20,3),(34,4)),jo=(48,30),tn=(16,0),tronco=16,giro=8,cabeca_=(12,0)),
 anda=dict(om=((-26,-16),(-26,16)),co=(30,28),qu=((-10,2),(16,2)),jo=(16,10),tn=(6,0),tronco=4),
 parado=dict(om=((-24,4),(-24,4)),co=(20,20),qu=((3,3),(3,3)),jo=(6,6),tn=(3,3),tronco=4),
 marca=dict(om=((-8,14),(-8,14)),co=(45,45),qu=((34,9),(30,9)),jo=(46,42),tn=(12,12),tronco=22,cabeca_=(-14,0)),
 goleiro=dict(om=((-4,22),(-4,22)),co=(40,40),qu=((30,8),(30,8)),jo=(44,44),tn=(14,14),tronco=20,cabeca_=(-14,0)))
PE=[(150,98,66),(232,184,152),(112,72,50),(92,60,44),(214,160,118),(236,190,164),(170,116,80),(226,176,142)]
CB=[(38,28,24),(52,36,28),(30,24,22),(96,58,34),(228,208,130),(40,30,26)]
J=[('c',26.5,-9,'conduz',90,3,'black',0,0,.98,.97),('c',37.5,-20.5,'corre2',80,1,'coque',0,0,1.07,.91),('c',38.5,3.5,'corre',84,6,'moicano',4,0,.98,.97),('c',33.0,20,'corre2',72,4,'comprido',1,0,1.0,1.0),('c',20.0,8.5,'anda',84,0,'cacheado',0,0,.94,.95),('c',15.5,-20,'corre',84,7,'topete',3,0,1.0,1.0),
 ('f',30.8,-6.2,'marca',-62,2,'careca',0,8,1.04,1.13),('f',40.2,-15.2,'marca',-40,5,'curto',1,0,1.0,1.0),('f',41.2,1.4,'corre2',-70,3,'maquina',2,0,1.03,1.08),('f',40.0,13.5,'marca',-78,7,'topete',5,0,1.0,.98),('f',29.0,6.0,'corre',-60,0,'cacheado',0,0,.95,.95),('f',22.0,-14.5,'corre2',-30,4,'curto',5,5,.99,1.02),('f',26.0,19.0,'anda',-60,1,'coque',3,0,1.02,.95),
 ('g',50.4,-1.3,'goleiro',-82,4,'curto',2,0,1.06,1.03),('j',21.5,-1.2,'corre',70,5,'curto',2,0,.99,1.0)]
if len(sys.argv)>1 and sys.argv[1]=='perto': pass
for t,x,y,p,a,pe,cb,cc,ba,al,la in J: monta(time[t](PE[pe],CB[cc]),x,math.radians(a),alt=al,y0=y,z0=.0,pose=PO[p],cab=cb,bar=ba,larg=la)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.13,location=(27.45,-9.25,.13)); o=bpy.context.object
for m in (mat('bb',(250,250,250)),mat('bp',(40,40,44))): o.data.materials.append(m)
o.data.polygons.foreach_set('material_index',[int(i%9==0) for i in range(len(o.data.polygons))])
luz(0,3.1,1.02,-.95,(1,.83,.58),.03); luz(0,.35,1.2,1.4,(.75,.84,1)); fundo((.62,.72,.90),.75)
q=sys.argv[1] if len(sys.argv)>1 else 'tv'
if q=='tv': camera((34.5,1.0,0),58,-.08,.40,lente=48)
else: camera((30.5,-7,.9),15,.35,.16,lente=52)
render(f'/tmp/campo-{q}.png',1600,900,32)
