import * as T from "./lib/three.module.min.js";
import { RoomEnvironment } from "./lib/RoomEnvironment.js";

// Geometry and material maps come from the AR Quick Look downloads on Apple's
// /iphone-duo/, /ipad-pro/, /macbook-pro/proled-xdr-display/ and /apple-vision-pro/ pages.
// The TV and Siri Remote use product artwork from /shop/buy-tv/apple-tv-4k.
// Display rectangles are measured in the coordinates of each source mesh.
const hardware = {
  iphone: {scale:48, origin:[0,5.9,0], pitch:-3, display:[0,5.897,.251,15.7987,11.1035,0,55]},
  ipad: {scale:30, origin:[0,0,0], pitch:-4, display:[0,0,.012,26.346,19.815,0,14]},
  mac: {scale:21, origin:[0,9.49,-3.61], pitch:-17, display:[0,10.166,-14.47,30.0997,19.84,20,8]},
  vision: {scale:16, origin:[0,1.5,0], pitch:-4},
  tv: {pitch:-8}
};

async function loadModel(id) {
  const response = await fetch(new URL(id+".bin.gz"+(id==="iphone" || id==="mac" ? "?v=black" : ""),import.meta.url));
  if (!response.ok) throw Error("Could not load "+id);
  let bytes = await response.arrayBuffer();
  if (new Uint8Array(bytes)[0]===0x1f) {
    bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  const length = new DataView(bytes).getUint32(0,true), start=4+length;
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length)));
  const bitmaps = new Map(), textures = new Map();
  async function texture(input,color) {
    const {image,uv}=input, key=[image,uv,color].join("/");
    if(!textures.has(key)) {
      if(!bitmaps.has(image)) {
        const [offset,size]=data.textures[image];
        bitmaps.set(image,createImageBitmap(new Blob([new Uint8Array(bytes,start+offset,size)],{type:"image/webp"}),{imageOrientation:"flipY",colorSpaceConversion:"none"}));
      }
      textures.set(key,bitmaps.get(image).then(bitmap=>{
        const t=new T.Texture(bitmap); t.channel=uv; t.wrapS=t.wrapT=T.RepeatWrapping;
        t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace; t.anisotropy=8; t.needsUpdate=true;
        return t;
      }));
    }
    return textures.get(key);
  }
  const materials=new Map();
  await Promise.all(Object.entries(data.materials).map(async ([name,m])=>{
    const props={color:Array.isArray(m.diffuseColor)?new T.Color(...m.diffuseColor):0xffffff,
      roughness:typeof m.roughness==="number"?Math.max(.06,m.roughness):.85,
      metalness:typeof m.metallic==="number"?m.metallic:m.metallic?.image?1:0,
      clearcoat:typeof m.clearcoat==="number"?m.clearcoat:0,clearcoatRoughness:.2,
      side:T.DoubleSide};
    if(typeof m.opacity==="number" && m.opacity<1){ props.opacity=m.opacity;props.transparent=true;props.depthWrite=false; }
    for(const [map,input,color] of [["map",m.diffuseColor,true],["roughnessMap",m.roughness],["metalnessMap",m.metallic],["normalMap",m.normal],["aoMap",m.occlusion],["alphaMap",m.opacity],["emissiveMap",m.emissiveColor,true]]){
      if(input?.image && input.image!=="SCREEN"){
        props[map]=await texture(input,Boolean(color));
        if(map==="alphaMap")props.alphaTest=.45;
        if(map==="emissiveMap")props.emissive=new T.Color(1,1,1);
      }
    }
    materials.set(name,new T.MeshPhysicalMaterial(props));
  }));
  const model=new T.Group();
  for (const [name,offset,count,indexOffset,indexCount] of data.geometry) {
    const geometry=new T.BufferGeometry();
    const buffer=new T.InterleavedBuffer(new Float32Array(bytes,start+offset,count*10),10);
    for(const [key,size,at] of [["position",3,0],["normal",3,3],["uv",2,6],["uv1",2,8]]){
      geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,size,at));
    }
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(bytes,start+indexOffset,indexCount),1));
    model.add(new T.Mesh(geometry,materials.get(data.mesh[name])));
  }
  const spec=hardware[id], group=new T.Group();
  model.position.fromArray(spec.origin).multiplyScalar(-spec.scale);
  model.scale.setScalar(spec.scale); group.add(model);
  if(id==="vision"){
    group.rotation.y=-Math.PI*.18;group.position.set(0,-124,0);
    const presentation=new T.Group();presentation.add(group);return presentation;
  }
  return group;
}

