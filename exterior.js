import * as T from './vendor/three.module.min.js';
import {height,outer,plot,rooms,wallsOf,point} from './house.js';
import {addGrass} from './lawn.js';

const [,,width,depth]=outer;
const entry=[4.72,7.22];
const stairEnd=depth+1.12;
export const ground=(x)=>-.65+.25*T.MathUtils.clamp(x/width,0,1);
export function elevation(x,z){
  if(x>=0&&x<=width&&z>=0&&z<=depth)return 0;
  if(x>=entry[0]&&x<=entry[1]&&z>depth&&z<stairEnd)
    return -.13*(1+Math.floor((z-depth)/.28));
  if(x>=.2&&x<=2.4&&z<0&&z> -1.12)return -.15*(1+Math.floor(-z/.28));
  return ground(x);
}

export function exterior({scene,box,mat,collide}){
  const [x,z,w,d]=plot;
  const terrain=new T.PlaneGeometry(w,d,60,35);
  terrain.rotateX(-Math.PI/2);
  terrain.translate(x+w/2,0,z+d/2);
  const position=terrain.attributes.position;
  for(let i=0;i<position.count;i++)position.setY(i,ground(position.getX(i)));
  terrain.computeVertexNormals();
  const lawn=new T.Mesh(terrain,mat.grass);
  lawn.receiveShadow=true;scene.add(lawn);
  const horizon=new T.Mesh(new T.PlaneGeometry(125,125),mat.grass);
  horizon.rotation.x=-Math.PI/2;horizon.position.set(width/2,-.68,depth/2);
  horizon.receiveShadow=true;scene.add(horizon);
  addGrass(scene,plot,outer,ground);
  brickEnvelope({box,mat,collide});
  const roof=new T.Group();scene.add(roof);
  function face(vertices,material,parent=roof){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
    geometry.setIndex(vertices.length===4?[0,1,2,0,2,3]:[0,1,2]);
    const wall=material===mat.brick;
    const side=vertices.every(([x])=>Math.abs(x-vertices[0][0])<.001);
    geometry.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(([x,y,z])=>[
      (wall&&side?z:x)*.96,(wall?y:z)*.84
    ]),2));
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  const e=height+.12,r=e+1.48;
  const a=[-.36,e,-.40],b=[width+.36,e,-.40],c=[width+.36,e,depth+.34],d0=[-.36,e,depth+.34];
  const halfSpan=(width+.72)/2;
  const p=[width/2,r,-.40+halfSpan],q=[width/2,r,depth+.34-halfSpan];
  face([a,b,p],mat.roof);
  face([b,c,q,p],mat.roof);
  face([c,d0,q],mat.roof);
  face([d0,a,p,q],mat.roof);
  const gl=4.03,gr=7.97,gz=depth+.30,gc=(gl+gr)/2;
  const top=[gc,e+1.74,gz],left=[gl,e,gz],right=[gr,e,gz];
  face([left,right,top],mat.brick);
  face([left,top,[gc,e+1.74,depth-2.85],[gl,e+.62,depth-2.85]],mat.roof);
  face([top,right,[gr,e+.62,depth-2.85],[gc,e+1.74,depth-2.85]],mat.roof);
  function beam(a,b,thickness,material,parent=roof){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),middle=from.clone().lerp(to,.5);
    const mesh=box(middle.x,middle.y,middle.z,thickness,from.distanceTo(to),thickness,material,parent);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());
  }
  for(const [from,to] of [[left,top],[top,right],[d0,left],[right,c],[a,b],[a,d0],[b,c]])
    beam(from,to,.12,mat.trim);
  function archedWindow(w,h,vertical,z,material){
    const outline=new T.Shape();
    outline.moveTo(-w/2,0);outline.lineTo(w/2,0);outline.lineTo(w/2,vertical);
    outline.quadraticCurveTo(0,h*1.35,-w/2,vertical);outline.lineTo(-w/2,0);
    const window=new T.Mesh(new T.ShapeGeometry(outline,24),material);
    window.position.set(gc,e+.44,z);roof.add(window);
  }
  archedWindow(1.17,.61,.32,gz+.023,mat.trim);
  archedWindow(1.08,.54,.32,gz+.031,mat.atticGlass);
  box(gc,e+.72,gz+.041,.025,.52,.025,mat.trim,roof);
  box(gc,e+.46,gz+.052,1.22,.045,.080,mat.trim,roof);

  box(width/2,-.37,depth/2,width,.74,depth,mat.concrete);
  for(const [lo,hi] of [[0,entry[0]],[entry[1],width]])
    box((lo+hi)/2,-.057,depth+.008,hi-lo,.115,.035,mat.baseBrick);
  box(.012,-.057,depth/2,.035,.115,depth,mat.baseBrick);
  box(width-.012,-.057,depth/2,.035,.115,depth,mat.baseBrick);
  for(let i=0;i<4;i++){
    box(5.97,-.46-.065*i,depth+.14+.28*i,2.35,.66-.13*i,.28,mat.concrete);
    box(1.3,-.48-.075*i,-.14-.28*i,2.2,.66-.15*i,.28,mat.concrete);
  }
  for(const x of [entry[0],entry[1]]){
    box(x,height/2,14.24,.16,height,1.54,mat.brick);
    collide(x,14.24,.16,1.54);
  }
  box(gc,height-.15,depth-.05,2.62,.30,.21,mat.brick);
  for(const [x,w] of [[4.39,.52],[7.38,.26]]){
    box(x,height/2,depth-.21,w,height,.42,mat.brick);
    collide(x,depth-.21,w,.42);
  }
  for(const x of [.08,width-.08]){
    beam([x,-.22,depth+.02],[x,height-.1,depth+.02],.085,mat.trim);
    beam([x,height-.1,depth+.02],[x,e-.02,depth+.37],.085,mat.trim);
  }

  // Trees around the perimeter give glazing a view and establish outdoor scale.
  const trunk=new T.MeshStandardMaterial({color:'#544539',roughness:1});
  const foliage=['#526746','#5c714b','#6c8055'].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
  const leaf=new T.IcosahedronGeometry(1,2);
  const canopy=leaf.attributes.position;
  for(let i=0;i<canopy.count;i++){
    const x=canopy.getX(i),y=canopy.getY(i),z=canopy.getZ(i);
    const v=1+.09*Math.sin(x*23+y*19)*Math.cos(z*17+x*12);
    canopy.setXYZ(i,x*v,y*v,z*v);
  }
  for(let i=0;i<18;i++){
    const side=i%3, j=Math.floor(i/3);
    const x=side===0?-7+j*.2:side===1?17-j*.15:-7+j*4.4;
    const z=side===2?-9-j%2: -8+j*4.5;
    const y=ground(x),s=.74+(i*13%9)*.055;
    box(x,y+1.27*s,z,.17*s,2.55*s,.15*s,trunk);
    for(let k=0;k<4;k++){
      const crown=new T.Mesh(leaf,foliage[(i+k)%3]);
      crown.position.set(x+Math.cos(k*2)*.49*s,y+(2.6+k*.32)*s,z+Math.sin(k*2)*.53*s);
      crown.scale.set(1.28*s,1.22*s,1.13*s);scene.add(crown);
    }
  }
  return roof;
}

