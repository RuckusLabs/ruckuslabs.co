(() => {
  const choices = document.querySelector(".platforms");
  const stage = document.querySelector(".product-stage");
  const demo = document.querySelector("#session-demo");
  const shot = stage.querySelector(".platform-shot");
  const image = shot.querySelector("img");
  const link = document.querySelector(".beta");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const platforms = {
    iphone: {name: "iPhone", demo: "an unfolded iPhone Duo"},
    ipad: {name: "iPad", shot: "ipad.jpg", alt: "Limen displaying a remote Mac desktop on iPad."},
    mac: {name: "Mac", demo: "Mac"},
    tv: {name: "Apple TV", shot: "tv.jpg", alt: "A remote Mac on Apple TV with Limen’s keyboard and desktop controls."},
    vision: {name: "Vision Pro", shot: "vision.jpg", alt: "A Mac desktop in a floating Limen window on Apple Vision Pro."}
  };
  let current = "iphone";
  let transition;
  function showDemo() {
    shot.hidden = true;
    demo.hidden = false;
    demo.setAttribute("aria-label", "Interactive Limen demo on " + (platforms[current].demo || platforms[current].name));
  }
  choices.addEventListener("change", event => {
    current = event.target.value;
    const platform = platforms[current];
    stage.dataset.platform = current;
    document.querySelector(".possessive").textContent = current === "mac" ? "another" : "your";
    document.querySelector(".device-word").textContent = platform.name + ".";
    // Each platform can switch to its public product-page URL when released.
    link.href = platform.storeURL || "mailto:support@ruckuslabs.co?subject=" +
      encodeURIComponent("Limen for " + platform.name + " beta access");
    link.textContent = platform.storeURL ? "View on the App Store" : "Request beta access";
    link.setAttribute("aria-label", link.textContent + " for " + platform.name);
    if (platform.shot) {
      image.src = "./assets/platforms/" + platform.shot;
      image.alt = platform.alt;
      demo.hidden = true;
      shot.hidden = false;
    } else {
      showDemo();
    }
    transition?.cancel();
    if (!motion.matches) transition = stage.animate(
      [{opacity: .35, transform: "translateY(4px)"}, {opacity: 1, transform: "none"}],
      {duration: 240, easing: "ease-out"}
    );
  });
  shot.querySelector("button").addEventListener("click", () => {
    showDemo();
    demo.querySelector("figcaption button").focus({preventScroll: true});
  });
  choices.hidden = false;
})();
