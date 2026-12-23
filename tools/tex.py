import numpy as np
from PIL import Image, ImageFilter
R=np.random.default_rng(3); T='../public/tex/'
def tn(n,f,o=5,seed=0):
    r=np.random.default_rng(seed);out=np.zeros((n,n));a=1;tot=0
    for k in range(o):
        g=r.random((f,f));im=Image.fromarray((np.pad(g,2,mode='wrap')*255).astype('uint8'))
        s=n//f; im=im.resize(((f+4)*s,(f+4)*s),Image.BICUBIC);x=np.asarray(im,float)[2*s:2*s+n,2*s:2*s+n]/255
        out+=a*x;tot+=a;a*=.5;f=min(f*2,n//2)
    return out/tot
def nrm(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    n=np.dstack([-dx,dy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);return ((n*.5+.5)*255).astype('uint8')
def sv(a,f,q=86): Image.fromarray(np.clip(a,0,255).astype('uint8')).save(T+f,quality=q)
N=1024
# Mangalore roof tiles: 8 cols x 6 rows
y,x=np.mgrid[0:N,0:N]/N; row=np.floor(y*6);col=np.floor(x*8);fy=(y*6)%1;fx=(x*8)%1
h=.35*np.exp(-((fx-.28)/.10)**2)+.35*np.exp(-((fx-.72)/.10)**2)+.55*fy+.25*(fx<.05)+.12*np.exp(-((fx-.5)/.05)**2)
h*=1-.8*(fy>.965);h*=1-.5*(fx>.975)
rnd=R.random((6,8))[row.astype(int),col.astype(int)];r2=R.random((6,8))[row.astype(int),col.astype(int)]
n1=tn(N,8,6,1);n2=tn(N,32,5,2)
base=np.dstack([np.full((N,N),168.),np.full((N,N),78.),np.full((N,N),48.)])
base*=(.72+.42*rnd)[...,None];base=base*(1-.35*(r2>.8)[...,None]);dirt=np.clip((n1-.47)*4,0,1)*.55+.25*np.exp(-fy/.12)
base=base*(1-dirt[...,None])+np.array([62,50,42])*dirt[...,None];base*=(.75+.5*n2)[...,None]
ao=np.clip(1-1.1*np.exp(-fy/.05)-.35*(fx>.965),.25,1);base*=ao[...,None]
sv(base,'roof.jpg');Image.fromarray(nrm(h+n2*.12,9)).save(T+'roof_n.jpg',quality=88)
# plaster wall: limewash cream with stains
n3=tn(N,4,7,4);n4=tn(N,64,4,5);st=tn(N,16,5,6);sx=np.asarray(Image.fromarray((st*255).astype('uint8')).resize((N,8)).resize((N,N),Image.BICUBIC),float)/255
b=np.array([226,212,186])*(.80+.32*n3)[...,None]*(.90+.2*n4)[...,None]
s=np.clip((sx-.52)*5,0,1)*(1-y)**1.5*.5;b=b*(1-s[...,None])+np.array([112,98,80])*s[...,None]
c=np.abs(n3-.5);cr=np.exp(-(c/.004)**2)*.35*(n1>.5);b*=(1-cr)[...,None]
sv(b,'plaster.jpg');Image.fromarray(nrm(n4*.6+n3,4)).save(T+'plaster_n.jpg',quality=85)
# corrugated tin
w=.5+.5*np.sin(x*2*np.pi*16);t=np.array([146,152,156])*(.55+.55*w)[...,None]*(.8+.35*n1)[...,None];ru=np.clip((n1-.5)*7,0,1)*.8;t=t*(1-ru[...,None])+np.array([128,72,40])*(.6+.7*n2)[...,None]*ru[...,None];sv(t,'tin.jpg')
# wheat canopy (standing) and lodged mats, dense composite
for f,o,deep,k in(('top','canopy',(74,56,24),9),('lodged','lodged',(70,54,28),6)):
    im=Image.open(f+'.png').convert('RGBA');A=np.asarray(im,float);out=np.ones((N,N,3))*np.array(deep)*(.75+.5*n2)[...,None]
    for i in range(k):
        B=np.roll(A,(int(R.integers(N)),int(R.integers(N))),(0,1))
        if f=='top': B=np.rot90(B,i%4)
        al=B[...,3:]/255;sh=.50+.50*(i+1)/k;out=out*(1-.25*al)*(1-al)+B[...,:3]*sh*al
    sv(out,o+'.jpg',84);print(o,out.reshape(-1,3).mean(0))
# wheat card atlas 2048x1024 with colour bleed
at=Image.new('RGBA',(2048,1024));
for i in range(4): at.paste(Image.open(f'card{i}.png').convert('RGBA'),(i*512,0))
a=np.asarray(at,float);rgb=a[...,:3]*(a[...,3:]>8);al=(a[...,3:]>8).astype(float)
for r in(2,6,20):
    pass
bl=Image.fromarray(np.uint8(rgb));bw=Image.fromarray(np.uint8(al[...,0]*255))
f1=np.asarray(bl.filter(ImageFilter.GaussianBlur(10)),float);f2=np.asarray(bw.filter(ImageFilter.GaussianBlur(10)),float)[...,None]/255
fill=np.where(f2>.01,f1/np.maximum(f2,.01),[200,160,90]);out=rgb*(al)+fill*(1-al)
Image.fromarray(np.uint8(np.dstack([np.clip(out,0,255),a[...,3]]))).save(T+'wheat.webp',quality=88,alpha_quality=92,exact=True)
print('ok')
