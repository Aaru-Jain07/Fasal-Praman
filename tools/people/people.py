# Farmers from MakeHuman's CC0 body data: Indian proportions, hand-made clothes, compact skinned meshes for the browser.
import numpy as np, json, gzip, base64, sys
D='/tmp/mpfb/src/mpfb/data/'
V=[];F=[];G=[];g=None
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f '): F.append([int(x.split('/')[0])-1 for x in l.split()[1:]]); G.append(g)
V0=np.array(V); G=np.array(G)
R=json.load(open(D+'rigs/standard/rig.game_engine.json')); R=R.get('bones',R); BN=list(R); Wj=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
order=[]; 
def add(b):
    if b in order: return
    p=R[b]['parent']; 
    if p: add(p)
    order.append(b)
for b in BN: add(b)
Wm=np.zeros((len(V0),len(order)))
for b,l in Wj.items():
    if b in order:
        for i,w in l:
            if i<len(V0): Wm[i,order.index(b)]=w
grp=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json'))
def ids(n): return np.concatenate([np.arange(a,b+1) for a,b in grp[n]])
def tgt(n,k,V):
    if abs(k)<1e-4: return
    for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
        if l[0]=='#': continue
        a=l.split()
        if len(a)==4: V[int(a[0])]+=k*np.array([float(x) for x in a[1:]])
def body(sex,old,muscle,weight,tall):
    V=V0.copy()
    for race,k in (('asian',.34),('caucasian',.33),('african',.33)):
        for age,a in (('young',1-old),('old',old)): tgt(f'macrodetails/{race}-{sex}-{age}',k*a,V)
    ms={'averagemuscle':1-abs(muscle),('maxmuscle' if muscle>0 else 'minmuscle'):abs(muscle)}; ws={'averageweight':1-abs(weight),('maxweight' if weight>0 else 'minweight'):abs(weight)}
    for age,a in (('young',1-old),('old',old)):
        for m,x in ms.items():
            for w,y in ws.items(): tgt(f'macrodetails/universal-{sex}-{age}-{m}-{w}',a*x*y,V)
    V*=.1; J={}
    for b in order:
        h=R[b]['head']; J[b]=(V[ids(h['cube_name'])] if 'cube_name' in h else V[h['vertex_indices']]).mean(0)
    foot=V[ids('body')][:,1].min(); s=tall/(V[ids('body')][:,1].max()-foot); off=np.array([0,foot,0]); V=(V-off)*s
    J={k:(v-off)*s for k,v in J.items()}; J['Root']=np.zeros(3); return V,J,s
rs=np.random.RandomState(5)
def noise3(p,f,seed=0): # smooth pseudo noise from a few sines
    r=np.random.RandomState(seed); o=0
    for i in range(6): d=r.normal(size=3); d/=np.linalg.norm(d); o=o+np.sin((p@d)*f*(1+.35*i)+r.uniform(0,6.28))/(1+.35*i)
    return o/3.4
class Mesh:
    def __init__(s): s.P=[];s.C=[];s.W=[];s.T=[];s.n=0
    def add(s,P,C,W,T):
        s.P.append(P); s.C.append(np.broadcast_to(C,P.shape).copy()); s.W.append(W); s.T.append(np.asarray(T)+s.n); s.n+=len(P)
def tri(q): return np.array([[a,b,c] for f in q for (a,b,c) in ([(f[0],f[1],f[2]),(f[0],f[2],f[3])] if len(f)==4 else [f])])
def pick(mask,groups):
    fs=[f for f,g in zip(F,G) if g in groups and all(mask[i] for i in f)]; u=np.unique(np.array([i for f in fs for i in f])); m=-np.ones(len(V0),int); m[u]=np.arange(len(u)); return u,tri([[m[i] for i in f] for f in fs])
def normals(P,T):
    n=np.zeros_like(P); a=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); 
    for k in range(3): np.add.at(n,T[:,k],a)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def subdiv(P,W,T):
    e={};P=list(P);W=list(W);o=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e: e[k]=len(P); P.append((P[a]+P[b])/2); W.append((W[a]+W[b])/2)
        return e[k]
    for a,b,c in T: x,y,z=mid(a,b),mid(b,c),mid(c,a); o+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
    return np.array(P),np.array(W),np.array(o)
def smooth(P,T,k=6,l=.5):
    n=len(P); s=np.zeros_like(P); 
    for _ in range(k):
        s[:]=0; c=np.zeros(n)
        for a,b in ((0,1),(1,2),(2,0)): np.add.at(s,T[:,a],P[T[:,b]]); np.add.at(s,T[:,b],P[T[:,a]]); np.add.at(c,T[:,a],1); np.add.at(c,T[:,b],1)
        P=P*(1-l)+l*s/np.maximum(c,1)[:,None]
    return P
