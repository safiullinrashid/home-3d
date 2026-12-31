import * as T from './vendor/three.module.min.js';
import {rooms,plot,frontage,height,wallsOf,point,furniture,doorStyle} from './house.js';
import {exterior,elevation} from './exterior.js';
import {livingFurniture,livingDetails,rounded} from './living.js';
import {pottery} from './decor.js';
import {floorReflection} from './reflections.js';
import {interiorFurniture,fittings,entranceDoor,updateDoors} from './interiors.js';
import meadowSource from './textures/meadow.jpg';
import {wallShading,wallUV,tiledSurface,tileRepeat,tileBox,addContactShadows} from './finishes.js';
import lawnSource from './textures/lawn.jpg';

import oakCrownSource from './textures/oak-crown.jpg';
import oakSwirlsSource from './textures/oak-swirls.jpg';
import brickSource from './textures/brick.jpg';
import brickHeightSource from './textures/brick-height.jpg';
import concreteSource from './textures/concrete.jpg';

const photos={};
export const textureReady=Promise.allSettled(Object.entries({
  oakCrown:oakCrownSource,oakSwirls:oakSwirlsSource,brick:brickSource,
  brickHeight:brickHeightSource,concrete:concreteSource,
  meadow:meadowSource,lawn:lawnSource
}).map(async ([name,src])=>{
  const image=new Image();
  image.src=src;
  await image.decode();
  photos[name]=image;
}));
function photo(name,color=true){
  if(!photos[name])return null;
  const map=new T.Texture(photos[name]);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=8;
  if(color)map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}


function texture(size,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  paint(canvas.getContext('2d'),size);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=8;
  return texture;
}

const plankWidth=.118;
const lengthInWidths=5;
const repeatInWidths=60;
const columnsPerRepeat=repeatInWidths/(2*lengthInWidths);
const plankRepeat=plankWidth*repeatInWidths;

function parquetTexture(relief=false){
  return texture(relief?1024:2048,(ctx,size)=>{
    ctx.scale(size/repeatInWidths,size/repeatInWidths);
    ctx.fillStyle=relief?'#404040':'#413124';
    ctx.fillRect(0,0,repeatInWidths,repeatInWidths);
    function plank(x,y,row,column,vertical){
      ctx.save();ctx.translate(x,y);
      if(vertical){ctx.translate(1,0);ctx.rotate(Math.PI/2);}
      ctx.beginPath();ctx.rect(.006,.006,lengthInWidths-.012,.988);ctx.clip();
      const rowIndex=(row+repeatInWidths)%repeatInWidths;
      const columnIndex=(column+2*columnsPerRepeat)%columnsPerRepeat;
      let seed=Math.imul(rowIndex+13,73856093)^Math.imul(columnIndex+1,19349663)^(vertical?83492791:0);
      const random=()=>{
        seed=(Math.imul(seed,1664525)+1013904223)|0;
        return (seed>>>0)/4294967296;
      };
      if(relief){
        ctx.fillStyle='#dedede';ctx.fillRect(0,0,lengthInWidths,1);
      }else{
        const crown=random()<.60;
        const grain=crown?photos.oakCrown:photos.oakSwirls;
        if(grain){
          const sw=grain.width*(crown?.13+random()*.08:.59+random()*.24);
          const sh=grain.height*(crown?.42+random()*.23:.16+random()*.09);
          const sx=random()*(grain.width-sw),sy=random()*(grain.height-sh);
          ctx.save();
          if(random()<.5){ctx.translate(lengthInWidths,0);ctx.scale(-1,1);}
          if(random()<.5){ctx.translate(0,1);ctx.scale(1,-1);}
          if(crown){
            ctx.translate(0,1);ctx.rotate(-Math.PI/2);
            ctx.drawImage(grain,sx,sy,sw,sh,0,0,1,lengthInWidths);
          }else{
            ctx.drawImage(grain,sx,sy,sw,sh,0,0,lengthInWidths,1);
          }
          ctx.restore();
          const tone=random()-.47;
          ctx.fillStyle=tone<0?'rgba(48,34,25,'+(-tone*.19)+')':'rgba(224,195,166,'+(tone*.15)+')';
          ctx.fillRect(0,0,lengthInWidths,1);
        }else{
          ctx.fillStyle='#8c6c51';ctx.fillRect(0,0,lengthInWidths,1);
        }
      }
      ctx.restore();
    }
    for(let row=-lengthInWidths;row<repeatInWidths+lengthInWidths;row++){
      for(let column=-columnsPerRepeat-1;column<=columnsPerRepeat+1;column++){
        const x=row+2*lengthInWidths*column;
        if(x< -2*lengthInWidths||x>repeatInWidths+lengthInWidths)continue;
        plank(x,row,row,column,false);
        plank(x+lengthInWidths-1,row-lengthInWidths,row,column,true);
      }
    }
  });
}

