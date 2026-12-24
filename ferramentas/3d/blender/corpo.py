"""Corpo base low-poly, medido em cima da folha aprovada (frente e lado). Unidade: pixel da folha."""
import numpy as np, math
PARTES={}
class M:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.u={}
    def add(s,p): s.v.append(tuple(map(float,p))); return len(s.v)-1
    def ring(s,ps): return [s.add(p) for p in ps]
    def tri(s,a,b,c,m): s.f.append((a,b,c)); s.c.append(m)
    def quad(s,a,b,c,d,m,alt=False):
        if alt: s.tri(a,b,d,m); s.tri(b,c,d,m)
        else: s.tri(a,b,c,m); s.tri(a,c,d,m)
    def bridge(s,r0,r1,m,skip=(),fase=0):
        n=len(r0)
        for i in range(n):
            if i in skip: continue
            j=(i+1)%n; s.quad(r0[i],r0[j],r1[j],r1[i],m,(i+fase)%2==0)
    def simetrica(s,r0,r1,m,skip=(),fase=0):
        """anel de 12 pontos com o 0 na frente: a diagonal de um lado é o espelho da do outro"""
        for i in range(12):
            if i in skip: continue
            j=(i+1)%12; k=i if i<6 else 11-i
            s.quad(r0[i],r0[j],r1[j],r1[i],m,((k+fase)%2==0)!=(i>=6))
    def espelhar(s,v0=0,f0=0,par=None):
        """copia o que foi feito do lado esquerdo (pontos >= v0, faces >= f0) para o direito"""
        par=dict(par or {}); n=len(s.v)
        for i in range(v0,n):
            x,y,f=s.v[i]; par[i]=s.add((-x,y,f))
            if i in s.u: s.u[par[i]]=1-s.u[i]
        for (a,b,c),m in list(zip(s.f[f0:],s.c[f0:])): s.tri(par[a],par[c],par[b],m)
        return s
    def cap(s,r,m,p=None,inv=False):
        c=s.add(p if p is not None else np.mean([s.v[i] for i in r],0))
        for i in range(len(r)):
            a,b=r[i],r[(i+1)%len(r)]
            s.tri(c,b,a,m) if inv else s.tri(c,a,b,m)
# (x, y, f): x para a esquerda do boneco, y para baixo, f para a frente
F=lambda xs:515-xs   # coordenada da vista de lado -> frente
def anel(n,y,a,fr,ba,cx=0,p=2.4,ty=0,rot=0):
    """anel horizontal: meia largura a, frente fr, costas ba; ty inclina (frente mais baixa)"""
    r=[]; cm=(fr+ba)/2; h=(fr-ba)/2
    for i in range(n):
        t=2*math.pi*i/n+rot; s,c=math.sin(t),math.cos(t)
        x=a*math.copysign(abs(s)**(2/p),s); f=h*math.copysign(abs(c)**(2/p),c)
        r.append((cx+x,y+ty*c,cm+f))
    return r
