(() => {
  const view = document.querySelector(".device-view");
  const device = view.querySelector(".duo");
  const pan = document.querySelector(".move-device");
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  let yaw = 0, x = 0, y = 0, drag = null;

  function render() {
    device.style.setProperty("--yaw", yaw + "deg");
    const reverse = Math.cos(yaw * Math.PI / 180) < 0;
    device.classList.toggle("is-back", reverse);
    device.querySelector(".duo-screen").inert = reverse;
    device.style.setProperty("--pan-x", x + "%");
    device.style.setProperty("--pan-y", y + "%");
  }

  function reset() {
    yaw = x = y = 0;
    render();
  }

  view.dataset.ready = "";
  view.tabIndex = 0;
  view.setAttribute("role", "group");
  view.setAttribute("aria-label", "Device preview. Drag or use left and right arrows to rotate. Select Pan device to move. Home resets the view.");
  pan.hidden = false;
  pan.addEventListener("click", () => {
    const panning = pan.getAttribute("aria-pressed") !== "true";
    pan.setAttribute("aria-pressed", String(panning));
    view.dataset.mode = panning ? "pan" : "rotate";
  });

  view.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary ||
        event.target.closest("button, input, textarea, .mac-window, .remote-hud, .demo-popover, .demo-keys, .demo-offline, .mac-dock, .mac-bar")) return;
    drag = {id: event.pointerId, startX: event.clientX, startY: event.clientY, yaw, x, y,
      pan: event.shiftKey || view.dataset.mode === "pan"};
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) < 3) return;
    view.classList.add("is-dragging");
    if (drag.pan) {
      x = clamp(drag.x + 100 * dx / view.clientWidth, 8);
      y = clamp(drag.y + 100 * dy / view.clientHeight, 8);
    } else {
      yaw = (drag.yaw + 260 * dx / view.clientWidth) % 360;
    }
    render();
  });
  function end(event) {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    view.classList.remove("is-dragging");
  }
  view.addEventListener("lostpointercapture", end);
  view.addEventListener("pointercancel", end);
  view.addEventListener("pointerup", end);
  view.addEventListener("dblclick", event => {
    if (event.target === view || event.target === device || event.target.matches(".mac-surface,.mac-desktop")) reset();
  });
  view.addEventListener("keydown", event => {
    if (event.target !== view) return;
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home") { reset(); return; }
    const horizontal = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
    if (view.dataset.mode === "pan" || event.shiftKey) {
      x = clamp(x + horizontal * 2, 8);
      y = clamp(y + Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp"), 8);
    } else {
      yaw = (yaw + horizontal * 15) % 360;
    }
    render();
  });
  document.querySelector(".platforms").addEventListener("change", reset);
})();
