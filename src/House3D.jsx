import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';

const ROOM_CENTERS={'Living Room':[-3.1,0.2],Bedroom:[3.0,2.4],Kitchen:[3.0,-2.5]};
const COLORS={wall:0xf4e8d5,trim:0xc9a982,floor:0xc99d6d,wood:0x9a6845,fabric:0x829b72,cream:0xf4e7d0};
function material(color,roughness=0.82){return new THREE.MeshStandardMaterial({color,roughness,flatShading:true});}
function footprint(item){const sizes={sofa:[2.15,.88],armchair:[1.15,.9],table:[1.5,.95],'bedside-table':[.75,.65],bed:[2.1,2.65],fridge:[1.05,.9],stove:[1.13,.88],counter:[1.25,.62],cabinet:[1.25,.62],dresser:[1.25,.62],wardrobe:[1.28,.62],bookshelf:[1.28,.65],plant:[.7,.7],lamp:[.65,.65],flower:[.55,.55],mirror:[.35,.2],rug:[0,0],'wall-clock':[0,0]};const [w,d]=sizes[item]||[.8,.6];return {halfW:w/2,halfD:d/2};}
function blockedByFurniture(x,z,targets,radius=.32){for(const t of targets){if(t.item==='rug'||t.item==='wall-clock')continue;const dx=x-t.x,dz=z-t.z,cos=Math.cos(t.rotation||0),sin=Math.sin(t.rotation||0);const lx=cos*dx-sin*dz,lz=sin*dx+cos*dz;const qx=Math.max(0,Math.abs(lx)-t.halfW),qz=Math.max(0,Math.abs(lz)-t.halfD);if(qx*qx+qz*qz<radius*radius)return true;}return false;}
function blockedByWalls(x,z,radius=.4){const segments=[[-6,-5,-6,5], [6,-5,6,5],[-6,-5,6,-5],[-6,5,6,5],[0,-5,0,-.86],[0,.86,0,5],[1.35,0,2.12,0],[3.84,0,6,0]];for(const [ax,az,bx,bz] of segments){const vx=bx-ax,vz=bz-az,len=vx*vx+vz*vz;const t=THREE.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/len,0,1);const dx=x-(ax+t*vx),dz=z-(az+t*vz);if(dx*dx+dz*dz<radius*radius)return true;}return false;}
function blockedByDoors(x,z,doors,radius=.36){for(const door of doors){const p=door.pivot.position;const c=Math.cos(door.pivot.rotation.y),s=Math.sin(door.pivot.rotation.y);const bx=door.index===0?p.x+s*1.72:p.x+c*1.72;const bz=door.index===0?p.z+c*1.72:p.z-s*1.72;const ax=p.x,az=p.z;const vx=bx-ax,vz=bz-az,len=vx*vx+vz*vz;const t=THREE.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/len,0,1);const dx=x-(ax+t*vx),dz=z-(az+t*vz);if(dx*dx+dz*dz<radius*radius)return true;}return false;}
function box(w,h,d,color,x,y,z,group,opts={}){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;if(opts.rotationY)mesh.rotation.y=opts.rotationY;group.add(mesh);return mesh;}
function addFurniture(group,item,x,z,rotation=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;group.add(g);
 const wood=0x9a6845,light=0xc89b6b,green=0x829b72,cream=0xe9d9bd;
 if(item==='sofa'||item==='armchair'){
  const width=item==='sofa'?2.15:1.15;
  box(width,.42,.88,green,0,.42,0,g);box(width-.28,.15,.62,0x9aaf88,0,.665,.035,g);box(width,.9,.22,0x6d8961,0,.88,-.34,g);
  box(.22,.62,.9,0x789269,-width/2+.1,.62,0,g);box(.22,.62,.9,0x789269,width/2-.1,.62,0,g);
  for(let a of [-1,1])for(let b of [-1,1])box(.09,.28,.09,wood,a*(width/2-.16),.14,b*.3,g);
  // Plump contrasting cushions and piping make each seat feel upholstered.
  for(let a of (item==='sofa'?[-.68,.68]:[0])){
   const pillow=new THREE.Mesh(new THREE.BoxGeometry(.48,.34,.2),material(a<0?0xe7c99b:0xd9a7a0));pillow.position.set(a,.88,-.12);pillow.rotation.z=a*.12;pillow.rotation.x=-.12;g.add(pillow);
   const button=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),material(0xf4e7d0));button.position.set(a,.9,.0);g.add(button);
  }
  box(width-.18,.035,.045,0xb8c69b,0,.72,.34,g);
 }else if(item==='table'||item==='bedside-table'){
  const tw=item==='table'?1.5:.75,td=item==='table'?.95:.65;
  box(tw,.13,td,light,0,.78,0,g);
  for(let a of [-1,1])for(let b of [-1,1])box(.1,.72,.1,wood,a*(tw/2-.12),.36,b*(td/2-.12),g);
  // A small ceramic bowl and colorful fruit add a lived-in tabletop touch.
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(.2,16,10,0,Math.PI*2,0,Math.PI/2),material(0xf0dfbd));bowl.rotation.x=Math.PI; bowl.position.set(0,.88,0);g.add(bowl);
  for(let i=0;i<3;i++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),material([0xd86e55,0xe6bd62,0x83a66e][i]));fruit.position.set((i-1)*.1,.91,.01);g.add(fruit);}
 }else if(item==='bed'){
  box(2.1,.35,2.65,wood,0,.35,0,g);box(1.95,.22,2.45,0xf2eee3,0,.58,.02,g);box(1.95,.2,1.15,0x9db6ca,0,.73,.58,g);
  box(2.1,1.1,.16,wood,0,.65,-1.27,g);
  for(let a of [-.55,.55])box(.72,.15,.55,0xffffff,a,.78,-.77,g);
  // Folded quilt at the foot of the bed.
  box(1.94,.12,.72,0xc58e83,0,.76,.91,g);
  for(let x=-.72;x<=.72;x+=.24)box(.025,.018,.68,0xe8c5b6,x,.827,.91,g);
 }else if(item==='fridge'){
  box(1.05,2.25,.9,0xe9e9df,0,1.12,0,g);
  box(1.02,.045,.035,0xb8b8ae,0,1.45,.47,g);
  box(.055,.42,.07,0x85877f,.39,1.12,.49,g);
  box(.055,.3,.07,0x85877f,.39,1.83,.49,g);
  box(.22,.12,.025,0xd9e2df,-.28,1.85,.47,g);
 }else if(item==='stove'){
  box(1.1,.9,.85,0xf1eee6,0,.45,0,g);box(1.13,.08,.88,0x444444,0,.94,0,g);
  for(let a of [-.28,.28])for(let b of [-.23,.23]){
   const burner=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.035,20),material(0x282828));burner.position.set(a,.995,b);g.add(burner);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.085,.018,8,20),material(0xaaa9a2));ring.rotation.x=Math.PI/2;ring.position.set(a,1.02,b);g.add(ring);
  }
  for(let i=0;i<4;i++){const knob=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),material(0x777a78));knob.position.set(-.36+i*.24,.79,.445);g.add(knob);}
 }else if(item==='counter'||item==='cabinet'||item==='dresser'||item==='wardrobe'||item==='bookshelf'){
  const tall=item==='wardrobe'||item==='bookshelf';const h=tall?2.0:.95;
  box(1.25,h,.58,item==='wardrobe'?0x9b704d:wood,0,h/2,0,g);
  box(1.28,.09,.62,light,0,h,0,g);
  if(item==='bookshelf'){
   for(let y=.45;y<h;y+=.48){
    box(1.2,.06,.6,0x65452f,0,y,0,g);
    for(let i=0;i<5;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.13,.28,.38),material([0x9b6254,0xd5b36d,0x718b78,0x6e829d,0xc58d75][i]));book.position.set(-.46+i*.22,y+.17,.015);g.add(book);}
   }
  }else if(item==='dresser'){
   for(let y=.25;y<h-.08;y+=.3){box(.88,.23,.035,0xb9855a,0,y,.31,g);box(.09,.045,.045,0xe4c58e,0,y,.34,g);}
  }else if(item==='wardrobe'){
   box(.035,h-.22,.035,0xe2c28a,0,h/2,.31,g);box(.055,.055,.05,0xe2c28a,-.14,h/2,.34,g);box(.055,.055,.05,0xe2c28a,.14,h/2,.34,g);
  }else{
   box(.05,h*.6,.04,0xd5b27c,.15,h*.55,.31,g);
   if(item==='counter'){box(.82,.035,.025,0xe7d7bd,0,.99,.31,g);box(.12,.18,.12,0x88a18b,-.32,1.1,.25,g);}
  }
 }else if(item==='rug'){
  const rug=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.055,48),material(0xb98d83));rug.position.y=.04;g.add(rug);const inner=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.06,48),material(0xe2c4ae));inner.position.y=.075;g.add(inner);
 }else if(item==='mirror'){
  box(.95,1.55,.12,wood,0,.82,0,g);box(.78,1.35,.04,0x9fc3c7,0,.85,.08,g);box(.08,1.6,.14,light,-.48,.82,.08,g);box(.08,1.6,.14,light,.48,.82,.08,g);
 }else if(item==='wall-clock'){
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.12,32),material(wood));rim.rotation.x=Math.PI/2;rim.position.set(0,1.65,0);g.add(rim);const face=new THREE.Mesh(new THREE.CircleGeometry(.35,32),material(0xf7eedf));face.position.set(0,1.65,.07);g.add(face);const hand=new THREE.Mesh(new THREE.BoxGeometry(.025,.25,.018),material(0x514638));hand.position.set(0,1.72,.09);g.add(hand);
 }else if(item==='flower'){
  const vase=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,.48,18),material(0xc68f79));vase.position.y=.24;g.add(vase);for(let i=0;i<3;i++){const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,.62,8),material(0x54804c));stem.position.set((i-1)*.12,.78,0);g.add(stem);const bloom=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),material([0xe5a2a4,0xe7c36e,0xb7a3d4][i]));bloom.position.set((i-1)*.12,1.12,0);g.add(bloom);}
 }else if(item==='plant'){
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.24,.32,.48,18),material(0xb66e50));pot.position.y=.24;g.add(pot);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.85,10),material(0x4c8051));stem.position.y=.88;g.add(stem);
  for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),material(0x6e9a61));leaf.scale.set(1,.35,.55);leaf.position.set(Math.sin(i*1.25)*.35,1.05+i*.05,Math.cos(i*1.25)*.25);g.add(leaf);}
 }else if(item==='lamp'){
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,1.55,12),material(wood));stem.position.y=.78;g.add(stem);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.38,.25,.48,18),material(0xe9d5a5));shade.position.y=1.65;g.add(shade);
 }else{
  box(.8,.65,.55,light,0,.33,0,g);
 }
 return g;
}
function makeRoomLabel(text,x,z,group){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff8e9';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.fillText(text.toUpperCase(),256,82);
 const texture=new THREE.CanvasTexture(canvas);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.55),new THREE.MeshBasicMaterial({map:texture,transparent:true}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.025,z);group.add(mesh);
}
export default function House3D({room,roomLayouts,items,selected,onSelect,onMove,onRotate,onPlace,character,editMode=false,fullscreen=false,onToggleFullscreen,onOpenMenu=()=>{}}){
 const [interaction,setInteraction]=useState('');const [vitals,setVitals]=useState(()=>{try{return JSON.parse(localStorage.getItem('bhome.vitals'))||{health:100,hunger:92,energy:96};}catch{return {health:100,hunger:92,energy:96};}});const walkingRef=useRef(false);useEffect(()=>{const timer=setInterval(()=>setVitals(v=>({health:Math.max(0,v.hunger<=0?v.health-1:v.health),hunger:Math.max(0,v.hunger-1),energy:Math.max(0,Math.min(100,v.energy+(walkingRef.current?-1:1)))})),30000);return()=>clearInterval(timer);},[]);useEffect(()=>{localStorage.setItem('bhome.vitals',JSON.stringify(vitals));},[vitals]);
 const mount=useRef(null);const api=useRef(null);const joy=useRef({x:0,z:0});const furnitureTargets=useRef([]);const editModeRef=useRef(editMode);useEffect(()=>{editModeRef.current=editMode;if(editMode){joy.current={x:0,z:0};}},[editMode]);
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xdce9e8);scene.fog=new THREE.Fog(0xdce9e8,18,34);
  const camera=new THREE.PerspectiveCamera(38,host.clientWidth/host.clientHeight,.1,120);camera.position.set(-7,11,10);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xfff4df,0x8c9a89,2.0));
  const sun=new THREE.DirectionalLight(0xffedcf,2.4);sun.position.set(-5,12,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);const warmLight=new THREE.PointLight(0xffdca1,18,8);warmLight.position.set(-3,2.6,1);scene.add(warmLight);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(48,48),material(0x83a96d));ground.rotation.x=-Math.PI/2;ground.position.y=-.31;ground.receiveShadow=true;scene.add(ground);
  // A little garden path and landscaping make the home feel like a cozy life-sim world.
  for(let i=0;i<5;i++){const tile=box(.92,.06,.72,0xd9c49c,0,-.255,6.1+i*.72,scene);tile.receiveShadow=true;}
  for(const [gx,gz] of [[-8,-5],[8,-5],[-8,6],[8,6]]){const trunk=box(.28,1.35,.28,0x8b6040,gx,.35,gz,scene);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.05,16,12),material(0x71965c));crown.position.set(gx,1.45,gz);crown.castShadow=true;scene.add(crown);}
  for(const [gx,gz] of [[-7,1],[7,1],[-7,-2],[7,3]]){const patch=new THREE.Mesh(new THREE.CylinderGeometry(.48,.55,.08,20),material(0x9d7656));patch.position.set(gx,-.22,gz);scene.add(patch);const bloom=new THREE.Mesh(new THREE.SphereGeometry(.42,12,10),material(0x789c62));bloom.scale.y=.75;bloom.position.set(gx,.18,gz);scene.add(bloom);}
  // Rounded, toy-like garden details around the dollhouse.
  const fenceWood=material(0xf0dfbd),fencePost=material(0xc99b6d);
  for(const z of [-8.2,8.2]){
   box(16,.16,.18,0xf0dfbd,0,-.02,z,scene);
   for(let x=-8;x<=8;x+=.8){
    box(.13,.82,.15,0xf0dfbd,x,.38,z,scene);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),fencePost);cap.position.set(x,.84,z);scene.add(cap);
   }
  }
  for(const x of [-8.2,8.2]){
   box(.18,.16,16,0xf0dfbd,x,-.02,0,scene);
   for(let z=-8;z<=8;z+=.8)box(.13,.82,.15,0xf0dfbd,x,.38,z,scene);
  }
  // Warm little garden lanterns give the yard a welcoming evening-game feel.
  for(const [lx,lz] of [[-5.8,1.2],[5.8,1.2],[-5.8,-2.2],[5.8,-2.2]]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,.72,10),material(0x8b6548));post.position.set(lx,.36,lz);post.castShadow=true;scene.add(post);
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.18,.2,.1,12),material(0xc99b6d));base.position.set(lx,.05,lz);scene.add(base);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(.19,.16,4),material(0x76513b));cap.position.set(lx,.91,lz);cap.rotation.y=Math.PI/4;scene.add(cap);
   const glow=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),material(0xffe4a3));glow.position.set(lx,.75,lz);scene.add(glow);
   const light=new THREE.PointLight(0xffd58a,.55,3.2);light.position.set(lx,.78,lz);scene.add(light);
  }
  // A welcoming front-yard bench and mailbox make the home feel inhabited.
  const benchX=-3.1,benchZ=5.55;
  box(1.65,.14,.48,0x9a6845,benchX,.58,benchZ,scene);
  box(1.65,.62,.13,0x9a6845,benchX,.91,benchZ-.25,scene);
  for(const bx of [benchX-.62,benchX+.62]){
   box(.12,.52,.12,0x76513b,bx,.29,benchZ-.12,scene);
   box(.12,.52,.12,0x76513b,bx,.29,benchZ+.12,scene);
  }
  const mailPost=box(.13,1.12,.13,0x8b6040,1.45,.48,5.75,scene);
  const mailBox=box(.58,.48,.42,0x7895a4,1.45,1.18,5.75,scene);
  box(.62,.08,.46,0x5e7888,1.45,1.45,5.75,scene);
  box(.27,.055,.025,0x344b58,1.45,1.23,5.97,scene);
  const mailFlag=box(.055,.42,.055,0xc85d50,1.78,1.31,5.75,scene);mailFlag.rotation.z=-.65;
  const mailNumber=box(.22,.16,.025,0xf2e4c7,1.45,1.02,5.97,scene);
  // Small colorful flower clusters decorate the yard without blocking movement.
  for(const [fx,fz,fc] of [[-7,4,0xe6a3a5],[7,4,0xe8c978],[-7,-4,0xb8a4d4],[7,-4,0xe6a3a5],[-4,7,0xe8c978],[4,7,0xb8a4d4]]){
   const bed=new THREE.Mesh(new THREE.CylinderGeometry(.58,.62,.12,20),material(0x9b7656));bed.position.set(fx,-.19,fz);scene.add(bed);
   for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5,stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.32,7),material(0x4d8050));stem.position.set(fx+Math.cos(a)*.27,.02,fz+Math.sin(a)*.27);scene.add(stem);
    const flower=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),material(fc));flower.position.set(fx+Math.cos(a)*.27,.22,fz+Math.sin(a)*.27);scene.add(flower);
   }
  }
  // Tiny butterflies drift above the flower beds to bring the garden to life.
  const butterflies=[];
  for(const [bx,bz,color,phase] of [[-6.3,3.2,0xf0a5b5,0],[6.2,3.1,0xf2d17b,1.8],[-4.7,-3.1,0xb8a8df,3.4],[4.8,-2.7,0xf0a5b5,5.1]]){
   const flutter=new THREE.Group();flutter.position.set(bx,1.35,bz);scene.add(flutter);
   const body=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),material(0x51483e));body.scale.set(.55,1.8,.55);flutter.add(body);
   const left=new THREE.Group();left.position.x=-.025;flutter.add(left);
   const right=new THREE.Group();right.position.x=.025;flutter.add(right);
   const wingMat=material(color);
   const lwing=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),wingMat);lwing.scale.set(1.25,.72,.22);lwing.position.x=-.12;left.add(lwing);
   const rwing=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),wingMat.clone());rwing.scale.set(1.25,.72,.22);rwing.position.x=.12;right.add(rwing);
   butterflies.push({flutter,left,right,phase});
  }
  const house=new THREE.Group();scene.add(house);
  const floor=box(12,.25,10,0xc99b6d,0,-.14,0,house);floor.receiveShadow=true;
  // Three connected rooms with open doorways, so the whole house is walkable.
  box(12,.18,.16,0x9a704e,0,.02,-5,house);box(.16,.18,10,0x9a704e,-6,.02,0,house);box(.16,.18,10,0x9a704e,6,.02,0,house);
  box(12,.18,.16,0x9a704e,0,.02,5,house);
  // Outer walls are deliberately waist-height on the front and sides for a clear dollhouse camera.
  box(12,2.7,.18,0xf2e5d1,0,1.35,-5,house);
  box(.18,2.7,10,0xf2e5d1,-6,1.35,0,house);box(.18,2.7,10,0xf2e5d1,6,1.35,0,house);
  // Room partitions with generous door openings.
  box(.14,2.4,4.14,0xe7d7c1,0,1.2,-2.93,house);box(.14,2.4,4.14,0xe7d7c1,0,1.2,2.93,house);
  box(.77,2.4,.14,0xe7d7c1,1.735,1.2,0,house);box(2.16,2.4,.14,0xe7d7c1,4.92,1.2,0,house);
  // Hinged interior doors at the two connected-room openings.
  const doors=[];
  const doorA=new THREE.Group();doorA.position.set(0,0,-.86);house.add(doorA);
  const doorPanelA=box(.09,2.05,1.72,0x9a6845,0,1.03,.86,doorA);doorPanelA.userData.doorIndex=0;
  box(.12,.12,.12,0xd7b56e,.08,1.02,1.48,doorA);
  doors.push({pivot:doorA,open:false,index:0});
  const doorB=new THREE.Group();doorB.position.set(2.12,0,0);house.add(doorB);
  const doorPanelB=box(1.72,2.05,.09,0x9a6845,.86,1.03,0,doorB);doorPanelB.userData.doorIndex=1;
  box(.12,.12,.12,0xd7b56e,1.48,1.02,.08,doorB);
  doors.push({pivot:doorB,open:false,index:1});
  // Decorative wall trim and windows.
  for(const z of [-4.95,4.95])box(11.7,.12,.08,0xc59c72,0,2.55,z,house);
  box(1.8,1.25,.08,0x9ac4cf,-3.2,1.85,-4.88,house);box(1.65,1.12,.1,0xf4f0e7,-3.2,1.85,-4.78,house);box(.07,1.2,.12,0xfaf5e9,-3.2,1.85,-4.7,house);box(1.7,.07,.12,0xfaf5e9,-3.2,1.85,-4.7,house);
  box(1.75,1.15,.08,0x9ac4cf,3.1,1.85,-4.88,house);box(1.6,1.05,.1,0xf4f0e7,3.1,1.85,-4.77,house);box(.07,1.1,.12,0xfaf5e9,3.1,1.85,-4.7,house);box(1.6,.07,.12,0xfaf5e9,3.1,1.85,-4.7,house);
  // Soft curtains, a wooden rod and broad window sills make the rooms feel lived in.
  for(const wx of [-3.2,3.1]){
   const curtainColor=wx<0?0xd7b7a0:0xb7c8b0;
   box(1.98,.07,.16,0xb58a61,wx,2.53,-4.66,house);
   box(2.05,.1,.2,0xe6d4b9,wx,1.19,-4.65,house);
   for(const side of [-1,1]){
    const panel=box(.42,1.27,.075,curtainColor,wx+side*.77,1.85,-4.66,house);
    panel.rotation.z=side*.025;
    for(let fold=0;fold<3;fold++)box(.035,1.18,.018,0xf0dfc8,wx+side*(.66+fold*.11),1.85,-4.615,house);
    const tie=box(.47,.075,.09,0xc49a6c,wx+side*.77,1.63,-4.59,house);
    tie.rotation.z=side*.08;
   }
  }
  makeRoomLabel('Living Room',-3,4.35,house);makeRoomLabel('Bedroom',3,4.35,house);makeRoomLabel('Kitchen',3,-4.35,house);
  // Doorway arches and floor rugs.
  box(1.25,.035,.9,0xb6a27d,-.05,.015,0,house);
  box(2.6,.035,1.8,0xb5a17e,-3.1,.015,1.9,house);
  box(2.2,.035,1.8,0xc4a2a0,3,.015,2.1,house);
  box(2.4,.035,1.8,0xd2c29a,3,.015,-2.1,house);
  const furnitureLayer=new THREE.Group();house.add(furnitureLayer);
  const furnitureGroups={};
  const allLayouts=roomLayouts||{'Living Room':items};
  for(const [roomName,list] of Object.entries(allLayouts)){
   const center=ROOM_CENTERS[roomName]||ROOM_CENTERS['Living Room'];
   list.forEach(it=>{
    const px=center[0]+(Number(it.x||50)-50)*.045;
    const pz=center[1]+(Number(it.y||60)-60)*.045;
    const fg=addFurniture(furnitureLayer,it.item,px,pz,Number(it.rotation||0)*Math.PI/180);
    if(roomName===room&&it.uid===selected){const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.035,8,36),new THREE.MeshBasicMaterial({color:0x91b77c}));ring.rotation.x=Math.PI/2;ring.position.set(px,.04,pz);furnitureLayer.add(ring);}
    if(roomName===room){const hit=new THREE.Mesh(new THREE.BoxGeometry(1.5,2,1.5),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(px,1,pz);hit.userData.uid=it.uid;hit.userData.item=it.item;hit.userData.furniture=true;furnitureLayer.add(hit);}
   });
  }
  // Warm lamps, plants, kitchen props and a visible staircase-like porch.
  for(const [x,z] of [[-5,-4],[5,-4],[-5,4],[5,4]]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.25,.32,.45,16),material(0xb77759));pot.position.set(x,.2,z);house.add(pot);const leaves=new THREE.Mesh(new THREE.SphereGeometry(.48,12,10),material(0x6d9960));leaves.position.set(x,.85,z);leaves.scale.y=1.25;house.add(leaves);}
  // Stylized 3D homeowner with animated limbs and swappable appearance.
  const avatar=new THREE.Group();scene.add(avatar);
  // Add soft, rounded cartoon styling: cheeks, ears, and layered hair detail.
  const cheekMat=material(0xe7a39a),earMat=material(0xf0c9a6),hairHighlight=material(0x8b654d);
  for(const x of [-.17,.17]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),earMat);ear.position.set(x,1.57,.015);avatar.add(ear);}
  for(const x of [-.145,.145]){const cheek=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),cheekMat);cheek.scale.set(1,.55,.35);cheek.position.set(x,1.535,.205);avatar.add(cheek);}
  for(let i=0;i<3;i++){const curl=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),hairHighlight);curl.scale.set(1,.72,.8);curl.position.set((i-1)*.13,1.79,.04);avatar.add(curl);}

  const skin=material(0xf0c9a6),hair=material(0x704b36),shirt=material(0x8aa67b),pants=material(0x5c7184),shoe=material(0xf4eee2);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.62,5,10),shirt);torso.position.y=1.0;avatar.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.25,18,14),skin);head.position.y=1.58;avatar.add(head);
  const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.265,18,12,0,Math.PI*2,0,Math.PI*.56),hair);hairCap.position.y=1.68;avatar.add(hairCap);
  const fringe=new THREE.Mesh(new THREE.SphereGeometry(.16,14,10),hair);fringe.scale.set(1,.55,.72);fringe.position.set(0,1.66,.19);avatar.add(fringe);const sideHair=[];for(const x of [-1,1]){const lock=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),hair);lock.scale.set(.72,1.45,.72);lock.position.set(x*.205,1.61,.015);avatar.add(lock);sideHair.push(lock);}
  const faceDetails=[];for(const x of [-.09,.09]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.034,12,10),material(0x49382f));eye.position.set(x,1.59,.23);avatar.add(eye);faceDetails.push(eye);const brow=new THREE.Mesh(new THREE.BoxGeometry(.075,.018,.018),material(0x704b36));brow.position.set(x,1.655,.225);avatar.add(brow);faceDetails.push(brow);}const nose=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),skin);nose.position.set(0,1.555,.25);avatar.add(nose);faceDetails.push(nose);const mouth=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),material(0x9b5f58));mouth.scale.set(1,.35,.3);mouth.position.set(0,1.505,.245);avatar.add(mouth);faceDetails.push(mouth);
  const legs=[],arms=[];
  for(const x of [-.13,.13]){
   const hip=new THREE.Group();hip.position.set(x,.68,0);avatar.add(hip);
   // Keep both leg segments vertical at rest; the previous forward-rotated thigh
   // made the avatar look seated even while the walk cycle was running.
   const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.2,5,10),pants);thigh.position.set(0,-.16,0);hip.add(thigh);
   const knee=new THREE.Group();knee.position.set(0,-.32,0);hip.add(knee);
   const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.08,.18,5,10),pants);shin.position.set(0,-.14,0);knee.add(shin);
   const foot=new THREE.Mesh(new THREE.BoxGeometry(.17,.11,.29),shoe);foot.position.set(0,-.28,.09);knee.add(foot);knee.userData.shin=shin;knee.userData.foot=foot;
   const sole=new THREE.Mesh(new THREE.BoxGeometry(.175,.035,.295),material(0xb9aa98));sole.position.set(0,-.335,.09);knee.add(sole);
   hip.userData.knee=knee;legs.push(hip);
  }
  // Small clothing accents make the homeowner read as a finished, friendly avatar.
  const collarMat=material(0xf4ead6),buttonMat=material(0xe8d19b),beltMat=material(0x665344);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.095,.105,.13,12),skin);neck.position.set(0,1.34,0);avatar.add(neck);
  const collarL=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.045),collarMat);collarL.position.set(-.085,1.285,.235);collarL.rotation.z=-.35;avatar.add(collarL);
  const collarR=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.045),collarMat);collarR.position.set(.085,1.285,.235);collarR.rotation.z=.35;avatar.add(collarR);
  for(let i=0;i<3;i++){const button=new THREE.Mesh(new THREE.SphereGeometry(.022,8,8),buttonMat);button.position.set(0,1.12-i*.105,.274);avatar.add(button);}
  const pocket=new THREE.Mesh(new THREE.BoxGeometry(.105,.12,.025),material(0x78966d));pocket.position.set(.17,1.02,.245);avatar.add(pocket);
  const belt=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.055,16),beltMat);belt.position.y=.72;avatar.add(belt);
  const buckle=new THREE.Mesh(new THREE.BoxGeometry(.085,.055,.025),buttonMat);buckle.position.set(0,.72,.205);avatar.add(buckle);
  for(const x of [-.34,.34]){
   const pivot=new THREE.Group();pivot.position.set(x,1.24,0);avatar.add(pivot);
   const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.34,5,10),shirt);upper.position.y=-.2;pivot.add(upper);
   const elbow=new THREE.Group();elbow.position.set(0,-.39,0);pivot.add(elbow);
   const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.072,.28,5,10),shirt);forearm.position.y=-.17;elbow.add(forearm);
   const hand=new THREE.Mesh(new THREE.SphereGeometry(.085,12,10),skin);hand.position.y=-.34;elbow.add(hand);
   pivot.userData.elbow=elbow;arms.push(pivot);
  }
  const pet=new THREE.Group();scene.add(pet);const petBody=new THREE.Mesh(new THREE.SphereGeometry(.23,16,12),material(0xf0e3ce));petBody.scale.set(1.2,.82,.9);petBody.position.y=.35;pet.add(petBody);const petHead=new THREE.Mesh(new THREE.SphereGeometry(.17,14,12),material(0xf5eadb));petHead.position.set(0,.55,.12);pet.add(petHead);
  // Give the little companion a readable, friendly face and tiny paws.
  const petEyeMat=material(0x44372f),petNoseMat=material(0x9b6e70),petPawMat=material(0xe7d7c5);
  for(const x of [-.075,.075]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),petEyeMat);eye.position.set(x,.59,.267);pet.add(eye);}
  const petNose=new THREE.Mesh(new THREE.SphereGeometry(.027,10,8),petNoseMat);petNose.position.set(0,.535,.285);pet.add(petNose);
  const petMouth=new THREE.Mesh(new THREE.TorusGeometry(.025,.006,5,12,Math.PI),petEyeMat);petMouth.position.set(0,.495,.282);petMouth.rotation.z=Math.PI;pet.add(petMouth);
  for(const x of [-.14,.14])for(const z of [-.09,.19]){const paw=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),petPawMat);paw.scale.set(1,.62,1.15);paw.position.set(x,.13,z);pet.add(paw);}
  const petCollar=new THREE.Mesh(new THREE.TorusGeometry(.125,.025,6,16),material(0xc46e59));petCollar.position.set(0,.48,.1);petCollar.rotation.x=Math.PI/2;pet.add(petCollar);
  const petBell=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),material(0xe6bd68));petBell.position.set(0,.44,.225);pet.add(petBell);
  for(const x of [-.1,.1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.055,.22,10),material(0xb78c78));ear.position.set(x,.76,.12);pet.add(ear);}
  const petTailPivot=new THREE.Group();petTailPivot.position.set(0,.42,-.23);pet.add(petTailPivot);
  const petTail=new THREE.Mesh(new THREE.CapsuleGeometry(.045,.24,4,8),material(0xf0e3ce));petTail.rotation.x=-.9;petTailPivot.add(petTail);
  const accessoryGroup=new THREE.Group();accessoryGroup.userData.accessoryGroup=true;avatar.add(accessoryGroup);avatar.position.set(-3,0,3.5);
  const keys={};let pose='idle';let poseTarget=null;let sitMotion=null;const interactWith=(target)=>{if(!target)return;onSelect?.(target.uid);poseTarget=target;const kind=target.item;const actor=api.current?.avatar;if(actor){actor.rotation.y=Math.atan2(target.x-actor.position.x,target.z-actor.position.z);}if(['sofa','armchair'].includes(kind)){const angle=target.rotation||0;const seatOffset=kind==='sofa'?.38:.32;const seatX=target.x+Math.sin(angle)*seatOffset;const seatZ=target.z+Math.cos(angle)*seatOffset;const startX=actor?.position.x??seatX,startZ=actor?.position.z??seatZ; sitMotion={startX,startZ,targetX:seatX,targetZ:seatZ,startRotation:actor?.rotation.y??angle,targetRotation:angle,elapsed:0,duration:1.18,seatHeight:.08};pose='sit';setInteraction(kind==='sofa'?'Hopping onto the couch. Press E to stand up.':'Hopping into the armchair. Press E to stand up.');}else if(kind==='bed'){pose='sleep';setInteraction('Resting in bed. Press E to get up.');}else if(['fridge','stove','counter'].includes(kind)){pose='cook';setInteraction(kind==='fridge'?'Checking the fridge. Press E to stop.':'Preparing something in the kitchen. Press E to stop.');}else{pose='look';setInteraction('Looking at your '+kind.replace(/-/g,' ')+'. Press E to finish.');}};const stopInteraction=()=>{const actor=api.current?.avatar;if(poseTarget?.item==='bed'&&actor){actor.position.x=poseTarget.x;actor.position.z=poseTarget.z+1.75;}if(['sofa','armchair'].includes(poseTarget?.item)&&actor){const angle=poseTarget.rotation||0;actor.position.x=poseTarget.x+Math.sin(angle)*1.05;actor.position.z=poseTarget.z+Math.cos(angle)*1.05;actor.position.y=0;torso.position.y=1;head.position.y=1.58;hairCap.position.y=1.68;fringe.position.y=1.66;legs.forEach(leg=>leg.position.y=.68);arms.forEach(arm=>arm.position.y=1.24);}sitMotion=null;pose='idle';poseTarget=null;setInteraction('');};const onDown=e=>{const key=e.key.toLowerCase();keys[key]=true;if((key===' '||key==='spacebar')&&!e.repeat){e.preventDefault();if(pose==='idle'&&!editModeRef.current&&jumpTime<=0)jumpTime=.62;return;}if(key==='e'){if(e.repeat)return;if(pose!=='idle'){stopInteraction();return;}const avatar=api.current?.avatar;let door=null,doorDistance=2.05;for(const candidate of doors){const hx=candidate.index===0?candidate.pivot.position.x+.08:candidate.pivot.position.x+1.48;const hz=candidate.index===0?candidate.pivot.position.z+1.48:candidate.pivot.position.z+.08;const d=Math.hypot(avatar.position.x-hx,avatar.position.z-hz);if(d<doorDistance){door=candidate;doorDistance=d;}}if(door){door.open=!door.open;return;}let nearest=null,best=1.75;for(const target of furnitureTargets.current){const distance=Math.hypot(avatar.position.x-target.x,avatar.position.z-target.z);if(distance<best){best=distance;nearest=target;}}if(nearest)interactWith(nearest);}};const onUp=e=>{keys[e.key.toLowerCase()]=false;};
  window.addEventListener('keydown',onDown);window.addEventListener('keyup',onUp);
  let dragging=false,lastX=0,lastY=0,yaw=0.12,zoom=11,frame=0,dragFurniture=null,objectDragStart=null,objectMoved=false,jumpTime=0;
  const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),floorPoint=new THREE.Vector3();
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const toNdc=e=>{const rect=renderer.domElement.getBoundingClientRect();return new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);};
  const pointerDown=e=>{
   if(e.target.closest('.house-hud'))return;
   raycaster.setFromCamera(toNdc(e),camera);
   const hit=raycaster.intersectObjects(furnitureLayer.children,true).find(h=>h.object.userData.furniture);
   if(editModeRef.current&&hit&&hit.object.userData.uid!=null){
    dragFurniture=hit.object.userData.uid;objectDragStart={x:e.clientX,y:e.clientY};objectMoved=false;
    onSelect?.(dragFurniture);renderer.domElement.setPointerCapture?.(e.pointerId);e.preventDefault();return;
   }
   dragging=true;lastX=e.clientX;lastY=e.clientY;
  };
  const pointerMove=e=>{
   if(dragFurniture!==null){
    if(!objectMoved&&objectDragStart&&Math.hypot(e.clientX-objectDragStart.x,e.clientY-objectDragStart.y)<6)return;
    objectMoved=true;
    raycaster.setFromCamera(toNdc(e),camera);
    if(raycaster.ray.intersectPlane(floorPlane,floorPoint)){
     const center=ROOM_CENTERS[room]||ROOM_CENTERS['Living Room'];
     const minX=room==='Living Room'?-5.5:1.0,maxX=room==='Living Room'?-.6:5.5;
     const minZ=room==='Kitchen'?-4.5:room==='Bedroom'?.5:-4.5,maxZ=room==='Living Room'?4.5:room==='Bedroom'?4.5:-.5;
     const px=THREE.MathUtils.clamp(floorPoint.x,minX,maxX),pz=THREE.MathUtils.clamp(floorPoint.z,minZ,maxZ);
     onPlace?.(dragFurniture,(px-center[0])/.045+50,(pz-center[1])/.045+60);
    }
    return;
   }
   if(!dragging)return;const dx=e.clientX-lastX;lastX=e.clientX;lastY=e.clientY;yaw+=dx*.006;
  };
  const pointerUp=()=>{dragging=false;dragFurniture=null;objectDragStart=null;objectMoved=false;};
  renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointermove',pointerMove);window.addEventListener('pointerup',pointerUp);
  const wheel=e=>{zoom=Math.max(7,Math.min(17,zoom+e.deltaY*.008));};renderer.domElement.addEventListener('wheel',wheel,{passive:true});
  const click=e=>{if(dragging)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(house.children,true).find(h=>h.object.userData.furniture||h.object.userData.doorIndex!=null);if(hit?.object.userData.doorIndex!=null){const door=doors[hit.object.userData.doorIndex];if(door)door.open=!door.open;return;}if(hit&&hit.object.userData.uid!=null){onSelect?.(hit.object.userData.uid);}};
  renderer.domElement.addEventListener('click',click);
  let active=true;const clock=new THREE.Clock();let walkPhase=0;
  const animate=()=>{if(!active)return;requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);frame+=dt;
   const strafe=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.current.x;
   const forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.current.z;
   let dx=strafe*Math.cos(yaw)-forward*Math.sin(yaw);
   let dz=-strafe*Math.sin(yaw)-forward*Math.cos(yaw);
   const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len;}
   const moving=!editModeRef.current&&len>.08;walkingRef.current=false;if(moving&&pose!=='idle')stopInteraction();let walking=false;if(moving){const speed=3.2*dt;const nx=THREE.MathUtils.clamp(avatar.position.x+dx*speed,-5.45,5.45),nz=THREE.MathUtils.clamp(avatar.position.z+dz*speed,-4.45,4.45);const oldX=avatar.position.x,oldZ=avatar.position.z;if(!blockedByFurniture(nx,avatar.position.z,furnitureTargets.current)&&!blockedByWalls(nx,avatar.position.z)&&!blockedByDoors(nx,avatar.position.z,doors))avatar.position.x=nx;if(!blockedByFurniture(avatar.position.x,nz,furnitureTargets.current)&&!blockedByWalls(avatar.position.x,nz)&&!blockedByDoors(avatar.position.x,nz,doors))avatar.position.z=nz;const travelled=Math.hypot(avatar.position.x-oldX,avatar.position.z-oldZ);walking=travelled>.0001;walkingRef.current=walking;if(walking){walkPhase+=travelled*5.2;avatar.rotation.y=Math.atan2(dx,dz);}}if(walking){legs.forEach((leg,i)=>{const phase=walkPhase+i*Math.PI;leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,Math.sin(phase)*.48,12,dt);leg.userData.knee.rotation.x=THREE.MathUtils.damp(leg.userData.knee.rotation.x,Math.max(0,-Math.sin(phase))*.62,12,dt);});arms.forEach((arm,i)=>{arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-Math.sin(walkPhase+i*Math.PI)*.26,12,dt);arm.userData.elbow.rotation.x=THREE.MathUtils.damp(arm.userData.elbow.rotation.x,-.08,12,dt);});torso.position.y=THREE.MathUtils.damp(torso.position.y,1+Math.abs(Math.sin(walkPhase*2))*.035,12,dt);}else{legs.forEach(leg=>{leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,0,10,dt);leg.userData.knee.rotation.x=THREE.MathUtils.damp(leg.userData.knee.rotation.x,0,10,dt);});arms.forEach(arm=>{arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,0,10,dt);arm.userData.elbow.rotation.x=THREE.MathUtils.damp(arm.userData.elbow.rotation.x,0,10,dt);});torso.position.y=THREE.MathUtils.damp(torso.position.y,1,10,dt);}if(pose==='sit'){
    let hop=0,flight=0,landing=0;
    if(sitMotion){
     sitMotion.elapsed=Math.min(sitMotion.elapsed+dt,sitMotion.duration);
     const t=sitMotion.elapsed/sitMotion.duration;
     const crouch=Math.max(0,1-t/.2);
     flight=THREE.MathUtils.clamp((t-.16)/.66,0,1);
     landing=THREE.MathUtils.clamp((t-.78)/.22,0,1);
     const travel=THREE.MathUtils.clamp((t-.12)/.82,0,1),eased=travel*travel*(3-2*travel);
     avatar.position.x=THREE.MathUtils.lerp(sitMotion.startX,sitMotion.targetX,eased);
     avatar.position.z=THREE.MathUtils.lerp(sitMotion.startZ,sitMotion.targetZ,eased);
     avatar.rotation.y=THREE.MathUtils.lerp(sitMotion.startRotation,sitMotion.targetRotation,eased);
     const jumpArc=Math.sin(Math.PI*flight)*.48;
     const crouchDrop=crouch*.13;
     const landDip=landing<1?Math.sin(landing*Math.PI)*.055:0;
     avatar.position.y=Math.max(0,sitMotion.seatHeight*eased+jumpArc-crouchDrop-landDip);
     hop=1;
     if(t>=1){avatar.position.y=sitMotion.seatHeight;sitMotion=null;hop=0;}
    }
    const breath=Math.sin(frame*1.7)*.009,settle=Math.sin(frame*.8)*.006;
    if(!sitMotion)avatar.position.y=THREE.MathUtils.damp(avatar.position.y,.08+breath,7,dt);
    avatar.rotation.z=THREE.MathUtils.damp(avatar.rotation.z,0,6,dt);
    const crouchBlend=sitMotion?Math.max(0,1-sitMotion.elapsed/sitMotion.duration/.2):0;
    const sitBlend=sitMotion?THREE.MathUtils.clamp((sitMotion.elapsed/sitMotion.duration-.2)/.8,0,1):1;
    torso.position.y=THREE.MathUtils.damp(torso.position.y,1.28-crouchBlend*.08+breath,8,dt);
    torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,sitMotion?(-.18*(1-flight)+.08*flight*(1-landing)):-.045+settle,8,dt);
    head.position.y=THREE.MathUtils.damp(head.position.y,1.87+breath,7,dt);hairCap.position.y=THREE.MathUtils.damp(hairCap.position.y,1.97+breath,7,dt);fringe.position.y=THREE.MathUtils.damp(fringe.position.y,1.95+breath,7,dt);faceDetails.forEach((part,i)=>{const base=[1.88,1.945,1.88,1.945,1.845,1.795][i];part.position.y=THREE.MathUtils.damp(part.position.y,base+breath,7,dt);});
    legs.forEach((leg,i)=>{
     leg.position.y=THREE.MathUtils.damp(leg.position.y,.76,8,dt);leg.userData.knee.userData.shin.scale.y=THREE.MathUtils.damp(leg.userData.knee.userData.shin.scale.y,1.35,8,dt);leg.userData.knee.userData.foot.position.y=THREE.MathUtils.damp(leg.userData.knee.userData.foot.position.y,-.42,8,dt);
     const legTarget=sitMotion?THREE.MathUtils.lerp(-.15,-1.48,sitBlend):-1.48;
     const kneeTarget=sitMotion?THREE.MathUtils.lerp(.2,1.45,sitBlend):1.45;
     leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,legTarget,8,dt);
     leg.rotation.z=THREE.MathUtils.damp(leg.rotation.z,i===0?-.035:.035,7,dt);
     leg.userData.knee.rotation.x=THREE.MathUtils.damp(leg.userData.knee.rotation.x,kneeTarget,8,dt);
    });
    arms.forEach((arm,i)=>{
     arm.position.y=THREE.MathUtils.damp(arm.position.y,1.4,8,dt);
     const armTarget=sitMotion?(-.9+Math.sin(sitMotion.elapsed*9+i*Math.PI)*.05*(1-landing)):-.58+Math.sin(frame*1.4+i)*.012;
     arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,armTarget,8,dt);
     arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,sitMotion?(i===0?-.24:.24):(i===0?-.1:.1),7,dt);
     arm.userData.elbow.rotation.x=THREE.MathUtils.damp(arm.userData.elbow.rotation.x,sitMotion?-.72:-.55,8,dt);
    });
   }else if(pose==='sleep'){avatar.position.y=THREE.MathUtils.damp(avatar.position.y,.05,5,dt);avatar.rotation.z=THREE.MathUtils.damp(avatar.rotation.z,1.42,5,dt);legs.forEach(leg=>{leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,0,5,dt);leg.userData.knee.rotation.x=THREE.MathUtils.damp(leg.userData.knee.rotation.x,0,5,dt);});arms.forEach(arm=>{arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,.15,5,dt);arm.userData.elbow.rotation.x=THREE.MathUtils.damp(arm.userData.elbow.rotation.x,0,5,dt);});}else if(pose==='cook'){avatar.position.y=THREE.MathUtils.damp(avatar.position.y,0,7,dt);avatar.rotation.z=THREE.MathUtils.damp(avatar.rotation.z,0,7,dt);arms.forEach(arm=>arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-1.0+Math.sin(frame*4)*.12,8,dt));}else{avatar.position.y=THREE.MathUtils.damp(avatar.position.y,0,7,dt);avatar.rotation.z=THREE.MathUtils.damp(avatar.rotation.z,0,7,dt);torso.position.y=THREE.MathUtils.damp(torso.position.y,1,8,dt);torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,0,8,dt);head.position.y=THREE.MathUtils.damp(head.position.y,1.58,8,dt);hairCap.position.y=THREE.MathUtils.damp(hairCap.position.y,1.68,8,dt);fringe.position.y=THREE.MathUtils.damp(fringe.position.y,1.66,8,dt);faceDetails.forEach((part,i)=>{const base=[1.59,1.655,1.59,1.655,1.555,1.505][i];part.position.y=THREE.MathUtils.damp(part.position.y,base,8,dt);});legs.forEach(leg=>{leg.position.y=THREE.MathUtils.damp(leg.position.y,.68,8,dt);leg.userData.knee.userData.shin.scale.y=THREE.MathUtils.damp(leg.userData.knee.userData.shin.scale.y,1,8,dt);leg.userData.knee.userData.foot.position.y=THREE.MathUtils.damp(leg.userData.knee.userData.foot.position.y,-.28,8,dt);});arms.forEach(arm=>arm.position.y=THREE.MathUtils.damp(arm.position.y,1.24,8,dt));legs.forEach(leg=>leg.rotation.z=THREE.MathUtils.damp(leg.rotation.z,0,8,dt));if(pose==='idle'){arms.forEach((arm,i)=>{arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,Math.sin(frame*1.15+i*Math.PI)*.018,5,dt);arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,(i===0?-.025:.025)+Math.sin(frame*.8+i)*.012,5,dt);});torso.position.y=THREE.MathUtils.damp(torso.position.y,1+Math.sin(frame*1.8)*.012,5,dt);head.position.y=THREE.MathUtils.damp(head.position.y,1.58+Math.sin(frame*1.8+.4)*.009,5,dt);hairCap.position.y=THREE.MathUtils.damp(hairCap.position.y,1.68+Math.sin(frame*1.8+.4)*.009,5,dt);fringe.position.y=THREE.MathUtils.damp(fringe.position.y,1.66+Math.sin(frame*1.8+.4)*.009,5,dt);}}
   if(jumpTime>0&&pose==='idle'&&!editModeRef.current){
    jumpTime=Math.max(0,jumpTime-dt);
    const progress=1-jumpTime/.62;
    avatar.position.y=Math.sin(Math.PI*progress)*1.12;
    torso.position.y=1.04+Math.sin(Math.PI*progress)*.07;
    torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,-.12,12,dt);
    legs.forEach((leg,i)=>{leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,-.72+(i*.12),14,dt);leg.userData.knee.rotation.x=THREE.MathUtils.damp(leg.userData.knee.rotation.x,1.05,14,dt);});
    arms.forEach((arm,i)=>{arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-1.35,14,dt);arm.rotation.z=THREE.MathUtils.damp(arm.rotation.z,i===0?-.22:.22,14,dt);});
   }else if(jumpTime<=0&&pose==='idle'){
    avatar.position.y=THREE.MathUtils.damp(avatar.position.y,0,14,dt);
   }
   for(const b of butterflies){const flap=Math.sin(frame*13+b.phase)*.72;b.flutter.position.y=1.35+Math.sin(frame*2.1+b.phase)*.28;b.flutter.position.x+=Math.sin(frame*.7+b.phase)*.0008;b.flutter.rotation.y=Math.sin(frame*.9+b.phase)*.24;b.left.rotation.z=flap;b.right.rotation.z=-flap;}
   if(pet.visible){pet.position.lerp(new THREE.Vector3(avatar.position.x-.75,0,avatar.position.z+.5),.06);pet.position.y=Math.abs(Math.sin(frame*4))*.04;pet.rotation.y=avatar.rotation.y;petTailPivot.rotation.x=Math.sin(frame*5)*.38;}
   for(const door of doors){const target=door.open?Math.PI*.48:0;door.pivot.rotation.y=THREE.MathUtils.damp(door.pivot.rotation.y,target,5,dt);}
   const target=new THREE.Vector3(avatar.position.x,0,avatar.position.z);
   const camX=target.x+Math.sin(yaw)*zoom*.68,camZ=target.z+Math.cos(yaw)*zoom*.68;
   camera.position.lerp(new THREE.Vector3(camX,zoom*1.05,camZ),.08);camera.lookAt(target.x,0.35,target.z);
   renderer.render(scene,camera);
  };animate();
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(host);resize();
  api.current={avatar,house,furnitureLayer,appearance:{shirt,pants,hair,fringe,pet}};
  return()=>{active=false;observer.disconnect();window.removeEventListener('keydown',onDown);window.removeEventListener('keyup',onUp);renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointermove',pointerMove);window.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('wheel',wheel);renderer.domElement.removeEventListener('click',click);renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});};
 },[]);
 useEffect(()=>{
  const parts=api.current?.appearance;if(!parts)return;
  const hairColors={'hair-brown':0x704b36,'hair-blonde':0xd9ad55,'hair-pink':0xd98ba8,'hair-curly':0x4b3027,'hair-silver':0xb8bec9};
  const outfitColors={'outfit-basic':0x8aa67b,'outfit-hoodie':0x8294aa,'outfit-dress':0xc78da2,'outfit-suit':0x39495d,'outfit-raincoat':0xe2b64f,'outfit-overalls':0x597b9b};
  parts.hair.color.setHex(hairColors[character?.hair]||0x704b36);parts.fringe.material.color.setHex(hairColors[character?.hair]||0x704b36);
  parts.shirt.color.setHex(outfitColors[character?.outfit]||0x8aa67b);
  parts.pet.visible=!!character?.companion;
  const avatar=api.current.avatar,accessories=avatar.children.find(x=>x.userData?.accessoryGroup);
  if(accessories){while(accessories.children.length){const child=accessories.children.pop();child.traverse?.(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}}
  const add=(mesh)=>accessories?.add(mesh),key=character?.accessory;
  if(key==='hat-beret'){const m=new THREE.Mesh(new THREE.SphereGeometry(.24,16,10),material(0x9a6b83));m.scale.set(1,.35,.9);m.position.set(0,1.88,0);add(m);}
  if(key==='hat-crown'){for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),material(0xe6b65f));m.position.set(Math.sin(i*1.25)*.2,1.88,Math.cos(i*1.25)*.15);add(m);}}
  if(key==='cat-ears'){for(const x of [-.16,.16]){const m=new THREE.Mesh(new THREE.ConeGeometry(.09,.27,12),material(0x9b7c8b));m.position.set(x,1.91,0);add(m);}}
  if(key==='glasses'){for(const x of [-.09,.09]){const m=new THREE.Mesh(new THREE.TorusGeometry(.065,.012,6,16),material(0x55483c));m.position.set(x,1.59,.245);add(m);}}
  if(key==='scarf'){const m=new THREE.Mesh(new THREE.TorusGeometry(.23,.065,8,18),material(0xc78b73));m.position.y=1.25;m.rotation.x=Math.PI/2;add(m);}
  if(key==='bag'){const m=new THREE.Mesh(new THREE.BoxGeometry(.27,.34,.15),material(0x9b7959));m.position.set(.38,.95,-.1);add(m);}
 },[character]);
 useEffect(()=>{
  const layer=api.current?.furnitureLayer;if(!layer)return;
  while(layer.children.length){const child=layer.children.pop();child.traverse?.(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
  const layouts=roomLayouts||{'Living Room':items};furnitureTargets.current=[];
  for(const [roomName,list] of Object.entries(layouts)){
   const center=ROOM_CENTERS[roomName]||ROOM_CENTERS['Living Room'];
   list.forEach(it=>{
    const px=center[0]+(Number(it.x||50)-50)*.045,pz=center[1]+(Number(it.y||60)-60)*.045;
    addFurniture(layer,it.item,px,pz,Number(it.rotation||0)*Math.PI/180);if(roomName===room)furnitureTargets.current.push({uid:it.uid,item:it.item,x:px,z:pz,rotation:Number(it.rotation||0)*Math.PI/180,...footprint(it.item)});
    if(roomName===room&&it.uid===selected){const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.035,8,36),new THREE.MeshBasicMaterial({color:0x91b77c}));ring.rotation.x=Math.PI/2;ring.position.set(px,.04,pz);layer.add(ring);}
    if(roomName===room){const hit=new THREE.Mesh(new THREE.BoxGeometry(1.5,2,1.5),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(px,1,pz);hit.userData.uid=it.uid;hit.userData.furniture=true;layer.add(hit);}
   });
  }
 },[roomLayouts,items,room,selected]);
 useEffect(()=>{const actor=api.current?.avatar;if(!actor)return;const center=ROOM_CENTERS[room]||ROOM_CENTERS['Living Room'];const candidates=room==='Living Room'?[[center[0],3.7],[-4.7,3.4],[-1.4,3.4]]:room==='Bedroom'?[[3,4.0],[4.8,3.8],[1.3,3.8]]:[[3,-3.7],[4.8,-3.6],[1.3,-3.6]];const spot=candidates.find(([x,z])=>!blockedByFurniture(x,z,furnitureTargets.current));if(spot){actor.position.set(spot[0],0,spot[1]);actor.rotation.set(0,Math.PI,0);}setInteraction('');},[room]);
 const setJoy=(e)=>{const rect=e.currentTarget.getBoundingClientRect();const dx=(e.clientX-(rect.left+rect.width/2))/(rect.width/2);const dz=(e.clientY-(rect.top+rect.height/2))/(rect.height/2);const len=Math.hypot(dx,dz)||1;joy.current={x:dx/len,z:dz/len};};
 const stopJoy=()=>{joy.current={x:0,z:0};};
 return <div className="house3d-wrap">
  <div className="house3d-stage" ref={mount}/>{fullscreen&&<button type="button" className="house3d-exit-fullscreen" onClick={onToggleFullscreen}>✕ Exit full screen</button>}
  <div className="house-hud house3d-profile"><div className="profile-avatar">👩🏻</div><div className="profile-details"><b>HOMEOWNER</b><div className="vital-row"><span>❤</span><i><em className="vital-health" style={{width:vitals.health+'%'}}/></i><small>{vitals.health}</small></div><div className="vital-row"><span>🍎</span><i><em className="vital-hunger" style={{width:vitals.hunger+'%'}}/></i><small>{vitals.hunger}</small></div><div className="vital-row"><span>⚡</span><i><em className="vital-energy" style={{width:vitals.energy+'%'}}/></i><small>{vitals.energy}</small></div></div></div><div className="house-hud house3d-top"><span>🏡 {room}</span><small>WASD / arrows · Space jump · E interact</small><div className="house3d-weather">☀️ Sunny day <b>✦</b> Home sweet home</div></div>
{interaction&&<div className="house-hud house3d-interaction">✨ {interaction}</div>}
 </div>;
}
