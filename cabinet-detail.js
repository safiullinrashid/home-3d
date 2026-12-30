import * as T from './vendor/three.module.min.js';
import {rounded} from './living.js';

const rib=new T.MeshStandardMaterial({color:'#706054',roughness:.72});
const wool=[0xdacbb7,0xa69a85,0xf2e5d6,0x92867d,0xc0ad99].map(color=>new T.MeshStandardMaterial({color,roughness:.93}));

function hangingClothes(parent,x,y,z,yaw,index,bump){
  const hanger=new T.Group();
  hanger.position.set(x,y,z);hanger.rotation.y=yaw;parent.add(hanger);
  const hangerShape=new T.CatmullRomCurve3([
    new T.Vector3(-.15,-.075,0),new T.Vector3(-.03,-.01,0),new T.Vector3(0,0,0),
    new T.Vector3(.05,-.02,0),new T.Vector3(.15,-.075,0)
  ]);
  const hook=new T.TorusGeometry(.025,.0035,6,16,Math.PI*1.52);
  const hangerTop=new T.Mesh(hook,rib);hangerTop.position.set(0,.026,0);hanger.add(hangerTop);
  hanger.add(new T.Mesh(new T.TubeGeometry(hangerShape,12,.0035,6,false),rib));
  const fabric=wool[index%wool.length].clone();fabric.bumpMap=bump;fabric.bumpScale=.0014;
  const outline=new T.Shape();
  const length=.41+index%3*.033,shoulder=.116+index%3*.008;
  outline.moveTo(-.044,-.029);
  outline.lineTo(-shoulder,-.052);
  outline.quadraticCurveTo(-.154,-.075,-.166,-.163);
  outline.lineTo(-.124,-.180);
  outline.lineTo(-.099,-.135);
  outline.quadraticCurveTo(-.084,-.23,-.111,-length);
  outline.quadraticCurveTo(-.009,-length-.017,.105,-length);
  outline.quadraticCurveTo(.091,-.30,.105,-.134);
  outline.lineTo(.126,-.181);outline.lineTo(.165,-.161);
  outline.quadraticCurveTo(.137,-.076,shoulder,-.051);
  outline.lineTo(.044,-.029);outline.quadraticCurveTo(0,-.078,-.044,-.029);
  const shirt=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.014,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.009,bevelThickness:.008,curveSegments:7}),fabric);
  shirt.castShadow=true;shirt.receiveShadow=true;hanger.add(shirt);
  for(const x of [-.060,-.017,.041,.068]){
    const fold=new T.CatmullRomCurve3([
      new T.Vector3(x*.68,-.10,.009),new T.Vector3(x-.010,-.25,.019),
      new T.Vector3(x+.008,-length+.012,.020)
    ]);
    hanger.add(new T.Mesh(new T.TubeGeometry(fold,7,.003,4,false),fabric));
  }
}

export function openWardrobe({group,box,wood,finish,fabric,w,d,h,collide,x,z}){
  const side=Math.min(.36,w*.24),back=Math.min(.41,d*.32);
  const left=-w/2,right=w/2,backZ=-d/2,frontZ=d/2;
  const add=(...args)=>box(...args,group);
  const wingDepth=d-back;
  for(const [edge,direction] of [[left,1],[right,-1]]){
    const inner=edge+side*direction;
    add(edge+direction*.012,h/2,backZ+back+wingDepth/2,.024,h,wingDepth,wood);
    add(inner,h/2,frontZ-.013,.025,h,.026,finish);
    add(edge+direction*side/2,h/2,frontZ-.011,side,h,.022,wood);
    for(const y of [.10,.44,.86,1.29,1.73,h-.025])
      add(edge+direction*side/2,y,backZ+back+wingDepth/2,side,.024,wingDepth,wood);
    if(direction<0){
      for(const [i,y] of [1.32,.89,.47].entries()){
        for(let j=0;j<3;j++){
          const fold=new T.Mesh(rounded(side*.73,.038,.29-j*.014,.015),wool[(i+j)%wool.length]);
          fold.position.set(edge-.17+j*.006,y+j*.038+.024,backZ+back+.25-j*.007);
          fold.castShadow=true;fold.receiveShadow=true;group.add(fold);
        }
      }
    }else{
      const rod=add(edge+.19,1.65,backZ+back+wingDepth/2,.020,.023,wingDepth*.91,rib);
      rod.castShadow=false;
      for(let i=0;i<5;i++){
        const tz=backZ+back+.11+i*.137;
        hangingClothes(group,edge+.17,1.63,tz,Math.PI*.50+i*.10,i,fabric.bumpMap);
      }
    }
    collide(x+edge+side*direction/2,z+backZ+back+wingDepth/2,side,wingDepth);
  }
  add(0,h/2,backZ+.012,w,h,.024,wood);
  const clear=w-side*2;
  for(const y of [.11,.72,1.28,h-.024])add(0,y,backZ+back/2,clear,.025,back,wood);
  add(0,1.81,backZ+back*.67,clear,.023,.023,rib);
  for(let i=0;i<4;i++){
    const px=clear*((i+.5)/4-.5);
    hangingClothes(group,px,1.80,backZ+back*.60,1.27+i*.09,i+2,fabric.bumpMap);
  }
  collide(x,z+backZ+back/2,w,back);
}
