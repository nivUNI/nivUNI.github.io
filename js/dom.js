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
  const headingId = `section-${number}`;
  return h(
    "section",
    { class: "block", "aria-labelledby": headingId },
    h(
      "div",
      { class: "dossier-bar" },
      h("span", { class: "index-num", "aria-hidden": "true" }, number),
      h("h2", { class: "section-title", id: headingId }, title),
    ),
    children,
  );
}

export function banner(kind, ...children) {
  return h("div", { class: `banner banner-${kind}` }, children);
}