# ---------------- CAMISA
def camisa():
    m=M(); n=12
    R=[]
    # gola, ombro, topo da cava, peito, abaixo do peito, axila, cintura, barra
    R.append(m.ring(anel(n,194,42,F(485),F(560),p=2.0,ty=17)))
    R.append(m.ring(anel(n,203,52,F(481),F(567),p=2.0,ty=17)))
    R.append(m.ring(anel(n,210,84,F(473),F(580),p=2.2,ty=13)))
    R.append(m.ring(anel(n,236,113,F(461),F(592),p=2.3,ty=5)))
    R.append(m.ring(anel(n,268,107,F(449),F(598),p=2.5)))
    R.append(m.ring(anel(n,312,105,F(438),F(594),p=2.6,ty=3)))
    R.append(m.ring(anel(n,356,98,F(439),F(586),p=2.5)))
    R.append(m.ring(anel(n,408,94,F(440),F(576),p=2.4)))
    R.append(m.ring(anel(n,458,97,F(437),F(577),p=2.5)))
    R.append(m.ring(anel(n,499,101,F(437),F(585),p=2.6,ty=6)))
    for r in R:
        for i,v in enumerate(r): m.u[v]=i/12
    for s in (3,9):
        x,y,f=m.v[R[3][s]]; m.v[R[3][s]]=(math.copysign(127,x),221,f)
        x,y,f=m.v[R[6][s]]; m.v[R[6][s]]=(math.copysign(100,x),346,f)
    # dobras grandes do pano, iguais dos dois lados: da axila para a barriga e no meio das costas
    D={(6,0):(0,2,-5),(6,1):(3,4,3),(7,0):(0,4,4),(7,1):(5,8,-4),(7,2):(2,3,5),(8,0):(0,-2,-3),(8,1):(-3,-5,4),(8,2):(3,6,-2),
       (9,1):(2,1,-3),(5,1):(5,-2,1),(7,5):(5,6,-4),(7,6):(0,2,4),(8,6):(0,4,-5),(8,5):(-3,-5,3),(6,6):(0,0,5)}
    for (r,i),(dx,dy,df) in D.items():
        for j,sx in ({i:1,(12-i)%12:-1} if i not in (0,6) else {i:0}).items():
            x,y,f=m.v[R[r][j]]; m.v[R[r][j]]=(x+sx*dx,y+dy,f+df)
    for k in range(9): m.simetrica(R[k],R[k+1],6 if k==0 else 0,skip=(2,3,8,9) if 3<=k<6 else (),fase=k)
    dentro=m.ring([(x*.93,y-3,f*.93) for x,y,f in [m.v[i] for i in R[9]]])
    for i,v in enumerate(dentro): m.u[v]=i/12
    m.simetrica(R[9],dentro,0)
    # manga esquerda; a direita é o espelho. A costura fica no ombro (m1): dali para dentro é camisa.
    s,A,B=3,2,4
    cava=[R[3][s],R[3][A],R[4][A],R[5][A],R[6][A],R[6][s],R[6][B],R[5][B],R[4][B],R[3][B]]
    v0,f0=len(m.v),len(m.f)
    def braco(c,d,hw,hd,fc):
        ax=np.array(d,float); ax/=np.linalg.norm(ax); lat=np.array([ax[1],-ax[0]])
        r=[]
        for i in range(10):
            t=2*math.pi*i/10; u,w=math.cos(t),math.sin(t); q=2/2.3
            u=math.copysign(abs(u)**q,u); w=math.copysign(abs(w)**q,w)
            r.append((c[0]+lat[0]*hw*u,c[1]+lat[1]*hw*u,fc+hd*w))
        return r
    m1=m.ring(braco((112,262),(.46,.888),42,45,F(546)))
    for v in m1: m.u[v]=.25-(m.v[v][2]-F(546))/45*.07
    m2=m.ring(braco((145,308),(.5,.87),37,40,F(549)))
    mx=m.ring(braco((153,329),(.5,.87),36.5,39.5,F(549))); m3=m.ring(braco((157,337),(.5,.87),36.5,39.5,F(549))); m4=m.ring(braco((153,330),(.5,.87),31,34,F(549)))
    an=[cava,m1,m2,mx,m3,m4]
    for k,(a,b) in enumerate(zip(an,an[1:])): m.bridge(b,a,(0,5,5,6,6)[k],fase=k)
    m.espelhar(v0,f0,{i:R[r][(12-j)%12] for r in range(3,7) for j,i in enumerate(R[r])})
    return m
def tubo_braco(lado,c,d,hw,hd,fc,n=8,p=2.2,rot=0):
    ax=np.array(d,float); ax/=np.linalg.norm(ax); lat=np.array([ax[1],-ax[0]])
    r=[]
    for i in range(n):
        t=2*math.pi*(i+rot)/n; u,w=math.cos(t),math.sin(t); q=2/p
        u=math.copysign(abs(u)**q,u); w=math.copysign(abs(w)**q,w)
        r.append((lado*(c[0]+lat[0]*hw*u),c[1]+lat[1]*hw*u,fc+hd*w))
    return r
