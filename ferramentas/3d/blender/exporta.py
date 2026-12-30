"""Leva o corpo e as peças para o jogo: apps/web/public/3d/jogador.{json,bin}. Uso: python exporta.py"""
import json, os, sys, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import corpo
from corpo import _s
S=1.80/948; EST=1.07  # pernas 7% mais longas que na folha: o passo dos movimentos pede
est=lambda y: np.where(y>580,580+(y-580)*EST,y); CHAO=float(est(np.array(985.)))
def ponto(x,y,f): return [x*S,-f*S,(CHAO-float(est(np.array(float(y)))))*S]
OM,CO,MA=(112,242,-32),(188,384,-37),(250,490,0); QU,JO,TO=(50,526,0),(74,716,2),(87,925,-25)
esp=lambda p:(-p[0],p[1],p[2])
JUN=[(0,522,0),(0,450,0),(0,188,-8),OM,CO,esp(OM),esp(CO),QU,JO,TO,esp(QU),esp(JO),esp(TO)]
PAI=[-1,0,1,1,3,1,5,0,7,8,0,10,11]
P=[np.array(ponto(*j)) for j in JUN]
# quanto cada osso está girado na folha (os braços estão abertos): eixo da frente
def abre(a,b):
    d=np.array(b)-np.array(a); d/=np.linalg.norm(d); v=np.array([0,0,-1.]); e=np.cross(v,d); n=np.linalg.norm(e); c=v@d
    q=np.r_[e,1+c]; return q/np.linalg.norm(q)
Q=[np.array([0,0,0,1.])]*13; m=np.array(ponto(*MA)); mm=m*[-1,1,1]
Q[3]=abre(P[3],P[4]); Q[4]=abre(P[4],m); Q[5]=abre(P[5],P[6]); Q[6]=abre(P[6],mm)
def pesos(nome,m):
    V=np.array(m.v); x,y,f=V.T; W=np.zeros((len(V),13)); esq=x>0; ax=np.abs(x)
    def tronco(resto=1.):
        t=_s(-492,-395,-y); W[:,1]+=t*resto; W[:,0]+=(1-t)*resto
    if nome in('cabeca',) or nome.startswith(('cabelo','barba','faixa','oculos','mascara','laco','elastico')):
        w=np.ones(len(V)) if nome in('laco','elastico') else _s(-214,-178,-y); W[:,2]=w; W[:,1]=1-w; return W
    o=np.array(OM,float); e=np.array(CO,float); a=(e-o); L=np.linalg.norm(a); a/=L; t=(np.c_[ax,y,f]-o)@a
    if nome in('bracos','maos','munhequeira','punho_da_luva','atadura_punho','atadura_antebraco'):
        w=_s(L-22,L+22,t)
        for l,k in((esq,3),(~esq,5)): W[l,k]=(1-w)[l]; W[l,k+1]=w[l]
        return W
    if nome=='camisa':
        manga={i for q,c in zip(m.f,m.c) if c in(5,6) for i in q}; ma=np.array([i in manga and ax[i]>60 for i in range(len(V))])
        # o tronco não vai atrás do braço: do peito para baixo, a lateral fica parada quando ele abre
        w=_s(-30,40,t)*np.where(ma,1,.6*(1-_s(255,300,y)))*(ax>70)*(y<385); W[esq,3]=w[esq]; W[~esq,5]=w[~esq]; tronco(1-w); return W
    if nome=='calcao':
        w=_s(515,628,y)*np.clip(ax/26,0,1); W[esq,7]=w[esq]; W[~esq,10]=w[~esq]; b=_s(-540,-430,-y); W[:,0]=1-w; return W
    if nome in('pernas','atadura_joelho','atadura_coxa'):
        w=_s(694,740,y)
        for l,k in((esq,7),(~esq,10)): W[l,k]=(1-w)[l]; W[l,k+1]=w[l]
        return W
    if nome in('meioes','canelas','meias_baixas'):
        W[esq,8]=1; W[~esq,11]=1; return W
    if nome=='chuteiras':
        w=1-.6*_s(-928,-908,-y)
        for l,k in((esq,8),(~esq,11)): W[l,k]=(1-w)[l]; W[l,k+1]=w[l]
        return W
    raise ValueError(nome)
