import * as T from './vendor/three.module.min.js';
import {contact,wash,pottery,drapes} from './decor.js';
import {height} from './house.js';

export function rounded(w,h,d,r){
  const radius=Math.min(r,w/2-.001,h/2-.001,d/2-.001);
  const g=new T.BoxGeometry(1,1,1,7,7,7);
  const position=g.attributes.position, normal=g.attributes.normal;
  const half=new T.Vector3(w/2-radius,h/2-radius,d/2-radius);
  const v=new T.Vector3(),inside=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    inside.set(Math.sign(v.x)*half.x,Math.sign(v.y)*half.y,Math.sign(v.z)*half.z);
    const edge=value=>Math.sign(value)*Math.max(0,Math.abs(value)-1/14-.00001);
    n.set(edge(v.x),edge(v.y),edge(v.z)).normalize();
    v.copy(inside).addScaledVector(n,radius);
    position.setXYZ(i,v.x,v.y,v.z);normal.setXYZ(i,n.x,n.y,n.z);
  }
  return g;
}
function mesh(geometry,material,x,y,z,parent){
  const item=new T.Mesh(geometry,material);
  item.position.set(x,y,z);item.castShadow=!material.transparent;item.receiveShadow=true;parent.add(item);
  return item;
}
const material=(color,roughness=.74)=>new T.MeshStandardMaterial({color,roughness});
const cylinder=(r,h)=>new T.CylinderGeometry(r,r,h,40);