function materials(colors) {
  const material=(color,map)=>new T.MeshStandardMaterial({color,map,roughness:.82});
  const grain=texture(256,(ctx,s)=>{
    ctx.fillStyle='#eeeeeb';ctx.fillRect(0,0,s,s);
    let seed=18;
    for(let i=0;i<6000;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      ctx.fillStyle=seed%2?'#ffffff1c':'#00000004';
      ctx.fillRect(seed%256,(seed>>>13)%256,2,2);
    }
  });
  const steel=texture(256,(ctx,s)=>{
    ctx.fillStyle='#666768';ctx.fillRect(0,0,s,s);
    for(let i=0;i<s;i+=32){
      ctx.fillStyle='#454748';ctx.fillRect(i,0,4,s);ctx.fillStyle='#888b8b';ctx.fillRect(i+4,0,3,s);
    }
  });
  const weave=texture(128,(ctx,s)=>{
    ctx.fillStyle='#b8b8b8';ctx.fillRect(0,0,s,s);
    for(let i=0;i<s;i+=4){
      ctx.fillStyle='#c9c9c9';ctx.fillRect(i,0,2,s);
      ctx.fillStyle='#939393';ctx.fillRect(0,i,s,1);
    }
    for(let x=0;x<s;x+=4)for(let y=0;y<s;y+=4){
      if((x+y)%8===0){ctx.fillStyle='#d2d2d2';ctx.fillRect(x,y,2,2);}
    }
  });
  weave.colorSpace=T.NoColorSpace;weave.repeat.set(3.2,3.2);
  const physical=(color,options)=>new T.MeshPhysicalMaterial({color,...options});
  return {wall:physical(colors.wall,{roughness:.92,bumpMap:grain,bumpScale:.0015}),
    wood:physical(new T.Color(colors.wood).multiply(new T.Color('#a88d75')),{map:parquetTexture(),bumpMap:parquetTexture(true),bumpScale:.00065,roughness:.34,clearcoat:.27,clearcoatRoughness:.33}),
    tile:tiledSurface(texture,new T.Color(colors.tile).lerp(new T.Color('#eee9df'),.38),'stone'),
    emerald:tiledSurface(texture,new T.Color(colors.shower).lerp(new T.Color('#283942'),.76),'glaze'),
    marble:tiledSurface(texture,'#fff6ed','marble'),
    countertop:physical('#e6d9c6',{map:grain,roughness:.27,clearcoat:.32}),
    fabric:physical('#ede3d4',{bumpMap:weave,bumpScale:.0018,roughness:.93,sheen:0.31,sheenColor:new T.Color('#d5c9b8')}),
    oak:physical('#ffedd3',{map:photo('oakSwirls'),roughness:.56}),
    taupe:material('#ada08e'),
    grass:physical('#82c975',{map:photo('lawn'),roughness:1}),roof:physical('#999895',{map:steel,roughness:.64,side:T.DoubleSide}),
    brick:physical('#c3b9b2',{map:photo('brick'),bumpMap:photo('brickHeight',false),bumpScale:.007,roughness:.57,clearcoat:.30,clearcoatRoughness:.48,side:T.DoubleSide}),
    baseBrick:physical('#c38f7c',{map:photo('brick'),roughness:.92}),
    concrete:physical('#c2c2bf',{map:photo('concrete'),bumpMap:grain,bumpScale:.010,roughness:1}),
    trim:material('#ddd9cf'),entryDoor:physical('#594337',{map:grain,roughness:.43}),atticGlass:physical('#7f9da8',{roughness:.15,metalness:.43}),
    white:material('#f5eee4'),dark:material('#37332e'),
    glass:physical('#a9c2c8',{transparent:true,opacity:.14,roughness:.14,metalness:.3,depthWrite:false})};
}