async function television() {
  const group=new T.Group();
  function slab(w,h,d,r,color) {
    const shape=new T.Shape();shape.moveTo(-w/2+r,-h/2);
    shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
    shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
    shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
    shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    return new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:3,bevelSize:1,bevelThickness:1}),new T.MeshStandardMaterial({color,roughness:.48}));
  }
  const panel=slab(780,442,13,2,0x242529);
  panel.position.set(0,72,-13);group.add(panel);
  // The pedestal, receiver, and remote share a tabletop at y = -222.
  const stem=slab(42,72,16,4,0x343538);
  stem.position.set(0,-182,-18);
  const foot=slab(208,100,6,9,0x333437);
  foot.rotation.x=-Math.PI/2;
  foot.position.set(0,-222,4);
  group.add(stem,foot);
  const loader=new T.TextureLoader();
  async function product(name,w,h,depth,r,x,z) {
    const texture=await loader.loadAsync(new URL(name+".webp",import.meta.url).href);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
    const body=slab(w,h,depth,r,name==="tv-box"?0x18191a:0xbcbec1);
    const top=new T.Mesh(new T.PlaneGeometry(w+2,h+2),
      new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.2,toneMapped:false}));
    top.position.z=depth+1.1;body.add(top);
    body.rotation.x=-Math.PI/2;
    body.position.set(x,-221,z);
    group.add(body);
  }
  await Promise.all([product("tv-box",96,96,30,18,184,28),product("siri-remote",32,132,8,6,261,43)]);
  return group;
}

export function create(canvas) {
  const render=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});
  render.setClearColor(0,0);render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.05;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(2*Math.atan(350/2200)*180/Math.PI,10/7,700,4000);
  camera.position.z=2200;
  const room=new RoomEnvironment(), env=new T.PMREMGenerator(render);
  scene.environment=env.fromScene(room,.04).texture;env.dispose();room.dispose();
  const key=new T.DirectionalLight(0xfffaf2,2);key.position.set(-3,5,4);scene.add(key);
  const fill=new T.DirectionalLight(0xe9f5ff,.8);fill.position.set(3,2,-3);scene.add(fill);
  const cache=new Map(),pivot=new T.Group();scene.add(pivot);
  return {
    async load(id) {
      if(!cache.has(id)) cache.set(id,(id==="tv"?Promise.resolve(television()):loadModel(id)).catch(e=>{cache.delete(id);throw e;}));
      return cache.get(id);
    },
    select(id,model) {
      pivot.clear();pivot.add(model);
      const s=hardware[id];
      if(!s.display)return {pitch:s.pitch,screen:id==="tv"?{x:0,y:-72,z:2,w:770,h:432,r:2}:{x:0,y:-74,z:-65,w:760,h:390,r:19}};
      const [x,y,z,w,h,pitch,r]=s.display, [cx,cy,cz]=s.origin;
      return {pitch:s.pitch,screen:{x:(x-cx)*s.scale,y:(cy-y)*s.scale,z:(z-cz)*s.scale,w:w*s.scale,h:h*s.scale,pitch,r}};
    },
    draw(yaw,pitch,x,y,fit) {
      const ratio=Math.min(devicePixelRatio||1,2);
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h)render.setSize(w,h,false);
      camera.setViewOffset(w,h,-x*w/100,-y*h/100,w,h);
      pivot.rotation.set(-pitch*Math.PI/180,yaw*Math.PI/180,0);pivot.scale.setScalar(fit);
      render.render(scene,camera);
    }
  };
}
