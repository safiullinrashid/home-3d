import * as T from './vendor/three.module.min.js';
import {height,point} from './house.js';
import {rounded} from './living.js';
import {contact,wash,pottery,cover,drapes} from './decor.js';
import {ovalMirror,rectangularMirror,arch} from './reflections.js';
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
      indices.push(a,a+verticesPerRing,b,b,a+verticesPerRing,b+verticesPerRing);
    }
  }
  const last=(rings.length-1)*verticesPerRing;
  for(let i=1;i<verticesPerRing-1;i++)indices.push(last,last+i+1,last+i);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const porcelain=material.clone();porcelain.side=T.DoubleSide;
  return surface(geometry,porcelain,0,0,0,parent);
}

export function interiorFurniture({doors,kind,f,x,z,items,box,mat,collide,material}){
  const [family,facing]=kind.split('-');
  if(!['desk','bed','cabinet','console','vanity','bath','wc','high','sauna','bench','dressing','laundry'].includes(family))return false;
  const {w,d,h}=f;
  const group=new T.Group();
  group.position.set(x,0,z);
  group.rotation.y=facing==='west'?-Math.PI/2:facing==='east'?Math.PI/2:facing==='south'?Math.PI:0;
  if(family==='bed')group.rotation.y+=Math.PI;
  items.add(group);
  const add=(x,y,z,w,h,d,m=material)=>box(x,y,z,w,h,d,m,group);
  const soft=(x,y,z,w,h,d,r,m=material)=>surface(rounded(w,h,d,r),m,x,y,z,group);
  if(family==='desk'){
    soft(0,h-.032,0,w,.064,d,.021);
    for(const side of [-1,1])add(side*(w/2-.046),h*.46,0,.046,h*.92,d*.92);
    soft(-w*.26,h-.144,0,w*.38,.148,d*.94,.013);
    add(-w*.26,h-.14,d*.48,.114,.009,.018,brass);
    soft(.08,.27,d/2+.11,.394,.43,.364,.099,mat.fabric);
    pottery(group,w*.33,h,-.065,.47);
    if(z<11){
      const mirror=ovalMirror(.68,.77);
      mirror.position.set(0,1.42,-d*.45);group.add(mirror);
      surface(arch(.715,.805),glow,0,1.42,-d*.48,group);
    }else{
      add(0,h+.016,0,.37,.025,.25,mat.dark);
      add(0,h+.136,-.116,.37,.25,.016,bronze).rotation.x=-.14;
      cylinder(.078,.021,brass,-Math.min(.39,w*.36),h+.011,0,group);
      cylinder(.008,.33,brass,-Math.min(.39,w*.36),h+.17,0,group);
      cylinder(.085,.096,glow,-Math.min(.39,w*.36),h+.36,0,group);
    }
  }
  if(family==='dressing'){
    openWardrobe({group,box,wood:mat.oak,finish:material,fabric:mat.fabric,w:Math.min(w,1.69),d:Math.min(d,1.48),h,collide,x,z});
    return true;
  }
  if(family==='bed'){
    const coverTone=mat.fabric.clone();
    coverTone.color.set(facing==='east'?'#9caa9c':facing==='west'?'#bb9982':'#ad9581');
    const rug=mat.fabric.clone();rug.color.set('#ccbeac');
    soft(0,.014,d*.20,w+.69,.018,d*.98,.008,rug);
    contact(group,0,.024,d*.113,w*1.03,d*.80,.48);
    soft(0,h*.36,0,w,h*.48,d,.075);
    soft(0,h*.69,0,w*.96,h*.32,d*.94,.075,linen);
    soft(0,h*.877,d*.123,w*.95,h*.153,d*.66,.061,mat.fabric);
    cover(group,w*.945,d*.69,h*1.016,d*.14,.16,mat.fabric,0);
    cover(group,w*.96,d*.252,h*1.084,d*.30,.23,coverTone,1.3);
    const seam=standard('#947f6d');
    soft(0,(h+.63)/2,-d*.462,w,h+.63,.105,.044,seam);
    for(let i=0;i<5;i++)
      soft(w*((i+.5)/5-.5),h+.18,-d*.428,w/5-.004,.89,.103,.043);
    for(const side of [-1,1]){
      const pillow=soft(side*w*.232,h*1.35,-d*.32,w*.435,.436,.198,.096,mat.fabric);
      pillow.rotation.x=-.26;pillow.rotation.z=side*.035;
      const front=soft(side*w*.21,h*1.25,-d*.225,w*.34,.305,.167,.08,side>0?linenDark:coverTone);
      front.rotation.x=-.25;front.rotation.z=-side*.084;
      add(side*w*.44,.08,d*.36,.05,.16,.05,bronze);
      if(!facing)continue;
      const px=side*(w/2+.214),pz=-d*.387;
      contact(group,px,.007,pz,.42,.42,.25);
      soft(px,.303,pz,.366,.284,.36,.018,mat.white);
      soft(px,.302,pz+.183,.354,.258,.019,.008,mat.trim);
      add(px,.35,pz+.199,.076,.01,.015,brass);
      soft(px,.452,pz,.37,.025,.366,.01,ivory);
      if(side===-1)pottery(group,px,.465,pz,.49);
      else {
        add(px,.481,pz,.226,.03,.146,coverTone);
        add(px,.507,pz,.198,.022,.13,linen).rotation.y=.14;
      }
    }
  }
  if(family==='cabinet'||family==='console'||family==='high'){
    const base=family==='high'?1.43:family==='console'?.12:.07;
    const fronts=family==='console'?3:w<.5?1:w>1.3?3:2;
    const frontsMaterial=material;
    soft(0,base+h/2,d*.008,w,h,d*.94,.013,frontsMaterial);
    if(family==='console'){
      for(let i=0;i<fronts;i++)soft(0,base+(i+.5)*h/fronts,d*.485,w-.02,h/fronts-.013,.027,.008,material);
      add(0,base+h+.014,0,w+.022,.028,d+.022,ivory);
      const diameter=Math.min(w*.57,.93);
      surface(arch(diameter+.029,diameter+.029),brass,0,1.57,-d*.48,group);
      const mirror=ovalMirror(diameter,diameter);
      mirror.position.set(0,1.57,-d*.466);group.add(mirror);
      pottery(group,w*.333,base+h+.028,0,.79);
      add(-w*.31,base+h+.052,0,.29,.046,.183,mat.trim);
      add(-w*.31,base+h+.09,0,.234,.030,.163,linen).rotation.y=.081;
      wash(group,0,.007,d*.41,w*1.15,.88,.68,0,true);
    }else{
      for(let i=0;i<fronts;i++){
        const px=w*((i+.5)/fronts-.5);
        soft(px,base+h/2,d*.487,w/fronts-.009,h-.013,.033,.011,frontsMaterial);
        add(px+w/fronts*.28,base+h*.44,d*.512,.012,.19,.021,bronze);
      }
    }
  }
  if(family==='vanity'){
    const tones=material.clone();tones.map=mat.oak.map;
    tones.color.lerp(new T.Color('#ffffff'),.63);
    add(0,h*.516,0,w,h*.562,d*.928,tones);
    for(const side of [-1,1]){
      add(w*.47*side,h*.85,0,w*.06,h*.14,d*.928,tones);
      add(0,h*.85,d*.437*side,w*.89,h*.14,d*.053,tones);
    }
    for(const y of [.40,.741])soft(0,h*y,d*.479,w*.991,h*.328,.031,.009,tones);
    porcelainBasin([
      [w+.026,d+.026,h*.92,0],[w+.025,d+.025,h-.006,0],[w+.014,d+.014,h,0],
      [w*.77,d*.62,h,.041],[w*.745,d*.595,h-.012,.041],[w*.70,d*.55,h*.91,.041],
      [w*.62,d*.46,h*.846,.041],[w*.49,d*.35,h*.838,.041]
    ],.18,ivory,group);
    cylinder(.022,.007,chrome,0,h*.844,.041,group);
    const spout=-d*.365;
    cylinder(.026,.015,brass,0,h+.008,spout,group);
    cylinder(.017,.197,brass,0,h+.098,spout,group);
    pipe([0,h+.137,spout],[0,h+.137,.002],.012,brass,group);
    cylinder(.012,.028,brass,0,h+.125,.002,group);
    add(0,h+.201,spout+.027,.026,.008,.085,brass);
    const sx=-w*.33;
    cylinder(.037,.129,mat.dark,sx,h+.065,spout,group);
    cylinder(.012,.031,brass,sx,h+.144,spout,group);
    add(sx+.014,h+.161,spout,.047,.009,.012,brass);
    pottery(group,w*.376,h,-d*.295,.43);
    soft(0,h*.122,0,w*.99,h*.24,d*.95,.009,tones);
    add(0,.026,d*.48,w*.96,.016,.018,glow);
    wash(group,0,.008,d*.40,w*1.30,1.04,.32,0,true);
    const mw=Math.min(w*.76,.62);
    wash(group,0,1.64,-d*.486,mw*1.82,2.18,.34);
    surface(arch(mw+.038,1.174),glow,0,1.64,-d*.473,group);
    surface(arch(mw+.012,1.148),brass,0,1.64,-d*.457,group);
    const glass=ovalMirror(mw,1.136);
    glass.position.set(0,1.64,-d*.442);group.add(glass);
    pipe([w*.088,h*.84,d*.59],[w*.442,h*.84,d*.59],.009,brass,group);
    for(const px of [.088,.442])add(w*px,h*.84,d*.545,.015,.022,.07,brass);
    soft(w*.26,h*.645,d*.606,w*.27,h*.42,.041,.018,mat.fabric);
  }
  if(family==='wc'){
    material.roughness=.21;
    porcelainBasin([
      [w*.61,d*.62,h*.26,-d*.161],[w*.76,d*.78,h*.34,-d*.094],
      [w*.93,d*.95,h*.53,-d*.019],[w,d,h*.81,0],[w,d,h*.89,0],
      [w*.96,d*.99,h*.91,0]
    ],.925,material,group);
    porcelainBasin([[w*.95,d*.94,h*.91,d*.02],[w*.97,d*.959,h*.943,d*.02],
      [w*.968,d*.955,h,d*.02],[w*.91,d*.92,h+.008,d*.02]],.948,ivory,group);
    add(0,1.03,-d*.53,.203,.127,.018,brass);
    for(const sign of [-1,1]){
      const key=cylinder(sign>0?.023:.033,.014,bronze,.044*sign,1.03,-d*.509,group);
      key.rotation.x=Math.PI/2;
    }
  }
  if(family==='bath'){
    material.roughness=.28;
    const sides=[[-w*.47,0,.065,d],[w*.47,0,.065,d],[0,-d*.46,w,.061],[0,d*.46,w,.061]];
    for(const [x,z,rw,rd] of sides)soft(x,h*.43,z,rw,h*.77,rd,.026,mat.oak);
    for(let i=0;i<Math.floor(w/.025);i++){
      const px=-w/2+.043+i*.025;
      if(px<w/2-.035)add(px,h*.43,-d*.497,.016,h*.78,.014,mat.oak);
    }
    porcelainBasin([
      [w*.985,d*.99,h*.82,0],[w,d,h*.92,0],[w*.985,d*.985,h,0],
      [w*.91,d*.79,h,.013],[w*.84,d*.70,h*.90,.014],
      [w*.70,d*.55,h*.44,.018],[w*.59,d*.47,h*.37,.022]
    ],.36,material,group);
    cylinder(.023,.007,chrome,w*.23,h*.378,.022,group);
    add(0,.028,-d*.47,w*.87,.012,.023,glow);
    add(-w*.25,h+.88,-d*.46,w*.49,1.76,.013,mat.glass);
    add(-w*.006,h+.88,-d*.46,.017,1.76,.021,brass);
    add(w*.49,h+.88,0,.014,1.76,d*.93,mat.glass);
    add(w*.49,h+.88,d*.456,.019,1.76,.019,brass);
    const hinge=new T.Group();
    hinge.position.set(w*.488,h,-d*.46);group.add(hinge);
    box(-w*.244,.88,0,w*.484,1.76,.014,mat.glass,hinge);
    box(-w*.472,.88,0,.012,1.76,.018,brass,hinge);
    box(-w*.419,.63,-.028,.018,.23,.043,brass,hinge);
    doors.push({panel:hinge,cx:x+w*.21,cz:z-d*.46,range:.85,direction:-1,open:false});
    const bx=-w*.33,bz=d*.40;
    pipe([bx,.79,bz],[bx,2.14,bz],.014,brass,group);
    pipe([bx,2.14,bz],[bx,2.14,bz-.25],.014,brass,group);
    cylinder(.103,.024,brass,bx,2.12,bz-.25,group);
    pipe([bx-.12,1.09,bz],[bx+.11,1.09,bz],.020,brass,group);
    const hose=new T.CatmullRomCurve3([[bx+.09,1.08,bz],[bx+.12,.79,bz-.04],[bx+.27,.68,bz-.065],
      [bx+.21,1.17,bz-.08],[bx+.145,1.56,bz-.09]].map(v=>new T.Vector3(...v)));
    surface(new T.TubeGeometry(hose,42,.008,8,false),brass,0,0,0,group);
    pipe([bx+.145,1.56,bz-.09],[bx+.089,1.76,bz-.15],.018,brass,group);
    const head=cylinder(.051,.021,brass,bx+.085,1.766,bz-.15,group);
    head.rotation.x=1.05;
    pipe([bx,1.60,bz],[bx+.133,1.60,bz-.10],.013,brass,group);
    wash(group,0,.009,-d*.48,w*1.15,.84,.38,0,true);
  }
  if(family==='laundry'){
    soft(0,h-.024,0,w,.048,d,.012,mat.countertop);
    soft(0,h*.47,0,w*.95,h*.91,d*.95,.018);
    const radius=Math.min(w*.33,h*.237);
    for(const [r,m,oz] of [[1,mat.dark,.48],[.94,chrome,.492],[.84,mat.dark,.505],[.68,mat.atticGlass,.52]]){
      const disk=cylinder(radius*r,.023,m,0,h*.457,d*oz,group);disk.rotation.x=Math.PI/2;
    }
    add(w*.21,h*.811,d*.483,w*.37,h*.089,.014,mat.dark);
    cylinder(.039,.03,chrome,-w*.31,h*.813,d*.50,group).rotation.x=Math.PI/2;
  }
  if(family==='sauna'||family==='bench'){
    wash(group,0,.01,0,w*1.28,d*1.68,.56,0,true);
    material.map=mat.oak.map;
    material.color.lerp(new T.Color('#ffffff'),.49);
    for(let i=0;i<Math.floor(w/.078);i++)
      add(-w/2+.05+i*.078,h-.025,0,.069,.056,d,material);
    for(const side of [-1,1]) add(side*w*.37,h*.47,0,.08,h*.94,d*.71,mat.oak);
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
    const master=room.id===6;
    const west=room.id===9;
    const x=west?.76:10.76,z=room.id===7?13.19:13.26;
    const lights=master?[[8.756,10.56]]:[[x,z-1.014],[x,z+1.014]];
    for(const [lx,lz] of lights){
      cylinder(.052,.031,bronze,lx,height-.016,lz,scene);
      cylinder(.004,1.29,bronze,lx,2.035,lz,scene);
      cylinder(.041,.185,brass,lx,1.40,lz,scene);
      surface(new T.SphereGeometry(.089,24,16),glow,lx,1.246,lz,scene);
      wash(scene,master?lx:west?.505:11.015,1.236,master?10.825:lz,.72,1.74,.47,
        master?Math.PI:west?Math.PI/2:-Math.PI/2);
    }
    const offset=west?.5:11.02;
    const backing=new T.Group();items.add(backing);
    backing.position.set(master?9.87:offset,0,master?10.83:z);
    backing.rotation.y=master?Math.PI:west?Math.PI/2:-Math.PI/2;
    const panel=standard(master?'#bbab98':west?'#c6af9b':'#a9afa4');
    const width=master?1.86:1.67;
    box(0,1.35,.004,width,2.7,.008,panel,backing);
    for(const sign of [-1,1]){
      for(let i=0;i<8;i++)box(sign*(width/2+.014+i*.026),1.35,.012,.017,2.70,.022,mat.oak,backing);
      box(sign*(width/2-.012),1.35,.01,.009,2.7,.007,brass,backing);
    }
    for(let i=-1;i<=1;i++)box(i*width/4,1.94,.008,.004,1.52,.004,linenDark,backing);
    wash(backing,0,2.69,.028,width*1.5,1.78,.30);
    if(master)drapes(items,mat,10.95,8.93,1.85,-Math.PI/2);
    else drapes(items,mat,west?2.34:9.4,west?14.49:14.42,1.85,Math.PI);
  }else lamp(cx,cz,.095);
  if(room.id===8){
    // The short right return runs from the bedroom jamb (12.63) to the corner (13.00).
    box(7.273,.53,12.815,.154,.98,.324,mat.trim,items);
    for(let i=0;i<8;i++)box(7.189,.53,12.675+i*.04,.018,.89,.021,mat.white,items);
    box(7.262,1.027,12.815,.181,.019,.334,mat.white,items);
    for(const y of [1.39,1.83]){
      box(6.915,y,12.906,.81,.44,.17,mat.white,items);
      box(6.915,y,12.818,.796,.006,.009,brass,items);
    }
    box(6.915,1.61,12.818,.81,.004,.009,mat.trim,items);
    wash(items,7.175,1.035,12.815,.34,.39,.33,-Math.PI/2,true);
  }
  if(room.id===3){
    // Boiler and hot-water cylinder on opposing walls, clear of the window.
    const x=10.32;
    surface(rounded(.56,.82,.33,.041),mat.white,x,1.59,5.06,items);
    box(x,1.36,4.888,.34,.102,.016,mat.dark,items);
    for(const sign of [-1,1])pipe([x+sign*.116,1.36,4.88],[x+sign*.116,1.36,4.859],.024,chrome,items);
    cylinder(.071,.70,mat.trim,x,2.35,5.06,items);
    cylinder(.231,.95,ivory,x,1.62,3.682,items);
    for(const y of [1.145,2.095]){
      const cap=surface(new T.SphereGeometry(.231,32,14),ivory,x,y,3.682,items);
      cap.scale.y=.39;
    }
    box(x,1.40,3.912,.128,.09,.014,bronze,items);
    for(const sign of [-1,1]){
      cylinder(.015,.39,chrome,x+.094*sign,.99,5.13,items);
      cylinder(.015,.31,chrome,x+.085*sign,.93,3.66,items);
    }
  }
  if(room.id===2){
    const wet=box(8.83,1.35,3.243,1.38,2.7,.012,mat.marble);
    wet.geometry.attributes.uv1.array.fill(.5);
    pipe([8.78,2.16,3.23],[8.78,2.16,2.89],.015,brass,scene);
    cylinder(.122,.023,brass,8.78,2.144,2.89,scene);
    pipe([8.78,1.09,3.24],[8.78,1.09,3.18],.043,brass,scene);
    box(8.78,.008,3.055,.57,.009,.046,bronze);
    wash(scene,8.82,2.66,3.23,1.58,1.47,.53);
    const ash=mat.oak.clone();ash.color.set('#f8ebd9');
    const seam=standard('#947864');
    for(let i=0;i<22;i++){
      const y=.061+i*.122;
      box(9.565,y,.504,2.95,.121,.008,ash);
      box(11.034,y,1.875,.012,.121,2.75,ash);
      box(9.565,y+.058,.511,2.95,.003,.006,seam);
      box(11.025,y+.058,1.875,.005,.003,2.75,seam);
    }
    for(let i=0;i<3;i++)box(9.57,1.227+.146*i,.584,2.43,.123,.052,ash,items);
    box(9.57,1.571,.568,2.37,.009,.02,glow,items);
    wash(items,9.57,1.58,.519,2.91,1.55,.51);
    for(let i=0;i<3;i++)surface(rounded(.42,.075,.29,.036),i===1?linenDark:linen,10.33,1.081+i*.071,.87,items);
  }
  if(room.id===1){
    drapes(items,mat,6.76,.576,.85,0,.196);
    pottery(items,7.605,.005,.89,1.55);
    for(let i=0;i<5;i++){
      box(6.39+i*.26,1.65,3.213,.024,.094,.068,brass,items);
      box(6.39+i*.26,1.697,3.189,.028,.052,.026,brass,items);
    }
    box(6.91,1.65,3.234,1.42,.124,.024,mat.trim,items);
    for(let i=0;i<2;i++)surface(rounded(.35,.069,.29,.032),i?linenDark:linen,7.24,.519+i*.068,2.95,items);
    wash(items,6.91,.013,2.82,1.62,.92,.35,0,true);
  }
  if(room.id===10){
    const warmLight=new T.PointLight('#ffd29d',1.7,1.9);
    warmLight.position.set(.84,1.36,8.85);scene.add(warmLight);
    wash(scene,.64,.008,9.16,1.04,.89,.60,Math.PI/2,true);
    const shade=mat.fabric.clone();shade.color.set('#b5a28c');
    box(.633,1.936,9.16,.024,.826,.84,shade);
    for(let i=0;i<4;i++)surface(rounded(.063,.075,.84,.03),shade,.65,1.49+i*.066,9.16,scene);
    box(.591,.40,9.16,.022,.78,.85,mat.oak);
    for(let i=0;i<23;i++)box(.615,.40,8.755+i*.036,.050,.77,.017,mat.oak);
    box(.624,.787,9.16,.034,.012,.82,glow);
    box(.627,.033,9.16,.031,.013,.82,glow);

    const matFabric=mat.fabric.clone();matFabric.color.set('#d7c6ae');matFabric.roughness=1;
    surface(rounded(1.02,.022,.49,.010),matFabric,1.96,.015,9.38,items);
    const vaseGeometry=new T.LatheGeometry([
      new T.Vector2(.055,0),new T.Vector2(.071,.030),new T.Vector2(.079,.12),
      new T.Vector2(.053,.21),new T.Vector2(.044,.239),new T.Vector2(.037,.24)
    ],24);
    surface(vaseGeometry,ivory,.614,.907,9.17,items);
    const twig=standard('#645e3c'),bloom=standard('#f3e7d2',.96);
    const petals=new T.IcosahedronGeometry(.044,1);
    for(let i=0;i<8;i++){
      const a=i*2.39,r=.029+i*.016, x=.614+Math.cos(a)*r,z=9.17+Math.sin(a)*r;
      const y=1.28+Math.sin(i*1.80)*.054;
      pipe([.614,1.12,9.17],[x,y,z],.0032,twig,items);
      for(let j=0;j<4;j++)surface(petals,bloom,x+Math.cos(j*1.57)*.032,y+(j%2)*.025,z+Math.sin(j*1.57)*.032,items);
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
  if(type==='terrace'){
    const leaf=width-.048;
    box(offset,top/2,0,leaf-.083,top-.14,.027,mat.glass,panel);
    for(const edge of [offset-leaf/2+.025,offset+leaf/2-.025])
      box(edge,top/2,0,.048,top-.030,.051,mat.dark,panel);
    for(const y of [.054,top-.047])
      box(offset,y,0,leaf,.073,.051,mat.dark,panel);
  }else{
    const leafWidth=width-.055,leafHeight=top-.032,centerY=leafHeight/2+.019;
    box(offset,centerY,0,leafWidth,leafHeight,.043,finish,panel);
    if(slide){
      const glass=rectangularMirror(leafWidth,leafHeight);
      glass.position.set(offset,centerY,.0225);
      panel.add(glass);
    }
  }
  for(const z of [-.029,.029]){
    const handleX=offset+width*.35*(slide?-1:1);
    box(handleX,1.02,z,.115,.029,.026,brass,panel);
  }
  if(slide){
    box(-width*.45,top+.036,0,width*1.97,.047,.045,bronze,pivot);
    pivot.position.z+=.119;
  }
  panel.traverse(mesh=>{mesh.castShadow=false;});
  const [cx,cz]=point(wall,center);
  return {panel,cx,cz,slide,width,open:false,direction:type==='out-swing'?-1:1};
}

export function updateDoors(doors,x,z,dt){
  let moving=false;
  for(const door of doors){
    const distance=Math.hypot(Math.max(0,Math.abs(x-door.cx)-(door.span??0)),z-door.cz);
    door.open=distance<(door.range??1.75)+(door.open?.20:0);
    const axis=door.lift?'x':'y';
    const was=door.slide?door.panel.position.x:door.panel.rotation[axis];
    const goal=door.open?(door.slide?-door.width*.99:door.direction*1.54):0;
    const next=Math.abs(was-goal)<.003?goal:T.MathUtils.damp(was,goal,9,dt);
    moving ||= next!==goal;
    if(door.slide)door.panel.position.x=next;
    else door.panel.rotation[axis]=next;
  }
  return moving;
}