br=corpo.pele_bracos(); mao=[all(br.v[i][1]>=488 for i in q) for q in br.f]
def parte(m,ok):
    n=corpo.M(); n.v=m.v; n.f=[q for q,o in zip(m.f,ok) if o]; n.c=[c for c,o in zip(m.c,ok) if o]; return n
pec={'cabeca':corpo.cabeca(),'bracos':parte(br,[not o for o in mao]),'maos':parte(br,mao),'pernas':corpo.pernas(),'camisa':corpo.camisa(),'calcao':corpo.calcao(),'meioes':corpo.meioes(),'chuteiras':corpo.chuteiras(),
     **{'cabelo_'+t:corpo.cabelo(t) for t in('curto','maquina','topete','cacheado','black','moicano','coque','comprido','degrade','para-tras','ondulado','rabo','trancas','dreads')},'barba_curta':corpo.barba(4),'barba_cheia':corpo.barba(9),'barba_bigode':corpo.bigode(),'barba_cavanhaque':corpo.cavanhaque(),'barba_longa':corpo.barba_longa(),'faixa':corpo.faixa(),'oculos':corpo.oculos(),'mascara':corpo.mascara(),'munhequeira':corpo.munhequeira(),'canelas':corpo.canelas(),'meias_baixas':corpo.meias_baixas(),**{n:getattr(corpo,n)() for n in('punho_da_luva','atadura_punho','atadura_antebraco','atadura_joelho','atadura_coxa','laco','elastico')}}
def certa(m):
    """todas as faces viradas para fora"""
    import bpy, bmesh
    me=bpy.data.meshes.new('x'); me.from_pydata([ponto(*v) for v in m.v],[],m.f); b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.faces.ensure_lookup_table()
    r=[tuple(v.index for v in f.verts) for f in b.faces]; b.free(); return r
bin_=bytearray(); ind=[]
def poe(a):
    while len(bin_)%4: bin_.append(0)
    o=len(bin_); bin_.extend(a.tobytes()); return o
tot=0
for n,m in pec.items():
    W=pesos(n,m); W/=W.sum(1,keepdims=True); F=certa(m); assert len(F)==len(m.f)
    idx=np.array(F).ravel(); pos=np.array([ponto(*m.v[i]) for i in idx]); o4=np.argsort(-W[idx],1)[:,:4]; w4=np.take_along_axis(W[idx],o4,1); w4=np.round(w4/w4.sum(1,keepdims=True)*255).astype(np.uint8)
    tom=[]; 
    for q in F:
        c=np.mean([m.v[i] for i in q],0); tom+= [int(abs(c[0])*1.7+c[1]*2.3+c[2]*3.1)%3]*3
    r=dict(nome=n,pontos=len(idx),pos=poe(np.round(pos*10000).astype('<i2')),osso=poe(o4.astype(np.uint8)),peso=poe(w4),tom=poe(np.array(tom,np.uint8)),cor=poe(np.repeat(np.array(m.c,np.uint8),3)))
    if n=='camisa':
        uv=[]
        for q in F:
            u=[m.u.get(i,0.25) for i in q]
            if max(u)-min(u)>.5: u=[a+1 if a<.5 else a for a in u]
            for a,i in zip(u,q): uv+=[a,1-(m.v[i][1]-185)/325]
        r['uv']=poe(np.array(uv,'<f4'))
    ind.append(r); tot+=len(F)
raiz=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../apps/web/public/3d'); os.makedirs(raiz,exist_ok=True)
json.dump(dict(altura=round((CHAO-38)*S,4),ossos=[dict(pai=p,x=[round(float(v),4) for v in q],giro=[round(float(v),5) for v in g]) for p,q,g in zip(PAI,P,Q)],pecas=ind),open(raiz+'/jogador.json','w'))
open(raiz+'/jogador.bin','wb').write(bin_); print('triangulos',tot,'bytes',len(bin_),'altura',(CHAO-38)*S)
