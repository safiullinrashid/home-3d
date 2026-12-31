import {garage,frontage} from './house.js';
import * as T from './vendor/three.module.min.js';

export function addGrass(scene,plot,outer,ground){
  const [x0,z0,width,depth]=plot;
  const [,,houseWidth,houseDepth]=outer;
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([
    -.012,0,0,.012,0,0,.008,.083,.012,-.008,.083,.012,.021,.156,.033
  ],3));
  blade.setAttribute('color',new T.Float32BufferAttribute([
    .29,.35,.17,.29,.35,.17,.57,.65,.31,.57,.65,.31,.80,.83,.44
  ],3));
  blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.computeVertexNormals();
  const leaf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
  const count=49000;
  const grass=new T.InstancedMesh(blade,leaf,count);
  const marker=new T.Object3D(),tint=new T.Color();
  let seed=87341,index=0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count;i++){
    const x=x0+random()*width,z=z0+random()*depth;
    const footprint=x>-.14&&x<houseWidth+.14&&z>-.12&&z<houseDepth+.10;
    const steps=(z>houseDepth&&z<houseDepth+1.15&&x>4.70&&x<7.24)
      ||(z> -1.15&&z<0&&x>.17&&x<2.43);
    if(z>frontage-garage.depth&&Math.abs(x-garage.x)<garage.width/2+.05)continue;
    if(footprint||steps)continue;
    const patch=Math.sin(x*.67+Math.sin(z*.51))*Math.cos(z*.75);
    if(patch<-.68&&random()<.58)continue;
    marker.position.set(x,ground(x)-.006,z);
    marker.rotation.y=random()*Math.PI*2;
    marker.scale.set(.58+random()*.72,.23+random()*.39+patch*.17,.68+random()*.6);
    marker.updateMatrix();
    grass.setMatrixAt(index,marker.matrix);
    tint.setHSL(.16+random()*.079,.29+random()*.33,.42+random()*.22);
    grass.setColorAt(index++,tint);
  }
  grass.count=index;
  grass.receiveShadow=true;
  scene.add(grass);
}
