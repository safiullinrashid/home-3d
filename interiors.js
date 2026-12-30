import * as T from './vendor/three.module.min.js';
import {height,point} from './house.js';
import {rounded} from './living.js';
import {ovalMirror} from './reflections.js';

const standard=(color,roughness=.69)=>new T.MeshStandardMaterial({color,roughness});
const metal=(color)=>new T.MeshStandardMaterial({color,metalness:.67,roughness:.27});
const glow=new T.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffbf77',emissiveIntensity:1.55});
const ivory=standard('#f2ece1',.31),brass=metal('#a6824d'),bronze=metal('#67533e');
const linen=standard('#eee6d9',.93),linenDark=standard('#b7a08a',.91);
const chrome=metal('#c7c1b6');

function surface(geometry,m,x,y,z,parent){
  const mesh=new T.Mesh(geometry,m);
  mesh.position.set(x,y,z);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;
  parent.add(mesh);return mesh;
}
function cylinder(radius,length,m,x,y,z,parent){
  return surface(new T.CylinderGeometry(radius,radius,length,20),m,x,y,z,parent);
}
function pipe(a,b,r,m,parent){
  const av=new T.Vector3(...a),bv=new T.Vector3(...b),p=av.clone().lerp(bv,.5);
  const mesh=cylinder(r,av.distanceTo(bv),m,p.x,p.y,p.z,parent);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());
}
export function interiorFurniture({kind,f,x,z,items,box,mat,collide,material}){
  const [family,facing]=kind.split('-');
  if(!['bed','cabinet','console','vanity','bath','wc','high','sauna','bench'].includes(family))return false;
  const {w,d,h}=f;
  const group=new T.Group();
  group.position.set(x,0,z);
  group.rotation.y=facing==='west'?-Math.PI/2:facing==='east'?Math.PI/2:0;
  if(family==='bed')group.rotation.y+=Math.PI;
  items.add(group);
  const add=(x,y,z,w,h,d,m=material)=>box(x,y,z,w,h,d,m,group);
  const soft=(x,y,z,w,h,d,r,m=material)=>surface(rounded(w,h,d,r),m,x,y,z,group);
  if(family==='bed'){
    soft(0,h*.36,0,w,h*.48,d,.075);
    soft(0,h*.68,0,w*.96,h*.31,d*.94,.075,linen);
    soft(0,h*.89,d*.13,w*.98,h*.17,d*.67,.065,linen);
    soft(0,h*.98,d*.31,w*.97,h*.07,d*.26,.036,linenDark);
    soft(0,(h+.63)/2,-d*.465,w,h+.63,.10,.045);
    for(const side of [-1,1]){
      const pillow=soft(side*w*.23,h*.99,-d*.30,w*.39,.145,d*.22,.060,linen);
      pillow.rotation.z=side*.09;
      add(side*w*.44,.08,d*.36,.05,.16,.05,bronze);
    }
  }
  if(family==='cabinet'||family==='console'||family==='high'){
    const base=family==='high'?1.43:family==='console'?.12:.07;
    const fronts=family==='console'?3:w>1.3?3:2;
    const frontsMaterial=family==='high'?mat.walnut:material;
    add(0,base+h/2,d*.008,w,h,d*.94,frontsMaterial);
    if(family==='console'){
      for(let i=0;i<fronts;i++)add(0,base+(i+.5)*h/fronts,d*.485,w-.02,h/fronts-.013,.025,material);
      add(0,base+h+.014,0,w+.022,.028,d+.022,ivory);
    }else{
      for(let i=0;i<fronts;i++){
        const px=w*((i+.5)/fronts-.5);
        add(px,base+h/2,d*.487,w/fronts-.009,h-.013,.033,frontsMaterial);
        add(px+w/fronts*.28,base+h*.44,d*.512,.012,.19,.021,bronze);
      }
    }
  }
  if(family==='vanity'){
    const tones=mat.walnut;
    add(0,h*.62,0,w,h*.61,d*.92,tones);
    for(const y of [.48,.72])add(0,h*y,d*.47,w*.985,h*.225,.028,tones);
    add(0,h*.89,-d*.01,w+.026,.052,d+.022,ivory);
    soft(0,h*.94,.016,w*.76,.070,d*.71,.032,ivory);
    soft(0,h*.97,.021,w*.65,.015,d*.57,.006,standard('#d7cdc1',.38));
    cylinder(.018,.138,brass,w*.25,h*.98,-d*.27,group);
    pipe([w*.25,h*1.07,-d*.27],[w*.13,h*1.07,-d*.06],.010,brass,group);
    add(0,h*.31,d*.39,w*.92,.012,.035,glow);
    const oval=new T.CircleGeometry(1,46);
    const frame=surface(oval,glow,0,1.55,-d*.49,group);frame.scale.set(w*.49,.40,1);
    const glass=ovalMirror(w*.910,.736);
    glass.position.set(0,1.55,-d*.48);group.add(glass);
  }
  if(family==='wc'){
    soft(0,h*.49,0,w*.83,h*.77,d*.77,.09,ivory);
    const bowl=soft(0,h*.87,d*.08,w,h*.34,d*.78,.10,ivory);
    bowl.scale.y=.74;
    soft(0,h*1.02,d*.08,w*.94,.038,d*.75,.018,ivory);
    add(0,1.03,-d*.47,.18,.11,.015,bronze);
  }
  if(family==='bath'){
    const sides=[[-w*.47,0,.065,d],[w*.47,0,.065,d],[0,-d*.46,w,.061],[0,d*.46,w,.061]];
    for(const [x,z,rw,rd] of sides){
      soft(x,h*.47,z,rw,h*.87,rd,.027,mat.walnut);
      soft(x*.90,h*.62,z*.89,rw*.94,h*.57,rd*.94,.021,ivory);
    }
    for(let i=0;i<Math.floor(w/.035);i++){
      const px=-w/2+.043+i*.035;
      if(px<w/2-.035)add(px,h*.43,-d*.497,.021,h*.78,.018,mat.walnut);
    }
    const rim=[[-w*.47,0,.090,d],[w*.47,0,.090,d],[0,-d*.46,w,.079],[0,d*.46,w,.079]];
    for(const [x,z,rw,rd] of rim)soft(x,h*.94,z,rw,.082,rd,.030,ivory);
    soft(0,h*.29,0,w*.91,h*.14,d*.81,.05,ivory);
    const drain=cylinder(.027,.009,chrome,w*.28,h*.371,0,group);
    drain.castShadow=false;
    add(0,.028,-d*.47,w*.87,.012,.023,glow);
    add(-w*.26,h+.70,-d*.47,w*.48,1.40,.017,mat.glass);
    add(-w*.49,h+.70,-d*.47,.022,1.40,.024,brass);
    const bx=-w*.33,bz=d*.40;
    pipe([bx,.79,bz],[bx,2.14,bz],.014,brass,group);
    pipe([bx,2.14,bz],[bx,2.14,bz-.25],.014,brass,group);
    cylinder(.103,.024,brass,bx,2.12,bz-.25,group);
    pipe([bx-.12,1.09,bz],[bx+.11,1.09,bz],.020,chrome,group);
  }
  if(family==='sauna'||family==='bench'){
    for(let i=0;i<Math.floor(w/.078);i++)
      add(-w/2+.05+i*.078,h-.025,0,.069,.056,d,mat.walnut);
    for(const side of [-1,1]) add(side*w*.37,h*.47,0,.08,h*.94,d*.71,mat.walnut);
  }
  const sideways=facing==='east'||facing==='west';
  if(family!=='high')collide(x,z,sideways?d:w,sideways?w:d);
  return true;
}

