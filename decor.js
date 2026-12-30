import * as T from './vendor/three.module.min.js';

// Warm, diffuse spill next to strip lights. Planes follow their local furniture group.
export function wash(parent,x,y,z,w,h,opacity=.55,rotation=0,horizontal=false) {
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=96;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<96;i++){
    const v=Math.abs(i/47.5-1);
    const alpha=(1-v)**2.4;
    const gradient=ctx.createLinearGradient(0,0,128,0);
    for(const [offset,mul] of [[0,0],[.12,.84],[.28,1],[.72,1],[.88,.84],[1,0]])
      gradient.addColorStop(offset,'rgba(255,172,78,'+alpha*mul+')');
    ctx.fillStyle=gradient;ctx.fillRect(0,i,128,1);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide});
  const light=new T.Mesh(new T.PlaneGeometry(w,h),material);
  light.position.set(x,y,z);
  light.rotation.set(horizontal?-Math.PI/2:0,rotation,0,'YXZ');
  light.renderOrder=3;parent.add(light);
  return light;
}

export function pottery(parent,x,y,z,size=1,leaves=true){
  const group=new T.Group();
  parent.add(group);group.position.set(x,y,z);group.scale.setScalar(size);
  const clay=new T.MeshStandardMaterial({color:'#e4d8c6',roughness:.65,side:T.DoubleSide});
  const form=[[0,0],[.088,0],[.102,.017],[.117,.076],[.113,.14],[.093,.204],[.05,.25],[.047,.29],[.040,.29],[.040,.24]];
  const vase=new T.Mesh(new T.LatheGeometry(form.map(p=>new T.Vector2(...p)),36),clay);
  vase.castShadow=vase.receiveShadow=true;group.add(vase);
  if(!leaves)return;
  const branch=new T.MeshStandardMaterial({color:'#68523b'});
  const leaf=new T.MeshStandardMaterial({roughness:.76,side:T.DoubleSide});
  const foliage=new T.InstancedMesh(new T.SphereGeometry(1,6,4),leaf,144);
  const piece=new T.Object3D();
  const colors=['#647348','#929257','#4c5d3d','#757d4c'];
  for(let i=0;i<9;i++){
    const a=2.4*i,r=.157+.113*Math.sin(i*3.86),top=.76+.181*Math.sin(i*2.7);
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,.245,0),
      new T.Vector3(.08*Math.cos(a),.48,.08*Math.sin(a)),
      new T.Vector3(r*Math.cos(a),top,r*Math.sin(a)));
    group.add(new T.Mesh(new T.TubeGeometry(curve,8,.0038,5,false),branch));
    for(let j=0;j<16;j++){
      const n=i*16+j,b=a+j*2.4;
      piece.position.copy(curve.getPoint(.35+j*.043));
      piece.position.add(new T.Vector3(Math.cos(b)*.029,.025,Math.sin(b)*.029));
      piece.rotation.set(.63,b,-.88+Math.sin(n)*.37,'YXZ');
      piece.scale.set(.012,.046,.0026);piece.updateMatrix();
      foliage.setMatrixAt(n,piece.matrix);foliage.setColorAt(n,new T.Color(colors[n%4]));
    }
  }
  foliage.castShadow=foliage.receiveShadow=true;group.add(foliage);
}

// Draped top and hanging sides share a continuous surface and weave.
export function cover(parent,width,length,y,z,drop,fabric,seed){
  const geo=new T.PlaneGeometry(1,1,80,40);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2,v=pos.getY(i),a=Math.abs(u),s=Math.sign(u);
    const t=Math.max(0,(a-.77)/.23),bend=Math.min(1,t*3)*Math.PI/2;
    const x=s*(Math.min(a,.77)*width/.77/2+.065*Math.sin(bend)+.017*t);
    const crease=Math.sin(25*x+6*v+seed)+.5*Math.sin(52*x+11*v)+.25*Math.sin(73*x+v);
    const sag=.061*(1-Math.cos(bend))+drop*Math.max(0,(t-.333)*1.5);
    pos.setXYZ(i,x+t*.016*Math.sin(v*24+seed),.010*crease+.006*Math.cos(21*v+4*x)-sag,
      v*length+.014*Math.sin(9*x+seed)+.009*Math.cos(13*x));
  }
  geo.computeVertexNormals();
  const cloth=fabric.clone();cloth.side=T.DoubleSide;
  const mesh=new T.Mesh(geo,cloth);
  mesh.position.set(0,y,z);mesh.receiveShadow=mesh.castShadow=true;parent.add(mesh);
}

export function drapes(items,mat,x,z,width,rotation,spread=.36) {
  const group=new T.Group();items.add(group);group.position.set(x,0,z);group.rotation.y=rotation;
  for(const light of [false,true]){
    const fabric=mat.fabric.clone();fabric.side=T.DoubleSide;
    fabric.color.set(light?'#fff9ed':'#ad9785');
    if(light){fabric.opacity=.42;fabric.transparent=true;fabric.depthWrite=false;}
    const size=light?spread*.88:spread;
    for(const side of [-1,1]){
      const geo=new T.PlaneGeometry(size,2.67,72,18),p=geo.attributes.position;
      const tones=[];
      for(let i=0;i<p.count;i++){
        const a=p.getX(i),v=(p.getY(i)+1.335)/2.67;
        const wave=a*(light?94:69)+v*.38+side;
        const fold=Math.sin(wave)+.21*Math.sin(2*wave+.33);
        const shade=.76+.19*fold;
        tones.push(shade,shade,shade);
        p.setXYZ(i,a*(1.1-.1*v),p.getY(i)+.006*(1-v)*fold,fold*.041+.008*Math.cos(a*35));
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));fabric.vertexColors=true;
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,fabric);
      mesh.position.set(side*(width/2+(light?-.15:.11)),1.35,light?0:.060);
      mesh.receiveShadow=true;mesh.castShadow=!light;group.add(mesh);
    }
  }
}

// Small contacts on rugs, tiles and worktops lie above the main floor shadow atlas.
export function contact(parent,x,y,z,width,depth,opacity=.39,round=false){
  const n=96,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.filter='blur(7px)';
  ctx.fillStyle='#26170f';
  ctx.beginPath();
  ctx.roundRect(16,16,64,64,round?32:8);
  ctx.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width*1.5,depth*1.5),
    new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,toneMapped:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);parent.add(mesh);
}
