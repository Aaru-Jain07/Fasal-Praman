# A Khillari bullock, an egret/duck body and a hen, modelled as smooth distance fields and turned into meshes.
import numpy as np, json, base64
from skimage.measure import marching_cubes
def cap(P,a,b,ra,rb):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r): r=np.array(r); k=np.linalg.norm((P-np.array(c))/r,axis=-1); return (k-1)*r.min()
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def mesh(fn,lo,hi,h):
    g=[np.arange(l,u,h) for l,u in zip(lo,hi)]; P=np.stack(np.meshgrid(*g,indexing='ij'),-1); D=fn(P); v,f,n,_=marching_cubes(D,0,spacing=(h,)*3); return v+np.array(lo),f[:,::-1],n
# +z ahead, y up. shoulder height about 1.4
BONES=[['root',-1,0,0,0],['body',0,0,1.0,0],['neck',1,0,1.20,.55],['head',2,0,1.42,1.02],['tail1',1,0,1.22,-.80],['tail2',4,0,.86,-.88]]
L=[('fl',.15,.50),('fr',-.15,.50),('bl',.16,-.58),('br',-.16,-.58)]
for n,x,z in L: k=len(BONES); f=n[0]=='f'; BONES+= [[n+'1',1,x,.86 if f else .98,z],[n+'2',k,x,.44 if f else .56,z+(.0 if f else -.14)],[n+'3',k+1,x,.13,z+(.0 if f else -.06)]]
def bull(P):
    d=su(ell(P,(0,1.00,-.05),(.27,.31,.72)),ell(P,(0,1.03,.40),(.245,.33,.36)),.18); d=su(d,ell(P,(0,1.05,-.60),(.25,.27,.30)),.16); d=su(d,ell(P,(0,1.40,.40),(.095,.165,.17)),.14)
    d=su(d,cap(P,(0,1.12,.55),(0,1.38,.96),.19,.115),.16); d=su(d,ell(P,(0,.80,.60),(.045,.24,.20)),.14)
    d=su(d,cap(P,(0,1.42,1.0),(0,1.12,1.34),.118,.068),.07); d=su(d,ell(P,(0,1.10,1.36),(.075,.062,.062)),.05)
    for s in (1,-1): d=su(d,cap(P,(s*.10,1.43,.98),(s*.29,1.37,.94),.040,.016),.03); d=su(d,ell(P,(s*.085,1.34,1.12),(.03,.035,.035)),.03)
    for n,x,z in L:
        f=n[0]=='f'; k=(x,.86,z) if f else (x,.98,z); kn=(x,.44,z) if f else (x,.56,z-.14); an=(x,.13,z) if f else (x,.13,z-.06)
        d=su(d,cap(P,k,kn,.115 if f else .15,.058 if f else .066),.09); d=su(d,cap(P,kn,an,.052,.040),.03); d=su(d,cap(P,(an[0],.13,an[2]),(an[0],.045,an[2]+.03),.044,.060),.02)
    d=su(d,cap(P,(0,1.24,-.84),(0,.62,-.92),.030,.014),.05); d=su(d,ell(P,(0,.50,-.92),(.032,.12,.032)),.03); return d
def horns():
    V=[];F=[]
    for s in (1,-1):
        t=np.linspace(0,1,15); p=np.stack([s*(.055+.17*np.sin(t*1.9)),1.50+.50*t**1.25,.99-.17*np.sin(t*2.4)],1); r=.030*(1-t)**.8+.004; o=len(V)
        for i in range(15):
            d=p[min(i+1,14)]-p[max(i-1,0)]; d/=np.linalg.norm(d); a=np.cross(d,[0,0,1]); a/=np.linalg.norm(a); b=np.cross(a,d)
            for k in range(8): q=k/8*6.2832; V.append(p[i]+r[i]*(np.cos(q)*a+np.sin(q)*b))
        for i in range(14):
            for k in range(8): a=o+i*8+k;b=o+i*8+(k+1)%8; F+=[(a,b,a+8),(b,b+8,a+8)]
    return np.array(V),np.array(F)
def nrm(P,T):
    n=np.zeros_like(P); a=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,k],a) for k in range(3)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def segd(P,a,b): a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d+1e-9),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1)
def weights(P,ends,k=.045):
    D=np.stack([segd(P,a,b)-r for a,b,r in ends],1); w=np.exp(-np.maximum(D-D.min(1,keepdims=True),0)/k); return w/w.sum(1,keepdims=True)
def pack(P,N,C,W,T,B):
    ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1); b=lambda a,t:base64.b64encode(np.asarray(a,t).tobytes()).decode(); print(len(P),'v',len(T),'t')
    return {'n':len(P),'p':b(np.round(P*8000),'<i2'),'q':b(np.round(N*127),'i1'),'c':b(np.round(np.sqrt(np.clip(C,0,1))*255),'u1'),'i':b(ix,'u1'),'w':b(np.clip(w8,0,255),'u1'),'t':b(T,'<u2'),'bones':B}