def one(b,n): w=np.zeros((n,len(order))); w[:,order.index(b)]=1; return w
def tube(path,rad,seg=10): # path (n,3) closed or open
    n=len(path); P=[]; up=np.array([0,1,0.])
    for i in range(n):
        t=path[min(i+1,n-1)]-path[max(i-1,0)]; t/=np.linalg.norm(t)+1e-9; a=np.cross(t,up); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,t); r=rad[i] if hasattr(rad,'__len__') else rad
        for k in range(seg): q=k/seg*6.2832; P.append(path[i]+r*(np.cos(q)*a+np.sin(q)*b))
    T=[]
    for i in range(n-1):
        for k in range(seg): a=i*seg+k;b=i*seg+(k+1)%seg; T+=[(a,b,a+seg),(b,b+seg,a+seg)]
    return np.array(P),np.array(T)
def person(name,sex,old,muscle,weight,tall,skin,o):
    V,J,s=body(sex,old,muscle,weight,tall); M=Mesh(); B=ids('body'); knee=J['calf_l'][1]; hip=J['thigh_l'][1]; ank=J['foot_l'][1]; sh=J['upperarm_l']; el=J['lowerarm_l']; wr=J['hand_l']; hd=J['head']; ax=np.abs(V[:,0]); y=V[:,1]
    arm=lambda P:((np.abs(P[:,0])-abs(sh[0]))*(abs(wr[0])-abs(sh[0]))+(P[:,1]-sh[1])*(wr[1]-sh[1]))/((abs(wr[0])-abs(sh[0]))**2+(wr[1]-sh[1])**2)
    A=arm(V); isarm=(Wm[:,[order.index(b) for b in order if b.startswith(('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]].sum(1)>.5)
    # skin that shows
    keep=np.zeros(len(V),bool); sl=o['sleeve']; hem=o['hem']
    keep[(isarm)&(A>sl-.10)]=1; keep[(~isarm)&(y>J['neck_01'][1]-.10)]=1; keep[(~isarm)&(y<hem+.10)]=1
    u,T=pick(keep,['body']); P=V[u].copy(); sk=np.array(skin); C=sk*(1+.10*noise3(P,34,1)[:,None])*(1+.05*noise3(P,120,2)[:,None])
    face=(P[:,1]>hd[1]-.02)&(P[:,2]>hd[2]+.03); mouth=V[ids('joint-mouth')].mean(0); lip=np.exp(-(((P[:,0]-mouth[0])/.026)**2+((P[:,1]-mouth[1])/.008)**2))*(P[:,2]>mouth[2]-.02); C=C*(1-lip[:,None]*[.1,.42,.4])
    C*=(1-.22*np.clip((P[:,1]<ank+.02),0,1))[:,None]; pal=np.zeros(len(P))
    if o.get('mous'):
        d=(np.abs(P[:,0])<.036)&(P[:,1]>mouth[1]+.004)&(P[:,1]<mouth[1]+.019+.0*P[:,0])&(P[:,2]>mouth[2]+.0); C[d]=[.012,.01,.009]; P[d,2]+=.006
    for e in ('joint-l-eye','joint-r-eye'):
        c=V[ids(e)].mean(0); d=np.linalg.norm((P-c)*[1,1.6,.8],axis=1); C*=(1-.55*np.exp(-(d/.017)**2))[:,None]; br=np.exp(-(((P[:,0]-c[0])/.022)**2+((P[:,1]-c[1]-.021)/.0055)**2))*(P[:,2]>c[2]-.01); C*=(1-.8*br)[:,None]
    M.add(P,C,Wm[u],T)
    for e in ('helper-l-eye','helper-r-eye'):
        k=np.zeros(len(V),bool); k[ids(e)]=1; u,T=pick(k,[e]); P=V[u]; c=P.mean(0); fr=(P[:,2]-c[2])/(P[:,2].max()-c[2]); M.add(P,np.where((fr>.86)[:,None],[.015,.009,.006],[.62,.56,.5]),Wm[u]+one('head',len(u))*(Wm[u].sum(1,keepdims=True)<.1),T)
    # hair cap
    k=np.zeros(len(V),bool); k[ids('helper-hair')]=1; k&=(y>hd[1]+.02) if sex=='male' else ((y>hd[1]+.115)|((V[:,2]<hd[2]+.015)&(y>hd[1]-.06))); u,T=pick(k,['helper-hair']); P=V[u]; c=np.array([0,hd[1]+.09,hd[2]+.02]); P=c+(P-c)*(.965 if sex=='male' else 1.0); g=o.get('grey',0); M.add(P,np.array([.014,.011,.010])*(1+g*8*np.clip(noise3(P,90,4),0,1)[:,None]),one('head',len(u)),T)
    # upper cloth
    k=(isarm&(A<sl))|((~isarm)&(y<J['neck_01'][1]+.012)&(y>(hip-.02 if sex=='male' else hip+.13))); tk=np.zeros(len(V),bool); tk[ids('helper-tights')]=1; u,T=pick(k&tk,['helper-tights']); P,W,T=subdiv(V[u],Wm[u],T); P=smooth(P,T,5); N=normals(P,T); a=arm(P); low=np.clip((sh[1]-P[:,1])/.5,0,1); 
    P=P+N*(.010+.017*low+.012*np.clip(a*(np.abs(P[:,0])>abs(sh[0])),0,1))[:,None]; f=noise3(P*[1,.35,1],46,7)*(.3+low); P=P+N*(.0065*f)[:,None]; C=np.array(o['top'])*(1+.10*f+.07*noise3(P,17,8))[:,None]
    if o.get('stripe'): C*=(1-.28*(np.sin(P[:,0]*150)>.72))[:,None]
    M.add(P,C,W,T)
    # lower cloth
    if o['low']=='dhoti':
        k=(~isarm)&(y<hip+.10)&(y>hem); u,T=pick(k&tk,['helper-tights']); P,W,T=subdiv(V[u],Wm[u],T); P=smooth(P,T,6); N=normals(P,T); d=np.clip((hip+.10-P[:,1])/(hip+.1-hem),0,1); ang=np.arctan2(P[:,2]-J['calf_l'][2],np.abs(P[:,0])-abs(J['calf_l'][0])); fo=np.sin(ang*7+P[:,1]*9)*.5+np.sin(ang*13+P[:,1]*21+2)*.3+noise3(P*[1,.4,1],40,3)*.5
        P=P+N*(.014+.050*d**1.2+fo*.0125*(.25+d))[:,None]; C=np.array(o['lowc'])*(1+.16*fo*(.3+d)+.05*noise3(P,20,9))[:,None]*(1-.18*np.clip((d-.8)/.2,0,1))[:,None]; bd=np.abs(d-.965)<.02; C[bd]=C[bd]*np.array(o.get('bord',[1,1,1])); M.add(P,C,W,T)
        L=[];ww=[]; n=11; m=21; yt=hip+.09; yb=hem+.05
        for i in range(n):
            t=i/(n-1)
            for k_ in range(m): v=k_/(m-1)-.5; f_=np.sin(v*42); L.append([v*(.13+.13*t),lerp(yt,yb,t)-.05*abs(v)*t,J['pelvis'][2]+.135+.030*t-.32*v*v*(1+t)+f_*.0085*(.5+t)]); w=np.zeros(len(order)); q_=.62*t; w[order.index('pelvis')]=1-q_; w[order.index('thigh_l')]=q_*(.5+v); w[order.index('thigh_r')]=q_*(.5-v); ww.append(w)
        P=np.array(L);T=[]
        for i in range(n-1):
            for k_ in range(m-1): a=i*m+k_; T+=[(a,a+m,a+1),(a+1,a+m,a+m+1)]
        T=np.array(T); vv=np.tile(np.linspace(-.5,.5,m),n); M.add(P,np.array(o['lowc'])*(1+.16*np.sin(vv*42))[:,None],np.array(ww),T)
        wst=[[np.cos(q)*(.150+weight*.03)*s,hip+.085+.006*np.sin(3*q),np.sin(q)*.118*s+J['pelvis'][2]+.012] for q in np.linspace(0,6.2832,33)]; P,T=tube(np.array(wst),.019,8); M.add(P,np.array(o['lowc'])*.9,one('pelvis',len(P)),T)
    else: # sari: the skirt with pleats, then the pallu
        k=np.zeros(len(V),bool); k[ids('helper-skirt')]=1; u,T=pick(k,['helper-skirt']); P,W,T=subdiv(V[u],Wm[u],T); P,W,T=subdiv(P,W,T); P=smooth(P,T,3); c=np.array([0,0,J['pelvis'][2]]); ang=np.arctan2(P[:,0],P[:,2]-c[2]); top=P[:,1].max(); bot=P[:,1].min(); hb=o['hem']; P[:,1]=top-(top-P[:,1])*(top-hb)/(top-bot); d=(top-P[:,1])/(top-hb); fr=np.exp(-(ang/.75)**2)
        fo=np.sin(ang*(16+10*fr))*(.35+.65*fr)+.5*np.sin(ang*9+d*4)+noise3(P*[1,.3,1],26,4)*.6; r=np.stack([np.sin(ang),0*ang,np.cos(ang)],1); P=P*[1-.10*0,1,1]+r*(.004+fo*.0105*(.15+d)-.035*d)[:,None]
        C=np.array(o['lowc'])*(1+.17*fo*(.3+d)+.05*noise3(P,24,9))[:,None]; b=(d>.945)|((d>.90)&(d<.915)); C[b]=np.array(o['bord'])*(1+.15*fo[b])[:,None]; zi=(d>.918)&(d<.94)&(np.sin(ang*60)>.2); C[zi]=[.55,.36,.08]
        th=W.copy(); M.add(P,C,W,T)
        # pallu: hood over the hair, falling to the shoulders and the back
        rows=[];wt=[]; top=y[B].max(); cz=hd[2]+.022; lv=[(top+.012,.02,.02),(top+.004,.052,.06),(top-.025,.080,.092),(top-.07,.094,.108),(top-.12,.098,.112),(top-.17,.097,.110),(top-.215,.110,.105),(sh[1]+.035,.170,.108),(sh[1]-.03,.215,.118),(sh[1]-.12,.215,.135),(sh[1]-.24,.190,.140),(sh[1]-.38,.175,.150),(sh[1]-.50,.180,.170)]
        n=41
        for i,(Y,rx,rz) in enumerate(lv):
            lim=2.02 if i<6 else 2.0-.13*(i-6); kH=np.clip((Y-J['neck_01'][1])/.09,0,1)
            for q in np.linspace(-lim,lim,n): fo=np.sin(q*9+i*.7)*.5+np.sin(q*17+i)*.35; e=1+(.055*fo*np.clip((i-4)/5,.12,1)); rows.append([-np.sin(q)*rx*e*1.06,Y-(.012*abs(q)**2 if i<4 else 0)+(.018*np.cos(q*2) if 5<i<9 else 0),cz-np.cos(q)*rz*e*1.05+(.0 if i<6 else -.012)]); w=np.zeros(len(order)); w[order.index('head')]=kH; w[order.index('spine_03')]=(1-kH)*(1 if i<10 else .6); w[order.index('spine_02')]=(1-kH)*(0 if i<10 else .4); wt.append(w)
        P=np.array(rows);T=[]; 
        for i in range(len(lv)-1):
            for k in range(n-1): a=i*n+k; T+=[(a,a+1,a+n),(a+1,a+n+1,a+n)]
        T=np.array(T); W=np.array(wt); P,W,T=subdiv(P,W,T); P=smooth(P,T,1,.4); e=np.zeros(len(P),bool); 
        qq=np.abs(np.arctan2(P[:,0],-(P[:,2]-cz))); C=np.array(o['lowc'])*(1+.10*noise3(P,40,5))[:,None]; ed=qq>1.82; C[ed]=np.array(o['bord']); M.add(P,C,W,T); P2=P-normals(P,T)*.004; M.add(P2,C*.8,W,T[:,::-1])
        # diagonal front drape
        L=[];ww=[]; n=17
        for i in range(n):
            t=i/(n-1); X=lerp(-.15,.115,t)*(1); Y=lerp(hip+.12,sh[1]+.045,t**.85); zf=J['spine_02'][2]+lerp(.150,.112,t)+.066*np.sin(t*3.14)
            for k in range(9): v=(k/8-.5); L.append([X+v*.13*(1-.25*t),Y+v*-.12*(1-.2*t),zf-.35*v*v*.4-abs(X+v*.13)**2*1.6+.004*np.sin(k*2.6+i*.3)]); w=np.zeros(len(order)); w[order.index('spine_01')]=max(0,1-2.2*t); w[order.index('spine_03')]=np.clip(2.2*t-1.0,0,1); w[order.index('spine_02')]=1-w.sum(); ww.append(w)
        P=np.array(L); T=[]
        for i in range(n-1):
            for k in range(8): a=i*9+k; T+=[(a,a+1,a+9),(a+1,a+10,a+9)]
        T=np.array(T); C=np.array(o['lowc'])*(1+.13*np.sin(np.tile(np.arange(9),n)*2.6))[:,None]; C[np.tile(np.arange(9),n)>=8]=o['bord']; M.add(P,C,np.array(ww),T); M.add(P-[0,0,.003],C*.8,np.array(ww),T[:,::-1])
    c=np.array([0,hd[1]+.125,hd[2]+.022])
    if o.get('head')=='pheta':
        q=np.linspace(0,6.2832,49); 
        for i in range(8):
            ti=[.05,-.09,.12,-.10,.08,-.13,.10,.0][i]; tz=[.03,.07,-.03,.08,.02,-.04,.06,.0][i]; rr=[.094,.099,.100,.097,.092,.083,.070,.052][i]; yy=-.022+.0128*i; pa=np.stack([np.cos(q)*rr*.93,yy+ti*.32*np.cos(q)+tz*.35*np.sin(q),np.sin(q)*rr*1.13],1); P,T=tube(pa+c,.0225+.003*np.sin(q*2+i)+.0012*np.sin(q*9+i),12); C=np.array(o['pheta'])*(1+.13*np.sin(np.repeat(q,12)*4+i*2+np.tile(np.arange(12),49)*2.1))[:,None]; M.add(P,C*(1-.05*(i%2)),one('head',len(P)),T)
        L=[(np.sin(a)*np.cos(b)*.092,np.cos(a)*.070+.022,np.sin(a)*np.sin(b)*.108) for a in np.linspace(0,1.45,8) for b in np.linspace(0,6.2832,25)]; T=[]
        for i in range(7):
            for k in range(24): a=i*25+k; T+=[(a,a+1,a+25),(a+1,a+26,a+25)]
        P=np.array(L)+c; M.add(P,np.array(o['pheta'])*(1+.12*noise3(P,60,3))[:,None],one('head',len(P)),T)
    if o.get('head')=='topi':
        n=33; q=np.linspace(0,6.2832,n); L=[]; 
        for Y,kx,kz in ((-.035,1.0,1.0),(.02,.99,1.0),(.060,.86,1.02),(.088,.42,1.03),(.092,.05,1.0)): L+= [[np.cos(a)*.0885*kx,Y+.012*np.sin(a)-.012*(Y>.05)*(abs(np.sin(a))),np.sin(a)*.112*kz] for a in q]
        T=[]
        for i in range(4):
            for k in range(n-1): a=i*n+k; T+=[(a,a+n,a+1),(a+1,a+n,a+n+1)]
        P=np.array(L)+c; M.add(P,np.array([.80,.78,.72])*(1+.05*noise3(P,70,3))[:,None],one('head',len(P)),T); M.add(P*1.0,np.array([.7,.68,.62]),one('head',len(P)),np.array(T)[:,::-1])
    P=np.concatenate(M.P);C=np.clip(np.concatenate(M.C),0,1);W=np.concatenate(M.W);T=np.concatenate(M.T); N=np.zeros_like(P); 
    for a,(t,p0) in enumerate(zip(M.T,np.cumsum([0]+[len(x) for x in M.P[:-1]]))): n=normals(P,t); N+=n*(np.abs(n).sum(1,keepdims=True)>0)
    ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=np.maximum(w.sum(1,keepdims=True),1e-6); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
    b=lambda a,t:base64.b64encode(np.asarray(a,t).tobytes()).decode(); print(name,len(P),'verts',len(T),'tris',P.max(0).round(2))
    return {'n':len(P),'p':b(np.round(P*8000),'<i2'),'q':b(np.round(N*127),'i1'),'c':b(np.round(np.sqrt(C)*255),'u1'),'i':b(ix,'u1'),'w':b(np.clip(w8,0,255),'u1'),'t':b(T,'<u2'),'bones':[[b_,order.index(R[b_]['parent']) if R[b_]['parent'] else -1,*[round(float(x),4) for x in J[b_]]] for b_ in order]}
lerp=lambda a,b,t:a+(b-a)*t
if __name__=='__main__':
    O={'kisan':person('kisan','male',.42,.25,-.45,1.66,(.270,.138,.076),dict(sleeve=.36,hem=.36,top=(.60,.57,.50),low='dhoti',lowc=(.66,.62,.53),bord=(.35,.25,.2),head='pheta',pheta=(.62,.085,.022),mous=1)),
       'aaba':person('aaba','male',.72,-.1,-.3,1.63,(.255,.132,.076),dict(sleeve=.62,hem=.22,top=(.30,.42,.52),stripe=1,low='dhoti',lowc=(.68,.65,.57),head='topi',mous=1,grey=1)),
       'bai':person('bai','female',.32,0,-.1,1.55,(.300,.160,.092),dict(sleeve=.36,hem=.06,top=(.42,.03,.05),low='sari',lowc=(.030,.205,.100),bord=(.50,.035,.03)))}
    json.dump(O,open('people.json','w'),separators=(',',':')); import os; print(os.path.getsize('people.json')//1024,'KB')
