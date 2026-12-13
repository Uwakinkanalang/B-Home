import React, { useMemo, useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Store, Sprout, Package, Coins, Plus, RotateCw, Trash2, ChevronRight, ShoppingBasket, Sofa, Lamp, Flower2, TreePine, DoorOpen, Maximize2 } from 'lucide-react';
import './style.css';
import bcashIcon from './assets/bcash-icon.svg';
import AuthPanel from './AuthPanel';
import House3D from './House3D';
import Garden3D from './Garden3D';
import { authClient, getAccessToken } from './auth-client';

const BHOME_API_URL = import.meta.env.VITE_BHOME_API_URL || 'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';

const catalog = [
  { id:'sofa', name:'Cozy Sofa', price:1800, icon:'🛋️', category:'Living', description:"A soft family sofa with room for everyone." },
  { id:'table', name:'Oak Coffee Table', price:900, icon:'🪵', category:'Living', description:"A warm wooden centerpiece for your living room." },
  { id:'plant', name:'Potted Plant', price:450, icon:'🪴', category:'Decor', description:"A leafy green touch to brighten any corner." },
  { id:'lamp', name:'Warm Floor Lamp', price:700, icon:'💡', category:'Decor', description:"A gentle glow for cozy evenings at home." },
  { id:'bed', name:'Cloud Bed', price:2400, icon:'🛏️', category:'Bedroom', description:"A dreamy bed for a restful night." },
  { id:'rug', name:'Soft Round Rug', price:600, icon:'🟤', category:'Decor', description:"A soft accent to tie your room together." },
  { id:'bookshelf', name:'Little Bookshelf', price:1200, icon:'📚', category:'Bedroom', description:"Keep your favorite stories close by." },
  { id:'flower', name:'Flower Vase', price:350, icon:'💐', category:'Decor', description:"Fresh flowers in a sweet little vase." },
  { id:'armchair', name:'Comfy Armchair', price:1350, icon:'🪑', category:'Living', description:"Your own comfy spot to relax." },
  { id:'mirror', name:'Vintage Mirror', price:950, icon:'🪞', category:'Decor', description:"A vintage-style mirror for your home." },
  { id:'wall-clock', name:'Little Wall Clock', price:550, icon:'🕰️', category:'Decor', description:"A charming detail for your walls." },
  { id:'dresser', name:'Wooden Dresser', price:1700, icon:'🗄️', category:'Bedroom', description:"A pretty place to store clothes and keepsakes." },
  { id:'fridge', name:'Little Fridge', price:2800, icon:'🧊', category:'Kitchen', description:"Keep groceries fresh and ready to use." },
  { id:'stove', name:'Country Stove', price:1700, icon:'🍳', category:'Kitchen', description:"Cook up something delicious." },
  { id:'counter', name:'Kitchen Counter', price:1400, icon:'🪵', category:'Kitchen', description:"Extra counter space for meal prep." },
  { id:'cabinet', name:'Pantry Cabinet', price:1200, icon:'🗄️', category:'Kitchen', description:"A handy home for pantry essentials." },
  { id:'wardrobe', name:'Wooden Wardrobe', price:1800, icon:'🚪', category:'Bedroom', description:"A roomy wardrobe for your outfits." },
  { id:'bedside-table', name:'Bedside Table', price:650, icon:'🛏️', category:'Bedroom', description:"Keep nighttime essentials close at hand." }
];
const crops = [
  { id:'carrot', name:'Carrot', seed:40, sell:110, time:'Ready in 20 sec', icon:'🥕' },
  { id:'tomato', name:'Tomato', seed:65, sell:175, time:'Ready in 35 sec', icon:'🍅' },
  { id:'strawberry', name:'Strawberry', seed:100, sell:280, time:'Ready in 50 sec', icon:'🍓', unlockLevel:2 },
  { id:'corn', name:'Sweet Corn', seed:130, sell:360, time:'Ready in 60 sec', icon:'🌽', unlockLevel:3 },
  { id:'blueberry', name:'Blueberry', seed:180, sell:500, time:'Ready in 85 sec', icon:'🫐', unlockLevel:4 },
  { id:'pumpkin', name:'Pumpkin', seed:250, sell:720, time:'Ready in 120 sec', icon:'🎃', unlockLevel:5 }
];
const recipes = [
  {id:'carrot-juice',name:'Carrot Juice',crop:'carrot',input:3,seconds:45,value:390,icon:'🧃'},
  {id:'tomato-sauce',name:'Tomato Sauce',crop:'tomato',input:3,seconds:60,value:650,icon:'🥫'},
  {id:'strawberry-jam',name:'Strawberry Jam',crop:'strawberry',input:3,seconds:90,value:1050,icon:'🍯'},
  {id:'corn-bread',name:'Corn Bread',crop:'corn',input:3,seconds:75,value:1250,icon:'🍞'},
  {id:'blueberry-jam',name:'Blueberry Jam',crop:'blueberry',input:3,seconds:90,value:1800,icon:'🫐'},
  {id:'pumpkin-pie',name:'Pumpkin Pie',crop:'pumpkin',input:3,seconds:120,value:2600,icon:'🥧'}
];
const looks = [
  {id:'hair-brown',type:'Hair',name:'Chestnut Hair',price:0,emoji:'🟤'},
  {id:'hair-blonde',type:'Hair',name:'Honey Blonde',price:650,emoji:'🌟'},
  {id:'hair-pink',type:'Hair',name:'Cotton Candy Hair',price:1200,emoji:'🌸'},
  {id:'outfit-basic',type:'Outfit',name:'Comfy Overalls',price:0,emoji:'👕'},
  {id:'outfit-hoodie',type:'Outfit',name:'Cozy Hoodie',price:900,emoji:'🧥'},
  {id:'outfit-dress',type:'Outfit',name:'Garden Dress',price:1400,emoji:'👗'},
  {id:'outfit-suit',type:'Outfit',name:'Sunday Suit',price:2200,emoji:'🤵'},
  {id:'hat-beret',type:'Accessory',name:'Cute Beret',price:500,emoji:'🎨'},
  {id:'hat-crown',type:'Accessory',name:'Flower Crown',price:750,emoji:'🌼'},
  {id:'glasses',type:'Accessory',name:'Round Glasses',price:400,emoji:'👓'},
  {id:'bag',type:'Accessory',name:'Mini Satchel',price:600,emoji:'🎒'},
  {id:'pet',type:'Companion',name:'Tiny Bunny',price:1800,emoji:'🐰'},
  {id:'hair-curly',type:'Hair',name:'Soft Curls',price:950,emoji:'🌀'},
  {id:'hair-silver',type:'Hair',name:'Moonlight Silver',price:1650,emoji:'🌙'},
  {id:'outfit-raincoat',type:'Outfit',name:'Sunny Raincoat',price:1250,emoji:'🌦️'},
  {id:'outfit-overalls',type:'Outfit',name:'Denim Overalls',price:1100,emoji:'👖'},
  {id:'cat-ears',type:'Accessory',name:'Kitty Ears',price:700,emoji:'🐱'},
  {id:'scarf',type:'Accessory',name:'Cozy Scarf',price:550,emoji:'🧣'},
  {id:'pet-cat',type:'Companion',name:'Little Calico',price:2400,emoji:'🐈'}
];
// New homes start empty: players choose and purchase every piece of furniture.
const initialItems = [];
const ROOM_OPTIONS = ['Living Room','Bedroom','Kitchen'];
function readSaved(key,fallback,parse=true){
  try{const value=localStorage.getItem(key);return value===null?fallback:(parse?JSON.parse(value):value);}catch{return fallback;}
}

