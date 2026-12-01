// Parent "Money" tab: rough totals per country option, in SGD and USD.

import { banner, flap, h } from "../dom.js";
import { buildMoneyPlan, rangeText } from "../money.js";
import { deriveBranch } from "../branch.js";
import { COSTS_CHECKED, MONEY_DEFAULTS } from "../../data/costs.js";

function statusTag(unverified) {
  return unverified
    ? h("span", { class: "tag tag-unverified" }, "Includes unverified figures")
    : h("span", { class: "tag tag-verified" }, `Verified ${COSTS_CHECKED}`);
}

function optionCard(option, plan) {
  const { settings } = plan;
  const perYearText = rangeText(option.perYear, option.currency);
  return h(
    "article",
    { class: "money-card", "data-region": option.region },
    h("h3", { class: "money-title" }, option.title),
    h("p", { class: "mono" }, `Example: ${option.example} · ${option.years} years`),
    h("p", { class: "money-total" },
      h("span", { class: "money-sgd" }, rangeText(option.sgd, "SGD")),
      h("span", { class: "money-usd" }, rangeText(option.usd, "USD"))),
    h("p", { class: "hint" }, "Whole degree, at the prices expected when your child studies."),
    option.monthlySgd &&
      h("p", {}, "To save it from now: about ", h("strong", {}, `${rangeText(option.monthlySgd, "SGD")} a month`),
        ", before any interest or aid."),
    h(
      "ul",
      { class: "money-lines" },
      h("li", {}, `Today, per year: ${perYearText}${settings.includeLiving ? " (tuition and living)" : " (tuition only)"}`),
      option.tuition.label && h("li", {}, option.tuition.label),
      h("li", {}, option.note),
    ),
    h("div", { class: "row-meta" },
      statusTag(option.unverified),
      h("a", { href: option.source.url, target: "_blank", rel: "noopener" }, option.source.label)),
  );
}

function numberField(id, label, value, { hint } = {}) {
  return h(
    "div",
    { class: "field" },
    h("label", { class: "field-label", for: id }, label),
    h("input", { id, class: "control", type: "number", inputmode: "decimal", value: String(value), step: "any" }),
    hint && h("p", { class: "hint" }, hint),
  );
}

function settingsForm(plan, onSave) {
  const s = plan.settings;
  const living = h("input", { type: "checkbox", id: "m-living", checked: s.includeLiving });
  const message = h("div", { "aria-live": "polite" });
  const form = h(
    "form",
    { class: "stack", "aria-label": "Planner settings", novalidate: "" },
    numberField("m-rise", "Yearly rise in costs (%)", s.rise),
    h("label", { class: "check" }, living, h("span", {}, "Include housing, food and living costs")),
    numberField("m-sgd", "Singapore dollars for 1 US dollar", s.sgdPerUsd),
    numberField("m-gbp", "US dollars for 1 British pound", s.usdPerGbp, {
      hint: `Rates were set by hand on ${COSTS_CHECKED}. Change them when they move.`,
    }),
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Update totals"),
      h("button", {
        type: "button",
        class: "btn",
        onclick: () => onSave({ ...MONEY_DEFAULTS }),
      }, "Back to defaults")),
    message,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const read = (id) => Number(form.querySelector(`#${id}`).value);
    const next = { rise: read("m-rise"), includeLiving: living.checked, sgdPerUsd: read("m-sgd"), usdPerGbp: read("m-gbp") };
    const bad = [
      [next.rise, 0, 20, "The yearly rise must be from 0 to 20."],
      [next.sgdPerUsd, 0.5, 5, "The Singapore dollar rate must be from 0.5 to 5."],
      [next.usdPerGbp, 0.5, 5, "The pound rate must be from 0.5 to 5."],
    ].find(([v, min, max]) => !Number.isFinite(v) || v < min || v > max);
    if (bad) {
      message.replaceChildren(banner("error", bad[3]));
      return;
    }
    onSave(next);
  });
  return form;
}

export function moneyPanel(student, app) {
  const name = student.nickname || "your child";
  const plan = buildMoneyPlan(student, app.moneySettings);
  const ns = deriveBranch(student) === "ns";

  return h(
    "div",
    { class: "stack money" },
    h("p", { class: "hint" },
      "Rough totals to plan with, not quotes. Each country uses one example university's published costs, grown by the yearly rise you set."),
    plan.startYear === null
      ? banner("warning", `Add ${name}'s school year in the profile to see when university starts and what it may cost then.`)
      : h("p", {}, `${name} would start university in about `, h("strong", {}, `September ${plan.startYear}`),
        ns ? ", after National Service." : ".",
        ` That is ${plan.yearsAhead} ${plan.yearsAhead === 1 ? "year" : "years"} away.`),
    student.targetRegions.length === 0
      ? banner("info", "No countries are chosen in the profile, so there is nothing to cost.")
      : h("div", { class: "split" }, plan.options.map((o) => optionCard(o, plan))),
    flap(app.ui.open, "money-settings", `Change the assumptions (rise ${plan.settings.rise}% a year, ${plan.settings.includeLiving ? "with" : "without"} living costs)`,
      settingsForm(plan, app.saveMoneySettings)),
    h("p", { class: "hint" },
      `Financial aid and scholarships can lower these a lot, and the rules differ by university. The settings stay on this device. Exchange rates: US$1 = S$${plan.settings.sgdPerUsd}, £1 = US$${plan.settings.usdPerGbp}.`),
  );
}
