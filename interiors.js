import * as T from './vendor/three.module.min.js';
import {height,point} from './house.js';
import {rounded} from './living.js';
import {ovalMirror} from './reflections.js';
import {openWardrobe} from './cabinet-detail.js';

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
function porcelainBasin(rings,radius,material,parent){
  const geometry=new T.BufferGeometry(),positions=[],indices=[];
  const smoothness=10,verticesPerRing=smoothness*4;
  for(const [w,d,y,offset] of rings){
    const r=Math.min(w/2,d/2)*radius;
    const corners=[[w/2-r,d/2-r],[-w/2+r,d/2-r],[-w/2+r,-d/2+r],[w/2-r,-d/2+r]];
    corners.forEach(([cx,cz],corner)=>{
      for(let i=0;i<smoothness;i++){
        const angle=(corner+i/(smoothness-1))*Math.PI/2;
        positions.push(cx+r*Math.cos(angle),y,offset+cz+r*Math.sin(angle));
      }
    });
  }
  for(let ring=0;ring<rings.length-1;ring++){
    for(let i=0;i<verticesPerRing;i++){
      const a=ring*verticesPerRing+i,b=ring*verticesPerRing+(i+1)%verticesPerRing;
      indices.push(a,b,a+verticesPerRing,b,b+verticesPerRing,a+verticesPerRing);
    }
  }
  const last=(rings.length-1)*verticesPerRing;
  for(let i=1;i<verticesPerRing-1;i++)indices.push(last,last+i+1,last+i);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const porcelain=material.clone();porcelain.side=T.DoubleSide;
  return surface(geometry,porcelain,0,0,0,parent);
}