const furnitureParts = {
  sofa:['back','seat','arm-left','arm-right','leg-left','leg-right'],
  table:['table-top','leg-left','leg-right','leg-back-left','leg-back-right'],
  plant:['pot','soil','leaf-a','leaf-b','leaf-c','leaf-d'],
  lamp:['lamp-base','lamp-stem','lamp-shade'],
  bed:['headboard','mattress','duvet','pillow-a','pillow-b','bed-leg-a','bed-leg-b'],
  rug:['rug-disc','rug-detail'],
  bookshelf:['shelf-frame','shelf-one','shelf-two','shelf-three','book-a','book-b','book-c'],
  flower:['vase','flower-stem-a','flower-stem-b','flower-stem-c','bloom-a','bloom-b','bloom-c'],
  armchair:['chair-back','chair-seat','chair-arm-a','chair-arm-b','chair-leg-a','chair-leg-b'],
  mirror:['mirror-frame','mirror-glass','mirror-foot'],
  'wall-clock':['clock-rim','clock-face','clock-hand-a','clock-hand-b'],
  dresser:['dresser-body','dresser-top','drawer-a','drawer-b','drawer-c','knob-a','knob-b','knob-c'],
  fridge:['fridge-body','fridge-door','fridge-handle'],
  stove:['stove-body','stove-top','burner-a','burner-b','burner-c','burner-d','oven-door'],
  counter:['counter-body','counter-top','counter-drawer-a','counter-drawer-b'],
  cabinet:['cabinet-body','cabinet-top','cabinet-door-a','cabinet-door-b','cabinet-knob-a','cabinet-knob-b'],
  wardrobe:['wardrobe-body','wardrobe-top','wardrobe-door-a','wardrobe-door-b','wardrobe-handle-a','wardrobe-handle-b'],
  'bedside-table':['nightstand-body','nightstand-top','nightstand-drawer','nightstand-knob','nightstand-leg-a','nightstand-leg-b']
};
function FurnitureModel({item,className=''}) {
  const parts=furnitureParts[item]||['model-body','model-top','model-side'];
  return <div className={'furniture-model model-'+item+' '+className} aria-hidden="true">
    <div className="model-shadow"/>
    <div className="model-solid"/>
    {parts.map(part=><i key={part} className={'model-part '+part}/>)}
  </div>;
}