def pele_bracos():
    m=M()
    for lado in (1,):
        L=[((146,316),(.5,.87),28,30,F(549)),
           ((163,346),(.5,.87),30,33,F(549)),
           ((181,372),(.55,.84),30,30,F(551)),
           ((191,386),(.55,.84),32,28,F(553)),
           ((205,410),(.5,.87),31,27,F(546)),
           ((221,440),(.5,.87),27,26,F(538)),
           ((241,474),(.5,.87),18.5,22,F(523)),
           ((250,490),(.45,.89),17,22,F(515))]
        rs=[m.ring(tubo_braco(lado,*l,rot=.5)) for l in L]
        palma=[((262,512),(.35,.93),17,29,F(505)),((271,537),(.2,.98),14,32,F(501))]
        rs+= [m.ring(tubo_braco(lado,*l,rot=.5,p=3)) for l in palma]
        for k,(a,b) in enumerate(zip(rs,rs[1:])):
            m.bridge(b,a,1,fase=k) if lado>0 else m.bridge(a,b,1,fase=k)
        m.cap(rs[-1],1,inv=lado<0)
        # dedos: 4 tubos de 4 lados com uma dobra
        for i,(f0,comp) in enumerate(((F(477),44),(F(493),52),(F(509),50),(F(524),40))):
            x0,y0=273,532; pts=[((x0,y0),8.5),((x0+15,y0+comp*.5),7.6),((x0+16,y0+comp),5.8)]
            an=[]
            for (cx,cy),h in pts:
                an.append(m.ring([(lado*(cx+h),cy-2,f0+7),(lado*(cx+h),cy-2,f0-7),(lado*(cx-h),cy+1,f0-7),(lado*(cx-h),cy+1,f0+7)]))
            for a,b in zip(an,an[1:]):
                m.bridge(a,b,1) if lado>0 else m.bridge(b,a,1)
            m.cap(an[-1],1,inv=lado>0)
        # polegar
        an=[]
        for (cx,cy,f),h in (((254,500,F(484)),9),((249,522,F(474)),8.5),((247,541,F(469)),7),((248,552,F(468)),5)):
            an.append(m.ring([(lado*(cx+h),cy,f+h),(lado*(cx+h),cy,f-h),(lado*(cx-h),cy,f-h),(lado*(cx-h),cy,f+h)]))
        for a,b in zip(an,an[1:]):
            m.bridge(a,b,1) if lado>0 else m.bridge(b,a,1)
        m.cap(an[-1],1,inv=lado>0)
    return m.espelhar()
# ---------------- CALÇÃO
def calcao():
    m=M(); n=12
    R=[m.ring(anel(n,488,92,F(447),F(576),p=2.6)),m.ring(anel(n,512,99,F(445),F(583),p=2.7)),m.ring(anel(n,545,105,F(447),F(576),p=2.8)),m.ring(anel(n,572,109,F(450),F(570),p=2.9))]
    # costura central entra um pouco
    for r,k in ((R[2],3),(R[3],9)):
        for i in (0,6):
            x,y,f=m.v[r[i]]; m.v[r[i]]=(x,y,f-(k if i==0 else -k))
    for k in range(3): m.simetrica(R[k],R[k+1],2,fase=k+1)
    fr=m.add((0,580,F(478))); ce=m.add((0,584,F(510))); tr=m.add((0,580,F(545)))
    v0,f0=len(m.v),len(m.f)
    for lado in (1,):
        idx=list(range(0,7))
        cima=[R[3][i] for i in idx]+[tr,ce,fr]
        def perna(y,x0,x1,f0,f1,p=2.8):
            cx=(x0+x1)/2; h=(x1-x0)/2; r=[]
            for i in range(10):
                t=2*math.pi*(i-.9)/10+.0; s,c=math.sin(t),math.cos(t); q=2/p
                r.append((lado*(cx+h*math.copysign(abs(s)**q,s)),y,(f0+f1)/2+(f0-f1)/2*math.copysign(abs(c)**q,c)))
            return r
        a=m.ring(perna(618,7,117,F(451),F(568))); b=m.ring(perna(660,12,119,F(452),F(567))); d=m.ring(perna(655,18,112,F(459),F(560)))
        for k,(u,v) in enumerate(((cima,a),(a,b),(b,d))):
            m.bridge(u,v,2,fase=k) if lado>0 else m.bridge(v,u,2,fase=k)
    return m.espelhar(v0,f0,{**{i:R[3][(12-j)%12] for j,i in enumerate(R[3])},fr:fr,ce:ce,tr:tr})