export function fittings({room,cx,cz,scene,box,mat}){
  function lamp(x,z,r=.048){
    cylinder(r+.009,.016,bronze,x,height-.009,z,scene);
    cylinder(r,.018,glow,x,height-.017,z,scene);
  }
  if([4,8,10].includes(room.id)){
    lamp(cx,cz-.54);lamp(cx,cz+.51);
    if(room.id===8){
      lamp(5.96,12.15);lamp(5.96,11.10);
    }
  }else if([6,7,9].includes(room.id)){
    cylinder(.23,.075,linen,cx,height-.050,cz,scene);
    cylinder(.211,.015,glow,cx,height-.092,cz,scene);
    const x=room.id===9?.58:10.91,z=room.id===6?9.94:room.id===7?13.18:13.25;
    for(const dz of [-.90,.90]){
      cylinder(.073,.10,bronze,x,1.48,z+dz,scene);
      cylinder(.066,.011,glow,x,1.42,z+dz,scene);
    }
  }else lamp(cx,cz,.095);
  if(room.id===10){
    const warmLight=new T.PointLight('#ffd29d',1.7,1.9);
    warmLight.position.set(.84,1.36,8.85);scene.add(warmLight);
    for(let i=0;i<14;i++){
      const y=1.30+i*.052;
      box(.67,y,9.16,.028,.025,.79,mat.walnut);
    }
  }
}

export function entranceDoor({wall,center,width,top,type,box,mat,scene}){
  const slide=type==='slide',pivot=new T.Group(),panel=new T.Group();
  const [x,z]=point(wall,center-(slide?0:width/2-.025),type==='flush'?.018:-.063);
  pivot.position.set(x,0,z);
  pivot.rotation.y=-Math.atan2(wall.dz,wall.dx);
  scene.add(pivot);pivot.add(panel);
  const offset=slide?0:(width-.048)/2;
  const finish=type==='flush'?mat.taupe:type==='outside'?mat.entryDoor:mat.white;
  box(offset,(top-.032)/2+.019,0,width-.055,top-.032,.043,finish,panel);
  for(const z of [-.029,.029]){
    const handleX=offset+width*.35*(slide?-1:1);
    box(handleX,1.02,z,.115,.029,.026,brass,panel);
  }
  if(slide){
    box(-width*.45,top+.036,0,width*1.97,.047,.045,bronze,pivot);
    pivot.position.z+=.075;
  }
  panel.traverse(mesh=>{mesh.castShadow=false;});
  const [cx,cz]=point(wall,center);
  return {panel,cx,cz,slide,width,direction:type==='out-swing'?-1:1};
}

export function updateDoors(doors,x,z,dt){
  for(const door of doors){
    const value=Math.hypot(x-door.cx,z-door.cz)<1.17?1:0;
    const was=door.slide?door.panel.position.x:door.panel.rotation.y;
    const goal=value*(door.slide?-door.width*.99:door.direction*1.54);
    const next=Math.abs(was-goal)<.003?goal:T.MathUtils.damp(was,goal,9,dt);
    if(door.slide)door.panel.position.x=next;
    else door.panel.rotation.y=next;
  }
}