function App(){
  const [tab,setTab] = useState('home');
  const [gameMenu,setGameMenu] = useState('');
  const [clock,setClock] = useState(Date.now());
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),1000);return ()=>clearInterval(timer);},[]);
  const [cash,setCash] = useState(null);
  const [items,setItems] = useState(()=>readSaved('bhome.items',initialItems));
  const [selected,setSelected] = useState(1);
  const [editMode,setEditMode] = useState(false);
  const [gameFullscreen,setGameFullscreen] = useState(false);
  const toggleGameFullscreen=async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen?.();setGameFullscreen(true);}else{await document.exitFullscreen?.();setGameFullscreen(false);}}catch{setGameFullscreen(v=>!v);}};
  useEffect(()=>{const sync=()=>setGameFullscreen(!!document.fullscreenElement);document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync);},[]);
  const [owned,setOwned] = useState(()=>readSaved('bhome.owned',[]));
  const [seeds,setSeeds] = useState(()=>readSaved('bhome.seeds',{carrot:3,tomato:1,strawberry:0}));
  const [harvest,setHarvest] = useState(()=>readSaved('bhome.harvest',{}));
  const [products,setProducts] = useState(()=>readSaved('bhome.products',{}));
  const [processing,setProcessing] = useState(()=>readSaved('bhome.processing',{}));
  const [plots,setPlots] = useState(()=>readSaved('bhome.plots',[{id:1,crop:'carrot',readyAt:Date.now()+20000},{id:2,crop:null},{id:3,crop:null},{id:4,crop:null}]));
  const [plantingPlot,setPlantingPlot] = useState(null);
  const [garden,setGarden] = useState({level:1,xp:0,expansions:0});
  const [toast,setToast] = useState('');
  const [category,setCategory] = useState('All');
  const [lookCategory,setLookCategory] = useState('All');
  const [character,setCharacter] = useState(()=>readSaved('bhome.character',{hair:'hair-brown',outfit:'outfit-basic',accessory:null,companion:null}));
  const [ownedLooks,setOwnedLooks] = useState(()=>readSaved('bhome.ownedLooks',['hair-brown','outfit-basic']));
  const [room,setRoom] = useState(()=>readSaved('bhome.room','Living Room',false));
  const [roomLayouts,setRoomLayouts] = useState(()=>readSaved('bhome.roomLayouts',{'Living Room':readSaved('bhome.items',initialItems)}));
  const [roomSwitching,setRoomSwitching] = useState(false);
  const [characterPosition,setCharacterPosition] = useState(()=>readSaved('bhome.characterPosition',{x:50,y:78}));
  const [characterFacing,setCharacterFacing] = useState(1);
  const roomSceneRef=useRef(null);
  const furnitureDragRef=useRef(null);
  const [cloudReady,setCloudReady] = useState(false);
  const [cloudSaveStatus,setCloudSaveStatus] = useState('');
  const acceptCloudState = (state)=>{
    if(!state){setCloudReady(false);setCloudSaveStatus('');setCash(null);return;}
    const layouts={};
    (state.placements||[]).forEach(p=>{
      const key=p.room_key||state.home?.active_room||'Living Room';
      if(!layouts[key])layouts[key]=[];
      layouts[key].push({uid:layouts[key].length+1,item:p.item_key,x:Number(p.x),y:Number(p.y),rotation:Number(p.rotation)});
    });
    const activeRoom=state.home?.active_room||'Living Room';
    setRoomLayouts(layouts);
    setRoom(activeRoom);
    setItems(layouts[activeRoom]||[]);
    setOwned((state.furniture||[]).filter(x=>x.quantity>0).map(x=>x.item_key));
    setOwnedLooks((state.wardrobe||[]).map(x=>x.item_key));
    setSeeds(Object.fromEntries((state.seeds||[]).map(x=>[x.crop_key,Number(x.quantity)])));
    setHarvest(Object.fromEntries((state.crops||[]).map(x=>[x.crop_key,Number(x.quantity)])));
    setProducts(Object.fromEntries((state.products||[]).map(x=>[x.product_key,Number(x.quantity)])));
    setCash(state.wallet?.bcash_balance!=null&&Number.isSafeInteger(Number(state.wallet.bcash_balance))?Number(state.wallet.bcash_balance):null);
    setProcessing(Object.fromEntries((state.processing||[]).map(x=>[x.recipe_key,{readyAt:new Date(x.ready_at).getTime()}])));
    setPlots((state.plots||[]).map(p=>({id:Number(p.plot_number),crop:p.crop_key,readyAt:p.ready_at?new Date(p.ready_at).getTime():null})));
    setGarden({level:Number(state.home?.garden_level||1),xp:Number(state.home?.garden_xp||0),expansions:Number(state.home?.garden_expansions||0)});
    if(state.character)setCharacter({hair:state.character.hair_key||'hair-brown',outfit:state.character.outfit_key||'outfit-basic',accessory:state.character.accessory_key||null,companion:state.character.companion_key||null});
    setCloudReady(true);
    setCloudSaveStatus('Cloud home loaded');
  };
  const cloudSaveQueue=useRef(Promise.resolve());
  const saveRoomLayout=(roomName,layouts,appearance)=>{
    const task=async()=>{
      const token=await getAccessToken();
      const rooms=Object.fromEntries(ROOM_OPTIONS.map(name=>[name,(layouts[name]||[]).map(i=>({item:i.item,x:i.x,y:i.y,rotation:i.rotation}))]));
      const response=await fetch(BHOME_API_URL+'/api/home/layout',{
        method:'PUT',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({
          activeRoom:roomName,
          rooms,
          character:{hair_key:appearance.hair,outfit_key:appearance.outfit,accessory_key:appearance.accessory,companion_key:appearance.companion}
        })
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||'Cloud save failed');
      return result.state;
    };
    const next=cloudSaveQueue.current.catch(()=>{}).then(task);
    cloudSaveQueue.current=next;
    return next;
  };
  const changeRoom=async(nextRoom)=>{
    if(nextRoom===room||roomSwitching)return;
    setRoomSwitching(true);
    try{
      if(cloudReady)await saveRoomLayout(room,{...roomLayouts,[room]:items},character);
      setRoomLayouts(prev=>({...prev,[room]:items}));
      setItems(roomLayouts[nextRoom]||[]);
      setSelected(null);
      setRoom(nextRoom);
    }catch(error){notify(error.message||'Could not save this room yet');}
    finally{setRoomSwitching(false);}
  };
  useEffect(()=>{
    if(!cloudReady)return;
    let cancelled=false;
    const timer=setTimeout(async()=>{
      try{
        await saveRoomLayout(room,{...roomLayouts,[room]:items},character);
        if(!cancelled)notify('Home saved to cloud');
      }catch{if(!cancelled)notify('Cloud save retry needed');}
    },650);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[cloudReady,items,room,character]);
  useEffect(()=>{
    const timer=setTimeout(()=>setRoomLayouts(prev=>({...prev,[room]:items})),120);
    return ()=>clearTimeout(timer);
  },[room,items]);
  useEffect(()=>{
    const timer=setTimeout(()=>localStorage.setItem('bhome.roomLayouts',JSON.stringify(roomLayouts)),180);
    return ()=>clearTimeout(timer);
  },[roomLayouts]);
  useEffect(()=>{localStorage.setItem('bhome.items',JSON.stringify(items));},[items]);
  useEffect(()=>{localStorage.setItem('bhome.owned',JSON.stringify(owned));},[owned]);
  useEffect(()=>{localStorage.setItem('bhome.seeds',JSON.stringify(seeds));},[seeds]);
  useEffect(()=>{localStorage.setItem('bhome.harvest',JSON.stringify(harvest));},[harvest]);
  useEffect(()=>{localStorage.setItem('bhome.products',JSON.stringify(products));},[products]);
  useEffect(()=>{localStorage.setItem('bhome.processing',JSON.stringify(processing));},[processing]);
  useEffect(()=>{localStorage.setItem('bhome.plots',JSON.stringify(plots));},[plots]);
  useEffect(()=>{localStorage.setItem('bhome.character',JSON.stringify(character));},[character]);
  useEffect(()=>{localStorage.setItem('bhome.ownedLooks',JSON.stringify(ownedLooks));},[ownedLooks]);
  useEffect(()=>{localStorage.setItem('bhome.room',room);},[room]);
  useEffect(()=>{localStorage.setItem('bhome.characterPosition',JSON.stringify(characterPosition));},[characterPosition]);

  const notify = (s)=>{setToast(s);setTimeout(()=>setToast(''),2200)};
  const moveCharacter=(dx,dy)=>{setCharacterPosition(p=>({x:Math.max(7,Math.min(93,p.x+dx)),y:Math.max(54,Math.min(93,p.y+dy))}));if(dx!==0)setCharacterFacing(dx>0?1:-1);};
  useEffect(()=>{const onKeyDown=(event)=>{if(tab!=='home'||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(event.key))return;if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;event.preventDefault();const key=event.key.toLowerCase();if(key==='arrowup'||key==='w')moveCharacter(0,-3);if(key==='arrowdown'||key==='s')moveCharacter(0,3);if(key==='arrowleft'||key==='a')moveCharacter(-3,0);if(key==='arrowright'||key==='d')moveCharacter(3,0);};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown);},[tab]);
  const moveCharacterTo=(event)=>{if(event.target.closest('.placed-item'))return;const rect=roomSceneRef.current?.getBoundingClientRect();if(!rect)return;setCharacterPosition({x:Math.max(7,Math.min(93,((event.clientX-rect.left)/rect.width)*100)),y:Math.max(54,Math.min(93,((event.clientY-rect.top)/rect.height)*100))});setCharacterFacing(event.clientX>=rect.left+rect.width/2?1:-1);};
  const selectedItem = items.find(i=>i.uid===selected);
  const itemInfo = (id)=>catalog.find(c=>c.id===id);
  const buy = (item)=>{
    if(owned.includes(item.id)){notify('Already in your furniture collection');return;}
    walletAction('buy_furniture',item.id,item.name+' purchased!');
  };
  const place = (id)=>{
    const layouts={...roomLayouts,[room]:items};
    if(Object.values(layouts).flat().some(x=>x.item===id)){
      notify('This furniture is already placed in one of your rooms.');
      return;
    }
    const free = items.length===0 ? {x:50,y:68} : {x:25+(items.length*13)%50,y:55+(items.length*11)%30};
    const uid=Date.now();setItems(v=>[...v,{uid,item:id,...free,rotation:0}]);setSelected(uid);notify('Furniture placed!');
  };
  const placeIn3D=(uid,x,y)=>setItems(v=>v.map(i=>i.uid===uid?{...i,x:Math.max(12,Math.min(88,x)),y:Math.max(48,Math.min(91,y))}:i));
  const moveSelected=(axis,delta)=>setItems(v=>v.map(i=>i.uid===selected?{...i,[axis]:Math.max(axis==='x'?12:48,Math.min(axis==='x'?88:91,i[axis]+delta))}:i));
  const rotate=()=>setItems(v=>v.map(i=>i.uid===selected?{...i,rotation:(i.rotation+45)%360}:i));
  const remove=()=>{setItems(v=>v.filter(i=>i.uid!==selected));setSelected(null);notify('Moved back to your furniture collection');};
  const startFurnitureDrag=(event,uid)=>{
    if(event.pointerType==='mouse'&&event.button!==0)return;
    const scene=roomSceneRef.current;
    if(!scene)return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    furnitureDragRef.current={uid,pointerId:event.pointerId,rect:scene.getBoundingClientRect()};
    setSelected(uid);
  };
  const moveFurnitureDrag=(event)=>{
    const drag=furnitureDragRef.current;
    if(!drag||drag.pointerId!==event.pointerId)return;
    const x=Math.max(12,Math.min(88,((event.clientX-drag.rect.left)/drag.rect.width)*100));
    const y=Math.max(48,Math.min(91,((event.clientY-drag.rect.top)/drag.rect.height)*100));
    setItems(previous=>previous.map(item=>item.uid===drag.uid?{...item,x,y}:item));
  };
  const stopFurnitureDrag=(event)=>{
    if(furnitureDragRef.current?.pointerId===event.pointerId)furnitureDragRef.current=null;
  };
  const farmAction=async(action,plotNumber,cropKey)=>{
    try{
      const tokenResult=await authClient.token();
      const token=tokenResult.data?.token;
      if(!token)throw new Error('Sign in to save your garden.');
      const response=await fetch(BHOME_API_URL+'/api/farm/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,plotNumber,cropKey})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Farm action failed');
      const state=result.state;
      setSeeds(Object.fromEntries((state.seeds||[]).map(x=>[x.crop_key,Number(x.quantity)])));
      setHarvest(Object.fromEntries((state.crops||[]).map(x=>[x.crop_key,Number(x.quantity)])));
      setPlots((state.plots||[]).map(p=>({id:Number(p.plot_number),crop:p.crop_key,readyAt:p.ready_at?new Date(p.ready_at).getTime():null})));
      setGarden({level:Number(state.home?.garden_level||1),xp:Number(state.home?.garden_xp||0),expansions:Number(state.home?.garden_expansions||0)});
      const crop=crops.find(x=>x.id===cropKey)||crops.find(x=>x.id===state.crops?.at(-1)?.crop_key);
      if(action==='plant')setPlantingPlot(null);notify(action==='plant'?(crop?.name||'Crop')+' planted!':(crop?.name||'Crop')+' harvested! Process or sell it.');
    }catch(error){notify(error.message||'Could not save garden action');}
  };
  const plant=(plotId,crop)=>{
    if(garden.level<(crop.unlockLevel||1)){notify('Reach Garden Level '+crop.unlockLevel+' to unlock '+crop.name);return;}
    if(!cloudReady){notify('Sign in to plant and save your garden');return;}
    if((seeds[crop.id]||0)<1){notify('You need more seeds');return;}
    farmAction('plant',plotId,crop.id);
  };
  const harvestPlot=(plot)=>{
    if(!cloudReady){notify('Sign in to harvest and save your garden');return;}
    farmAction('harvest',plot.id,plot.crop);
  };
  const kitchenAction=async(action,recipe)=>{
    if(!cloudReady){notify('Sign in to use the kitchen and save progress');return;}
    try{
      const tokenResult=await authClient.token();
      const token=tokenResult.data?.token;
      if(!token)throw new Error('Sign in to save kitchen progress.');
      const response=await fetch(BHOME_API_URL+'/api/kitchen/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,recipeKey:recipe.id})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Kitchen action failed');
      const state=result.state;
      setHarvest(Object.fromEntries((state.crops||[]).map(x=>[x.crop_key,Number(x.quantity)])));
      setProducts(Object.fromEntries((state.products||[]).map(x=>[x.product_key,Number(x.quantity)])));
      setProcessing(Object.fromEntries((state.processing||[]).map(x=>[x.recipe_key,{readyAt:new Date(x.ready_at).getTime()}])));
      notify(action==='start'?recipe.name+' is processing!':recipe.name+' collected!');
    }catch(error){notify(error.message||'Kitchen action failed');}
  };
  const processCrop=(recipe)=>{
    if(processing[recipe.id]){notify('This recipe is already processing.');return;}
    kitchenAction('start',recipe);
  };
  const collectProduct=(recipe)=>{
    if(!processing[recipe.id]||clock<processing[recipe.id].readyAt)return;
    kitchenAction('collect',recipe);
  };
  const walletAction=async(action,itemKey,successMessage)=>{
    if(!cloudReady){notify('Sign in and connect your Barracks Discord account first');return;}
    const pendingKey='bhome.wallet.pending:'+action+':'+itemKey;
    let requestId=localStorage.getItem(pendingKey);
    if(!requestId){requestId=crypto.randomUUID().replace(/-/g,'');localStorage.setItem(pendingKey,requestId);}
    try{
      const tokenResult=await authClient.token();
      const token=tokenResult.data?.token;
      if(!token)throw new Error('Sign in to use your Barracks wallet.');
      const response=await fetch(BHOME_API_URL+'/api/wallet/action',{
        method:'POST',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action,itemKey,requestId})
      });
      const result=await response.json();
      if(!response.ok){
        if(response.status>=400&&response.status<500&&response.status!==429)localStorage.removeItem(pendingKey);
        throw new Error(result.error||'Wallet transaction failed');
      }
      const state=result.state||{};
      setCash(Number.isSafeInteger(Number(result.wallet))?Number(result.wallet):null);
      setSeeds(Object.fromEntries((state.seeds||[]).map(x=>[x.crop_key,Number(x.quantity)])));
      setHarvest(Object.fromEntries((state.crops||[]).map(x=>[x.crop_key,Number(x.quantity)])));
      setProducts(Object.fromEntries((state.products||[]).map(x=>[x.product_key,Number(x.quantity)])));
      setPlots((state.plots||[]).map(p=>({id:Number(p.plot_number),crop:p.crop_key,readyAt:p.ready_at?new Date(p.ready_at).getTime():null})));
      setGarden({level:Number(state.home?.garden_level||1),xp:Number(state.home?.garden_xp||0),expansions:Number(state.home?.garden_expansions||0)});
      setOwned((state.furniture||[]).filter(x=>x.quantity>0).map(x=>x.item_key));
      setOwnedLooks((state.wardrobe||[]).map(x=>x.item_key));
      if(action==='buy_look'){
        const look=looks.find(x=>x.id===itemKey);
        if(look)setCharacter(v=>({...v,[look.type==='Hair'?'hair':look.type==='Outfit'?'outfit':look.type==='Companion'?'companion':'accessory']:look.id}));
      }
      localStorage.removeItem(pendingKey);
      notify(successMessage);
    }catch(error){notify(error.message||'Wallet transaction failed. Retry the same action shortly.');}
  };
  const buyGardenExpansion=()=>walletAction('buy_garden_expansion','garden-expansion','Garden expanded! Four new plots are ready.');
  const nextGardenExpansionCost=500000*(garden.expansions+1);
  const sellProduct=(recipe)=>walletAction('sell_product',recipe.id,recipe.name+' sold for bCash!');
  const sell=(crop)=>walletAction('sell_crop',crop.id,crop.name+' sold for bCash!');
  const buySeed=(crop)=>walletAction('buy_seed',crop.id,crop.name+' seed purchased!');
  const filtered = useMemo(()=>catalog.filter(c=>category==='All'||c.category===category),[category]);
  const buyLook=(look)=>{
    if(ownedLooks.includes(look.id)){equipLook(look);return;}
    walletAction('buy_look',look.id,look.name+' purchased and added to your wardrobe!');
  };
  const equipLook=(look)=>{
    setCharacter(v=>({...v,[look.type==='Hair'?'hair':look.type==='Outfit'?'outfit':look.type==='Companion'?'companion':'accessory']:look.id}));
    notify(look.name+' equipped!');
  };
  const lookEmoji=(id)=>looks.find(x=>x.id===id)?.emoji||'🐣';
  return <div className={"app-shell "+(gameFullscreen?"game-fullscreen":"")}>
    <aside className="sidebar">
      <button type="button" className="brand brand-home-button" onClick={()=>{setTab('home');setGameMenu('');}} aria-label="Enter your home"><div className="brand-mark">🏡</div><div><b>B-HOME</b><small>ENTER YOUR GAME</small></div></button>
      <div className="profile"><div className="avatar">🐣</div><div><b>My Home</b><small>Homeowner · Garden Lv. {garden.level}</small></div><span className="online-dot"/></div>
      <div className="nav-label">YOUR SPACE</div>
      {[['shop',Store,'Furniture Shop'],['farm',Sprout,'Garden & Farm'],['inventory',Package,'My Collection']].map(([id,Icon,label])=><button key={id} className={'nav-button '+(tab===id?'active':'')} onClick={()=>{setTab('home');setGameMenu(id);}}><Icon size={18}/>{label}<ChevronRight size={15} className="nav-arrow"/></button>)}
      <div className="sidebar-bottom"><div className="tip-card"><span>🌱</span><b>A little tip</b><p>Grow crops in your garden to earn bCash for your dream home.</p></div><small> B-HOME · EARLY ACCESS</small></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><div className="eyebrow">A PLACE TO CALL YOUR OWN</div><h1>{tab==='home'?'My Sweet Home':tab==='shop'?'Furniture Shop':tab==='farm'?'Garden & Farm':'My Collection'}</h1></div><div className="topbar-actions"><div className="wallet"><img className="wallet-avatar" src={bcashIcon} alt="bCash coin" /><div className="wallet-copy"><small>{cash===null?'CONNECT DISCORD FOR BCASH':'BCASH WALLET'}</small><b>{cash===null?'Not connected':'₱'+cash.toLocaleString()}</b></div></div><AuthPanel onCloudState={acceptCloudState}/></div></header>
      {<section className="content home-content">
        <div className="welcome-row"><div><h2>Welcome home! <span>☀️</span></h2><p>Make yourself comfortable. Your little world is yours to design.</p></div><button className="cream-button" onClick={()=>setGameMenu('shop')}><Store size={16}/> Decorate home</button></div>
        <div className="home-layout">
          <div className="room-card"><div className="room-toolbar"><div className="room-toolbar-title"><span className="room-dot"/><span className="room-kicker">MY HOUSE</span><b>{room}</b><span className="room-live">✦ HOME SWEET HOME</span></div><div className="room-toolbar-actions"><span className="room-item-count">✿ {roomLayouts[room]?.length||0} ITEMS</span><button type="button" onClick={toggleGameFullscreen}><Maximize2 size={15}/> Full screen</button></div></div>
            <House3D fullscreen={gameFullscreen} onToggleFullscreen={toggleGameFullscreen} room={room} roomLayouts={roomLayouts} items={items} selected={selected} onSelect={setSelected} onMove={moveSelected} onRotate={rotate} onPlace={placeIn3D} character={character} editMode={editMode} onOpenMenu={setGameMenu}/>
            <div className="room-footer"><div><b>{room}</b><small>{items.length} furniture · tap floor to walk</small></div><div className="room-dots" role="group" aria-label="Choose a room">{ROOM_OPTIONS.map((option,index)=><button key={option} type="button" className={room===option?'current':''} disabled={roomSwitching} onClick={()=>changeRoom(option)} title={option} aria-label={'Switch to '+option}><span>{['🛋️','🛏️','🍳'][index]}</span><b>{option}</b></button>)}</div></div>
          </div>
          <div className="edit-panel"><div className="panel-title"><div><span className="eyebrow">MAKE IT YOURS</span><h3>Furniture editor</h3></div><Sofa size={21}/></div><button className={editMode?"wide-soft edit-active":"cream-button"} onClick={()=>setEditMode(v=>!v)}>{editMode?"✓ Editing enabled · Done":"✎ Edit furniture"}</button>
            {selectedItem?<><div className="selected-preview"><FurnitureModel item={selectedItem.item}/><div><b>{itemInfo(selectedItem.item).name}</b><small>Selected furniture · 3D preview</small></div></div><div className="control-label">MOVE ITEM</div><div className="move-controls"><button onClick={()=>moveSelected('y',-4)}>↑</button><div><button onClick={()=>moveSelected('x',-4)}>←</button><button onClick={()=>moveSelected('y',4)}>↓</button><button onClick={()=>moveSelected('x',4)}>→</button></div></div><button className="wide-soft" onClick={rotate}><RotateCw size={16}/> Rotate furniture</button><button className="wide-danger" onClick={remove}><Trash2 size={16}/> Put back in collection</button></>:<div className="empty-selection">Tap a piece of furniture in your room to edit it.</div>}
            <div className="editor-note">✨ {editMode?"Drag furniture to reposition it, or use the controls below.":"Your furniture stays in place until you turn on Edit."}</div>
          </div>
        </div>
        <div className="bottom-cards"><button onClick={()=>setGameMenu('farm')}><span className="mini-icon green">🌻</span><div><b>Your garden</b><small>Grow crops and earn bCash</small></div><ChevronRight/></button><button onClick={()=>setGameMenu('shop')}><span className="mini-icon peach">🪑</span><div><b>Make it cozy</b><small>Find something lovely for your home</small></div><ChevronRight/></button></div>
      </section>}
      {gameMenu==='shop'&&<section className="content game-menu-overlay furniture-shop-drawer" aria-label="Furniture Shop"><div className="furniture-drawer-heading"><div><span className="eyebrow">MAKE YOUR HOME COZY</span><h2>🪑 Furniture Shop</h2><p>Choose furniture without leaving your home.</p></div><button type="button" className="furniture-drawer-close" onClick={()=>setGameMenu('')} aria-label="Close furniture shop">✕</button></div><div className="furniture-drawer-count">🧺 {owned.length} items owned</div><div className="category-tabs">{['All','Living','Bedroom','Kitchen','Decor'].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="shop-grid">{filtered.map(c=><div className={"shop-card "+(owned.includes(c.id)?"is-owned":"")} key={c.id}><div className="shop-art"><span className="shop-item-category">{c.category}</span><FurnitureModel item={c.id}/><span className="shop-item-sparkle">✦</span></div><div className="shop-info"><small className="shop-item-label">{c.category} COLLECTION</small><b>{c.name}</b><p>{c.description||'A lovely addition to your home.'}</p><div className="shop-buy"><strong>₱{c.price.toLocaleString()}</strong><button disabled={owned.includes(c.id)} onClick={()=>buy(c)}>{owned.includes(c.id)?'✓ Owned':'Get item'}</button></div></div></div>)}</div></section>}
      {gameMenu==='farm'&&<section className="content game-menu-overlay"><div className="welcome-row"><div><h2>A garden full of possibilities <span>🌷</span></h2><p>Plant seeds, harvest crops, and sell them for bCash.</p></div><div className="collection-count">🌱 Your seed pouch</div></div><div className="farm-layout"><div className="garden-card"><div className="garden-heading"><div><span className="eyebrow">OUTDOORS · LEVEL {garden.level}</span><h3>My little garden</h3><small>{garden.xp} Garden XP · {plots.length} plots</small></div><span>☁️ &nbsp; Sunny day</span></div><div className="garden-progress"><div><b>Garden Level {garden.level}</b><small>{Math.max(0,100*garden.level*garden.level-garden.xp)} XP to next level</small></div><div className="garden-progress-track"><i style={{width:Math.min(100,Math.max(0,(garden.xp-(garden.level-1)*(garden.level-1)*100)/(garden.level*garden.level*100-(garden.level-1)*(garden.level-1)*100)*100))+'%'}}/></div></div><div className="garden-field"><Garden3D plots={plots} clock={clock} onSelectPlot={setPlantingPlot} onHarvest={harvestPlot}/><div className="garden-field-legend"><span>🪴 Tap an empty bed to plant</span><span>🧺 Tap ripe crops to harvest</span></div></div>{plantingPlot!==null&&<div className="plant-picker"><div><b>🌱 Choose seeds for Plot {plantingPlot}</b><small>Select a seed from your pouch to plant in this raised bed.</small></div><div className="plant-picker-options">{crops.map(c=><button key={c.id} disabled={garden.level<(c.unlockLevel||1)||(seeds[c.id]||0)<1} onClick={()=>plant(plantingPlot,c)}><span>{c.icon}</span><b>{c.name}</b><small>×{seeds[c.id]||0} seeds</small></button>)}</div><button className="plant-picker-cancel" onClick={()=>setPlantingPlot(null)}>Cancel</button></div>}<div className="garden-expansion"><div><b>🌳 Expand your garden</b><small>Unlock 4 more plots for ₱{nextGardenExpansionCost.toLocaleString()} bCash</small></div><button disabled={!cloudReady||garden.expansions>=10} onClick={buyGardenExpansion}>{garden.expansions>=10?'Max size':'Expand'}</button></div><p className="farm-hint">🌿 Planting earns 2 XP and harvesting earns 10 XP. Keep growing to level up!</p></div><div className="farm-side"><div className="seed-card"><h3><ShoppingBasket size={18}/> Seed shop</h3>{crops.map(c=><div className="seed-row"><span>{c.icon}</span><div><b>{c.name} seeds</b><small>{garden.level<(c.unlockLevel||1)?'Unlocks at Garden Level '+c.unlockLevel:'₱'+c.seed+' each'}</small></div><button disabled={garden.level<(c.unlockLevel||1)} onClick={()=>buySeed(c)}>{garden.level<(c.unlockLevel||1)?'Locked':'Buy'}</button></div>)}</div><div className="harvest-card"><h3>🧺 Harvest basket</h3>{crops.map(c=><div className="harvest-row"><span>{c.icon} {c.name}</span><b>×{harvest[c.id]||0}</b><button disabled={!harvest[c.id]} onClick={()=>sell(c)}>Sell ₱{c.sell}</button></div>)}</div><div className="processing-card"><h3>🍳 Kitchen processing</h3><p className="processing-hint">Turn 3 harvested crops into a higher-value product.</p>{recipes.map(r=>{const job=processing[r.id];const ready=job&&clock>=job.readyAt;return <div className="recipe-row" key={r.id}><span>{r.icon}</span><div className="recipe-info"><b>{r.name}</b><small>{r.input} {r.crop} · {r.seconds}s · Sell ₱{r.value}</small>{garden.level<(crops.find(x=>x.id===r.crop)?.unlockLevel||1)&&<small>🔒 Unlocks at Garden Level {crops.find(x=>x.id===r.crop)?.unlockLevel}</small>}{job&&<small>{ready?'Ready to collect':Math.ceil((job.readyAt-clock)/1000)+' sec remaining'}</small>}</div>{job?<button disabled={!ready} onClick={()=>collectProduct(r)}>{ready?'Collect':'Working'}</button>:<button disabled={garden.level<(crops.find(x=>x.id===r.crop)?.unlockLevel||1)||(harvest[r.crop]||0)<r.input} onClick={()=>processCrop(r)}>{garden.level<(crops.find(x=>x.id===r.crop)?.unlockLevel||1)?'Locked':'Make'}</button>}</div>})}<div className="pantry-title">📦 Finished goods</div>{recipes.map(r=><div className="harvest-row" key={r.id}><span>{r.icon} {r.name}</span><b>×{products[r.id]||0}</b><button disabled={!products[r.id]} onClick={()=>sellProduct(r)}>Sell ₱{r.value}</button></div>)}</div></div></div></section>}
      {gameMenu==='inventory'&&<section className="content game-menu-overlay"><div className="welcome-row"><div><h2>All your lovely things <span>🧸</span></h2><p>Your seeds, harvest, finished goods and furniture in one place.</p></div><div className="collection-count">📦 {Object.values(seeds).reduce((a,b)=>a+Number(b||0),0)+Object.values(harvest).reduce((a,b)=>a+Number(b||0),0)+Object.values(products).reduce((a,b)=>a+Number(b||0),0)} farm items</div></div><div className="inventory-farm-grid"><div className="inventory-stock-card"><h3>🌱 Seed pouch</h3>{crops.map(c=><div className="inventory-stock-row" key={'seed-'+c.id}><span>{c.icon} {c.name} seeds</span><b>×{seeds[c.id]||0}</b><button onClick={()=>{setGameMenu('farm');notify('Choose a plot to plant '+c.name+'.')}}>Plant</button></div>)}</div><div className="inventory-stock-card"><h3>🧺 Harvest basket</h3>{crops.map(c=><div className="inventory-stock-row" key={'crop-'+c.id}><span>{c.icon} {c.name}</span><b>×{harvest[c.id]||0}</b><button disabled={!harvest[c.id]} onClick={()=>sell(c)}>Sell ₱{c.sell}</button></div>)}</div><div className="inventory-stock-card"><h3>🍯 Pantry & finished goods</h3>{recipes.map(r=><div className="inventory-stock-row" key={'product-'+r.id}><span>{r.icon} {r.name}</span><b>×{products[r.id]||0}</b><button disabled={!products[r.id]} onClick={()=>sellProduct(r)}>Sell ₱{r.value}</button></div>)}</div></div><div className="inventory-section-heading"><div><span className="eyebrow">YOUR HOME</span><h3>Furniture collection</h3></div><span>{owned.length} owned</span></div><div className="inventory-grid">{owned.map(id=>{const c=itemInfo(id);return c?<div className="inventory-item" key={id}><FurnitureModel item={id}/><div><b>{c.name}</b><small>{Object.values(roomLayouts).flat().some(i=>i.item===id)?'Placed in your home':'In your collection'}</small></div><button onClick={()=>{place(id);setGameMenu('')}} disabled={Object.values(roomLayouts).flat().some(i=>i.item===id)}>Place</button></div>:null})}</div></section>}
      <nav className="life-sim-dock" aria-label="Game menu">
        <button type="button" className={gameMenu==='shop'?'active':''} onClick={()=>setGameMenu(gameMenu==='shop'?'':'shop')}><span>🪑</span><b>Shop</b></button>
        <button type="button" className={gameMenu==='farm'?'active':''} onClick={()=>setGameMenu(gameMenu==='farm'?'':'farm')}><span>🌻</span><b>Garden</b></button>
        <button type="button" className={gameMenu==='inventory'?'active':''} onClick={()=>setGameMenu(gameMenu==='inventory'?'':'inventory')}><span>🎒</span><b>Collection</b></button>
        <button type="button" className={editMode?'active':''} onClick={()=>{setEditMode(v=>!v);setGameMenu('');}}><span>🔨</span><b>{editMode?'Done':'Build'}</b></button>
      </nav>
    </main>
    {toast&&<div className="toast">{toast}</div>}
  </div>
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(error => console.warn('B-Home offline support unavailable:', error));
  });
}

createRoot(document.getElementById('root')).render(<App/>);