(() => {
  const demo = document.querySelector("#session-demo");
  if (!demo) return;
  const find = selector => demo.querySelector(selector);
  const duo = find(".duo");
  const screen = find(".duo-screen");
  const desktop = find(".mac-desktop");
  const surface = find(".mac-surface");
  const win = find(".mac-window");
  const body = find(".window-body");
  const hud = find(".remote-hud");
  const menu = find(".demo-popover");
  const keys = find(".demo-keys");
  const note = document.createElement("textarea");
  note.className = "demo-note";
  note.setAttribute("aria-label", "Edit demo note");

  const library = {
    Projects: ["Design", "Notes", "Reference"],
    Design: ["Project brief"],
    Notes: ["Field notes"],
    Reference: ["Ridgeline"]
  };
  const notes = new Map([
    ["Field notes", "A few things for the next trip…"],
    ["Project brief", "Limen\n\nA quiet workspace, wherever you open it."]
  ]);
  const state = {
    app: "Finder", folder: "Projects", note: "Field notes", list: false,
    keyboard: false, shifted: false, collapsed: false, zoomed: false,
    pointer: true, follow: true, connected: true
  };
  const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), Math.max(lo, hi));
  const iconPath = "./assets/demo/icons.svg#";
  function icon(name, extraClass = "") {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    shape.setAttribute("aria-hidden", "true");
    if (extraClass) shape.setAttribute("class", extraClass);
    const use = document.createElementNS(shape.namespaceURI, "use");
    use.setAttribute("href", iconPath + name);
    shape.append(use);
    return shape;
  }
  function button(label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.dataset.action = action;
    return el;
  }
  function showWindow(app) {
    state.app = app;
    win.hidden = false;
    body.replaceChildren();
    find(".app-name").textContent = app;
    find(".finder-back").hidden = app !== "Finder" || state.folder === "Projects";
    const finder = app === "Finder";
    for (const selector of [".finder-sidebar", ".finder-status", ".finder-view"]) find(selector).hidden = !finder;
    for (const place of win.querySelectorAll("[data-location]")) {
      place.setAttribute("aria-current", place.dataset.location === state.folder ? "page" : "false");
    }
    let title;
    if (app === "Finder") {
      title = state.folder;
      const count = library[state.folder].length;
      find(".finder-status").textContent = count + (count === 1 ? " item" : " items");
      const nextView = state.list ? "layout-grid" : "list";
      find(".finder-view use").setAttribute("href", iconPath + nextView);
      find(".finder-view").setAttribute("aria-label", state.list ? "Show as icons" : "Show as list");
      const files = document.createElement("div");
      files.className = state.list ? "finder-grid as-list" : "finder-grid";
      for (const name of library[state.folder]) {
        const item = button(name, "open-file");
        item.dataset.file = name;
        if (Object.hasOwn(library, name)) {
          const folder = document.createElement("span");
          folder.className = "folder-icon";
          item.prepend(folder);
        } else {
          item.prepend(icon(name === "Ridgeline" ? "image" : "file-text"));
        }
        files.append(item);
      }
      body.append(files);
    } else if (app === "Notes") {
      title = state.note;
      note.value = notes.get(title) || "";
      body.append(note);
    } else if (app === "Demo sign-in") {
      title = app;
      const field = document.createElement("div");
      field.className = "demo-credential";
      const label = document.createElement("span");
      label.textContent = "Sample password";
      const value = document.createElement("output");
      value.textContent = "••••••••";
      value.setAttribute("aria-label","Sample password entered");
      field.append(label, value);
      body.append(field);
    } else {
      title = "Ridgeline";
      const photo = new Image();
      photo.src = "./assets/ridgeline.jpg";
      photo.className = "demo-photo";
      photo.alt = "A forested ridgeline beyond an alpine lake";
      body.append(photo);
    }
    find(".window-title").textContent = title;
    win.setAttribute("aria-label", app + " — " + title);
  }
  note.addEventListener("input", () => notes.set(state.note, note.value));

  let trigger = null;
  let currentMenu = "";
  const roots = new Set(["mac", "apps", "file", "view", "controls"]);
  const options = {
    controls: () => [
      ["Disconnect","disconnect","log-out"], ["Keyboard","keyboard-options","keyboard"],
      ["Display","display","monitor"], ["Type Password","sample-password","key-round"],
      ["Commands","commands","command"], ["Pointer","pointer-options","mouse-pointer-2"]
    ],
    "pointer-options": () => [
      [state.pointer ? "Hide pointer" : "Show pointer","pointer","mouse-pointer-2"],
      [state.follow ? "Use fixed zoom center" : "Zoom around pointer","follow","maximize-2"]
    ],
    commands: () => [["New note","new-note","file-text"],["Show desktop","minimize","monitor"],["Escape","escape","corner-down-left"]],
    display: () => [["Fit screen","fit","minimize-2"],["Zoom in","zoom","maximize-2"],[expanded() ? "Exit expanded demo" : "Expand demo","expand","expand"]],
    "keyboard-options": () => [["Open keyboard","keyboard","keyboard"],["New note","new-note","file-text"]],
    mac: () => [["Show desktop","minimize","monitor"],["Disconnect","disconnect","log-out"]],
    apps: () => [["Finder","finder","folder"],["Notes","notes","sticky-note"],["Preview","preview","image"]],
    file: () => [["Open Projects","home","folder"],["New note","new-note","file-text"],["Close window","close","minimize-2"]],
    view: () => [[state.list ? "Show as icons" : "Show as list","list",state.list ? "layout-grid" : "list"],["Fit screen","fit","minimize-2"],["Zoom in","zoom","maximize-2"]]
  };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const settle = "cubic-bezier(.2,.82,.22,1)";
  const smallPanel = {opacity: 0, transform: "scale(.86)"};
  const fullPanel = {opacity: 1, transform: "scale(1)"};
  function stopMenuMotion() {
    for (const animation of menu.getAnimations({subtree:true})) animation.cancel();
  }
  function dismissMenu(restoreFocus = false) {
    if (!trigger) return;
    stopMenuMotion();
    const previous = trigger;
    previous.setAttribute("aria-expanded","false");
    trigger = null;
    currentMenu = "";
    menu.inert = true;
    hud.inert = false;
    screen.classList.remove("controls-open");
    if (restoreFocus) previous.focus({preventScroll:true});
    menu.setAttribute("aria-hidden","true");
    if (reducedMotion.matches) { menu.hidden = true; return; }
    const close = menu.animate([fullPanel,smallPanel], {duration:130, easing:"ease-in", fill:"forwards"});
    close.onfinish = () => {
      if (!trigger) menu.hidden = true;
      close.cancel();
    };
  }
  function placeMenu() {
    if (!trigger) return;
    const bounds = screen.getBoundingClientRect();
    const target = trigger.getBoundingClientRect();
    const fromToolbar = hud.contains(trigger);
    const anchor = fromToolbar ? hud.getBoundingClientRect() : target;
    const lowerHalf = anchor.top + anchor.height / 2 > bounds.top + bounds.height / 2;
    const rightHalf = anchor.left + anchor.width / 2 > bounds.left + bounds.width / 2;
    const inset = Math.min(8, bounds.width * .009);
    const width = menu.offsetWidth, height = menu.offsetHeight;
    const left = fromToolbar && rightHalf ? anchor.right - width - inset : anchor.left;
    const top = fromToolbar ? (lowerHalf ? anchor.bottom - height : anchor.top) : anchor.bottom + 3;
    const x = clamp(left - bounds.left, 4, bounds.width - width - 4);
    const y = clamp(top - bounds.top, 4, bounds.height - height - 4);
    menu.style.left = x + "px";
    menu.style.top = y + "px";
    menu.style.setProperty("--origin-x", clamp(target.left + target.width/2 - bounds.left - x,0,width) + "px");
    menu.style.setProperty("--origin-y", clamp(target.top + target.height/2 - bounds.top - y,0,height) + "px");
  }
  function showMenu(name, source, focusFirst = false) {
    const previousName = currentMenu;
    if (source && previousName === name && trigger === source) { dismissMenu(true); return; }
    const navigating = !source && !!trigger;
    if (source) {
      if (trigger) trigger.setAttribute("aria-expanded","false");
      trigger = source;
    }
    stopMenuMotion();
    const beforeTop = menu.offsetTop, beforeHeight = menu.offsetHeight;
    currentMenu = name;
    trigger.setAttribute("aria-expanded","true");
    const fromToolbar = hud.contains(trigger);
    screen.classList.toggle("controls-open", fromToolbar);
    const panel = document.createElement("div");
    if (!roots.has(name)) {
      const back = button("Back", "menu-back");
      back.prepend(icon("chevron-left"));
      panel.append(back);
    }
    for (const [title, action, image] of options[name]()) {
      const row = button(title, action);
      row.prepend(icon(image));
      if (options[action]) row.append(icon("chevron-right","trail"));
      panel.append(row);
      if (name === "controls" && ["disconnect","keyboard-options","display"].includes(action)) {
        const divider = document.createElement("div");
        divider.className = "menu-divider";
        divider.setAttribute("aria-hidden","true");
        panel.append(divider);
      }
    }
    menu.replaceChildren(panel);
    menu.setAttribute("aria-label", roots.has(name) ? trigger.getAttribute("aria-label") || trigger.textContent : name.replace("-options","") + " options");
    menu.hidden = menu.inert = false;
    menu.removeAttribute("aria-hidden");
    menu.scrollTop = 0;
    placeMenu();
    const goingBack = navigating && roots.has(name);
    if (focusFirst || fromToolbar) {
      const item = goingBack && panel.querySelector('[data-action="' + previousName + '"]');
      (item || panel.querySelector("button")).focus({preventScroll:true});
    }
    hud.inert = fromToolbar;
    if (reducedMotion.matches) return;
    if (!navigating) {
      menu.animate([smallPanel,fullPanel], {duration:215, easing:settle});
    } else {
      menu.animate([
        {top:beforeTop + "px", height:beforeHeight + "px"},
        {top:menu.style.top, height:menu.offsetHeight + "px"}
      ], {duration:200, easing:settle});
      panel.animate([
        {opacity:.25, transform:"translateX(" + (goingBack ? -10 : 10) + "px)"},
        {opacity:1, transform:"translateX(0)"}
      ], {duration:180, easing:settle});
    }
  }
  const tryDemo = document.querySelector(".try-demo");
  const initialAnchor = document.createComment("Limen demo");
  demo.before(initialAnchor);
  const dialog = document.createElement("dialog");
  dialog.className = "demo-dialog";
  dialog.setAttribute("aria-label","Expanded Limen demo");
  document.body.append(dialog);
  function expanded() { return dialog.open; }
  function setExpandLabel(active) {
    find("figcaption").hidden = !active;
    const btn = find("figcaption button");
    btn.setAttribute("aria-expanded",String(active));
    btn.querySelector("span").textContent = active ? "Exit expanded demo" : "Expand demo";
    btn.querySelector("use").setAttribute("href", iconPath + (active ? "minimize-2" : "expand"));
  }
  function toggleExpanded() {
    dismissMenu();
    if (expanded()) { dialog.close(); return; }
    dialog.append(demo);
    dialog.showModal();
    setExpandLabel(true);
    find("figcaption button").focus({preventScroll:true});
  }
  dialog.addEventListener("close", () => {
    dismissMenu(); initialAnchor.after(demo); setExpandLabel(false);
    tryDemo.focus({preventScroll:true});
  });
  tryDemo.addEventListener("click", () => {
    if (!state.connected) connect(true);
    toggleExpanded();
    dispatch("notes");
  });
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

  const rows = ["qwertyuiop","asdfghjkl","zxcvbnm"];
  function drawKeys() {
    keys.replaceChildren();
    for (const letters of [...rows.map(row => [...row]), ["Shift","Space","Delete","Return","Done"]]) {
      const row = document.createElement("div"); row.className = "key-row";
      for (const letter of letters) {
        const key = button(state.shifted && letter.length === 1 ? letter.toUpperCase() : letter, "key");
        key.dataset.key = letter;
        if (letter === "Shift") key.setAttribute("aria-pressed",String(state.shifted));
        row.append(key);
      }
      keys.append(row);
    }
  }
  function setKeyboard(open) {
    state.keyboard = open;
    state.shifted = false;
    keys.hidden = !open;
    screen.classList.toggle("typing",open);
    note.inputMode = open ? "none" : "text";
    find('[data-action="keyboard"]').setAttribute("aria-pressed", String(open));
    if (open) {
      if (state.app !== "Notes" || win.hidden) showWindow("Notes");
      drawKeys();
      screen.style.setProperty("--key-height", keys.offsetHeight + "px");
      note.focus({preventScroll:true});
      note.setSelectionRange(note.value.length, note.value.length);
    } else if (document.activeElement === note) {
      note.blur();
    }
  }
  keys.addEventListener("pointerdown", e => { if (e.target.closest("button")) e.preventDefault(); });
  function typeKey(key) {
    if (key === "Done") { setKeyboard(false); find('[data-action="keyboard"]').focus({preventScroll:true}); return; }
    if (key === "Shift") { state.shifted = !state.shifted; drawKeys(); return; }
    let from = note.selectionStart;
    const to = note.selectionEnd;
    let value = key;
    if (key === "Delete") { if (from === to) from = Math.max(0, from - 1); value = ""; }
    else if (key === "Space") value = " ";
    else if (key === "Return") value = "\n";
    else if (state.shifted) value = key.toUpperCase();
    note.setRangeText(value, from, to, "end");
    notes.set(state.note, note.value);
    note.focus({preventScroll:true});
    if (state.shifted) { state.shifted = false; drawKeys(); }
  }
  function hideWindow(close) {
    setKeyboard(false); win.hidden = true; find(".app-name").textContent = "Finder";
    if (close) {
      win.classList.remove("maximized");
      win.style.removeProperty("left"); win.style.removeProperty("top");
      if (state.app === "Finder") state.folder = "Projects";
    }
  }
  function connect(on) {
    dismissMenu();
    setKeyboard(false);
    state.connected = on;
    desktop.hidden = hud.hidden = !on; find(".demo-offline").hidden = on;
    if (on) {
      state.folder = "Projects"; showWindow("Finder"); toggleCollapse(false);
      find('[data-action="keyboard"]').focus({preventScroll:true});
    } else { find('[data-action="reconnect"]').focus({preventScroll:true}); }
  }
  function toggleCollapse(collapsed) {
    state.collapsed = collapsed;
    const btn = find('[data-action="collapse"]');
    hud.classList.toggle("is-collapsed",collapsed);
    hud.querySelector('[data-action="keyboard"]').inert = collapsed;
    hud.querySelector("[data-menu]").inert = collapsed;
    btn.setAttribute("aria-label",collapsed ? "Show toolbar" : "Hide toolbar");
    btn.setAttribute("aria-expanded", String(!collapsed));
    btn.querySelector("span").textContent = collapsed ? "Show" : "Hide";
    clampHud();
  }
  function setZoom(on) {
    state.zoomed = on;
    surface.classList.toggle("zoomed",on);
  }
  function dispatch(action, el) {
    if (options[action]) { showMenu(action,null,true); return; }
    if (action === "menu-back") { showMenu("controls",null,true); return; }
    dismissMenu(menu.contains(el));
    switch (action) {
      case "collapse": toggleCollapse(!state.collapsed); break;
      case "expand": toggleExpanded(); break;
      case "keyboard": setKeyboard(!state.keyboard); break;
      case "key": typeKey(el.dataset.key); break;
      case "disconnect": connect(false); break;
      case "reconnect": connect(true); break;
      case "back": case "home": state.folder = "Projects"; setKeyboard(false); showWindow("Finder"); break;
      case "finder": setKeyboard(false); showWindow("Finder"); break;
      case "notes": setKeyboard(false); showWindow("Notes"); note.focus({preventScroll:true}); break;
      case "sample-password": setKeyboard(false); showWindow("Demo sign-in"); break;
      case "preview": setKeyboard(false); showWindow("Preview"); break;
      case "new-note": {
        let title = "Untitled", n = 1;
        while (notes.has(title)) title = "Untitled " + ++n;
        notes.set(title,""); library.Notes.push(title); state.note = title; showWindow("Notes"); setKeyboard(true); break;
      }
      case "open-file": {
        const file = el.dataset.file;
        if (Object.hasOwn(library,file)) { state.folder = file; showWindow("Finder"); }
        else if (notes.has(file)) { state.note = file; showWindow("Notes"); note.focus({preventScroll:true}); }
        else showWindow("Preview");
        break;
      }
      case "close": case "minimize": hideWindow(action === "close"); break;
      case "maximize": win.classList.toggle("maximized"); break;
      case "list": state.list = !state.list; setKeyboard(false); showWindow("Finder"); break;
      case "fit": case "zoom": setZoom(action === "zoom"); break;
      case "pointer":
        state.pointer = !state.pointer;
        find(".demo-pointer").toggleAttribute("hidden", !state.pointer);
        desktop.classList.toggle("draw-pointer",state.pointer);
        break;
      case "follow": state.follow = !state.follow; surface.style.transformOrigin = state.follow ? "" : "center"; setZoom(true); break;
      case "escape": setKeyboard(false); break;
    }
  }
  demo.addEventListener("click", e => {
    const el = e.target.closest("button");
    if (!el) { if (!menu.contains(e.target)) dismissMenu(); return; }
    if (el.dataset.menu) {
      setKeyboard(false);
      showMenu(el.dataset.menu,el,e.detail === 0);
    } else if (el.dataset.action) dispatch(el.dataset.action, el);
  });
  document.addEventListener("pointerdown", e => {
    if (trigger && !menu.contains(e.target) && !trigger?.contains(e.target)) dismissMenu();
  });
  demo.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (trigger) { e.preventDefault(); dismissMenu(true); }
      else if (state.keyboard) { e.preventDefault(); setKeyboard(false); find('[data-action="keyboard"]').focus(); }
      return;
    }
    if (trigger && menu.contains(e.target) && e.key === "ArrowLeft" && !roots.has(currentMenu)) {
      e.preventDefault(); showMenu("controls",null,true); return;
    }
    if (trigger && menu.contains(e.target) && e.key === "ArrowRight" && options[e.target.dataset.action]) {
      e.preventDefault(); showMenu(e.target.dataset.action,null,true); return;
    }
    if (trigger && ["ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
      e.preventDefault();
      const items = Array.from(menu.querySelectorAll("button"));
      const i = items.indexOf(document.activeElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    }
  });
  desktop.addEventListener("pointermove", e => {
    const bounds = desktop.getBoundingClientRect();
    desktop.style.setProperty("--pointer-x", clamp((e.clientX - bounds.left)/bounds.width*100,0,100) + "%");
    desktop.style.setProperty("--pointer-y", clamp((e.clientY - bounds.top)/bounds.height*100,0,100) + "%");
  });
  // A short tap activates a control. A deliberate drag repositions its group.
  function draggable(handle, target, area, ignoreButtons) {
    let drag = null, suppressClick = false;
    handle.addEventListener("pointerdown", e => {
      if (e.button !== 0 || !e.isPrimary || (ignoreButtons && e.target.closest("button"))) return;
      if (target === win && win.classList.contains("maximized")) return;
      const rect = target.getBoundingClientRect();
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:rect.left, top:rect.top, moved:false};
      suppressClick = false;
    });
    handle.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx,dy)<5) return;
      if (!drag.moved) { drag.moved = true; handle.setPointerCapture(e.pointerId); dismissMenu(); }
      const a = area.getBoundingClientRect(), r = target.getBoundingClientRect();
      const margin = target === hud ? 4 : 0;
      const x = clamp(drag.left+dx-a.left,margin,a.width-r.width-margin);
      const y = clamp(drag.top+dy-a.top,margin,a.height-r.height-(target === hud ? 22 : 0));
      if (target === hud) positionHud(x,y,a,r.width);
      else {
        target.style.left = x/a.width*100+"%";
        target.style.top = y/a.height*100+"%";
      }
    });
    const end = () => { suppressClick = !!drag?.moved; drag = null; };
    handle.addEventListener("pointerup",end); handle.addEventListener("pointercancel",end);
    handle.addEventListener("click",e=>{ if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick=false; } },true);
    handle.addEventListener("pointerleave",()=>{ if (!drag?.moved) drag=null; });
  }
  function positionHud(x,y,area,width) {
    const right = area.width - x - width;
    const nearRight = right < x;
    hud.style.left = nearRight ? "auto" : x / area.width * 100 + "%";
    hud.style.right = nearRight ? right / area.width * 100 + "%" : "auto";
    hud.style.top = y / area.height * 100 + "%";
    hud.style.bottom = "auto";
    hud.style.setProperty("--label-shift", hud.classList.contains("is-collapsed") ? "0px" : Math.max(0,26-x) + "px");
  }
  function clampHud() {
    if (!hud.style.left || hud.hidden) return;
    const a=screen.getBoundingClientRect(), r=hud.getBoundingClientRect();
    positionHud(clamp(r.left-a.left,4,a.width-r.width-4),clamp(r.top-a.top,4,a.height-r.height-22),a,r.width);
  }
  hud.addEventListener("transitionend", e => { if (e.propertyName === "width") clampHud(); });
  draggable(hud,hud,screen,false);
  draggable(find(".window-header"),win,surface,true);
  new ResizeObserver(() => {
    if (state.keyboard) screen.style.setProperty("--key-height", keys.offsetHeight + "px");
    clampHud();
    placeMenu();
  }).observe(screen);
  demo.addEventListener("focusout", event => {
    if (trigger && event.relatedTarget && event.relatedTarget !== trigger && !menu.contains(event.relatedTarget)) dismissMenu();
  });
  for (const place of win.querySelectorAll("[data-location]")) place.prepend(icon("folder"));
  document.querySelector(".platforms").addEventListener("change", event => {
    dismissMenu();
    if (event.target.value === "mac") {
      setKeyboard(false);
      toggleCollapse(false);
    }
  });
  desktop.classList.add("draw-pointer");
  showWindow("Finder");
  find(".session-poster").hidden = true;
  duo.hidden = false;
  tryDemo.hidden = false;
})();
