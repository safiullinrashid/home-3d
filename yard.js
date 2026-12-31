import * as T from './vendor/three.module.min.js';
import {plot,garage,frontage as front} from './house.js';

function finish(color,style){
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const ctx=c.getContext('2d');
  if(style==='stone'){
    ctx.fillStyle='#928877';ctx.fillRect(0,0,512,512);
    let seed=132;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<33000;i++){
      const tone=80+Math.floor(random()*139);
      ctx.fillStyle='rgb('+tone+','+(tone-4)+','+(tone-11)+')';
      ctx.beginPath();ctx.ellipse(random()*512,random()*512,1+random()*4,1+random()*2,random()*3,0,7);ctx.fill();
    }
  }else{
    const g=ctx.createLinearGradient(0,0,0,64);
    for(const [a,b] of [[0,'#555'],[.06,'#888'],[.22,'#eee'],[.28,'#fff'],[.35,'#bbb'],[.8,'#bbb'],[.94,'#666'],[1,'#555']])g.addColorStop(a,b);
    for(let i=0;i<8;i++){ctx.fillStyle=g;ctx.fillRect(0,0,512,64);ctx.translate(0,64);}
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.009,
    roughness:style==='stone'?.95:.44,metalness:style==='stone'?0:.32});
}

export function yard({scene,box,mat,collide,doors,ground}){
  const [left,back,w]=plot,right=left+w;
  const steel=finish('#96abc4'),brown=finish('#986649'),gravel=finish('#ffffff','stone');
  const trim=new T.MeshStandardMaterial({color:'#576b82',roughness:.43,metalness:.32});
  const roof=new T.MeshStandardMaterial({color:'#8e99a7',roughness:.46,metalness:.34});
  const {x,width,depth}=garage,L=x-width/2,R=x+width/2,B=front-depth,Y=ground(x);
  function fence(a,b,fixed,side=false){
    const count=Math.ceil((b-a)/2.65),size=(b-a)/count;
    for(let i=0;i<=count;i++){
      const t=a+i*size,px=side?fixed:t,pz=side?t:fixed;
      box(px,ground(px)+1,pz,.106,2.1,.106,trim);
      if(i===count)break;
      const cx=side?px:px+size/2,cz=side?pz+size/2:pz;
      const width=side?.074:size,depth=side?size:.074;
      box(cx,ground(cx)+.99,cz,width,1.98,depth,steel);
      for(const h of [.07,1.97])box(cx,ground(cx)+h,cz,width+.012,.066,depth+.012,trim);
      collide(cx,cz,width,depth);
    }
  }
  fence(left,right,back);fence(back,front,left,true);fence(back,front,right,true);
  fence(left,L,front);fence(R,5.37,front);fence(6.57,right,front);
  function door(cx,cz,side=false){
    const pivot=new T.Group();scene.add(pivot);
    pivot.position.set(cx,ground(cx),cz);pivot.rotation.y=side?Math.PI/2:0;
    const panel=new T.Group();pivot.add(panel);
    const length=side?.94:1.10;
    box(length/2,1.015,0,length,2.01,.058,side?trim:steel,panel);
    for(const edge of [.025,length-.025])box(edge,1.015,0,.05,2.03,.076,trim,panel);
    box(length-.13,1.04,0,.15,.035,.16,mat.trim,panel);
    panel.traverse(o=>o.castShadow=false);
    doors.push({cx:cx+(side?0:length/2),cz:cz-(side?length/2:0),panel,direction:1});
  }
  door(5.42,front);door(R,front-1.10,true);
  function wall(cx,cz,a,b){
    box(cx,Y+1.36,cz,a,2.72,b,brown);collide(cx,cz,a,b);
  }
  wall(L+.06,B+depth/2,.12,depth);wall(x,B+.06,width,.12);
  wall(R-.06,B+2.47,.12,4.94);wall(R-.06,front-.54,.12,1.08);
  box(R-.06,Y+2.38,front-1.57,.12,.68,.98,brown);
  for(const sign of [-1,1])wall(x+sign*2.00,front-.06,.50,.12);
  box(x,Y+2.52,front-.06,3.5,.4,.12,brown);
  box(x,Y-.025,B+depth/2,width,.108,depth,mat.concrete);
  const gate=new T.Group();scene.add(gate);gate.position.set(x,Y+2.32,front-.083);
  for(let i=0;i<6;i++)box(0,-.19-i*.38,0,3.49,.373,.075,roof,gate).castShadow=false;
  box(0,-2.06,.05,.38,.04,.05,trim,gate).castShadow=false;
  doors.push({panel:gate,cx:x,cz:front,span:1.74,lift:true,direction:1,range:2.55});
  const rise=1.09,slope=Math.atan2(rise,width/2);
  for(const sign of [-1,1]){
    const panel=box(x+sign*1.25,Y+2.72+rise-1.25*Math.tan(slope),B+depth/2,2.55/Math.cos(slope),.135,depth+.54,roof);
    panel.rotation.z=-sign*slope;
  }
  for(const z of [B,front]){
    const shape=new T.Shape();shape.moveTo(L,0);shape.lineTo(R,0);shape.lineTo(x,rise);shape.closePath();
    const gable=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false}),brown);
    gable.position.set(0,Y+2.72,z===B?B:front-.07);scene.add(gable);
  }
  function strip(cx,cz,length,d,m){
    const g=new T.PlaneGeometry(length,d,128,1);g.rotateX(-Math.PI/2);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++){
      p.setY(i,ground(cx+p.getX(i))+.018);
      uv.setXY(i,p.getX(i)/2,p.getZ(i)/2);
    }
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,m);mesh.position.set(cx,0,cz);mesh.receiveShadow=true;scene.add(mesh);
  }
  strip(0,front+4.7,112,5.8,gravel);
  strip(x,front+.9,4.48,1.8,mat.concrete);strip(5.97,front+.9,1.23,1.8,gravel);
}