function daylightEnvironment(){
  const env=photo('meadow');
  if(!env)return new T.Color('#dae5e7');
  env.colorSpace=T.SRGBColorSpace;
  env.mapping=T.EquirectangularReflectionMapping;
  return env;
}

function build(state) {
  const scene=new T.Scene();
  scene.background=daylightEnvironment();
  if(scene.background.isTexture){
    scene.environment=scene.background;
    scene.environmentIntensity=.39;
    scene.background=new T.Color('#bad9ef');
    scene.backgroundBlurriness=.035;
  }
  scene.fog=new T.Fog('#bad9ef',42,82);
  const mat=materials(state.colors), obstacles=[], lightPositions=[],doors=[];
  wallShading([mat.wall,mat.marble,mat.emerald]);
  const reflection=floorReflection(scene);
  for(const material of [mat.brick,mat.glass,mat.atticGlass]){
    material.envMapIntensity=.70;
  }
  scene.add(new T.HemisphereLight('#fffaf5','#a99d90',1.28));
  const sun=new T.DirectionalLight('#fff1da',3.65);
  sun.position.set(-12,10.6,3);sun.target.position.set(5,0,7);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:15,bottom:-15,near:.5,far:48});
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.018;
  scene.add(sun,sun.target);
  function box(x,y,z,w,h,d,m,parent=scene){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    if(m.userData?.tile)tileBox(mesh.geometry);
    if(m.aoMap){
      const ambient=mesh.geometry.attributes.uv.clone();ambient.array.fill(.5);
      mesh.geometry.setAttribute('uv1',ambient);
    }
    if(m===mat.brick||m===mat.baseBrick||m===mat.roof||m===mat.concrete){
      const uv=mesh.geometry.attributes.uv;
      const widths=[d,d,w,w,w,w],heights=[h,h,d,d,h,h];
      for(let i=0;i<uv.count;i++){
        const side=Math.floor(i/4);
        uv.setXY(i,uv.getX(i)*widths[side]/1.04,uv.getY(i)*heights[side]/.94);
      }
    }
    mesh.position.set(x,y,z);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  const entrance=new T.Vector2(5.97,15.02);
  const sauna=new T.Vector2(...center(rooms.find(room=>room.id===2)));
  const towardSauna=sauna.sub(entrance).normalize();
  const across=new T.Vector2(-towardSauna.y,towardSauna.x);
  const offset=new T.Vector2();
  function floor(shape,y,m){
    const repeat=m.userData.tile?tileRepeat:1;
    const geometry=new T.ShapeGeometry(new T.Shape(shape.map(([x,z])=>new T.Vector2(x,-z))));
    geometry.rotateX(-Math.PI/2);
    const positions=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const x=positions.getX(i),z=positions.getZ(i);
      if(m===mat.wood){
        offset.set(x,z).sub(entrance);
        const along=offset.dot(towardSauna),side=offset.dot(across);
        uv.setXY(i,(along+side)*Math.SQRT1_2/plankRepeat,(side-along)*Math.SQRT1_2/plankRepeat);
      }
      else uv.setXY(i,x/repeat,z/repeat);
    }
    if(m.aoMap){
      const ambient=uv.clone();
      for(let i=0;i<uv.count;i++)ambient.setXY(i,.5,.5);
      geometry.setAttribute('uv1',ambient);
    }
    const mesh=new T.Mesh(geometry,m);
    mesh.position.y=y;mesh.receiveShadow=true;scene.add(mesh);
  }
  const collide=(x,z,w,d)=>obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  const roof=exterior({scene,box,mat,collide,doors});
  box(.13,height/2,.14,.24,height,.24,mat.brick);
  collide(.13,.14,.24,.24);
  const ceiling=new T.MeshStandardMaterial({color:'#ffffff',emissive:'#dfeaff',emissiveIntensity:.125,roughness:.91,side:T.DoubleSide});
  box(5.72,height+.04,7.51,11.44,.08,15.02,ceiling);
  const items=new T.Group();scene.add(items);
  for(const room of rooms){
    const bathroom=room.id===4||room.id===10;
    floor(room.shape,.003,bathroom?mat.marble:mat[room.finish]);
    if(!room.outside){
      for(const wall of wallsOf(room)){
        for(const opening of wall.openings.filter(o=>!o.bottom)){
          const style=doorStyle(room.id,wall.index,opening.center);
          if(!(room.id===8&&wall.index===0)&&(!style||style==='outside'||style==='terrace'))continue;
          const a=opening.center-opening.width/2,b=opening.center+opening.width/2;
          floor([point(wall,a),point(wall,b),point(wall,b,-.12),point(wall,a,-.12)],.003,room.id===1?mat.tile:mat.wood);
        }
      }
    }
    if(room.outside) continue;
    const [cx,cz]=center(room);
    if(room.id===11)livingDetails({scene,box,mat,items});
    else fittings({room,cx,cz,scene,box,mat,items});
    lightPositions.push([cx,cz]);
    for(const wall of wallsOf(room)){
      function section(from,to,bottom,top,material=mat.wall,depth=wall.depth,solid=false){
        if(to<=from) return;
        const [x,z]=point(wall,(from+to)/2,-depth/2);
        const masonry=wall.depth>.22 && depth===wall.depth && !material.transparent;
        const faces=masonry?[material,material,material,material,material,mat.brick]:material;
        const mesh=box(x,(bottom+top)/2,z,to-from,top-bottom,depth,faces);
        if(material.userData?.tile)tileBox(mesh.geometry);
        if(material.aoMap)wallUV(mesh.geometry,from,to,bottom,top,wall.size,height);
        if(masonry){
          const uv=mesh.geometry.attributes.uv;
          for(let i=20;i<24;i++)uv.setXY(i,(wall.start[0]+wall.start[1]+from+uv.getX(i)*(to-from))/1.04,(bottom+uv.getY(i)*(top-bottom))/.94);
        }
        mesh.rotation.y=-Math.atan2(wall.dz,wall.dx);
        if(material===mat.emerald||material===mat.marble){
          const uv=mesh.geometry.attributes.uv;
          for(let i=16;i<20;i++){
            const along=from+mesh.geometry.attributes.position.getX(i)+(to-from)/2;
            const y=bottom+mesh.geometry.attributes.position.getY(i)+(top-bottom)/2;
            const origin=wall.dx?wall.start[0]:wall.start[1];
            const green=material===mat.emerald;
            uv.setXY(i,(origin+along*(wall.dx||wall.dz))/(green?.08*4:tileRepeat),y/(green?.25*4:tileRepeat));
          }

        }
        if(solid){
          collide(x,z,wall.dx?to-from:depth,wall.dx?depth:to-from);
          if(bottom===0&&!bathroom){
            const [bx,bz]=point(wall,(from+to)/2,.007);
            const trim=box(bx,.045,bz,to-from,.09,.022,mat.white);
            trim.rotation.y=mesh.rotation.y;
          }
        }
      }
      const wallMat=(room.id===10&&wall.index===2)||(room.id===4&&wall.index===1)?mat.emerald:bathroom?mat.marble:mat.wall;
      const boilerPortal=(room.id===11 && wall.index===1)||(room.id===3 && wall.index===3);
      let start=0;
      for(const opening of wall.openings.sort((a,b)=>a.center-b.center)){
        const {center,width,bottom,top}=opening;
        const left=center-width/2,right=center+width/2;
        section(start,left,0,height,wallMat,wall.depth,true);
        section(left,right,top,height,wallMat);
        if(bottom){
          section(left,right,0,bottom,wallMat,wall.depth,true);
          const jamb=.057;
          function member(start,end,low,high,depth,material,position=.67){
            const [x,z]=point(wall,(start+end)/2,-wall.depth*position);
            const mesh=box(x,(low+high)/2,z,end-start,high-low,depth,material);
            mesh.rotation.y=-Math.atan2(wall.dz,wall.dx);
          }
          member(left+jamb,right-jamb,bottom+jamb,top-jamb,.018,mat.glass);
          const terrace=room.id===11&&wall.index===0;
          const frameMaterial=terrace?mat.dark:mat.trim;
          const mullions=terrace?[]:width>1.3?[left+width/3,left+width*2/3]:[center];
          for(const [a,b] of [[left,left+jamb],[right-jamb,right],...mullions.map(x=>[x-.021,x+.021])])
            member(a,b,bottom,top,.09,frameMaterial);
          member(left-.03,right+.01,bottom,bottom+jamb,wall.depth+.10,terrace?mat.marble:mat.trim,.50);
          member(left,right,top-jamb,top,.09,frameMaterial);
        } else {
          if(!boilerPortal){
            section(left,left+.026,0,top,mat.white,wall.depth);
            section(right-.026,right,0,top,mat.white,wall.depth);
            if((room.id===11&&wall.index===0)||(room.id===8&&wall.index===2))box(...doorThreshold(wall,center,width),mat.tile);
          }else if(room.id===11){
            const fullDepth=.12;
            section(left,left+.022,0,top,mat.wall,fullDepth);
            section(right-.022,right,0,top,mat.wall,fullDepth);

          }
          const type=doorStyle(room.id,wall.index,center);
          if(type)doors.push(entranceDoor({wall,center,width,top,type,box,mat,scene}));
          if(room.id===11 && wall.index===0){
            section(left,right,top-.052,top,mat.dark,.10);
            section(left,left+.026,0,top,mat.dark,.10);
            section(right-.026,right,0,top,mat.dark,.10);
          }
          if(room.id===8 && wall.index===2){
            const [hx,hz]=point(wall,right-.062,-.17);
            const leaf=box(hx,top/2,hz,.084,top-.035,.86,mat.entryDoor);
            const frame=box(hx-.012,top*.62,hz,.088,.85,.39,mat.dark);
            leaf.rotation.y=.035;frame.rotation.y=.035;
            box(hx+.047,top*.62,hz,.016,.78,.32,mat.atticGlass);
            box(hx+.066,.96,hz-.28,.057,.032,.13,mat.trim);
          }

        }
        start=right;
      }
      section(start,wall.size,0,height,wallMat,wall.depth,true);
      for(const item of state.points.filter(item=>item.room===room.id && item.wall===wall.index)){
        const [x,z]=point(wall,item.offset/100,.012);
        const y=(item.custom??state.heights[item.type])/100;
        const plate=box(x,y,z,.084,.085,.025,mat.white);
        plate.rotation.y=-Math.atan2(wall.dz,wall.dx);
        if(item.type==='socket'){
          for(const side of [-.013,.013]){
            const [a,b]=point(wall,item.offset/100+side,.027);
            box(a,y,b,.009,.009,.009,mat.dark);
          }
        }
      }
    }
  }
  const fixedObstacles=obstacles.length;
  collide(7.262,12.815,.181,.334);
  collide(6.915,12.906,.81,.17);
  for(const [id,, ,x,z,w,d,h,color,kind] of furniture){
    const f=state.furniture[id]??{w,d,h,color};
    const isFabric=kind==='sectional'||kind.startsWith('bed');
    const m=isFabric?mat.fabric.clone():new T.MeshStandardMaterial({roughness:.45,bumpMap:mat.wall.bumpMap,bumpScale:.0013});
    m.color.set(f.color);
    const add=(dx,y,dz,width,high,depth,material=m)=>box(x+dx,y,z+dz,width,high,depth,material,items);
    const {w:W,d:D,h:H}=f;
    if(interiorFurniture({doors,kind,f,x,z,items,box,mat,collide,material:m}))continue;
    const refined=livingFurniture({kind,f,x,z,items,box,mat,collide,material:m});
    if(refined)continue;
    if(kind==='table'){
      m.map=mat.oak.map;
      m.color.lerp(new T.Color('#ffffff'),.82);
      add(0,H-.035,0,W,.07,D);
      pottery(items,x,H,z,.53);
      for(const a of [-1,1])for(const b of [-1,1]){
        add(a*W*.4,H*.47,b*D*.36,.07,H-.07,.07,mat.dark);
        const px=x+a*W*.246,pz=z+b*(D/2+.24);
        for(const [y,offset,h,d] of [[.444,0,.108,.45],[.64,b*.212,.38,.09]]){
          const cushion=new T.Mesh(rounded(.48,h,d,.044),mat.fabric);
          cushion.position.set(px,y,pz+offset);cushion.castShadow=cushion.receiveShadow=true;
          items.add(cushion);
        }
        for(const sx of [-1,1])for(const sz of [-1,1])
          box(px+.19*sx,.212,pz+.164*sz,.033,.42,.033,mat.dark,items);
      }
    }else add(0,H/2,0,W,H,D);
    collide(x,z,W,D);
  }
  const paintShadows=addContactShadows(scene,obstacles,fixedObstacles,items);
  const mirrors=[];
  scene.updateMatrixWorld();
  scene.traverse(obj=>{
    if(obj.isReflector&&obj!==reflection)mirrors.push([obj,obj.getWorldPosition(new T.Vector3())]);
  });
  const lights=Array.from({length:3},()=>{
    const light=new T.PointLight('#ffebd4',6.5,6);scene.add(light);return light;
  });
  function updateLights(x,z){
    for(const [mirror,position] of mirrors)
      mirror.visible=Math.hypot(x-position.x,z-position.z)<4.4;
    reflection.visible=x>.3&&x<7.6&&z>2.65&&z<8.65;
    lightPositions.sort(([a,b],[c,d])=>(a-x)**2+(b-z)**2-(c-x)**2-(d-z)**2);
    lights.forEach((light,i)=>{const [cx,cz]=lightPositions[i];light.position.set(cx,height-.58,cz);});
  }
  return {scene,obstacles,fixedObstacles,items,roof,updateLights,doors,paintShadows};
}

