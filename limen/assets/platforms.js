(() => {
  const choices = document.querySelector(".platforms");
  const stage = document.querySelector(".product-stage");
  const demo = document.querySelector("#session-demo");
  const link = document.querySelector(".beta");
  const storeStatus = document.querySelector(".store-status");
  const storeLink = document.querySelector(".store-download");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const platforms = {
    iphone: {name: "iPhone", demo: "an unfolded iPhone Duo"},
    ipad: {name: "iPad", demo: "a 13-inch M5 iPad Pro in landscape"},
    mac: {name: "Mac", badge: "mac-app-store.svg", demo: "a MacBook Pro"},
    tv: {name: "Apple TV", badge: "apple-tv.svg", demo: "an Apple TV display"},
    vision: {name: "Vision Pro", demo: "Apple Vision Pro with the Dual Knit Band and a floating Mac desktop"}
  };
  function updateStore(current, platform) {
    const store = current === "mac" ? "Mac App Store" : "App Store";
    storeStatus.textContent = "Coming soon to the " + store;
    storeStatus.hidden = Boolean(platform.storeURL);
    storeLink.hidden = !platform.storeURL;
    link.hidden = Boolean(platform.storeURL);
    if (platform.storeURL) {
      storeLink.href = platform.storeURL;
      const image = storeLink.querySelector("img");
      image.src = "./assets/badges/" + (platform.badge || "app-store.svg");
      image.alt = current === "tv" ? "Download on Apple TV" : "Download on the " + store;
    } else {
      storeLink.removeAttribute("href");
      link.href = "mailto:support@ruckuslabs.co?subject=" + encodeURIComponent("Limen for " + platform.name + " beta access");
      link.setAttribute("aria-label", "Request beta access for " + platform.name);
    }
  }
  let transition;
  choices.addEventListener("change", event => {
    const current = event.target.value;
    const platform = platforms[current];
    choices.style.setProperty("--active-tab", Array.from(choices.elements).indexOf(event.target));
    demo.dataset.platform = current;
    demo.setAttribute("aria-label", "Interactive Limen demo on " + platform.demo);
    document.querySelector(".possessive").textContent = current === "mac" ? "another" : "your";
    document.querySelector(".device-word").textContent = platform.name + ".";
    updateStore(current, platform);
    transition?.cancel();
    if (!motion.matches) transition = stage.animate(
      [{opacity: .35, transform: "translateY(4px)"}, {opacity: 1, transform: "none"}],
      {duration: 240, easing: "ease-out"}
    );
  });
  const initial = choices.querySelector("input:checked").value;
  updateStore(initial, platforms[initial]);
  choices.hidden = false;
})();
