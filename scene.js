import * as T from './vendor/three.module.min.js';
import {rooms,outer,plot,height,wallsOf,point,furniture} from './house.js';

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

function materials(colors) {
  const material=(color,map)=>new T.MeshStandardMaterial({color,map,roughness:.82});
  const grain=texture(256,(ctx,s)=>{
    ctx.fillStyle='#eeeeeb';ctx.fillRect(0,0,s,s);
    let seed=18;
    for(let i=0;i<6000;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      ctx.fillStyle=seed%2?'#ffffff1c':'#00000008';
      ctx.fillRect(seed%256,(seed>>>13)%256,2,2);
    }
  });
  const tile=(columns,rows)=>texture(256,(ctx,s)=>{
    ctx.fillStyle='#d5d3c9';ctx.fillRect(0,0,s,s);
    const shades=['#f7f7f5','#ebebe8','#fff','#f2f1ee','#e8e8e4'];
    for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
      ctx.fillStyle=shades[(x*17+y*7+x*y)%shades.length];
      ctx.fillRect(x*s/columns+1,y*s/rows+1,s/columns-2,s/rows-2);
    }
  });
  const wood=texture(512,(ctx,s)=>{
    ctx.fillStyle='#3f281d';ctx.fillRect(0,0,s,s);
    ctx.scale(s/16,s/16);
    ctx.translate(8,8);ctx.rotate(Math.PI/4);ctx.translate(-8,-8);
    const shades=['#654431','#79523a','#553926','#80553a','#6e4a35','#623e2d'];
    function plank(x,y,vertical){
      ctx.save();ctx.translate(x,y);
      if(vertical){ctx.translate(1,0);ctx.rotate(Math.PI/2);}
      ctx.fillStyle=shades[((x*31+y*17)%6+6)%6];ctx.fillRect(.024,.024,3.952,.952);
      for(let j=0;j<20;j++){
        ctx.fillStyle=j%3?'#220e081b':'#f8cb9724';
        ctx.fillRect(.07,(j+.5)/21,3.84,.016+(j%3)*.008);
      }
      ctx.restore();
    }
    for(let k=-12;k<13;k++)for(let i=-16;i<32;i++){
      plank(i+4*k,i,false);plank(i+4*k,i-4,true);
    }
  });
  return {wall:material(colors.wall,grain),wood:material(colors.wood,wood),
    tile:material(colors.tile,tile(2,2)),emerald:material(colors.shower,tile(1,1)),
    grass:material('#748453',grain),roof:material('#474841'),
    white:material('#fff9ec'),dark:material('#3e4239'),
    glass:new T.MeshStandardMaterial({color:'#bbdce1',transparent:true,opacity:.27,roughness:.2,depthWrite:false})};
}

