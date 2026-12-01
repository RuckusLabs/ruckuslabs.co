(() => {
  const view=document.querySelector(".device-view"), figure=view.closest(".session"),
    device=view.querySelector(".duo"), screen=device.querySelector(".duo-screen"),
    pan=document.querySelector(".move-device"), platforms=document.querySelector(".platforms");
  const canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)"), fine=matchMedia("(hover: hover) and (pointer: fine)");
  const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
  let renderer=null, display, pitch=0, yaw=0, x=0, y=0, drag=null, id=0, previous=0;
  let hovering=false, hoverYaw=0, manual=false, visible=true, phase=0, width=0;

  function paint() {
    const reverse=Math.cos(yaw*Math.PI/180)<0;
    device.classList.toggle("is-back",reverse);
    screen.inert=reverse;
    if(!renderer){
      device.style.setProperty("--yaw",clamp(yaw,28)+"deg");
      device.style.setProperty("--pan-x",x+"%");
      device.style.setProperty("--pan-y",y+"%");
      return;
    }
    const k=width/1000, d=display;
    const fit=1-.16*Math.abs(Math.sin(yaw*Math.PI/180));
    device.style.transform="translate(-50%,-50%) translate("+x*width/100+"px,"+y*width*.7/100+"px) "+
      "perspective("+2200*k+"px) scale3d("+fit+","+fit+","+fit+") rotateX("+pitch+"deg) rotateY("+yaw+"deg) "+
      "translate3d("+d.x*k+"px,"+d.y*k+"px,"+d.z*k+"px) rotateX("+(d.pitch||0)+"deg)";
    renderer.draw(yaw,pitch,x,y,fit);
  }

  function stop(){ cancelAnimationFrame(id); id=0; previous=0; }
  function frame(now) {
    id=0;
    if(!visible || document.hidden || drag || reduced.matches || !renderer || manual) return;
    const dt=Math.min(64,previous ? now-previous : 16);
    previous=now;
    if(!hovering) phase+=dt*.00019;
    const goal=hovering ? hoverYaw : -10+5*Math.sin(phase);
    yaw+=(goal-yaw)*(1-Math.exp(-dt/78));
    if(Math.abs(goal-yaw)<.04) yaw=goal;
    paint();
    if(!hovering || yaw!==goal) id=requestAnimationFrame(frame);
  }
  function animate(){ if(!id && renderer && visible && !document.hidden && !manual && !reduced.matches) id=requestAnimationFrame(frame); }
  function resize(){
    width=view.clientWidth;
    if(display) device.style.setProperty("--radius",Math.max(0,display.r*width/1000)+"px");
    paint();
  }
  function reset() { stop();yaw=0;hoverYaw=0;x=y=0;manual=false;paint();animate(); }
  let macBook, loadingMacBook;
  function select(){
    if(renderer){
      const platform=figure.dataset.platform;
      if(platform==="mac" && !loadingMacBook && !macBook){
        loadingMacBook=window.LimenDeviceModels.loadMacBook().then(mesh=>{
          macBook=mesh;
          if(figure.dataset.platform==="mac" && renderer) select();
        }).catch(()=>{loadingMacBook=null;});
      }
      const m=renderer.select(platform, platform==="mac" ? macBook : null);
      display=m.screen; pitch=m.pitch;
      device.style.width=display.w/10+"%";device.style.height=display.h/7+"%";
    }
    width=view.clientWidth;
    reset();resize();
  }
  function setup(){
    try { renderer=window.LimenDeviceModels?.create(canvas); } catch { renderer=null; }
    if(renderer){ view.prepend(canvas);view.classList.add("has-mesh"); }
    select();
  }
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();stop();renderer=null;canvas.remove();view.classList.remove("has-mesh");
    for(const key of ["transform","width","height","--radius"]) device.style.removeProperty(key);
    reset();
  });
  canvas.addEventListener("webglcontextrestored",setup);
  view.dataset.ready="";view.tabIndex=0;view.setAttribute("role","group");
  view.setAttribute("aria-label","Device preview. Drag or use left and right arrows to rotate. Select Pan device to move. Home resets the view.");
  pan.hidden=false;
  pan.addEventListener("click",()=>{
    const enabled=pan.getAttribute("aria-pressed")!=="true";
    pan.setAttribute("aria-pressed",String(enabled));view.dataset.mode=enabled?"pan":"rotate";
  });
  const control="button,input,textarea,.mac-window,.remote-hud,.demo-popover,.demo-keys,.demo-offline,.mac-dock,.mac-bar";
  view.addEventListener("pointerdown",event=>{
    if(event.button!==0||!event.isPrimary||event.target.closest(control))return;
    stop();drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,yaw,x,y,
      pan:event.shiftKey||view.dataset.mode==="pan"};
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointerenter",event=>{
    if(event.pointerType==="touch"||!fine.matches)return;
    hovering=true;
    if(!manual){ hoverYaw=0;animate(); }
  });
  view.addEventListener("pointerleave",()=>{hovering=false;animate();});
  view.addEventListener("pointermove",event=>{
    if(!drag){
      if(event.pointerType!=="touch" && fine.matches && !manual){
        hovering=true;
        const r=view.getBoundingClientRect();
        // Hold a steady surface under interactive controls.
        hoverYaw=event.target.closest(control) ? yaw : clamp((event.clientX-r.left)/r.width-.5,.5)*13;
        animate();
      }
      return;
    }
    if(event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
    if(Math.hypot(dx,dy)<3)return;
    manual=true;view.classList.add("is-dragging");
    if(drag.pan){x=clamp(drag.x+100*dx/view.clientWidth,8);y=clamp(drag.y+100*dy/view.clientHeight,8);}
    else yaw=renderer?(drag.yaw+260*dx/view.clientWidth)%360:clamp(drag.yaw+100*dx/view.clientWidth,28);
    paint();
  });
  function end(event){if(event.pointerId!==drag?.id)return;drag=null;view.classList.remove("is-dragging");animate();}
  for(const name of ["lostpointercapture","pointercancel","pointerup"])view.addEventListener(name,end);
  view.addEventListener("dblclick",event=>{if(!event.target.closest(control))reset();});
  view.addEventListener("focusin",()=>{ if(!manual){hovering=true;hoverYaw=0;animate();} });
  view.addEventListener("focusout",event=>{ if(!view.contains(event.relatedTarget)){hovering=view.matches(":hover");animate();} });
  view.addEventListener("keydown",event=>{
    if(event.target!==view||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(event.key))return;
    event.preventDefault();
    if(event.key==="Home"){reset();return;}
    stop();manual=true;
    const h=Number(event.key==="ArrowRight")-Number(event.key==="ArrowLeft");
    if(view.dataset.mode==="pan"||event.shiftKey){
      x=clamp(x+h*2,8);y=clamp(y+Number(event.key==="ArrowDown")-Number(event.key==="ArrowUp"),8);
    }else yaw=renderer?(yaw+h*15)%360:clamp(yaw+h*10,28);
    paint();
  });
  reduced.addEventListener("change",reset);
  platforms.addEventListener("change",select);
  document.addEventListener("visibilitychange",()=>document.hidden?stop():animate());
  new ResizeObserver(resize).observe(view);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)animate();else stop();}).observe(view);
  canvas.addEventListener("materialready",paint);
  setup();
})();
