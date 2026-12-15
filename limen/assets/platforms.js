(() => {
  const choices = document.querySelector(".platforms");
  const demo = document.querySelector("#session-demo");
  const link = document.querySelector(".beta");
  const storeLink = document.querySelector(".store-download");
  const storeURL = storeLink.href;
  const platforms = {
    iphone: {name: "iPhone", storeURL, demo: "an unfolded iPhone Duo"},
    ipad: {name: "iPad", storeURL, demo: "a 13-inch M5 iPad Pro in landscape"},
    mac: {name: "Mac", badge: "mac-app-store.svg", demo: "a MacBook Pro"},
    tv: {name: "Apple TV", storeURL, demo: "an Apple TV display"},
    vision: {name: "Vision Pro", storeURL, demo: "Apple Vision Pro with the Dual Knit Band and a floating Mac desktop"}
  };
  function updateStore(current, platform) {
    const store = current === "mac" ? "Mac App Store" : "App Store";
    storeLink.hidden = !platform.storeURL;
    const image = storeLink.querySelector("img");
    image.src = "./assets/badges/" + (platform.badge || "app-store.svg");
    image.alt = "Download on the " + store;
    link.hidden = Boolean(platform.storeURL);
    if (platform.storeURL) {
      storeLink.href = platform.storeURL;
    } else {
      storeLink.removeAttribute("href");
      link.href = "mailto:support@ruckuslabs.co?subject=" + encodeURIComponent("Limen for " + platform.name + " beta access");
      link.setAttribute("aria-label", "Request beta access for " + platform.name);
    }
  }
  choices.addEventListener("change", event => {
    const current = event.target.value;
    const platform = platforms[current];
    choices.style.setProperty("--active-tab", Array.from(choices.elements).indexOf(event.target));
    demo.setAttribute("aria-label", "Interactive Limen demo on " + platform.demo);
    document.querySelector(".possessive").textContent = current === "mac" ? "another" : "your";
    document.querySelector(".device-word").textContent = platform.name + ".";
    updateStore(current, platform);
  });
  const initial = choices.querySelector("input:checked").value;
  updateStore(initial, platforms[initial]);
  choices.hidden = false;
})();