function build(state) {
  const scene=new T.Scene();
  scene.background=new T.Color('#c6d9df');
  scene.fog=new T.Fog('#c6d9df',24,65);
  const mat=materials(state.colors), obstacles=[], lightPositions=[];
  scene.add(new T.HemisphereLight('#fff8e9','#88826f',2.2));
  const sun=new T.DirectionalLight('#fff3dc',2);
  sun.position.set(-7,16,-7);scene.add(sun);
  function box(x,y,z,w,h,d,m,parent=scene){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function floor(shape,y,m,repeat=1){
    const geometry=new T.ShapeGeometry(new T.Shape(shape.map(([x,z])=>new T.Vector2(x,-z))));
    geometry.rotateX(-Math.PI/2);
    const positions=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,positions.getX(i)/repeat,positions.getZ(i)/repeat);
    const mesh=new T.Mesh(geometry,m);
    mesh.position.y=y;scene.add(mesh);
  }
  const [px,pz,pw,pd]=plot;
  floor([[px,pz],[px+pw,pz],[px+pw,pz+pd],[px,pz+pd]],-.055,mat.grass,1.8);
  box(5.96,-.037,16.3,1.5,.04,2.7,mat.tile);
  const collide=(x,z,w,d)=>obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  const roof=new T.Group();scene.add(roof);
  box(outer[2]/2,3.13,outer[3]/2,outer[2]+.22,.25,outer[3]+.22,mat.roof,roof);
  for(const [x,z] of [[.13,.14],[2.65,.14],[5.40,.14],[4.63,14.88],[7.32,14.88]]){
    box(x,1.5,z,.20,3,.20,mat.wall);collide(x,z,.20,.20);
  }
  const items=new T.Group();scene.add(items);
  for(const room of rooms){
    floor(room.shape,.003,mat[room.finish],room.finish==='tile'?1.2:1.55);
    if(room.outside) continue;
    const [cx,cz]=center(room);
    box(cx,2.94,cz,.47,.09,.47,mat.white);
    lightPositions.push([cx,cz]);
    for(const wall of wallsOf(room)){
      function section(from,to,bottom,top,material=mat.wall,depth=wall.depth,solid=false){
        if(to<=from) return;
        const [x,z]=point(wall,(from+to)/2,-depth/2);
        const mesh=box(x,(bottom+top)/2,z,to-from,top-bottom,depth,material);
        mesh.rotation.y=-Math.atan2(wall.dz,wall.dx);
        if(material===mat.emerald){
          const uv=mesh.geometry.attributes.uv;
          for(let i=0;i<uv.count;i++) uv.setXY(i,(from+uv.getX(i)*(to-from))/.08,(bottom+uv.getY(i)*(top-bottom))/.25);
        }
        if(solid) collide(x,z,wall.dx?to-from:depth,wall.dx?depth:to-from);
      }
      const wallMat=room.id===10 && wall.index===3?mat.emerald:mat.wall;
      let start=0;
      for(const opening of wall.openings.sort((a,b)=>a.center-b.center)){
        const {center,width,bottom,top}=opening;
        const left=center-width/2,right=center+width/2;
        section(start,left,0,height,wallMat,wall.depth,true);
        section(left,right,top,height);
        if(bottom){
          section(left,right,0,bottom,wallMat,wall.depth,true);
          section(left,right,bottom,top,mat.glass,.025);
          for(const [a,b] of [[left,left+.045],[right-.045,right],[center-.022,center+.022]])
            section(a,b,bottom,top,mat.white,.047);
          section(left,right,bottom,bottom+.045,mat.white,.1);
          section(left,right,top-.045,top,mat.white,.047);
        } else {
          section(left,left+.026,0,top,mat.white,wall.depth);
          section(right-.026,right,0,top,mat.white,wall.depth);
          box(...doorThreshold(wall,center,width),mat.tile);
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
  for(const [id,, ,x,z,w,d,h,color,kind] of furniture){
    const f=state.furniture[id]??{w,d,h,color};
    const m=new T.MeshStandardMaterial({color:f.color,roughness:.72});
    const add=(dx,y,dz,width,high,depth,material=m)=>box(x+dx,y,z+dz,width,high,depth,material,items);
    const {w:W,d:D,h:H}=f;
    if(kind==='table'){
      add(0,H-.035,0,W,.07,D);
      for(const a of [-1,1])for(const b of [-1,1]) add(a*W*.4,H*.47,b*D*.36,.07,H-.07,.07,mat.dark);
    }else{
      add(0,H/2,0,W,H,D);
      if(kind==='bed'){
        add(0,H+.065,0,W*.96,.13,D*.96,mat.white);
        add(0,H+.25,-D*.48,W,.5,.09);
        for(const a of [-1,1]) add(a*W*.24,H+.155,-D*.3,W*.38,.10,D*.18,mat.white);
      }
      if(kind==='sofa'){
        add(-W*.41,H+.18,0,W*.18,.36,D);
        for(const a of [-1,1])add(0,H+.085,a*D*.455,W,.17,D*.09);
      }
      if(kind==='kitchen'||kind==='sink')add(0,H+.025,0,W+.03,.05,D+.03,mat.white);
    }
    collide(x,z,W,D);
  }
  const lights=Array.from({length:3},()=>{
    const light=new T.PointLight('#ffecd0',15,6);scene.add(light);return light;
  });
  function updateLights(x,z){
    lightPositions.sort(([a,b],[c,d])=>(a-x)**2+(b-z)**2-(c-x)**2-(d-z)**2);
    lights.forEach((light,i)=>{const [cx,cz]=lightPositions[i];light.position.set(cx,2.72,cz);});
  }
  return {scene,obstacles,items,roof,updateLights};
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
  const spots={1:[6.85,2.79],2:[8.68,2.80],4:[8.73,6.53],5:[10.20,6.58],
    6:[8.17,10.26],7:[8.20,13.89],8:[5.72,12.5],9:[3.92,13.65],
    10:[2.45,10.28],11:[3.35,7.64],12:[3.65,2.52],13:[5.72,14.62]};
  return spots[room.id]??[x,z];
}
export function previews(state){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(520,292);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const {scene,roof,updateLights}=build(state);
  const camera=new T.PerspectiveCamera(76,520/292,.035,80);
  const images={};
  try{
    for(const room of rooms){
      const [x,z]=spawn(room),[cx,cz]=center(room);
      roof.visible=!room.outside;
      camera.position.set(x,1.54,z);
      camera.lookAt(Math.abs(x-cx)+Math.abs(z-cz)<.1?x+.45:cx,1.12,Math.abs(x-cx)+Math.abs(z-cz)<.1?z-.6:cz);
      updateLights(x,z);
      renderer.render(scene,camera);
      images[room.id]=renderer.domElement.toDataURL('image/jpeg',.84);
    }
  }finally{dispose(scene,renderer);}
  return images;
}
function dispose(scene,renderer){
  const resources=new Set();
  scene.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry);
    if(obj.material){resources.add(obj.material);if(obj.material.map)resources.add(obj.material.map);}
  });
  resources.forEach(resource=>resource.dispose());
  renderer.dispose();
  renderer.forceContextLoss();
}
export function walk(root,state,initial,onRoom,onMode){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-label','Вид от первого лица');
  root.prepend(renderer.domElement);
  const {scene,obstacles,items,updateLights}=build(state);
  const camera=new T.PerspectiveCamera(72,1,.04,85);
  camera.rotation.order='YXZ';
  const keys=new Set(), abort=new AbortController();
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal});
  const selector=root.querySelector('select'), toggle=root.querySelector('input');
  let angle=0,pitch=0,previous=performance.now(),frame,drag=null,joy=null,jx=0,jy=0;
  function go(id){
    const room=rooms.find(room=>room.id===id);
    const [x,z]=room?spawn(room):[5.72,16.6];
    camera.position.set(x,1.64,z);
    angle=room?.id===12?Math.PI:0;pitch=0;
  }
  go(initial);
  items.visible=state.furnished;
  on(selector,'change',()=>{go(Number(selector.value));onRoom(Number(selector.value));selector.blur();});
  on(toggle,'change',()=>{items.visible=toggle.checked;onMode(toggle.checked);toggle.blur();});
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
    renderer.setSize(Math.max(root.clientWidth,1),Math.max(root.clientHeight,1),false);
    camera.aspect=root.clientWidth/Math.max(1,root.clientHeight);camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  function free(x,z){
    const r=.15;
    if(x<plot[0]+r||z<plot[1]+r||x>plot[0]+plot[2]-r||z>plot[1]+plot[3]-r)return false;
    return !obstacles.some(([a,b,c,d],index)=>(
      (items.visible||index<obstacles.length-furniture.length)&&x>a-r&&x<c+r&&z>b-r&&z<d+r));
  }
  function animate(now){
    const dt=Math.min(.04,(now-previous)/1000);previous=now;
    const turn=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
    angle+=turn*dt*1.65;
    const forward=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'))-jy;
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+jx;
    const step=2.1*dt/Math.max(1,Math.hypot(forward,side));
    const dx=(side*Math.cos(angle)-forward*Math.sin(angle))*step;
    const dz=(-forward*Math.cos(angle)-side*Math.sin(angle))*step;
    const p=camera.position;
    if(free(p.x+dx,p.z))p.x+=dx;
    if(free(p.x,p.z+dz))p.z+=dz;
    camera.rotation.set(pitch,angle,0,'YXZ');
    updateLights(p.x,p.z);
    renderer.render(scene,camera);
    frame=requestAnimationFrame(animate);
  }
  frame=requestAnimationFrame(animate);
  return ()=>{abort.abort();observer.disconnect();cancelAnimationFrame(frame);dispose(scene,renderer);};
}
