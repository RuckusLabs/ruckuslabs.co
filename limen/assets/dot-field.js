(() => {
  const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "dot-field";
  canvas.setAttribute("aria-hidden", "true");
  const step = 11, offset = 5.675, radius = .675, reach = 82, pad = reach+12;
  let pointer = null, center = null, previous = null, strength = 0, id = 0;
  function paint(x0,y0,x1,y1, affected) {
    ctx.save();
    ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
    ctx.clearRect(x0,y0,x1-x0,y1-y0);
    ctx.beginPath();
    const firstX = offset + Math.floor((x0-offset-8)/step)*step;
    const firstY = offset + Math.floor((y0-offset-8)/step)*step;
    for(let y=firstY;y<=y1+8;y+=step)for(let x=firstX;x<=x1+8;x+=step){
      let px=x,py=y;
      if(affected){
        const dx=x-center.x, dy=y-center.y, distance=Math.hypot(dx,dy);
        if(distance < reach && distance>0){
          const falloff=1-distance/reach, push=7.5*strength*falloff*falloff;
          px+=dx/distance*push;py+=dy/distance*push;
        }
      }
      ctx.moveTo(px+radius,py);ctx.arc(px,py,radius,0,Math.PI*2);
    }
    ctx.fillStyle="rgba(0,0,0,.16)";ctx.fill();ctx.restore();
  }
  function patch(point,affected){paint(Math.floor(point.x-pad),Math.floor(point.y-pad),Math.ceil(point.x+pad),Math.ceil(point.y+pad),affected);}
  function frame(){
    id=0;
    if(previous)patch(previous,false);
    if(pointer){
      if(!center)center={...pointer};
      center.x+=(pointer.x-center.x)*.34;center.y+=(pointer.y-center.y)*.34;
      strength+=(1-strength)*.23;
    }else strength*=.82;
    if(strength<.012 && !pointer){center=previous=null;return;}
    if(center){patch(center,true);previous={...center};}
    if(!pointer || Math.abs(center.x-pointer.x)+Math.abs(center.y-pointer.y)>.25 || 1-strength>.005)wake();
  }
  function wake(){if(!id&&!document.hidden)id=requestAnimationFrame(frame);}
  function resize(){
    if(!enabled.matches)return;
    const scale=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    paint(0,0,innerWidth,innerHeight,false);
    previous=null;if(pointer)wake();
  }
  function leave(){pointer=null;if(center)wake();}
  function move(event){if(event.pointerType==="touch")return;pointer={x:event.clientX,y:event.clientY};wake();}
  function configure(){
    if(enabled.matches){
      document.body.prepend(canvas);document.body.classList.add("has-dot-field");
      resize();
      document.addEventListener("pointermove",move,{passive:true});
      document.documentElement.addEventListener("pointerleave",leave);
      window.addEventListener("blur",leave);window.addEventListener("resize",resize);
    }else{
      document.removeEventListener("pointermove",move);document.documentElement.removeEventListener("pointerleave",leave);
      window.removeEventListener("blur",leave);window.removeEventListener("resize",resize);
      document.body.classList.remove("has-dot-field");canvas.remove();
      cancelAnimationFrame(id);id=0;pointer=center=previous=null;strength=0;
    }
  }
  configure();enabled.addEventListener("change",configure);
})();