export function livingFurniture({kind,f,x,z,items,box,mat,collide,material:finish}){
  if(!['sectional','media','round','dining','fitted','island'].includes(kind))return false;
  const {h}=f;
  const w=kind==='fitted'?Math.min(f.w,.75):kind==='island'?Math.min(f.w,.64):f.w;
  const d=kind==='fitted'?Math.min(f.d,3.12):kind==='island'?Math.min(f.d,1.55):f.d;
  if(kind==='fitted'){
    // Keep the rear edge attached to the wall at any supported depth.
    x=7.36-w/2;
    z=8.14-d/2;
  }else if(kind==='island'){
    x=5.45+w/2;
    z=8.21-d/2;
  }
  const add=(dx,y,dz,w,h,d,m=finish)=>box(x+dx,y,z+dz,w,h,d,m,items);
  const soft=(dx,y,dz,w,h,d,r,m=finish)=>mesh(rounded(w,h,d,r),m,x+dx,y,z+dz,items);
  const wood=mat.oak.clone();wood.color.set('#f5e1c4');
  const stone=mat.countertop;
  const bronze=material('#6e5d45',.36);
  const glow=new T.MeshStandardMaterial({color:'#fff2d6',emissive:'#ffbc6c',emissiveIntensity:1.75});
  if(kind==='sectional'){
    contact(items,x,.026,z-.18,w*.93,d*.72,.45);
    contact(items,x-w*.32,.026,z-d*.77,w*.36,d*.87,.42);
    const chaiseW=w*.35,chaiseD=d*.81;
    const cushion=finish.clone();cushion.color.offsetHSL(.005,-.025,.045);
    soft(0,h*.23,0,w,h*.36,d,.09);
    soft(0,h*.73,d*.40,w,h*.54,d*.23,.085);
    soft(-w*.455,h*.53,-chaiseD*.32,w*.09,h*.42,d+chaiseD*.64,.075);
    soft(w*.455,h*.53,0,w*.09,h*.42,d,.075);
    soft(-w/2+chaiseW/2,h*.23,-d*.50-chaiseD/2,chaiseW,h*.36,chaiseD,.09);
    soft(-w/2+chaiseW/2+w*.037,h*.49,-d*.34-chaiseD*.47,chaiseW*.82,h*.18,chaiseD+d*.60,.085,cushion);
    for(const i of [1,2]){
      soft((i-1)*w*.28-w*.01,h*.48,-d*.055,w*.27,h*.17,d*.72,.075,cushion);
    }
    for(const i of [-1,0,1]){
      const pillow=soft(i*w*.28,h*.80,d*.20,w*.17,h*.35,d*.19,.093,i===0?cushion:finish);
      pillow.rotation.x=-.19;pillow.rotation.z=i*.24;
    }
    collide(x-w/2+chaiseW/2,z-d*.50-chaiseD/2,chaiseW,chaiseD);
  }
  if(kind==='media'){
    add(0,h*.24,0,w,h*.15,d);
    for(const sign of [-1,1])add(sign*w/6,h*.24,d/2,.006,h*.15,.005,bronze);
    wash(items,x,h*.165,3.626,w*1.29,.94,.87);
    wash(items,x,.009,z+d*.38,w*1.38,1.3,.57,0,true);
    add(0,h*.32,0,w,.022,d,wood);
    add(0,h*.165,0,w*.91,.015,.045,glow);
    add(0,h*.76,-d*.42,w*.89,h*.49,.042,mat.dark);
    const screen=new T.MeshPhysicalMaterial({color:'#252526',roughness:.18,clearcoat:1});
    add(0,h*.76,-d*.42+.026,w*.855,h*.452,.016,screen);
  }
  if(kind==='round'||kind==='dining'){
    finish.map=mat.oak.map;
    finish.color.lerp(new T.Color('#fffbef'),.64);
    contact(items,x,kind==='round'?.027:.008,z,w*.55,d*.55,.53,true);
    if(kind==='round'){
      add(.105,h+.015,.04,.235,.03,.17,mat.white);
      add(.11,h+.041,.04,.204,.023,.163,mat.trim).rotation.y=.14;
      pottery(items,x-.118,h,z-.04,.51);
    }
    const top=mesh(cylinder(.5,.052),finish,x,h-.025,z,items);
    top.scale.set(w,1,d);
    mesh(new T.CylinderGeometry(Math.min(w,d)*.15,Math.min(w,d)*.225,h-.045,32),wood,x,(h-.045)/2,z,items);
    if(kind==='dining'){
      const ceramic=material('#b9a98e',.31),stem=material('#546546'),petal=material('#eee0c7');
      mesh(new T.LatheGeometry([
        new T.Vector2(.055,0),new T.Vector2(.086,.045),new T.Vector2(.077,.115),
        new T.Vector2(.039,.178),new T.Vector2(.040,.203),new T.Vector2(.032,.203)
      ],28),ceramic,x,h,z,items);
      const bloom=new T.SphereGeometry(.037,9,7);
      for(let i=0;i<8;i++){
        const angle=i*2.39,dx=Math.sin(angle)*(.044+i*.007),dz=Math.cos(angle)*(.044+i*.007);
        const length=.20+i*.011;
        const stalk=mesh(cylinder(.003,length),stem,x+dx*.49,h+.15+length/2,z+dz*.49,items);
        stalk.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,length,dz).normalize());
        for(let j=0;j<3;j++)
          mesh(bloom,petal,x+dx+Math.cos(j*2.09)*.023,h+.15+length+j*.010,z+dz+Math.sin(j*2.09)*.023,items);
      }
      const linen=mat.fabric.clone();linen.color.set('#d4c8b3');
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3,group=new T.Group();
        group.position.set(x+Math.sin(angle)*(w*.5+.092),0,z+Math.cos(angle)*(d*.5+.092));
        group.rotation.y=angle;items.add(group);
        contact(group,0,.006,0,.46,.43,.27,true);
        mesh(rounded(.42,.10,.41,.068),linen,0,.46,0,group);
        const shell=rounded(.44,.364,.088,.043),pos=shell.attributes.position;
        for(let j=0;j<pos.count;j++)pos.setZ(j,pos.getZ(j)-1.81*pos.getX(j)**2);
        shell.computeVertexNormals();
        const back=mesh(shell,linen,0,.66,.20,group);
        back.rotation.x=.12;
        for(const a of [-1,1])for(const b of [-1,1])
          mesh(cylinder(.017,.42),wood,a*.145,.22,b*.14,group);
      }
    }
  }
  if(kind==='fitted'||kind==='island'){
    const fitted=kind==='fitted';
    add(0,h*.046,0,w*.87,h*.09,d*.96,mat.dark);
    add(0,h*.52,0,w*.95,h*.82,d,finish);
    add(0,h-.02,0,w+.038,.046,d+.042,stone);
    const bays=fitted?6:3;
    for(let i=0;i<bays;i++){
      const dz=(i+.5)*d/bays-d/2;
      add(-w*.475,h*.52,dz,.026,h*.80,d/bays-.009);
      if(fitted&&h<height-.56){
        add(w*.125,(height+h)*.5+.25,dz,w*.72,Math.max(.05,height-h-.52),d/bays-.012);
        add(-w*.205,h+.51,dz,.026,.014,d/bays-.012,glow);
      }
    }
    wash(items,x-w*.44,.012,z,d*1.10,.96,.53,-Math.PI/2,true);
    if(fitted){
      wash(items,x+w*.345,h+.49,z,d*1.15,1.18,.88,-Math.PI/2);
      wash(items,x,h+.005,z,d*1.05,w*1.25,.25,-Math.PI/2,true);
      for(let j=0;j<3;j++){
        const dz=d*(j*.041-.035);
        mesh(cylinder(.045,.17),j===0?mat.dark:stone,x+w*.22,h+.085,z+dz,items);
        mesh(cylinder(.014,.079),bronze,x+w*.22,h+.201,z+dz,items);
      }
      if(h<height-.56)add(w*.37,h+.265,0,.018,.49,d,stone);
      add(-w*.045,h+.005,d*.24,w*.67,.016,d*.19,mat.dark);
      for(const a of [-1,1])for(const b of [-1,1]){
        const ring=mesh(new T.TorusGeometry(w*.114,.0025,6,40),mat.trim,x+a*w*.14-w*.05,h+.014,z+d*.24+b*d*.047,items);
        ring.rotation.x=Math.PI/2;
      }
      add(-w*.045,h+.005,-d*.20,w*.64,.019,d*.15,bronze);
      const faucet=mesh(new T.TorusGeometry(.082,.011,7,24,Math.PI),bronze,x+w*.16,h+.17,z-d*.20,items);
      faucet.rotation.y=Math.PI/2;
      mesh(cylinder(.012,.17),bronze,x+w*.16,h+.085,z-d*.20+.08,items);
    }else{
      pottery(items,x,h+.004,z-d*.28,.84);
      const bowl=mesh(new T.LatheGeometry([[0,0],[.062,0],[.11,.023],[.135,.069],[.129,.071],[.073,.018],[0,.016]].map(a=>new T.Vector2(...a)),36),bronze,x,h+.004,z+.08,items);
      const pear=material('#acaa54',.42);
      for(let i=0;i<6;i++)mesh(new T.SphereGeometry(.044,15,12),pear,x+Math.cos(i*1.26)*(i===5?0:.07),h+(i===5?.13:.074),bowl.position.z+Math.sin(i*1.26)*(i===5?0:.07),items);
      add(-w*.44,.072,0,.020,.019,d*.93,glow);
    }
  }
  // Decorations and dining chairs can be approached without extra collision margins.
  if(kind!=='media')collide(x,z,w,d);
  return true;
}