def pilha(m,lado,L,mat,n=8,p=2.4,rot=.5):
    """anéis horizontais de perna: (y,x0,x1,f0,f1)"""
    rs=[]
    for y,x0,x1,f0,f1 in L:
        cx=(x0+x1)/2; h=(x1-x0)/2; r=[]
        for i in range(n):
            t=2*math.pi*(i+rot)/n; s,c=math.sin(t),math.cos(t); q=2/p
            k=1/ (math.sin(math.pi*(.5))) 
            r.append((lado*(cx+1.05*h*math.copysign(abs(s)**q,s)),y,(f0+f1)/2+1.05*(f0-f1)/2*math.copysign(abs(c)**q,c)))
        rs.append(m.ring(r))
    for k,(a,b) in enumerate(zip(rs,rs[1:])):
        m.bridge(a,b,mat,fase=k) if lado>0 else m.bridge(b,a,mat,fase=k)
    return rs
def pernas():
    m=M()
    for s in (1,):
        pilha(m,s,[(630,24,112,F(464),F(556)),(664,24,109,F(465),F(554)),(688,31,106,F(473),F(550)),(708,35,103,F(476),F(549)),(728,40,102,F(479),F(550)),(745,42,104,F(487),F(558)),(775,44,104,F(498),F(562))],1,rot=.5)
    return m.espelhar()
def meioes():
    m=M()
    for s in (1,):
        pilha(m,s,[(764,42,106,F(502),F(558)),(756,38,113,F(491),F(567)),(794,36,117,F(497),F(576)),(796,38,115,F(500),F(574)),(818,39,116,F(502),F(574)),(845,46,113,F(506),F(569)),(882,59,110,F(511),F(565)),(908,67,105,F(517),F(560)),(940,71,101,F(522),F(556))],3,rot=.5)
    return m.espelhar()
def chuteiras():
    m=M()
    for s in (1,):
        g=lambda x,y,f:(s*x,y,f)
        # contorno visto de cima: ponta para fora
        base=[(112,90),(130,74),(143,40),(131,0),(112,-34),(103,-57),(76,-57),(66,-34),(66,0),(70,42),(84,78)]
        def nivel(ys,esc,df=0,cx=95,cf=8):
            return [g(cx+(x-cx)*esc,y,cf+(f-cf)*esc+df) for (x,f),y in zip(base,ys)]
        n=len(base)
        r0=m.ring(nivel([976]*n,.95)); r1=m.ring(nivel([968]*n,1.0)); r2=m.ring(nivel([958,957,954,950,946,942,942,946,950,954,957],.96))
        # peito do pé subindo até o tornozelo
        r3=m.ring([g(*p) for p in ((103,946,64),(116,943,54),(122,934,28),(116,924,2),(110,922,-22),(101,920,-46),(76,920,-46),(66,922,-22),(66,924,4),(72,934,32),(86,943,58))])
        r4=m.ring([g(*p) for p in ((90,926,24),(101,924,21),(110,919,12),(114,914,-4),(113,911,-26),(102,908,-52),(73,908,-52),(62,911,-26),(61,914,-4),(65,919,12),(78,924,21))])
        for k,(a,b) in enumerate(((r0,r1),(r1,r2),(r2,r3),(r3,r4))):
            m.bridge(b,a,4,fase=k) if s>0 else m.bridge(a,b,4,fase=k)
        m.cap(r0,4,inv=s<0); m.cap(r4,4,inv=s>0)
        for x,f in ((124,58),(90,66),(130,24),(78,26),(107,-38),(78,-38)):
            a=m.ring([g(x+dx,974,f+df) for dx,df in ((6,6),(6,-6),(-6,-6),(-6,6))]); b=m.ring([g(x+dx*.6,985,f+df*.6) for dx,df in ((6,6),(6,-6),(-6,-6),(-6,6))])
            m.bridge(a,b,4) if s>0 else m.bridge(b,a,4)
            m.cap(b,4,inv=s>0)
    return m.espelhar()