function doorThreshold(wall,center,width){
  const [x,z]=point(wall,center,-wall.depth/2);
  return [x,.001,z,wall.dx?width:wall.depth,.025,wall.dx?wall.depth:width];
}

export function center(room){
  if(room.id===8)return [5.45,9.78];
  const xs=room.shape.map(p=>p[0]),zs=room.shape.map(p=>p[1]);
  return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2];
}
function spawn(room){
  const [x,z]=center(room);
  const spots={1:[6.83,2.31],2:[9.12,2.95],3:[7.63,4.18],4:[8.20,6.82],5:[10.20,6.58],
    6:[8.58,7.83],7:[7.94,12.05],8:[5.72,12.5],9:[3.41,11.47],
    10:[2.93,9.36],11:[4.49,8.54],12:[3.65,2.52],13:[5.72,14.62]};
  return spots[room.id]??[x,z];
}
export async function previews(state,grid,tour){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(520,292);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const {scene,roof,updateLights,doors}=build(state);
  const camera=new T.PerspectiveCamera(76,520/292,.035,80);
  const images={};
  try{
    for(const room of tour){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(!grid.isConnected)return null;
      const [x,z]=spawn(room),[cx,cz]=center(room);
      roof.visible=true;
      camera.position.set(x,1.54,z);
      camera.lookAt(Math.abs(x-cx)+Math.abs(z-cz)<.1?x+.45:cx,1.12,Math.abs(x-cx)+Math.abs(z-cz)<.1?z-.6:cz);
      if(room.id===1)camera.lookAt(7.05,1.26,.55);
      if(room.id===13)camera.lookAt(5.83,1.28,12.58);
      if(room.id===11)camera.lookAt(4.21,1.13,5.12);
      if(room.id===3)camera.lookAt(9.59,1.2,4.41);
      if(room.id===4)camera.lookAt(8.34,.88,5.64);
      if(room.id===10)camera.lookAt(.72,1.10,9.27);
      updateLights(x,z);
      updateDoors(doors,x,z,1);
      renderer.render(scene,camera);
      images[room.id]=renderer.domElement.toDataURL('image/jpeg',.89);
      const img=new Image();
      img.src=images[room.id];img.alt=room.name;
      grid.querySelector('[data-preview="'+room.id+'"]').replaceChildren(img);
    }
  }finally{dispose(scene,renderer);}
  return images;
}
function dispose(scene,renderer){
  const resources=new Set(scene.environment?[scene.environment]:[]);
  scene.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry);
    if(obj.material)for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
      resources.add(m);if(m.map)resources.add(m.map);if(m.bumpMap)resources.add(m.bumpMap);if(m.aoMap)resources.add(m.aoMap);
    }
    obj.shadow?.dispose();
    if(obj.isReflector||obj.isInstancedMesh)obj.dispose();
  });
  resources.forEach(resource=>resource.dispose());
  renderer.dispose();
  renderer.forceContextLoss();
}
export function walk(root,state,initial,onRoom,onMode){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.domElement.setAttribute('aria-label','Вид от первого лица');
  root.prepend(renderer.domElement);
  const {scene,obstacles,fixedObstacles,items,updateLights,doors,paintShadows}=build(state);
  const camera=new T.PerspectiveCamera(68,1,.04,85);
  camera.rotation.order='YXZ';
  const keys=new Set(), abort=new AbortController();
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal});
  const selector=root.querySelector('select'), toggle=root.querySelector('input');
  let angle=0,pitch=0,previous=performance.now(),frame,drag=null,joy=null,jx=0,jy=0;
  let dirty=true;
  function go(id){
    dirty=true;
    const room=rooms.find(room=>room.id===id);
    const [x,z]=room?spawn(room):id===-1?[-2,frontage+7.05]:[2.2,frontage-.9];
    camera.position.set(x,1.64+elevation(x,z),z);
    updateDoors(doors,x,z,1);
    angle=({[-1]:.04,0:.74,1:-.12,2:-.345,3:-1.72,4:-.12,6:-2.56,7:-2.08,9:2.22,10:1.50,11:.091,12:1.04})[id]??0;
    camera.fov=room?.id===4||room?.id===10?80:room?.id===11?73:68;camera.updateProjectionMatrix();
    pitch=({1:-.19,2:-.30,3:-.14,4:-.49,5:-.16,6:-.251,7:-.27,8:-.12,9:-.27,10:-.24,11:-.148})[room?.id]??0;
  }
  go(initial);
  items.visible=state.furnished;
  if(!items.visible)paintShadows();
  on(selector,'change',()=>{go(Number(selector.value));onRoom(Number(selector.value));selector.blur();});
  on(toggle,'change',()=>{dirty=true;items.visible=toggle.checked;paintShadows();renderer.shadowMap.needsUpdate=true;onMode(toggle.checked);toggle.blur();});
  on(window,'blur',()=>keys.clear());
  on(window,'keydown',event=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(event.code)||event.target.closest('select, input'))return;
    event.preventDefault();keys.add(event.code);
  });
  on(window,'keyup',event=>keys.delete(event.code));
  const canvas=renderer.domElement;
  let pointerX=0,pointerY=0;
  on(canvas,'pointerdown',event=>{
    if(drag!==null)return;
    drag=event.pointerId;pointerX=event.clientX;pointerY=event.clientY;canvas.setPointerCapture(drag);
  });
  on(canvas,'pointermove',event=>{
    if(event.pointerId!==drag)return;
    dirty=true;
    angle-=(event.clientX-pointerX)*.004;
    pitch=Math.max(-1.28,Math.min(1.28,pitch-(event.clientY-pointerY)*.004));
    pointerX=event.clientX;pointerY=event.clientY;
  });
  on(canvas,'lostpointercapture',()=>{drag=null;});
  const stick=root.querySelector('.joystick');
  function joystick(event){
    const bounds=stick.getBoundingClientRect();
    const x=(event.clientX-bounds.left-bounds.width/2)/40;
    const y=(event.clientY-bounds.top-bounds.height/2)/40;
    const scale=Math.max(1,Math.hypot(x,y));
    jx=x/scale;jy=y/scale;
    stick.firstElementChild.style.transform='translate('+jx*38+'px,'+jy*38+'px)';
  }
  on(stick,'pointerdown',event=>{joy=event.pointerId;stick.setPointerCapture(joy);joystick(event);});
  on(stick,'pointermove',event=>{if(joy===event.pointerId)joystick(event);});
  on(stick,'lostpointercapture',()=>{joy=null;jx=jy=0;stick.firstElementChild.style.transform='';});
  function resize(){
    dirty=true;
    renderer.setSize(Math.max(root.clientWidth,1),Math.max(root.clientHeight,1),false);
    camera.aspect=root.clientWidth/Math.max(1,root.clientHeight);camera.updateProjectionMatrix();
  }
  const header=document.querySelector('.top');
  const observer=new ResizeObserver(()=>{
    root.style.setProperty('--header',header.offsetHeight+'px');resize();
  });
  observer.observe(header);observer.observe(root);resize();
  function free(x,z){
    const r=.15;
    if(x<plot[0]+r||z<plot[1]+r||x>plot[0]+plot[2]-r||z>frontage+7.5-r)return false;
    return !obstacles.some(([a,b,c,d],index)=>(
      (items.visible||index<fixedObstacles)&&x>a-r&&x<c+r&&z>b-r&&z<d+r));
  }
  function animate(now){
    const dt=Math.min(.04,(now-previous)/1000);previous=now;
    if(!dirty&&!keys.size&&!jx&&!jy){
      frame=requestAnimationFrame(animate);
      return;
    }
    const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
    angle+=turn*dt*1.65;
    const forward=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'))-jy;
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+jx;
    const step=3.0*dt/Math.max(1,Math.hypot(forward,side));
    const dx=(side*Math.cos(angle)-forward*Math.sin(angle))*step;
    const dz=(-forward*Math.cos(angle)-side*Math.sin(angle))*step;
    const p=camera.position;
    if(free(p.x+dx,p.z))p.x+=dx;
    if(free(p.x,p.z+dz))p.z+=dz;
    p.y=T.MathUtils.damp(p.y,1.64+elevation(p.x,p.z),12,dt);
    camera.rotation.set(pitch,angle,0,'YXZ');
    updateLights(p.x,p.z);
    dirty=updateDoors(doors,p.x,p.z,dt)||Math.abs(p.y-1.64-elevation(p.x,p.z))>.0005;
    renderer.render(scene,camera);
    frame=requestAnimationFrame(animate);
  }
  frame=requestAnimationFrame(animate);
  return ()=>{abort.abort();observer.disconnect();cancelAnimationFrame(frame);dispose(scene,renderer);};
}
