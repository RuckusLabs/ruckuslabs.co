(() => {
  const choices = document.querySelector(".platforms");
  const stage = document.querySelector(".product-stage");
  const demo = document.querySelector("#session-demo");
  const link = document.querySelector(".beta");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const platforms = {
    iphone: {name: "iPhone", demo: "an unfolded iPhone Duo"},
    ipad: {name: "iPad", demo: "a landscape iPad Pro"},
    mac: {name: "Mac", demo: "a MacBook Pro"},
    tv: {name: "Apple TV", demo: "an Apple TV display"},
    vision: {name: "Vision Pro", demo: "a floating Vision Pro window"}
  };
  let transition;
  choices.addEventListener("change", event => {
    const current = event.target.value;
    const platform = platforms[current];
    choices.style.setProperty("--active-tab", Array.from(choices.elements).indexOf(event.target));
    demo.dataset.platform = current;
    demo.setAttribute("aria-label", "Interactive Limen demo on " + platform.demo);
    document.querySelector(".possessive").textContent = current === "mac" ? "another" : "your";
    document.querySelector(".device-word").textContent = platform.name + ".";
    // Each platform can switch to its public product-page URL when released.
    link.href = platform.storeURL || "mailto:support@ruckuslabs.co?subject=" +
      encodeURIComponent("Limen for " + platform.name + " beta access");
    link.textContent = platform.storeURL ? "View on the App Store" : "Request beta access";
    link.setAttribute("aria-label", link.textContent + " for " + platform.name);
    transition?.cancel();
    if (!motion.matches) transition = stage.animate(
      [{opacity: .35, transform: "translateY(4px)"}, {opacity: 1, transform: "none"}],
      {duration: 240, easing: "ease-out"}
    );
  });
  choices.hidden = false;
})();
