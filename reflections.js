import {Shape,ShapeGeometry,PlaneGeometry} from './vendor/three.module.min.js';
import {Reflector} from './vendor/Reflector.js';

let renderingReflection=false;
function preventNestedReflection(reflection){
  const before=reflection.onBeforeRender;
  reflection.onBeforeRender=function(...args){
    if(renderingReflection)return;
    renderingReflection=true;
    try{before.apply(this,args);}finally{renderingReflection=false;}
  };
  return reflection;
}
export function arch(width,height){
  const r=width/2,y=Math.max(0,(height-width)/2);
  const outline=new Shape();
  outline.absarc(0,y,r,0,Math.PI,false);
  outline.lineTo(-r,-y);
  outline.absarc(0,-y,r,Math.PI,2*Math.PI,false);
  outline.closePath();
  return new ShapeGeometry(outline,24);
}
export function ovalMirror(width,height){
  return mirrorSurface(arch(width,height));
}
export function rectangularMirror(width,height){
  return mirrorSurface(new PlaneGeometry(width,height));
}
function mirrorSurface(geometry){
  const mirror=preventNestedReflection(new Reflector(geometry,{
    color:0xbfc6c9,textureWidth:512,textureHeight:640,clipBias:.001,multisample:0
  }));

  return mirror;
}

export function floorReflection(scene){
  const base=Reflector.ReflectorShader;
  const shader={
    ...base,
    vertexShader:base.vertexShader
      .replace('varying vec4 vUv;','varying vec4 vUv; varying vec3 vView; varying vec3 vNormal;')
      .replace('vUv = textureMatrix','vView = -(modelViewMatrix * vec4(position, 1.0)).xyz; vNormal = normalMatrix * normal; vUv = textureMatrix'),
    fragmentShader:base.fragmentShader
      .replace('varying vec4 vUv;','varying vec4 vUv; varying vec3 vView; varying vec3 vNormal;')
      .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
        vec2 uv = vUv.xy / vUv.w;
        vec2 offset = vec2(0.003, 0.006);
        vec3 soft = base.rgb * 0.36;
        soft += (texture2D(tDiffuse, uv + offset).rgb + texture2D(tDiffuse, uv - offset).rgb) * 0.16;
        soft += (texture2D(tDiffuse, uv + vec2(offset.x, -offset.y)).rgb
               + texture2D(tDiffuse, uv + vec2(-offset.x, offset.y)).rgb) * 0.16;
        float grazing = 1.0 - clamp(dot(normalize(vView), normalize(vNormal)), 0.0, 1.0);
        gl_FragColor = vec4(soft, 0.045 + 0.27 * pow(grazing, 2.8));
      `)
  };
  const reflection=preventNestedReflection(new Reflector(new PlaneGeometry(6.78,4.52),{
    textureWidth:384,textureHeight:256,multisample:0,clipBias:.001,shader
  }));
  reflection.rotation.x=-Math.PI/2;
  reflection.position.set(3.92,.005,5.91);
  reflection.material.transparent=true;
  reflection.material.depthWrite=false;
  scene.add(reflection);
  return reflection;
}