export function interiorFurniture({kind,f,x,z,items,box,mat,collide,material}){
  const [family,facing]=kind.split('-');
  if(!['bed','cabinet','console','vanity','bath','wc','high','sauna','bench','dressing'].includes(family))return false;
  const {w,d,h}=f;
  const group=new T.Group();
  group.position.set(x,0,z);
  group.rotation.y=facing==='west'?-Math.PI/2:facing==='east'?Math.PI/2:0;
  if(family==='bed')group.rotation.y+=Math.PI;
  items.add(group);
  const add=(x,y,z,w,h,d,m=material)=>box(x,y,z,w,h,d,m,group);
  const soft=(x,y,z,w,h,d,r,m=material)=>surface(rounded(w,h,d,r),m,x,y,z,group);
  if(family==='dressing'){
    openWardrobe({group,box,wood:mat.walnut,finish:material,fabric:mat.fabric,w:Math.min(w,1.69),d:Math.min(d,1.48),h,collide,x,z});
    return true;
  }
  if(family==='bed'){
    material.bumpMap=mat.fabric.bumpMap;material.bumpScale=.003;
    soft(0,h*.36,0,w,h*.48,d,.075);
    soft(0,h*.68,0,w*.96,h*.31,d*.94,.075,linen);
    soft(0,h*.89,d*.13,w*.98,h*.17,d*.67,.065,mat.fabric);
    soft(0,h*.98,d*.31,w*.97,h*.07,d*.26,.036,linenDark);
    soft(0,(h+.63)/2,-d*.465,w,h+.63,.10,.045);
    for(let i=0;i<7;i++)
      soft(w*((i+.5)/7-.5),h+.18,-d*.412,w/7-.009,.70,.031,.013);
    for(let i=0;i<4;i++)
      soft(w*((i+.5)/4-.5),h*.935,d*.19,w/4-.008,.021,d*.40,.009,mat.fabric);
    for(const side of [-1,1]){
      const pillow=soft(side*w*.23,h*.99,-d*.30,w*.39,.145,d*.22,.060,mat.fabric);
      pillow.rotation.z=side*.09;
      add(side*w*.44,.08,d*.36,.05,.16,.05,bronze);
    }
  }
  if(family==='cabinet'||family==='console'||family==='high'){
    const base=family==='high'?1.43:family==='console'?.12:.07;
    const fronts=family==='console'?3:w>1.3?3:2;
    const frontsMaterial=family==='high'?mat.walnut:material;
    soft(0,base+h/2,d*.008,w,h,d*.94,.013,frontsMaterial);
    if(family==='console'){
      for(let i=0;i<fronts;i++)soft(0,base+(i+.5)*h/fronts,d*.485,w-.02,h/fronts-.013,.027,.008,material);
      add(0,base+h+.014,0,w+.022,.028,d+.022,ivory);
    }else{
      for(let i=0;i<fronts;i++){
        const px=w*((i+.5)/fronts-.5);
        soft(px,base+h/2,d*.487,w/fronts-.009,h-.013,.033,.011,frontsMaterial);
        add(px+w/fronts*.28,base+h*.44,d*.512,.012,.19,.021,bronze);
      }
    }
  }
  if(family==='vanity'){
    const tones=mat.walnut;
    add(0,h*.53,0,w,h*.45,d*.92,tones);
    for(const side of [-1,1]){
      add(side*w*.471,h*.828,0,w*.056,h*.165,d*.92,tones);
      add(0,h*.828,side*d*.44,w*.90,h*.165,d*.055,tones);
    }
    for(const y of [.48,.715])add(0,h*y,d*.47,w*.985,h*.211,.028,tones);
    porcelainBasin([
      [w+.026,d+.026,h*.92,0],[w+.025,d+.025,h,.0],
      [w*.78,d*.68,h,.015],[w*.73,d*.60,h*.92,.015],
      [w*.55,d*.43,h*.80,.022]
    ],.16,ivory,group);
    cylinder(.018,.006,chrome,0,h*.807,.022,group);
    cylinder(.018,.138,brass,w*.25,h*.98,-d*.27,group);
    pipe([w*.25,h*1.07,-d*.27],[w*.13,h*1.07,-d*.06],.010,brass,group);
    add(0,h*.31,d*.39,w*.92,.012,.035,glow);
    const oval=new T.CircleGeometry(1,64);
    const frame=surface(oval,glow,0,1.65,-d*.49,group);frame.scale.set(w*.36,.51,1);
    const glass=ovalMirror(w*.660,.95);
    glass.position.set(0,1.65,-d*.48);group.add(glass);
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
    for(const [x,z,rw,rd] of sides)soft(x,h*.43,z,rw,h*.77,rd,.026,mat.walnut);
    for(let i=0;i<Math.floor(w/.025);i++){
      const px=-w/2+.043+i*.025;
      if(px<w/2-.035)add(px,h*.43,-d*.497,.016,h*.78,.014,mat.walnut);
    }
    porcelainBasin([
      [w*.985,d*.99,h*.82,0],[w,d,h*.92,0],[w*.985,d*.985,h,0],
      [w*.91,d*.79,h,.013],[w*.84,d*.70,h*.90,.014],
      [w*.70,d*.55,h*.44,.018],[w*.59,d*.47,h*.37,.022]
    ],.36,ivory,group);
    cylinder(.023,.007,chrome,w*.23,h*.378,.022,group);
    add(0,.028,-d*.47,w*.87,.012,.023,glow);
    add(-w*.25,h+.88,-d*.46,w*.49,1.76,.013,mat.glass);
    add(-w*.006,h+.88,-d*.46,.017,1.76,.021,brass);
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

export function fittings({room,cx,cz,scene,box,mat,items}){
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
    const x=room.id===9?.58:10.91,z=room.id===7?13.19:13.26;
    const lights=room.id===6?[[8.52,10.74],[10.68,10.74]]:[[x,z-.96],[x,z+.85]];
    for(const [lx,lz] of lights){
      cylinder(.073,.10,bronze,lx,1.48,lz,scene);
      cylinder(.066,.011,glow,lx,1.42,lz,scene);
    }
  }else lamp(cx,cz,.095);
  if(room.id===10){
    const warmLight=new T.PointLight('#ffd29d',1.7,1.9);
    warmLight.position.set(.84,1.36,8.85);scene.add(warmLight);
    for(let i=0;i<14;i++){
      const y=1.30+i*.052;
      box(.67,y,9.16,.028,.025,.79,mat.walnut);
    }
    box(.591,.40,9.16,.022,.78,.85,mat.walnut);
    for(let i=0;i<23;i++)box(.615,.40,8.755+i*.036,.050,.77,.017,mat.walnut);
    box(.624,.787,9.16,.034,.012,.82,glow);
    box(.627,.033,9.16,.031,.013,.82,glow);

    const matFabric=mat.fabric.clone();matFabric.color.set('#d7c6ae');matFabric.roughness=1;
    surface(rounded(1.02,.022,.49,.010),matFabric,1.96,.015,9.38,items);
    const vaseGeometry=new T.LatheGeometry([
      new T.Vector2(.055,0),new T.Vector2(.071,.030),new T.Vector2(.079,.12),
      new T.Vector2(.053,.21),new T.Vector2(.044,.239),new T.Vector2(.037,.24)
    ],24);
    surface(vaseGeometry,ivory,.74,.91,9.17,items);
    const twig=standard('#645e3c'),bloom=standard('#f3e7d2',.96);
    const petals=new T.IcosahedronGeometry(.044,1);
    for(let i=0;i<8;i++){
      const a=i*2.39,r=.029+i*.016, x=.74+Math.cos(a)*r,z=9.17+Math.sin(a)*r;
      const y=1.28+Math.sin(i*1.80)*.054;
      pipe([.74,1.12,9.17],[x,y,z],.0032,twig,items);
      for(let j=0;j<4;j++)surface(petals,bloom,x+Math.cos(j*1.57)*.032,y+(j%2)*.025,z+Math.sin(j*1.57)*.032,items);
    }
    const towelRail=new T.Group();items.add(towelRail);
    pipe([2.24,.74,8.88],[2.50,.74,8.88],.010,brass,towelRail);
    surface(rounded(.23,.265,.027,.012),matFabric,2.38,.615,8.885,towelRail);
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
  if(type==='terrace'){
    const leaf=width-.048;
    box(offset,top/2,0,leaf-.083,top-.14,.027,mat.glass,panel);
    for(const edge of [offset-leaf/2+.025,offset+leaf/2-.025])
      box(edge,top/2,0,.048,top-.030,.051,mat.dark,panel);
    for(const y of [.054,top-.047])
      box(offset,y,0,leaf,.073,.051,mat.dark,panel);
  }else{
    box(offset,(top-.032)/2+.019,0,width-.055,top-.032,.043,finish,panel);
  }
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
  return {panel,cx,cz,slide,width,open:false,direction:type==='out-swing'?-1:1};
}

export function updateDoors(doors,x,z,dt){
  for(const door of doors){
    const distance=Math.hypot(x-door.cx,z-door.cz);
    door.open=distance<(door.open?1.95:1.75);
    const was=door.slide?door.panel.position.x:door.panel.rotation.y;
    const goal=door.open?(door.slide?-door.width*.99:door.direction*1.54):0;
    const next=Math.abs(was-goal)<.003?goal:T.MathUtils.damp(was,goal,9,dt);
    if(door.slide)door.panel.position.x=next;
    else door.panel.rotation.y=next;
  }
}
