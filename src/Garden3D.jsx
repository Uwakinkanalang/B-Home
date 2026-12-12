import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
const colors={carrot:0xf18a32,tomato:0xd94e45,strawberry:0xd94c68,corn:0xe7c44e,blueberry:0x536eb9,pumpkin:0xe98a37};
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.88});
export default function Garden3D({plots,clock,onSelectPlot,onHarvest}){
 const mount=useRef(null);const dataRef=useRef();dataRef.current={clock,onSelectPlot,onHarvest};
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xd9eee9);
  const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,10,13);camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xfff7e6,0x80947b,2.1));const sun=new THREE.DirectionalLight(0xfff0d5,2.2);sun.position.set(-5,10,7);sun.castShadow=true;scene.add(sun);
  const world=new THREE.Group();scene.add(world);
  const floor=new THREE.Mesh(new THREE.BoxGeometry(13,.25,10),mat(0xc98f58));floor.position.y=-.2;floor.receiveShadow=true;world.add(floor);
  for(let x=-6;x<=6;x+=1.5){const plank=new THREE.Mesh(new THREE.BoxGeometry(.035,.012,9.8),mat(0xe0aa70));plank.position.set(x,-.06,0);world.add(plank);}
  const plotHits=[];
  const plant=(g,key,ripe,n)=>{const x=(n%3-1)*.26,z=(Math.floor(n/3)-.5)*.25;const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,.34+(ripe?.12:0),8),mat(0x56824d));stem.position.set(x,.24+(ripe?.06:0),z);stem.castShadow=true;g.add(stem);for(let k=0;k<4;k++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),mat(k%2?0x78a95c:0x61944e));leaf.scale.set(1,.35,.62);leaf.position.set(x+Math.cos(k*1.57)*.16,.29+(ripe?.06:0)+Math.sin(k*1.57)*.1,z+Math.sin(k*1.57)*.15);leaf.rotation.z=Math.sin(k*1.57)*.5;g.add(leaf);}if(ripe){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),mat(colors[key]||0xd96c42));fruit.position.set(x,.58,z+.08);fruit.castShadow=true;g.add(fruit);}};
  while(world.children.length>1){const o=world.children.pop();o.traverse?.(v=>{v.geometry?.dispose();if(v.material)v.material.dispose();});}
  plots.forEach((p,i)=>{const col=i%4,row=Math.floor(i/4),x=(col-1.5)*2.75,z=(row-(Math.ceil(plots.length/4)-1)/2)*2.55;const bed=new THREE.Group();bed.position.set(x,0,z);world.add(bed);const soil=new THREE.Mesh(new THREE.BoxGeometry(2.25,.22,1.95),mat(0x76513b));soil.position.y=.08;soil.receiveShadow=true;bed.add(soil);const wood=mat(0xb98250);for(const [px,pz,w,d] of [[0,-.99,2.4,.13],[0,.99,2.4,.13],[-1.13,0,.13,1.95],[1.13,0,.13,1.95]]){const rim=new THREE.Mesh(new THREE.BoxGeometry(w,.25,d),wood);rim.position.set(px,.19,pz);rim.castShadow=true;bed.add(rim);}if(p.crop){const ripe=p.readyAt&&clock>=p.readyAt;for(let n=0;n<5;n++)plant(bed,p.crop,ripe,n);}else for(let n=0;n<4;n++){const mound=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),mat(0x8a6549));mound.scale.set(1,.3,.7);mound.position.set((n%2?1:-1)*.4,.22,(n<2?-.35:.35));bed.add(mound);}const hit=new THREE.Mesh(new THREE.BoxGeometry(2.5,.55,2.2),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.y=.3;hit.userData.plot=p;bed.add(hit);plotHits.push(hit);});
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();const click=e=>{const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(plotHits,false)[0];if(!hit)return;const p=hit.object.userData.plot;const current=dataRef.current;if(!p.crop)current.onSelectPlot?.(p.id);else if(p.readyAt&&current.clock>=p.readyAt)current.onHarvest?.(p);else current.onSelectPlot?.(p.id);};renderer.domElement.addEventListener('click',click);
  let active=true;const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(host);resize();const animate=()=>{if(!active)return;requestAnimationFrame(animate);renderer.render(scene,camera);};animate();
  return()=>{active=false;observer.disconnect();renderer.domElement.removeEventListener('click',click);renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});};
 },[plots]);
 return <div className="garden3d-stage" ref={mount} aria-label="Interactive 3D garden plots"/>;
}