v,f,_=mesh(bull,(-.4,-.03,-1.05),(.4,1.75,1.5),.021); n=nrm(v,f)
if ((v-[0,1,0])*n).sum(1).mean()<0: f=f[:,::-1]; n=-n
J={b[0]:np.array(b[2:]) for b in BONES}; E=[None]*len(BONES); ix={b[0]:i for i,b in enumerate(BONES)}
def e(n,a,b,r): E[ix[n]]=(a,b,r)
e('root',(0,-9,0),(0,-9,.1),0); e('body',(0,1.05,-.65),(0,1.08,.42),.27); e('neck',J['neck']+[0,.02,.08],(0,1.38,.94),.15); e('head',(0,1.42,1.0),(0,1.12,1.36),.10); e('tail1',(0,1.22,-.86),(0,.88,-.89),.03); e('tail2',(0,.84,-.9),(0,.42,-.92),.03)
for nn,x,z in L: a,b,c=J[nn+'1'],J[nn+'2'],J[nn+'3']; e(nn+'1',a+[0,-.05,0],b+[0,.04,0],.075); e(nn+'2',b,c+[0,.03,0],.045); e(nn+'3',c,c+[0,-.1,.03],.05)
W=weights(v,E); y=v[:,1]; z=v[:,2]; s=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
C=np.ones((len(v),3))*[.62,.585,.53]; gr=np.exp(-(((v-[0,1.42,.40])/[.2,.17,.24])**2).sum(1))+.75*np.exp(-(((v-[0,1.25,.75])/[.3,.2,.25])**2).sum(1))+.35*np.exp(-(((v-[0,.75,.5])/[.3,.2,.25])**2).sum(1)); C*=(1-.62*np.clip(gr,0,1))[:,None]; C=C*(1-s(.10,.05,y)[:,None]*.86); C=C*(1-(s(1.27,1.36,z)*(y<1.2))[:,None]*.85); C[(y<.66)&(z<-.86)]=[.03,.026,.022]
C*=(1-.30*s(.50,.2,y))[:,None]; 
for sg in (1,-1): C[np.linalg.norm(v-[sg*.105,1.345,1.125],axis=1)<.034]=[.012,.01,.01]
rng=np.sin(v@np.array([41,23,37.]))*np.sin(v@np.array([-29,31,17.])); C*=(1+.05*rng)[:,None]
hv,hf=horns(); hn=nrm(hv,hf); hw=np.zeros((len(hv),len(BONES))); hw[:,ix['head']]=1; hc=np.array([[.16,.13,.11]])*np.ones((len(hv),1)); tip=(hv[:,1]>1.88); hc[tip]=[.55,.05,.03]; band=(hv[:,1]>1.62)&(hv[:,1]<1.70); hc[band]=[.02,.16,.42]
P=np.concatenate([v,hv]); O={'bail':pack(P,np.concatenate([n,hn]),np.concatenate([C,hc]),np.concatenate([W,hw]),np.concatenate([f,hf+len(v)]),BONES)}
# birds: egret (white, long neck) and duck. bones: body, neck, head
def bird(kind):
    if kind=='bagla':
        fn=lambda P: su(su(su(ell(P,(0,.40,-.02),(.062,.068,.15)),cap(P,(0,.44,.10),(0,.60,.13),.030,.017),.05),cap(P,(0,.60,.13),(0,.70,.17),.017,.022),.02),cap(P,(0,.70,.18),(0,.69,.28),.013,.003),.008)
        lo,hi,h=(-.1,.28,-.22),(.1,.76,.32),.0085; B=[['root',-1,0,0,0],['body',0,0,.40,0],['neck',1,0,.44,.08],['head',2,0,.62,.13]]; E=[((0,-9,0),(0,-9,.1),0),((0,.4,-.12),(0,.41,.06),.05),((0,.46,.10),(0,.58,.13),.02),((0,.64,.14),(0,.69,.27),.015)]
        col=lambda v:np.where((v[:,2]>.196)[:,None],[.62,.36,.04],[.80,.79,.75])
    else:
        fn=lambda P: su(su(su(ell(P,(0,.065,-.01),(.088,.075,.175)),cap(P,(0,.10,.12),(0,.215,.155),.040,.027),.05),ell(P,(0,.235,.165),(.034,.034,.043)),.02),ell(P,(0,.226,.222),(.018,.008,.032)),.012)
        lo,hi,h=(-.12,-.03,-.22),(.12,.30,.28),.0095; B=[['root',-1,0,0,0],['body',0,0,.06,0],['neck',1,0,.10,.11],['head',2,0,.215,.155]]; E=[((0,-9,0),(0,-9,.1),0),((0,.07,-.12),(0,.08,.06),.07),((0,.12,.12),(0,.19,.15),.03),((0,.235,.16),(0,.226,.25),.02)]
        def col(v):
            c=np.ones((len(v),3))*[.70,.68,.62]; b=(v[:,1]>.075)&(v[:,2]<.07); c[b]=[.14,.085,.045]; c[(v[:,2]>.198)&(v[:,1]>.2)]=[.62,.33,.04]; return c
    v,f,_=mesh(fn,lo,hi,h); n=nrm(v,f)
    if ((v-v.mean(0))*n).sum()<0: f=f[:,::-1]; n=-n
    return pack(v,n,col(v),weights(v,E,.02),f,B)
O['bagla']=bird('bagla'); O['badak']=bird('badak')
json.dump(O,open('animals.json','w'),separators=(',',':'))
