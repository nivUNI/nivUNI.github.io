// The visual trail of school years, shared by the parent and student views.
import { h } from "../dom.js";

// panels: one element per year, each with data-year. onSelect runs after the
// shown year changes. Returns the path and a function that selects a year.
export function yearPath(years, panels, { nowLabel = "Now", onSelect }) {
  const buttons = [];
  const stops = years.map((year) => {
    const labels = year.decisions.map((d) => d.short);
    const button = h(
      "button",
      {
        type: "button",
        class: [
          "stop-button",
          labels.length ? "has-decision" : "",
          year.isCurrent ? "is-current" : "",
        ].join(" ").trim(),
        "data-year": String(year.key),
        onclick: () => choose(year.key),
      },
      h("span", { class: "stop-now" }, year.isCurrent ? nowLabel : ""),
      h("span", { class: "stop-dot", "aria-hidden": "true" }, labels.length ? String(labels.length) : ""),
      h("span", { class: "stop-name" }, year.title),
      h("span", { class: "stop-label" }, labels.join(", ")),
      labels.length > 0 && h("span", { class: "sr-only" }, `${labels.length} to act on`),
    );
    buttons.push(button);
    return h("li", { class: `stop phase-${year.phase.id}` }, button);
  });

  const element = h("ol", { class: "path", "aria-label": "School years" }, stops);

  // On phones the path scrolls sideways (styles.css): keep the chosen year, or
  // this year, in the middle. Does nothing when the whole path fits.
  function centre(button) {
    const stop = button?.parentElement;
    if (!stop || element.scrollWidth <= element.clientWidth) return;
    element.scrollLeft = stop.offsetLeft - element.offsetLeft - (element.clientWidth - stop.offsetWidth) / 2;
  }
  const current = () => buttons.find((b) => b.classList.contains("is-current"));
  // The path is often drawn inside a hidden tab: centre it once it has a width.
  if (globalThis.ResizeObserver) {
    let centred = false;
    const watch = new ResizeObserver(() => {
      if (centred || element.clientWidth === 0) return;
      centred = true;
      centre(buttons.find((b) => b.getAttribute("aria-pressed") === "true") ?? current());
      watch.disconnect();
    });
    watch.observe(element);
  }

  function choose(key) {
    for (const panel of panels) panel.hidden = panel.dataset.year !== String(key);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.year === String(key)));
    }
    centre(buttons.find((b) => b.dataset.year === String(key)));
    onSelect(key);
  }

  return { element, choose };
}
