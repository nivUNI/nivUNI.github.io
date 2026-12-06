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

// Classes for a question's answer options as equal boxes: up to four to a row
// on wide screens, two on iPad portrait, one on small phones. Fewer options
// take fewer columns, so no row has empty cells (6 Dec 2026, owner). Classes,
// not a style attribute: the page's CSP blocks inline styles.
export function choiceGrid(count, extra = "") {
  return `toggle-group choice-grid cols-${Math.max(1, Math.min(4, count))}${extra ? ` ${extra}` : ""}`;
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

// A small "(i)" toggle for internal notes on a row, such as its source, so
// they stay out of the way until asked for (UI audit, 5 Dec 2026). Status
// tags such as "Unverified" stay outside it: unverified claims are always marked.
export function metaInfo(...children) {
  return h("details", { class: "meta-info" },
    h("summary", { "aria-label": "Source and notes" }, h("span", { "aria-hidden": "true" }, "i")),
    h("div", { class: "meta-body hint" }, children));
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
export const ICONS = {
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
  smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-3.500-9.500h.01M15.500 11.500h.01M8.500 15c1 1.300 2.200 2 3.500 2s2.500-.700 3.500-2",
  pin: "M12 21s-6-5.300-6-10a6 6 0 0 1 12 0c0 4.700-6 10-6 10Zm0-8a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z",
  steps: "M4 6h4v4H4zM10 8h10M4 14h4v4H4zM10 16h10",
  frames: "M3 3h14v10H3zM7 11h14v10H7z",
  music: "M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm10-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  design: "M4 20l1-4L16 5l3 3L8 19l-4 1Zm9-13 3 3",
  build: "M14.500 6.500a4 4 0 0 0-4.700 5.200L4 17.500 6.500 20l5.800-5.800a4 4 0 0 0 5.200-4.700l-2.500 2.500-2.200-2.200 2.200-2.500Z",
  write: "M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3",
  games: "M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.500 1.500L15 14H9l-.5.500A3 3 0 0 1 3 13v-1a4 4 0 0 1 4-4Zm.500 3v3M6 12.500h3M16 11.500h.01M18 13.500h.01",
  spark: "m12 3 2.200 5.800L20 11l-5.800 2.200L12 19l-2.200-5.800L4 11l5.800-2.200L12 3Z",
  cube: "M12 3 4 7.500v9L12 21l8-4.500v-9L12 3Zm0 9v9m0-9 8-4.500M12 12 4 7.500",
  food: "M3 12h18a9 9 0 0 1-18 0Zm6-3c0-1.500 1-2 1-4m4 4c0-1.500 1-2 1-4",
  film: "M5 7h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm11 4 5-3v8l-5-3",
  lock: "M7 11h10v9H7zM9 11V8a3 3 0 0 1 6 0v3",
  check: "m5 12 5 5 9-10",
  reading: "M4 5c3-1.5 5.5-1 8 1 2.500-2 5-2.500 8-1v13c-3-1.5-5.500-1-8 1-2.500-2-5-2.500-8-1V5Zm8 1v13",
  // Value card facts.
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4.500l3 2",
  cost: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm2.600-12.200C14 8 13.100 7.700 12 7.700c-1.500 0-2.600.800-2.600 1.900 0 2.700 5.200 1.300 5.200 4 0 1.200-1.100 2-2.600 2-1.200 0-2.100-.400-2.700-1.200M12 6v1.700M12 15.600V18",
  shield: "M12 3 5 6v5c0 4.500 3 8.200 7 10 4-1.800 7-5.500 7-10V6l-7-3Zm-3 9 2 2 4-4",
  not: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.700 5.700l12.600 12.600",
  // The six parts (data/profile.js `icon`).
  part_depth: "M12 21v-9m0 0C12 8.500 9.300 6 5 6c0 4 2.800 6 7 6Zm0-2c0-3.300 2.700-6 7-6 0 4-2.800 6-7 6",
  part_beyond: "M3 6c2.500-1 5-1 7 .500V19c-2-1.500-4.500-1.500-7-.500V6Zm7 .500V19M14 12l7-7m0 0h-4m4 0v4",
  part_impact: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.500 2.500 3.800 5.600 3.800 9S14.500 18.500 12 21M12 3C9.500 5.500 8.200 8.600 8.200 12S9.500 18.500 12 21",
  part_proof: "M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5c0 3 1.500 4.500 3 4.500M16 6h3c0 3-1.500 4.500-3 4.500M12 13v4M8 20h8M10 17h4",
  part_voice: "M9 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm-6 8c0-3.300 2.700-6 6-6s6 2.700 6 6M16.500 6.500a4 4 0 0 1 0 4M19 4a7.500 7.500 0 0 1 0 9",
  part_teacher: "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10c0-3.900 3.100-7 7-7 1.200 0 2.300.300 3.300.800M15 18l2 2 4-4",
  // The eight skills (data/skills.js `icon`).
  skill_listening: "M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1v-4Zm16 0h-3v5h2a1 1 0 0 0 1-1v-4Z",
  skill_speaking: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  skill_problem_solving: "M10 6V5a2 2 0 1 1 4 0v1h4v4h-1a2 2 0 1 0 0 4h1v4h-4v-1a2 2 0 1 0-4 0v1H6v-4h1a2 2 0 1 0 0-4H6V6h4Z",
  skill_creativity: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.600.500 1 1.300 1 2.100h5c0-.800.400-1.600 1-2.100A6 6 0 0 0 12 3Z",
  skill_adapting: "M20 11a8 8 0 0 0-14.500-4.500M4 3v4h4M4 13a8 8 0 0 0 14.500 4.500M20 21v-4h-4",
  skill_planning: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2",
  skill_leadership: "M5 21V4m0 0h11l-2 4 2 4H5",
  skill_teamwork: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 9c0-3.300 2.700-6 6-6s6 2.700 6 6M16 5a3 3 0 0 1 0 6M18 14.300c1.800.700 3 2.500 3 4.700",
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

// The one marker for text Claude drafted that nobody has checked yet (UI pass,
// 6 Dec 2026): a small tag, with the full words as its label and tooltip.
export const DRAFT_LABEL = "Drafted by Claude · check first";
export function draftTag(attrs = {}) {
  return h("span", { class: "tag tag-unverified", "data-draft": "", title: DRAFT_LABEL, "aria-label": DRAFT_LABEL, ...attrs }, "Claude draft");
}

export function banner(kind, ...children) {
  return h("div", { class: `banner banner-${kind}` }, children);
}