export function livingDetails({scene,box,mat,items}){
  const metal=material('#332c26',.36);
  const linen=mat.fabric.clone();linen.color.set('#b5a590');
  const rug=mat.fabric.clone();rug.color.set('#c6b5a1');
  const warm=new T.MeshStandardMaterial({color:'#fff3df',emissive:'#ffc78a',emissiveIntensity:1.3});
  box(2.10,.014,6.60,2.60,.022,2.42,rug,items);
  box(6.46,.006,6.68,1.80,.006,3.00,mat.tile);
  const pendantX=4.33,pendantZ=5.22;
  mesh(cylinder(.072,.02),metal,pendantX,height-.012,pendantZ,scene);
  mesh(cylinder(.008,.44),metal,pendantX,height-.22,pendantZ,scene);
  mesh(cylinder(.39,.19),linen,pendantX,height-.51,pendantZ,scene);
  mesh(cylinder(.375,.012),warm,pendantX,height-.608,pendantZ,scene);
  box(6.25,height-.009,6.16,.045,.02,3.34,metal);
  for(let i=0;i<6;i++)box(6.25,height-.018,4.76+i*.54,.020,.016,.095,warm);
  for(const x of [1.32,2.72,4.56])for(const z of [4.23,7.44])
    mesh(cylinder(.033,.014),warm,x,height-.009,z,scene);

  drapes(items,mat,3.82,3.71,1.93,0,.405);
  drapes(items,mat,.58,5.86,1.90,Math.PI/2,.41);
  pottery(items,.879,.004,4.34,1.95);
  contact(items,.879,.007,4.34,.57,.53,.58,true);
}