function brickEnvelope({box,mat,collide}){
  // Continuous outer face. Openings come from the same room-wall data as the plan.
  const sides=[
    {axis:'x',at:-.025,from:3.13,to:depth,open:[[11,3],[10,3]]},
    {axis:'x',at:width+.025,from:0,to:depth,open:[[3,1],[6,1]]},
    {axis:'z',at:-.025,from:5.46,to:width,open:[[1,0]]},
    {axis:'x',at:5.46,from:0,to:3.15,open:[[1,3]]},
    {axis:'z',at:depth+.025,from:0,to:entry[0],open:[[9,4]]},
    {axis:'z',at:depth+.025,from:entry[1],to:width,open:[[7,2]]}
  ];
  for(const {axis,at,from,to,open} of sides){
    const alongX=axis==='z';
    const openings=open.flatMap(([id,index])=>{
      const wall=wallsOf(rooms.find(room=>room.id===id))[index];
      return wall.openings.map(o=>({...o,center:point(wall,o.center)[alongX?0:1]}));
    }).sort((a,b)=>a.center-b.center);
    function band(lo,hi,low,high){
      const thick=.056;
      if(hi-lo<.005||high-low<.005)return;
      const middle=(lo+hi)/2,y=(low+high)/2,length=hi-lo;
      const slab=alongX?box(middle,y,at,length,high-low,thick,mat.brick):box(at,y,middle,thick,high-low,length,mat.brick);
      const uv=slab.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++){
        const side=Math.floor(i/4);
        const across=alongX?side>=4:side<2;
        const sign=side===1||side===4?-1:1;
        if(across) uv.setXY(i,sign*uv.getX(i)+lo/1.04,uv.getY(i)+low/.94);
      }
      if(high-low===height){
        if(alongX)collide(middle,at,length,thick);
        else collide(at,middle,thick,length);
      }
    }
    let atStart=from;
    for(const o of openings){
      const left=o.center-o.width/2,right=o.center+o.width/2;
      band(atStart,left,0,height);
      band(left,right,0,o.bottom);
      band(left,right,o.top,height);
      atStart=right;
    }
    band(atStart,to,0,height);
  }
}
