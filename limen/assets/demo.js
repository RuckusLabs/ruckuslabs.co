const preview = document.querySelector("#preview");
const scenery = preview.querySelector(".scenery");
const hint = document.querySelector("#demo-hint");
const modes = [...document.querySelectorAll(".mode")];
const instructions = {
  pan: "Drag the scene or use the arrow keys to pan.",
  select: "Drag across the sample sentence to select it.",
  type: "Tap the scratchpad and type a note. It clears on reload.",
};

let panX = 0;
let panY = 0;
let drag;

function pan(x, y) {
  panX = Math.max(-46, Math.min(46, x));
  panY = Math.max(-46, Math.min(46, y));
  scenery.style.setProperty("--pan-x", panX + "px");
  scenery.style.setProperty("--pan-y", panY + "px");
}

function showMode(mode) {
  drag = undefined;
  pan(0, 0);
  preview.dataset.mode = mode;
  modes.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode)),
  );
  preview.querySelector(".note").hidden = mode === "pan";
  preview.querySelector(".sample-select").hidden = mode !== "select";
  preview.querySelector(".sample-type").hidden = mode !== "type";
  hint.textContent = instructions[mode];
}

modes.forEach((button) =>
  button.addEventListener("click", () => showMode(button.dataset.mode)),
);

preview.addEventListener("pointerdown", (event) => {
  if (preview.dataset.mode !== "pan" || !event.isPrimary || event.button !== 0)
    return;
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    baseX: panX,
    baseY: panY,
  };
  preview.setPointerCapture(event.pointerId);
});

preview.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  pan(drag.baseX + drag.x - event.clientX, drag.baseY + drag.y - event.clientY);
});

preview.addEventListener("lostpointercapture", () => {
  drag = undefined;
});
const offsets = {
  ArrowLeft: [12, 0],
  ArrowRight: [-12, 0],
  ArrowUp: [0, 12],
  ArrowDown: [0, -12],
};
preview.addEventListener("keydown", (event) => {
  const delta = offsets[event.key];
  if (preview.dataset.mode !== "pan" || !delta) return;
  event.preventDefault();
  pan(panX + delta[0], panY + delta[1]);
});
