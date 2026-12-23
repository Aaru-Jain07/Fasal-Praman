const {chromium}=require('playwright'),fs=require('fs');
const C=[
 {id:'neem',preset:'Ash Medium',seed:2203,tint:0xffffff,fn:'o.branch.length[0]*=.62;o.branch.length[1]*=.95;o.leaves.count=Math.round(o.leaves.count*1.35);o.leaves.size*=1.15'},
 {id:'mango',preset:'Oak Medium',seed:311,tint:0xffffff,fn:'o.branch.length[0]*=.5;o.leaves.count=Math.round(o.leaves.count*1.25);o.leaves.size*=1.12'},
 {id:'babul',preset:'Ash Small',seed:41,tint:0xffffff,fn:'o.branch.length[0]*=.45;o.leaves.count=Math.round(o.leaves.count*1.4);o.leaves.size*=1.2'},
 {id:'banyan',preset:'Oak Large',seed:52,tint:0xffffff,fn:'o.branch.length[0]*=.5;o.leaves.count=Math.round(o.leaves.count*1.2)'}];
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('file://'+__dirname+'/tree.html');
for(const c of C){const r=await p.evaluate(c=>bake(c),c);console.log(c.id,r.size.map(x=>x.toFixed(1)),'branch v',r.b.p.length/3,'i',r.b.i.length/3,'leaf v',r.l.p.length/3,'tri',r.l.i.length/3);fs.writeFileSync(`t_${c.id}.png`,Buffer.from(r.img.split(',')[1],'base64'));delete r.img;fs.writeFileSync(`t_${c.id}.json`,JSON.stringify(r))}
await b.close()})();
