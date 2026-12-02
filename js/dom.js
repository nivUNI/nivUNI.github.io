// Element builder. Text is always inserted as text, never parsed as HTML.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith("on")) el.addEventListener(name.slice(2), value);
    else if (name === "class") el.className = value;
    else if (name === "value") el.value = value;
    else if (name === "checked" || name === "selected" || name === "disabled" || name === "required") el[name] = true;
    else el.setAttribute(name, value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  // A select's value can only be set once its options exist.
  if (tag === "select" && props.value !== undefined && props.value !== null) el.value = props.value;
  return el;
}

// Replaces a node's children, skipping empty values and flattening lists, as h() does.
export function fill(node, ...children) {
  node.replaceChildren(
    ...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
  );
  return node;
}

export function field(label, control, hint) {
  const id = control.id;
  return h(
    "div",
    { class: "field" },
    h("label", { class: "field-label", for: id }, label),
    control,
    hint && h("p", { class: "hint" }, hint),
  );
}

export function select(id, value, options, props = {}) {
  return h(
    "select",
    { id, class: "control", value: value ?? "", ...props },
    options.map(([v, label]) => h("option", { value: v }, label)),
  );
}

export function section(number, title, ...children) {
  const headingId = `section-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return h(
    "section",
    { class: "block", "aria-labelledby": headingId },
    h(
      "div",
      { class: "dossier-bar" },
      number && h("span", { class: "index-num", "aria-hidden": "true" }, number),
      h("h2", { class: "section-title", id: headingId }, title),
    ),
    children,
  );
}

// A fold-away panel. openKeys remembers what was open across redraws.
export function flap(openKeys, key, title, ...children) {
  const el = h(
    "details",
    { class: "flap", open: openKeys.has(key) ? "open" : null },
    h("summary", {}, title),
    h("div", { class: "flap-body" }, children),
  );
  el.addEventListener("toggle", () => {
    if (el.open) openKeys.add(key);
    else openKeys.delete(key);
  });
  return el;
}

// Tabs that show one panel at a time. All panels exist, only one is visible.
// items: [{ key, label, content, icon? }]. options.className adds a class to
// the tab list, such as "subtabs" for a second row inside a tab.
export function tabs(ui, group, items, options = {}) {
  const buttons = [];
  const panels = items.map((item) =>
    h("div", {
      class: "tab-panel", role: "tabpanel", id: `${group}-${item.key}-panel`,
      "aria-labelledby": `${group}-${item.key}-tab`,
    }, item.content));

  // On narrow screens the tab list scrolls sideways. Mark which edges hide
  // more tabs (CSS fades them) and keep the chosen tab in view.
  function markEdges() {
    const left = strip.scrollLeft > 2;
    const right = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2;
    strip.dataset.more = [left && "left", right && "right"].filter(Boolean).join(" ");
  }

  function reveal(button) {
    if (strip.scrollWidth <= strip.clientWidth) return;
    const target = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, target), behavior: "auto" });
    markEdges();
  }

  function choose(key) {
    ui.tab[group] = key;
    items.forEach((item, i) => {
      const on = item.key === key;
      panels[i].hidden = !on;
      buttons[i].setAttribute("aria-selected", String(on));
      buttons[i].tabIndex = on ? 0 : -1;
      if (on) reveal(buttons[i]);
    });
  }

  items.forEach((item, i) => {
    buttons.push(h("button", {
      type: "button", class: "tab", role: "tab", id: `${group}-${item.key}-tab`,
      "data-tab": item.key, "aria-controls": `${group}-${item.key}-panel`,
      onclick: () => choose(item.key),
      onkeydown: (event) => {
        const last = items.length - 1;
        const moves = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: last };
        if (!(event.key in moves)) return;
        event.preventDefault();
        const next = (moves[event.key] + items.length) % items.length;
        choose(items[next].key);
        buttons[next].focus();
      },
    }, item.icon ? [icon(item.icon), h("span", { class: "tab-label" }, item.label)] : item.label));
  });

  const strip = h("div", {
    class: ["tabs", options.className].filter(Boolean).join(" "),
    role: "tablist", "aria-label": options.label, onscroll: () => markEdges(),
  }, buttons);
  const wanted = ui.tab[group];
  const first = items.some((item) => item.key === wanted) ? wanted : items[0].key;
  choose(first);
  // The list has no size until it is on the page.
  requestAnimationFrame(() => {
    const on = buttons[items.findIndex((item) => item.key === first)];
    if (on?.isConnected) reveal(on);
    if (strip.isConnected) markEdges();
  });
  // Turning an iPad changes the width, and with it which edges hide tabs.
  if (globalThis.ResizeObserver) new ResizeObserver(() => markEdges()).observe(strip);
  return [strip, panels];
}

const SVG_NS = "http://www.w3.org/2000/svg";
const ICONS = {
  home: "M3 11 12 4l9 7M5 9.5V20h5v-6h4v6h5V9.5",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  plan: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  child: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c0-3.900 3.100-7 7-7s7 3.100 7 7",
  more: "M5 10.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm7 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm7 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Z",
  explore: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z",
  courses: "M4 5c3-1.5 5.5-1 8 1 2.500-2 5-2.500 8-1v13c-3-1.5-5.500-1-8 1-2.500-2-5-2.500-8-1V5Zm8 1v13",
  sixth: "m2 9 10-5 10 5-10 5L2 9Zm4 2.500V16c3.500 3 8.500 3 12 0v-4.500M22 9v6",
  after: "M5 21V4m0 1h12l-2.500 4L17 13H5",
  decide: "M12 21v-7m0 0L5 7m7 7 7-7M5 12V7h5m4 0h5v5",
  do: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9 3 3 5-6",
  words: "M4 5h16v11H11l-5 4v-4H4V5Zm4 4h8M8 12h5",
  maths: "M4 7h7M7.500 3.500v7M14 7h6M5 15l5 5m0-5-5 5M14 16h6M14 20h6",
  reading: "M4 5c3-1.5 5.5-1 8 1 2.500-2 5-2.500 8-1v13c-3-1.5-5.500-1-8 1-2.500-2-5-2.500-8-1V5Zm8 1v13",
};

export function icon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

export function banner(kind, ...children) {
  return h("div", { class: `banner banner-${kind}` }, children);
}
