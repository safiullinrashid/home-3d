import * as T from './vendor/three.module.min.js';

function leafAtlas(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<34;i++){
    const a=i*2.399,r=Math.sqrt(i/34)*.91;
    const x=128+Math.cos(a)*r*102,y=128+Math.sin(a)*r*105;
    ctx.save();ctx.translate(x,y);ctx.rotate(a+.7);
    const gradient=ctx.createLinearGradient(-24,0,24,0);
    gradient.addColorStop(0,'#2d4324');gradient.addColorStop(.52,i%3===0?'#889852':'#687843');gradient.addColorStop(1,'#52653d');
    ctx.fillStyle=gradient;
    ctx.beginPath();ctx.moveTo(-26,0);
    ctx.bezierCurveTo(-14,-16,11,-14,27,0);
    ctx.bezierCurveTo(13,11,-14,13,-26,0);
    ctx.fill();
    ctx.strokeStyle='#c2bb8766';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-24,0);ctx.lineTo(22,0);ctx.stroke();ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function addTrees(scene,ground,wood){
  const bark=new T.MeshStandardMaterial({color:'#695a49',map:wood,roughness:.97});
  const foliage=new T.MeshStandardMaterial({map:leafAtlas(),alphaTest:.47,side:T.DoubleSide,roughness:.87});
  const twig=new T.CylinderGeometry(.56,1,1,6);
  const blade=new T.PlaneGeometry(1,1);
  const locations=[[-6,-2],[-7,4],[-6,10],[-5,15],[-7,22],[16,-4],[17,2],[17,8],[16,14],[18,21],[-2,-6],[2,-6],[6,-7],[10,-5],[14,-6]];
  const branches=12,sprigs=34,bushes=42,clusters=36;
  const leaves=new T.InstancedMesh(blade,foliage,locations.length*branches*sprigs+bushes*clusters);
  const limbs=new T.InstancedMesh(twig,bark,locations.length*(1+3*branches));
  const marker=new T.Object3D(),up=new T.Vector3(0,1,0),tint=new T.Color(),direction=new T.Vector3();
  let seed=5481,leafIndex=0,limbIndex=0;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  function limb(from,to,r){
    direction.subVectors(to,from);
    marker.position.copy(from).lerp(to,.5);
    marker.scale.set(r,direction.length(),r);
    marker.quaternion.setFromUnitVectors(up,direction.normalize());
    marker.updateMatrix();limbs.setMatrixAt(limbIndex++,marker.matrix);
  }
  for(const [x,z] of locations){
    const y=ground(x),s=.78+noise()*.60;
    const base=new T.Vector3(x,y,z),tip=new T.Vector3(x-.18*s,y+3.89*s,z+.18*s);
    limb(base,tip,.123*s);
    for(let i=0;i<branches;i++){
      const angle=i*2.399+noise()*.63,at=.43+i*.039;
      const from=base.clone().lerp(tip,at);
      const spread=(.74+noise()*.69)*s*(1.30-at*.62);
      const end=from.clone().add(new T.Vector3(Math.cos(angle)*spread,(.60+noise()*.80)*s,Math.sin(angle)*spread));
      limb(from,end,.039*s*(1-at*.55));
      for(let j=0;j<2;j++){
        const fork=from.clone().lerp(end,.58+j*.15);
        const outer=end.clone().add(new T.Vector3(Math.cos(angle+j*1.7)*.36*s,.13*s,Math.sin(angle+j*1.7)*.36*s));
        limb(fork,outer,.016*s);
      }
      for(let j=0;j<sprigs;j++){
        const r=Math.sqrt(noise())*.71*s,a=noise()*Math.PI*2;
        marker.position.copy(end).add(new T.Vector3(Math.cos(a)*r,(noise()-.37)*1.01*s,Math.sin(a)*r));
        marker.rotation.set(noise()*Math.PI,noise()*Math.PI,noise()*Math.PI);
        const size=(.26+noise()*.33)*s;marker.scale.set(size,size*.89,1);
        marker.updateMatrix();leaves.setMatrixAt(leafIndex,marker.matrix);
        tint.setHSL(.18+noise()*.035,.12+noise()*.11,.56+noise()*.17);
        leaves.setColorAt(leafIndex++,tint);
      }
    }
  }
  // A low, staggered planting at the perimeter softens the transition to distant trees.
  for(let i=0;i<bushes;i++){
    const [x,z]=i<14?[-8.75+noise(),-6+i*2.15]:i<28?[18.88-noise(),-6+(i-14)*2.15]:[-8+(i-28)*2,-7+noise()];
    const y=ground(x),h=.89+noise()*1.14;
    for(let j=0;j<clusters;j++){
      const angle=2.4*j,r=.76*Math.sqrt(noise()),v=noise();
      marker.position.set(x+r*Math.cos(angle),y+.14+v*h*(1-.45*r),z+r*Math.sin(angle));
      marker.rotation.set(noise()*Math.PI,noise()*Math.PI,noise()*Math.PI);
      const size=.68+.48*noise();marker.scale.set(size,size,1);
      marker.updateMatrix();leaves.setMatrixAt(leafIndex,marker.matrix);
      tint.setHSL(.19+noise()*.058,.24,.31+v*.45);
      leaves.setColorAt(leafIndex++,tint);
    }
  }
  limbs.count=limbIndex;leaves.count=leafIndex;
  limbs.castShadow=true;limbs.receiveShadow=true;
  leaves.castShadow=true;leaves.receiveShadow=true;
  scene.add(limbs,leaves);
}