# ---------------- CABEÇA
def cabeca():
    m=M()
    # colunas: 0 centro, 1, 2, 3 (lado), 4, 5, 6 (nuca); (x,f) por linha
    L=[ # y, [(x,f)...] de 0 a 6
     (42,[(0,27),(9,25),(17,16),(21,0),(17,-15),(9,-22),(0,-24)]),
     (52,[(0,48),(16,46),(30,30),(36,-1),(31,-28),(17,-38),(0,-40)]),
     (68,[(0,61),(18,58),(36,40),(43,2),(38,-33),(21,-45),(0,-47)]),
     (84,[(0,66),(20,63),(39,45),(46,4),(41,-34),(22,-48),(0,-50)]),
     (99,[(0,70),(19,68),(39,51),(47,6),(42,-33),(22,-47),(0,-49)]),
     (109,[(0,69),(9,63),(36,49),(47,6),(41,-31),(21,-44),(0,-46)]),
     (132,[(0,79),(12,62),(37,46),(45,4),(38,-28),(19,-39),(0,-41)]),
     (139,[(0,67),(12,62),(36,46),(44,4),(36,-26),(18,-36),(0,-38)]),
     (160,[(0,67),(13,64),(33,46),(39,6),(33,-22),(17,-34),(0,-36)]),
     (177,[(0,62),(12,60),(25,44),(31,12),(27,-14),(15,-28),(0,-32)])]
    rs=[]
    for y,c in L:
        # queixo sobe para trás
        ps=[]
        for i in list(range(7))+[7,8,9,10,11]:
            k=i if i<7 else 12-i; x,f=c[k]; sx=1 if i<7 else -1
            yy=y-(0 if y<150 else {160:(0,0,1,6,10,10,10),177:(0,0,3,14,22,24,24)}[y][k])
            ps.append((sx*x,yy,f))
        rs.append(m.ring(ps))
    m.cap(rs[0],1,(0,38,1),inv=False)
    for k,(a,b) in enumerate(zip(rs,rs[1:])):
        n=12
        for i in range(n):
            j=(i+1)%n; alt=(i<6)==(k%2==0)
            if k in (5,6): alt=i<6
            m.quad(a[i],a[j],b[j],b[i],1,alt)
    m.cap(rs[-1],1,(0,168,14),inv=True)
    # orelhas
    for s in (1,-1):
        o=[(44,99,8),(54,97,-4),(55,110,-9),(50,132,2),(44,134,8)]
        a=m.ring([(s*x,y,f) for x,y,f in o]); t=m.ring([(s*(x-6 if x>45 else x-2),y,f-12) for x,y,f in o])
        c=m.add((s*48,114,2))
        for i in range(5):
            j=(i+1)%5
            m.tri(c,a[j],a[i],1) if s>0 else m.tri(c,a[i],a[j],1)
            m.quad(a[i],a[j],t[j],t[i],1) if s>0 else m.quad(a[j],a[i],t[i],t[j],1)
    # pescoço
    P=[m.ring(anel(12,y,a,F(f),F(b),p=2.2,ty=t)) for y,a,f,b,t in ((150,34,478,548,0),(178,37,485,553,3),(200,42,484,561,14),(222,52,484,566,14))]
    for k,(a,b) in enumerate(zip(P,P[1:])): m.simetrica(a,b,1,fase=k)
    return m

