/* Model coordinates are CSS-oriented: x right, y down, z toward the viewer.
   The renderer and the interactive HTML display use the same perspective. */
(() => {
  const radians = degrees => degrees * Math.PI / 180;
  const silver = [0.69, 0.72, 0.73], alloy = [0.49, 0.52, 0.54],
    graphite = [0.13, 0.145, 0.15], glass = [0.075, 0.089, 0.10],
    rubber = [0.085, 0.09, 0.095], lens = [0.06, 0.105, 0.16];
  const unit = p => { const l = Math.hypot(...p) || 1; return p.map(v => v / l); };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const sub = (a, b) => a.map((v,i) => v - b[i]);
  function rounded(w, h, r, steps = 8) {
    r = Math.min(r,w/2,h/2);
    const points = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner < 2 ? 1 : -1) * (w/2-r);
      const cy = (corner === 1 || corner === 2 ? 1 : -1) * (h/2-r);
      for (let i = 0; i <= steps; i++) {
        const t = (corner - 1 + i/steps)*Math.PI/2;
        points.push([cx + r*Math.cos(t),cy + r*Math.sin(t)]);
      }
    }
    return points;
  }
  class Mesh {
    constructor() { this.vertices = []; }
    triangle(a,b,c,color,finish = 0.4, normals) {
      const face = unit(cross(sub(b,a),sub(c,a)));
      [a,b,c].forEach((v,i) => this.vertices.push(...v,...(normals?.[i] || face),...color,finish));
    }
    // Beveled extrusion with circular corner arcs and flat machined faces.
    body(x,y,z,w,h,d,r,color,options = {}) {
      const {pitch=0, bevel=Math.min(2.5,d*.23), finish=.55, steps=7} = options;
      const a = radians(pitch), co = Math.cos(a), si = Math.sin(a);
      const world = (u,v,t) => [x+u, y+v*co-t*si, z+v*si+t*co];
      const rings = [[bevel,-d/2], [0,-d/2+bevel], [0,d/2-bevel], [bevel,d/2]]
        .map(([inset,depth]) => rounded(w-2*inset,h-2*inset,Math.max(.05,r-inset),steps).map(([u,v])=>world(u,v,depth)));
      for(let i=0; i<rings[0].length; i++) {
        const j=(i+1)%rings[0].length;
        this.triangle(world(0,0,-d/2),rings[0][j],rings[0][i],color,finish);
        this.triangle(world(0,0,d/2),rings[3][i],rings[3][j],color,finish);
        for(let k=0;k<3;k++) {
          this.triangle(rings[k][i],rings[k][j],rings[k+1][j],color,finish);
          this.triangle(rings[k][i],rings[k+1][j],rings[k+1][i],color,finish);
        }
      }
    }
    // An elliptical tube swept round a curve, used for the headset's fabric loop.
    tube(curve, crossSection, color, finish, segments=84) {
      const rows = [];
      for(let i=0;i<=segments;i++) {
        const t=i/segments, p=curve(t), tangent=unit(sub(curve(t+.0001),curve(t-.0001)));
        const side = unit(cross([0,1,0],tangent)), up=unit(cross(tangent,side));
        const row = [];
        for(let j=0;j<=12;j++) {
          const phi=j*Math.PI/6, u=Math.cos(phi), v=Math.sin(phi);
          const normal=unit(side.map((n,k)=>n*u/crossSection[0]+up[k]*v/crossSection[1]));
          row.push([p.map((n,k)=>n+side[k]*u*crossSection[0]+up[k]*v*crossSection[1]),normal]);
        }
        rows.push(row);
      }
      for(let i=0;i<segments;i++) for(let j=0;j<12;j++) {
        const a=rows[i][j], b=rows[i+1][j], c=rows[i+1][j+1], d=rows[i][j+1];
        this.triangle(a[0],b[0],c[0],color,finish,[a[1],b[1],c[1]]);
        this.triangle(a[0],c[0],d[0],color,finish,[a[1],c[1],d[1]]);
      }
    }
  }
  function camera(m,x,y,z,r) {
    for(const [offset,scale,c] of [[-2,1,alloy],[-4,.88,graphite],[-6,.63,lens],[-7,.37,glass]])
      m.body(x,y,z+offset,r*2*scale,r*2*scale,3,r*scale,c,{bevel:.5,finish:.95});
  }
  function model(platform) {
    const m = new Mesh(); let screen, pitch;
    if(platform === "iphone" || platform === "ipad") {
      const fold = platform === "iphone", w=fold?826:862, h=fold?571:606, d=fold?22:17;
      pitch=-4;
      if(fold) {
        for(const sign of [-1,1]) m.body(sign*w/4,0,0,w/2-1,h,d,25,silver);
        m.body(0,0,0,12,h-26,d-2,5,alloy);
        m.body(0,0,0,w-8,h-9,d-5,25,graphite);
      } else m.body(0,0,0,w,h,d,31,silver);
      m.body(0,0,d/2,w-3,h-3,4,29,glass);
      const edge=fold?13:24;
      screen={x:0,y:0,z:d/2+2.5,w:w-edge*2,h:h-edge*2,r:fold?22:15};
      const bx=-w/2+55, by=-h/2+53;
      m.body(bx,by,-d/2-4,fold?80:55,fold?70:55,9,16,alloy);
      camera(m,bx-9,by-8,-d/2-7,fold?15:16);
      if(fold) camera(m,bx+15,by+14,-d/2-7,15);
      m.body(bx+13,by-15,-d/2-11,8,8,2,4,[.9,.88,.71]);
      m.body(w/2, -102,0,4,50,8,2,alloy);
      m.body(-w/2,-78,0,4,65,8,2,alloy);
      m.body(0,h/2,0,43,9,6,4,rubber,{pitch:90});
    } else if(platform === "mac") {
      pitch=-16;
      m.body(0,-54,-99,850,527,17,21,alloy,{pitch:6});
      m.body(0,-55,-90,845,523,4,19,glass,{pitch:6});
      screen={x:0,y:-56,z:-87,w:815,h:490,r:11,pitch:6};
      m.body(0,209,48,859,335,17,17,alloy,{pitch:90,bevel:4});
      m.body(0,200,-17,743,155,4,10,rubber,{pitch:90});
      for(let row=0;row<6;row++) {
        const count=row===0?15:row===5?10:14;
        const widths=row===5?[45,45,43,45,205,45,45,47,54,61]:Array(count).fill(row===0?45:48);
        let left=-(widths.reduce((a,b)=>a+b)+(count-1)*4)/2;
        widths.forEach(width=>{
          m.body(left+width/2,197,-82+row*24,width,row===0?14:20,3,3,[.20,.21,.22],{pitch:90,steps:1,bevel:.5});
          left+=width+4;
        });
      }
      m.body(0,199,142,281,92,2,6,graphite,{pitch:90});
      m.body(0,197.8,142,278,89,2,5,alloy,{pitch:90});
      m.body(0,195,-107,615,18,18,8,graphite);
      for(const x of [-360,360]) for(const z of [-76,176]) m.body(x,220,z,34,20,5,9,rubber,{pitch:90});
    } else if(platform==="tv") {
      pitch=-5;
      m.body(0,-50,0,887,501,24,7,graphite);
      m.body(0,-51,13,882,495,4,5,glass);
      screen={x:0,y:-52,z:15.5,w:866,h:477,r:2};
      m.body(0,-29,-22,650,271,30,20,rubber);
      for (const x of [-275,275]) m.body(x,210,-6,10,44,18,3,graphite);
      m.body(269,231,5,106,82,24,16,rubber,{pitch:90,bevel:4});
      m.body(270,228,47,3,3,2,1,[.8,.86,.8]);
    } else {
      pitch=-7;
      // A spatial window sits above a curved glass visor, seal and rear head band.
      m.body(0,-106,-54,740,396,7,23,alloy,{finish:.8});
      screen={x:0,y:-106,z:-49.9,w:730,h:386,r:19};
      const strap = t => {
        const a=t*2*Math.PI;
        return [192*Math.cos(a),178+14*Math.sin(a),-35+132*Math.sin(a)];
      };
      m.tube(strap,[8,28],[.70,.71,.70],.14);
      m.body(0,174,39,340,109,76,56,[.25,.265,.27],{bevel:16});
      // Curved rectangular superellipse front with a shaped nose bridge.
      const visor=(u,v,depth)=>{
        const angle=u*Math.PI*.37;
        const edge=Math.pow(Math.abs(u),6);
        const height=65*(1-.50*edge);
        return [209*Math.sin(angle),169+height*v-Math.max(0,v)*Math.exp(-u*u*60)*19,
          92*Math.cos(angle)+36+depth-9*v*v];
      };
      for(let i=0;i<48;i++) for(let j=0;j<12;j++) {
        const u=-1+i/24, v=-1+j/6, du=1/24, dv=1/6;
        const a=visor(u,v,0), b=visor(u+du,v,0), c=visor(u+du,v+dv,0), d=visor(u,v+dv,0);
        const border=j===0||j===11||i===0||i===47;
        const color=border?silver:[.10,.125,.157];
        m.triangle(a,b,c,color,2);m.triangle(a,c,d,color,2);
        for(const [edge,e,f] of [[i===0,a,d],[i===47,b,c],[j===0,a,b],[j===11,d,c]]) if(edge){
          const back=p=>[p[0],p[1],p[2]-24];
          m.triangle(e,f,back(f),silver);m.triangle(e,back(f),back(e),silver);
        }
      }
      m.body(140,117,71,24,24,9,12,alloy,{pitch:90});
    }
    return {vertices:new Float32Array(m.vertices),screen,pitch};
  }
  // Compact web export of the silver 14-inch model used in Limen's machine picker.
  async function loadMacBook() {
    const response = await fetch("./assets/demo/macbook-mesh.gz");
    if (!response.ok) throw new Error("MacBook mesh unavailable");
    const bytes = await response.arrayBuffer();
    const compressed = new Uint8Array(bytes)[0] === 0x1f;
    const data = compressed ? await new Response(new Blob([bytes]).stream()
      .pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : bytes;
    const input = new DataView(data), count = input.getUint32(0, true);
    const vertices = new Float32Array(count * 10);
    for (let i = 0; i < count; i++) {
      const offset = 4 + i * 10, bits = input.getUint32(offset + 6, true), out = i * 10;
      for (let axis = 0; axis < 3; axis++) {
        vertices[out + axis] = input.getInt16(offset + 2 * axis, true) * .021;
        vertices[out + 3 + axis] = ((bits >>> (axis * 5)) & 31) / 15.5 - 1;
        vertices[out + 6 + axis] = ((bits >>> (15 + axis * 5)) & 31) / 31;
      }
      vertices[out + 9] = .32;
    }
    const start = 4 + count * 10, triangles = (data.byteLength - start) / 4;
    const expanded = new Float32Array(triangles * 10);
    for (let i = 0; i < triangles; i++) {
      const offset = input.getUint32(start + 4 * i, true) * 10;
      expanded.set(vertices.subarray(offset, offset + 10), i * 10);
    }
    return {vertices:expanded, pitch:-17, screen:{x:0,y:-14.2,z:-227.8,w:632.1,h:416.7,r:8,pitch:20}};
  }
  const vertex = `
    attribute vec3 pos, normal, color;
    attribute float finish;
    uniform vec4 orientation;
    uniform vec2 size, pan;
    uniform float focal, fit;
    varying vec3 n, pigment;
    varying float gloss;
    varying vec2 visorUV;
    void main() {
      float cy=orientation.x, sy=orientation.y, cp=orientation.z, sp=orientation.w;
      mat3 rot=mat3(cy,sp*sy,-cp*sy,0.,cp,sp,sy,-sp*cy,cp*cy);
      vec3 q=(rot*pos)*fit;
      float w=1.-q.z/focal;
      gl_Position=vec4(2.*q.x/size.x+pan.x*w,-2.*q.y/size.y-pan.y*w,-q.z/850.,w);
      visorUV=vec2(pos.x/384.+.5,(pos.y-104.)/130.);
      n=rot*normal; pigment=color; gloss=finish;
    }`;
  const fragment = `
    precision mediump float;
    uniform sampler2D visor;
    varying vec3 n,pigment;
    varying float gloss;
    varying vec2 visorUV;
    void main(){
      vec3 normal=normalize(n);
      float key=max(dot(normal,normalize(vec3(-.5,-.82,.6))),0.);
      float fill=max(dot(normal,normalize(vec3(.7,-.18,-.5))),0.);
      float edge=pow(1.-abs(normal.z),3.);
      float softbox=pow(max(dot(reflect(vec3(0.,0.,-1.),normal),normalize(vec3(-.45,-.29,.85))),0.),8.);
      vec3 rgb=pigment*(.68+.40*key+.20*fill)+gloss*(softbox*.22+edge*.13);
      if(gloss>1.5) {
        vec4 surface=texture2D(visor,clamp(visorUV,0.,1.));
        rgb=mix(rgb,surface.rgb,surface.a);
      }
      gl_FragColor=vec4(rgb,1.);
    }`;
  function create(canvas) {
    const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl) return null;
    function shader(type, source){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,n,offset] of [["pos",3,0],["normal",3,3],["color",3,6],["finish",1,9]]){
      const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,offset*4);
    }
    const uniform=name=>gl.getUniformLocation(program,name),
      orientation=uniform("orientation"), size=uniform("size"),pan=uniform("pan"),focal=uniform("focal"),fit=uniform("fit");
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const visor=new Image();
    visor.onload=()=>{
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,visor);
      canvas.dispatchEvent(new Event("materialready"));
    };
    visor.src="./assets/demo/vision-glass.webp";
    let count=0;
    gl.enable(gl.DEPTH_TEST);
    return {
      select(platform, hardware){
        const mesh=hardware || model(platform);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
        count=mesh.vertices.length/10;
        return mesh;
      },
      draw(yaw,pitch,x,y,scaleToFit){
        const scale=Math.min(devicePixelRatio||1,2), w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale);
        if (!w || !h) return;
        if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
        gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const a=radians(yaw), b=radians(pitch);
        gl.uniform4f(orientation,Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b));
        gl.uniform2f(size,1000,700);gl.uniform2f(pan,x/50,y/50);gl.uniform1f(focal,2200);gl.uniform1f(fit,scaleToFit);
        gl.drawArrays(gl.TRIANGLES,0,count);
      }
    };
  }
  window.LimenDeviceModels = {create, loadMacBook};
})();
