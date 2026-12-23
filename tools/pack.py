import json,numpy as np,struct
from PIL import Image
hdr={};blob=b''
def add(a):
    global blob
    while len(blob)%4: blob+=b'\0'
    o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
at=Image.new('RGBA',(2048,512))
for k,id in enumerate(['neem','mango','babul','banyan']):
    d=json.load(open(f't_{id}.json'));H=d['size'][1];e={}
    im=Image.open(f't_{id}.png').convert('RGBA');A=np.asarray(im).copy();m=A[...,3]>20;mean=A[m][:,:3].mean(0);A[~m,:3]=mean.astype('uint8');at.paste(Image.fromarray(A),(k*512,0))
    for part in 'bl':
        g=d[part];p=np.array(g['p'],float).reshape(-1,3)/H;n=np.array(g['n'],float).reshape(-1,3);u=np.array(g['u'],float).reshape(-1,2)
        if part=='l':
            c=p.mean(0);v=p-c;r=np.linalg.norm(v/np.array([.42,.38,.42]),axis=1);ao=np.clip(.30+.70*np.clip(r,0,1)**1.6,0,1)*np.clip(.72+.5*(p[:,1]-c[1])/.4,.55,1.05)
            sn=v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-6);n=n*.35+sn;n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
        else: ao=np.clip(.45+.6*(1-p[:,1]*1.2),.35,1)
        us=float(max(1,np.abs(u).max()))
        e[part]={'p':add((np.clip(p/1.2,-1,1)*32767).astype('<i2')),'n':add((n*127).astype('i1')),'u':add((u/us*32767).astype('<i2')),'us':us,'a':add((np.clip(ao,0,1)*255).astype('u1')),'i':add(np.array(g['i'],'<u2'))}
    e['aspect']=d['H']/H;hdr[id]=e;print(id,round(H,1),len(blob))
open('../public/tex/trees.bin','wb').write(blob);json.dump(hdr,open('../public/tex/trees.json','w'));at.save('../public/tex/treecards.webp',quality=86);at2=Image.new('RGB',(2048,512),(150,170,190));at2.paste(at,(0,0),at);at2.save('/tmp/t.jpg')