# ---------------- CABELO E BARBA (peças separadas)
CAB=[(38,[(0,1)]*7),(42,[(0,27),(9,25),(17,16),(21,0),(17,-15),(9,-22),(0,-24)]),(52,[(0,48),(16,46),(30,30),(36,-1),(31,-28),(17,-38),(0,-40)]),
 (68,[(0,61),(18,58),(36,40),(43,2),(38,-33),(21,-45),(0,-47)]),(84,[(0,66),(20,63),(39,45),(46,4),(41,-34),(22,-48),(0,-50)]),
 (99,[(0,70),(19,68),(39,51),(47,6),(42,-33),(22,-47),(0,-49)]),(132,[(0,70),(12,62),(37,46),(45,4),(38,-28),(19,-39),(0,-41)]),(160,[(0,67),(13,64),(33,46),(39,6),(33,-22),(17,-34),(0,-36)]),(230,[(0,50),(13,50),(33,40),(40,0),(36,-40),(18,-50),(0,-52)])]
def sup(col,y):
    ys=[c[0] for c in CAB]; return tuple(np.interp(y,ys,[c[1][col][k] for c in CAB]) for k in (0,1))
def casca(linha,gross,linhas=5,cor=7,cols=None,semente=0,ruido=0,topo=38,sobe=None):
    """casca de cabelo: linha[col]=altura onde termina; gross(col,t)=volume"""
    m=M(); rng=np.random.default_rng(semente); rs=[]
    for r in range(linhas+1):
        t=r/linhas; ps=[]
        for i in range(12):
            k=i if i<7 else 12-i; sx=1 if i<7 else -1
            y=topo+4+(linha[k]-topo-4)*t; x,f=sup(k,y); g=gross(k,t)
            nx,nf=x/47,(f-5)/60; ny=-max(0,1-(y-38)/45); q=math.sqrt(nx*nx+nf*nf+ny*ny)+1e-6
            j=rng.uniform(-ruido,ruido,3)
            ps.append((sx*(x+g*nx/q)+j[0],y+g*ny/q+j[1],f+g*nf/q+j[2]))
        rs.append(m.ring(ps))
    g=gross(0,0); m.cap(rs[0],cor,(0,topo-g*.98,2))
    for k,(a,b) in enumerate(zip(rs,rs[1:])): m.bridge(a,b,cor,fase=k)
    # borda até a pele
    fim=m.ring([((1 if i<7 else -1)*(sup(i if i<7 else 12-i,linha[i if i<7 else 12-i])[0]-2),linha[i if i<7 else 12-i]-2,sup(i if i<7 else 12-i,linha[i if i<7 else 12-i])[1]*.96) for i in range(12)])
    m.bridge(rs[-1],fim,cor)
    return m
def bola(m,c,r,cor,n=7,an=4,ach=1,semente=1,ruido=.0):
    rng=np.random.default_rng(semente); rs=[]
    for a in range(1,an):
        p=math.pi*a/an
        rs.append(m.ring([(c[0]+r*math.sin(p)*math.sin(2*math.pi*(i+a*.5)/n)*(1+rng.uniform(-ruido,ruido)),c[1]-r*ach*math.cos(p),c[2]+r*math.sin(p)*math.cos(2*math.pi*(i+a*.5)/n)*(1+rng.uniform(-ruido,ruido))) for i in range(n)]))
    m.cap(rs[0],cor,(c[0],c[1]-r*ach,c[2])); [m.bridge(a,b,cor) for a,b in zip(rs,rs[1:])]; m.cap(rs[-1],cor,(c[0],c[1]+r*ach,c[2]),inv=True)
