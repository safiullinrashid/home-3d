import * as T from './vendor/three.module.min.js';

export const tileSize = .60;
const count = 4;
export const tileRepeat = tileSize * count;

// A continuous world-space grid keeps joints aligned through doorways.
export function tiledSurface(texture, tone, style) {
  const marble = style === 'marble';
  const glaze = style === 'glaze';
  const map = texture(1024, (ctx, size) => {
    const cell = size / count;
    const joint = size * .002 / tileRepeat;
    let seed = 431;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = glaze ? '#ffffff' : '#a9a39a';
    ctx.fillRect(0,0,size,size);
    const noise = document.createElement('canvas');
    const brush = noise.getContext('2d');
    for(let row=0; row<count; row++){
      for(let col=0; col<count; col++){
        ctx.save();
        ctx.translate(col*cell,row*cell);
        ctx.beginPath();
        const gx=glaze?6:joint,gy=glaze?2.1:joint;
        ctx.rect(gx/2,gy/2,cell-gx,cell-gy);
        ctx.clip();
        const value = 236 + Math.floor(random() * (glaze ? 19 : 10));
        ctx.fillStyle = 'rgb('+value+','+value+','+value+')';
        ctx.fillRect(0,0,cell,cell);
        for(const resolution of [5,17,64,256]){
          noise.width=noise.height=resolution;
          const pixels=brush.createImageData(resolution,resolution);
          for(let index=0;index<pixels.data.length;index+=4){
            const level = Math.floor(random()*255);
            pixels.data.set([level,level,level,255],index);
          }
          brush.putImageData(pixels,0,0);
          ctx.globalAlpha=marble?.033:.052;
          ctx.drawImage(noise,0,0,cell,cell);
        }
        ctx.globalAlpha=1;
        if(marble){
          ctx.translate(cell/2,cell/2);
          ctx.rotate((random()-.5)*.8);
          const origin = (random()-.5)*cell*1.7;
          for(let branch=0;branch<4;branch++){
            const start = branch===0 ? -200 : random()*170-120;
            const drift = (random()-.5)*.55;
            const path = new Path2D();
            for(let i=start;i<=210;i+=2){
              const y=origin+i*.81+Math.sin(i*.05)*5+Math.cos(i*.13)*2+(i-start)*drift+random()*1.8;
              path.lineTo(i,y);
            }
            for(const [width,alpha] of [[13,.042],[4,.10],[.95,.32]]){
              ctx.lineWidth=width;ctx.globalAlpha=alpha/(1+branch*.55);
              ctx.strokeStyle='#7d685a';ctx.stroke(path);
            }
          }
        }
        ctx.restore();
      }
    }
  });
  const result = new T.MeshPhysicalMaterial({
    color:tone,map,roughness:glaze?.28:marble?.36:.52,
    clearcoat:glaze?.5:.2,clearcoatRoughness:.35
  });
  result.bumpMap=map;result.bumpScale=glaze?.003:.00085;
  result.userData.tile=true;
  return result;
}

export function tileBox(geometry){
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const u=Math.abs(normal.getX(i))>.5?position.getZ(i):position.getX(i);
    const v=Math.abs(normal.getY(i))>.5?position.getZ(i):position.getY(i);
    const {width,height,depth}=geometry.parameters;
    const span=Math.abs(normal.getX(i))>.5?depth:width;
    const rise=Math.abs(normal.getY(i))>.5?depth:height;
    uv.setXY(i,(u+span/2)/tileRepeat,(v+rise/2)/tileRepeat);
  }
}

// A soft contact shadow is baked from actual object footprints, including resized furniture.
export function addContactShadows(scene,obstacles,fixedCount,items){
  const scale=64;
  const canvas=document.createElement('canvas');
  canvas.width=12*scale;canvas.height=16*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  const shadow=new T.Mesh(new T.PlaneGeometry(12,16),material);
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set(6,.004,8);
  scene.add(shadow);
  function paint(){
    ctx.clearRect(0,0,12,16);
    ctx.fillStyle='#27190f';
    ctx.shadowColor='#221608';
    for(const [index,[a,b,c,d]] of obstacles.entries()){
      const fixed=index<fixedCount;
      if(!fixed&&!items.visible)continue;
      const inset=fixed?0:.045;
      if(c-a<2*inset||d-b<2*inset)continue;
      for(const [blur,amount] of fixed?[[18,.22],[5,.21]]:[[20,.16],[8,.11]]){
        ctx.beginPath();
        ctx.roundRect(a+inset,b+inset,c-a-2*inset,d-b-2*inset,fixed?0:Math.min((c-a)/3,(d-b)/3));
        ctx.shadowBlur=blur;
        ctx.globalAlpha=amount;
        ctx.fill();
      }
    }
    texture.needsUpdate=true;
  }
  paint();
  return paint;
}

// Secondary UVs run continuously across the lintel and sides of each opening.
// Indirect skylight fades near the perimeter, even on a long, unbroken wall.
export function wallShading(materials) {
  const size=256;
  const pixels=new Uint8Array(size*size);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const u=col/(size-1),v=row/(size-1);
    const edge=Math.min(u,1-u);
    const horizontal=1-.28*Math.exp(-edge*21)-.09*Math.exp(-edge*5);
    const vertical=1-.47*Math.exp(-v*8)-.25*Math.exp(-(1-v)*15);
    pixels[row*size+col]=Math.round(255*horizontal*vertical);
  }
  const ao=new T.DataTexture(pixels,size,size,T.RedFormat);
  ao.channel=1;ao.magFilter=ao.minFilter=T.LinearFilter;ao.needsUpdate=true;
  for(const material of materials)material.aoMap=ao;
}

export function wallUV(geometry,from,to,bottom,top,length,height){
  const pos=geometry.attributes.position;
  const uv=geometry.attributes.uv.clone();
  for(let i=0;i<pos.count;i++){
    const u=(pos.getX(i)+(from+to)*.5)/length;
    const v=(pos.getY(i)+(top+bottom)*.5)/height;
    uv.setXY(i,u,v);
  }
  geometry.setAttribute('uv1',uv);
}
