import * as THREE from 'three'; import {Tree} from '@dgreenheck/ez-tree';
window.bake=async(cfg)=>{const t=new Tree();t.loadPreset(cfg.preset);const o=t.options;o.seed=cfg.seed;cfg.fn&&(new Function('o',cfg.fn))(o);t.generate();
 const b=t.branchesMesh.geometry,l=t.leavesMesh.geometry;t.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(t);const s=box.getSize(new THREE.Vector3());
 const pack=g=>({p:[...g.attributes.position.array],n:[...g.attributes.normal.array],u:[...g.attributes.uv.array],i:[...g.index.array]});
 await new Promise(r=>setTimeout(r,1200));
 // impostor
 const R=window.R||(window.R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}));R.setSize(512,512);R.setClearColor(0,0);
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0xb0b09a,3.6));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(-1,2,2);sc.add(d);
 const lm=new THREE.MeshLambertMaterial({map:t.leavesMesh.material.map,alphaTest:.5,side:2,color:cfg.tint||0xffffff});t.leavesMesh.material=lm;t.branchesMesh.material=new THREE.MeshLambertMaterial({map:t.branchesMesh.material.map,color:0xcccccc});sc.add(t);
 const H=Math.max(s.y,s.x,s.z)*1.02;const c=new THREE.OrthographicCamera(-H/2,H/2,H,0,-500,500);c.position.set(0,0,0);c.lookAt(0,0,-1);R.render(sc,c);
 return {size:s.toArray(),H,b:pack(b),l:pack(l),img:R.domElement.toDataURL('image/png')}};