def cabelo(tipo):
    N=[66,66,78,104,118,132,136]
    if tipo=='careca': return None
    if tipo=='curto': return casca(N,lambda k,t:(9 if k<3 else 7)*(1-.45*t),ruido=1.2,semente=3)
    if tipo=='maquina': return casca(N,lambda k,t:3.2)
    if tipo=='topete':
        return casca([62,63,76,100,116,130,134],lambda k,t:{0:21,1:20,2:13,3:4,4:4,5:7,6:8}[k]*(1-.35*t),ruido=1.5,semente=5)
    if tipo=='cacheado': return casca([62,62,76,102,118,136,140],lambda k,t:19-5*t,linhas=6,ruido=4.2,semente=7)
    if tipo=='black': return casca([66,64,80,122,140,150,152],lambda k,t:44-(10 if k<2 else 0)*t,linhas=6,ruido=2.6,semente=9)
    if tipo=='moicano':
        m=casca(N,lambda k,t:2.6)
        rs=[]
        for y,f,h in ((62,58,8),(48,48,24),(36,24,33),(33,-4,34),(42,-32,30),(66,-50,22),(98,-54,12)):
            n=np.array([(y-80)/45,(f-4)/50]); n/=np.linalg.norm(n); q=(y+n[0]*h,f+n[1]*h)
            rs.append(m.ring([(-11,y,f),(-6,q[0],q[1]),(6,q[0],q[1]),(11,y,f)]))
        for k,(a,b) in enumerate(zip(rs,rs[1:])): m.bridge(a,b,7,skip=(3,),fase=k)
        return m
    if tipo=='coque':
        m=casca([60,60,74,98,116,132,138],lambda k,t:4.5); bola(m,(0,34,-30),17,7,ruido=.08); return m
    if tipo=='comprido':
        m=casca([62,63,82,112,150,196,204],lambda k,t:8+ (6*t if k>3 else 2),linhas=7,ruido=1.6,semente=11); return m
def faixa(cor=8):
    m=M(); r=[]
    for y,g in ((70,9),(80,9)): r.append(m.ring([((1 if i<7 else -1)*(sup(i if i<7 else 12-i,y)[0]+g*.8),y+(6 if 3<=i<=9 else 0),sup(i if i<7 else 12-i,y)[1]*(1+g/62)) for i in range(12)]))
    m.bridge(r[0],r[1],cor); return m
def barba(vol=6,cor=7):
    m=M(); cols=[3,2,1,0,-1,-2,-3]; rs=[]
    P={0:(148,186),1:(147,185),2:(140,180),3:(112,160)}
    X={0:[(0,66),(0,68),(0,60)],1:[(13,64),(13,65),(13,57)],2:[(36,45),(34,46),(27,42)],3:[(45,6),(42,8),(35,12)]}
    for j in range(4):
        r=[]
        for c in cols:
            k=abs(c); s=1 if c>=0 else -1; y0,y1=P[k]; t=(0,.0,.55,1)[j]; x=np.interp(t,(0,.5,1),[q[0] for q in X[k]]); f=np.interp(t,(0,.5,1),[q[1] for q in X[k]])
            g=0 if j==0 else vol*(1 if j<3 else .8); L=math.hypot(x,f)
            r.append(m.add((s*x*(1+g/L),y0+(y1-y0)*t+(vol*.8 if j==3 else 0),f*(1+g/L))))
        rs.append(r)
    fim=[m.add((m.v[i][0]*.6,m.v[i][1]-6,m.v[i][2]*.6)) for i in rs[-1]]; rs.append(fim)
    for a,b in zip(rs,rs[1:]):
        for i in range(6): m.quad(a[i],a[i+1],b[i+1],b[i],cor,i<3)
    return m
def luvas():
    """luva: a própria mão, mais grossa, com punho"""
    m=pele_bracos(); return m
def deforma(m,larg=1.,barriga=0.,ombro=1.,cab=1.):
    out=[]
    for x,y,f in m.v:
        t=np.clip((y-175)/40,0,1); a=1+(larg-1)*t
        o=1+(ombro-1)*np.exp(-((y-270)/70)**2) if y>190 else 1
        b=barriga*np.exp(-((y-440)/65)**2) if abs(x)<125 else 0
        X=x*a*o; Fv=f*(1+(larg-1)*t*.9)
        if b: Fv+= b*max(0,f)/70; X*=1+b/260
        if y<=200 and cab!=1: k=1-t; X*=1+(cab-1)*k; Fv*=1+(cab-1)*k
        out.append((X,y,Fv))
    m.v=out; return m
def tudo(cab='careca',bar=0,fx=False,**k):
    d=dict(cabeca=cabeca(),bracos=pele_bracos(),pernas=pernas(),camisa=camisa(),calcao=calcao(),meioes=meioes(),chuteiras=chuteiras())
    c=cabelo(cab)
    if c: d['cabelo']=c
    if bar: d['barba']=barba(bar)
    if fx: d['faixa']=faixa()
    for m in d.values(): deforma(m,**k)
    return d

