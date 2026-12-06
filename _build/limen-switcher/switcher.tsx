import { useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";

const fieldset = document.querySelector<HTMLFieldSetElement>(".platforms")!;
const inputs = Array.from(fieldset.querySelectorAll<HTMLInputElement>("input"));
const options = inputs.map(input => {
  const label = input.labels![0];
  return {
    value: input.value,
    label: label.textContent!.trim(),
    "aria-label": label.title,
    // The static fallback owns the site's platform icon artwork.
    icon: <span className="device-icon" data-platform={input.value} dangerouslySetInnerHTML={{ __html: label.querySelector("svg")!.outerHTML }} />,
  };
});

function DeviceSwitcher() {
  const [value, setValue] = useState(() => inputs.find(input => input.checked)!.value);
  useLayoutEffect(() => {
    fieldset.classList.add("glass-ready");
    return () => fieldset.classList.remove("glass-ready");
  }, []);

  function select(next: string) {
    const input = inputs.find(item => item.value === next);
    if (!input) return;
    input.click();
    setValue(next);
  }

  return <GlassTabs options={options} value={value} onValueChange={select}
    aria-label="Viewing device" size="lg" className="device-glass"
    highlightClassName="bg-white/80" />;
}

createRoot(document.getElementById("device-switcher")!).render(<DeviceSwitcher />);