# ---------------- POSE (o mesmo esqueleto que o jogo usa, resumido)
def _r(e,a):
    a=math.radians(a); c,s=math.cos(a),math.sin(a)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[e])
def _s(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def posa(d,om=(( -30,0),(-30,0)),co=(20,20),qu=((0,0),(0,0)),jo=(0,0),tn=(0,0),tronco=0,giro=0,incl=0,cabeca_=(0,0)):
    """om: (abre,balanço) por braço; co: cotovelo; qu: (frente,abre) quadril; jo: joelho; tn: tornozelo. índice 0 = esquerdo"""
    J=lambda x,y,f: np.array([x,-y,f],float)
    for nome,m in d.items():
        V=np.array(m.v); V[:,1]*=-1; out=V.copy()
        for l,s in ((0,1),(1,-1)):
            lado=(V[:,0]*s>0)
            if nome in('bracos','camisa'):
                o=J(s*112,240,-32); e=J(s*188,384,-37)
                ax=(e-o)/np.linalg.norm(e-o); t=(V-o)@ax
                if nome=='camisa':
                    w=_s(-28,42,t)*lado*(V[:,1]>-380); w=np.where(np.isin(np.arange(len(V)),list({i for f_,c in zip(m.f,m.c) if c in(5,6) for i in f_})),w,w*.55)
                else: w=1.*lado
                R=_r('x',-om[l][1])@_r('z',s*om[l][0]); 
                Q=out.copy()
                if nome=='bracos':
                    L=np.linalg.norm(e-o); we=_s(L-22,L+22,t)*lado
                    eixo=np.cross(ax,[0,0,1.]); eixo/=np.linalg.norm(eixo); a=math.radians(-co[l])*-1; K=np.array([[0,-eixo[2],eixo[1]],[eixo[2],0,-eixo[0]],[-eixo[1],eixo[0],0]]); Re=np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
                    D=(Q-e)@Re.T+e; Q=Q+(D-Q)*we[:,None]
                D=(Q-o)@R.T+o; out=out+(np.where(w[:,None]>0,Q+(D-Q)*w[:,None],out)-out)
            if nome in('calcao','pernas','meioes','chuteiras'):
                h=J(s*52,556,2); k=J(s*74,716,2); a=J(s*87,925,-25); Q=out.copy()
                if nome=='chuteiras': D=(Q-a)@_r('x',tn[l]).T+a; Q=np.where(lado[:,None],D,Q)
                wk=_s(696,738,-V[:,1])*lado if nome!='calcao' else 0*V[:,0]
                D=(Q-k)@_r('x',jo[l]).T+k; Q=Q+(D-Q)*wk[:,None]
                wh=(_s(520,625,-V[:,1]) if nome=='calcao' else 1.)*lado
                D=(Q-h)@(_r('z',s*qu[l][1])@_r('x',-qu[l][0])).T+h; out=out+(Q+(D-Q)*wh[:,None]-out)*(wh>0)[:,None]
        if nome in('cabeca','cabelo','barba','faixa'):
            n=J(0,190,-10); w=_s(-215,-175,V[:,1]); D=(out-n)@(_r('y',cabeca_[1])@_r('x',cabeca_[0])).T+n; out=out+(D-out)*w[:,None]
        if nome not in('pernas','meioes','chuteiras'):
            c=J(0,540,0); w=_s(-560,-470,V[:,1]) if nome in('calcao','camisa') else np.ones(len(V))
            D=(out-c)@(_r('y',giro)@_r('x',tronco)).T+c; out=out+(D-out)*w[:,None]
        out=out@_r('z',incl).T if incl else out
        out[:,1]*=-1; m.v=[tuple(p) for p in out]
    # pés no chão
    b=max(p[1] for m in d.values() for p in m.v)
    for m in d.values(): m.v=[(x,y+985-b,f) for x,y,f in m.v]
    return d
