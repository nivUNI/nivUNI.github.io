import { FEELINGS } from "../feelings.js";
// The student's voice log and reflection form. One composer is kept per
// student for as long as the app is open, so a recording or half-written
// answer survives the screen being redrawn.

import { banner, choiceGrid, fill, h } from "../dom.js";
import { formatClock, MAX_SECONDS, recordingSupported, startRecording } from "../recorder.js";
import { buildSubmission, canSubmit, MAX_TITLE, missingAnswers, QUESTIONS } from "../reflection.js";

const STOP_NOTES = {
  hidden: "Recording stopped because the app was closed or hidden. What you recorded so far is kept.",
  ended: "Recording stopped because the microphone was taken by something else, such as a call. What you recorded so far is kept.",
  limit: `Recording stopped at ${MAX_SECONDS / 60} minutes, the longest a recording can be.`,
  error: "Recording stopped because of a problem with the microphone. What you recorded so far is kept.",
};

const HISTORY = 48;
const BAR_MS = 90;

export function createComposer({ getTask, onSubmit }) {
  const state = {
    phase: "idle", // idle | starting | recording | recorded
    seconds: 0,
    levels: [],
    recording: null, // { blob, mimeType, durationSec, url }
    problem: null, // { kind, text }
    title: "",
    answers: { q1: "", q2: "", q3: "" },
    saving: false,
    tried: false,
    // The child's choice whether their parent sees this work (owner, 6 Dec 2026).
    shared: true,
    // "How was it?": optional, one tap (js/feelings.js).
    feeling: null,
  };
  let session = null;
  let peak = 0;
  let lastBar = 0;

  // ---- Voice log ----------------------------------------------------------

  const voicePanel = h("div", { class: "voice", "data-phase": "idle" });
  const canvas = h("canvas", { class: "wave", "aria-hidden": "true" });
  const clock = h("span", { class: "clock", role: "timer", "aria-live": "off" }, "0:00");

  function drawWave() {
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return;
    const ratio = globalThis.devicePixelRatio || 1;
    const width = canvas.clientWidth || 300;
    const height = canvas.clientHeight || 64;
    if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
    if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const styles = getComputedStyle(canvas);
    ctx.fillStyle = styles.getPropertyValue("--wave").trim() || "#a31f15";
    const gap = 2;
    const barWidth = Math.max(2, (width - gap * (HISTORY - 1)) / HISTORY);
    const levels = state.levels;
    for (let i = 0; i < HISTORY; i++) {
      const level = levels[levels.length - HISTORY + i] ?? 0;
      const barHeight = Math.max(3, level * height);
      const x = i * (barWidth + gap);
      ctx.fillRect(x, (height - barHeight) / 2, barWidth, barHeight);
    }
  }

  async function begin() {
    if (state.phase === "starting" || state.phase === "recording") return;
    state.problem = null;
    state.phase = "starting";
    state.levels = [];
    state.seconds = 0;
    renderVoice();
    try {
      session = await startRecording({
        // One bar per BAR_MS, showing the loudest moment in it, so the
        // waveform covers the last few seconds at any screen refresh rate.
        onLevel: (level) => {
          const now = performance.now();
          peak = Math.max(peak, level);
          if (now - lastBar < BAR_MS) return;
          lastBar = now;
          state.levels.push(peak);
          peak = 0;
          if (state.levels.length > HISTORY * 2) state.levels.splice(0, state.levels.length - HISTORY);
          drawWave();
        },
        onTick: (seconds) => {
          state.seconds = seconds;
          clock.textContent = formatClock(seconds);
        },
        onStop: ({ blob, mimeType, durationSec, reason }) => {
          session = null;
          if (!blob.size) {
            state.phase = "idle";
            state.problem = { kind: "error", text: "Nothing was recorded. Check the microphone and try again." };
          } else {
            state.phase = "recorded";
            state.recording = { blob, mimeType, durationSec, url: URL.createObjectURL(blob) };
            if (STOP_NOTES[reason]) state.problem = { kind: "warning", text: STOP_NOTES[reason] };
          }
          renderVoice();
          renderForm();
        },
      });
      state.phase = "recording";
    } catch (err) {
      session = null;
      state.phase = "idle";
      state.problem = { kind: "error", text: err.message };
    }
    renderVoice();
  }

  function discard() {
    if (state.recording?.url) URL.revokeObjectURL(state.recording.url);
    state.recording = null;
    state.phase = "idle";
    state.problem = null;
    state.seconds = 0;
    state.levels = [];
    renderVoice();
    renderForm();
  }

  function renderVoice() {
    voicePanel.dataset.phase = state.phase;
    const parts = [h("h3", { class: "subhead" }, h("span", { class: "step-no", "aria-hidden": "true" }, "1"), "Say it out loud"),
      h("p", { class: "hint" }, "Optional. Explain what you did, as if to a friend. Then write it down.")];

    if (state.phase === "idle" || state.phase === "starting") {
      const supported = recordingSupported();
      parts.push(
        h(
          "button",
          {
            type: "button",
            class: "btn btn-record",
            disabled: !supported || state.phase === "starting",
            onclick: begin,
          },
          h("span", { class: "dot", "aria-hidden": "true" }),
          state.phase === "starting" ? "Starting…" : "Record",
        ),
        !supported &&
          h("p", { class: "hint" }, "This browser cannot record sound here. You can still type your answers."),
      );
    } else if (state.phase === "recording") {
      clock.textContent = formatClock(state.seconds);
      parts.push(
        h(
          "div",
          { class: "recording-now" },
          h("span", { class: "rec-label" }, h("span", { class: "dot", "aria-hidden": "true" }), "Recording"),
          clock,
        ),
        canvas,
        h("button", { type: "button", class: "btn btn-stop", onclick: () => session?.stop() },
          h("span", { class: "square", "aria-hidden": "true" }), "Stop"),
      );
    } else if (state.phase === "recorded") {
      const rec = state.recording;
      parts.push(
        h("p", { class: "mono" }, `Your recording · ${formatClock(rec.durationSec)}`),
        h("audio", { class: "player", controls: "", preload: "metadata", src: rec.url }),
        h("button", { type: "button", class: "btn", onclick: discard }, "Delete and record again"),
      );
    }

    if (state.problem) parts.push(banner(state.problem.kind, state.problem.text));
    fill(voicePanel, parts);
    if (state.phase === "recording") requestAnimationFrame(drawWave);
  }

  // ---- Reflection form ----------------------------------------------------

  const formArea = h("div", { class: "stack" });
  const titleInput = h("input", {
    id: "r-title",
    class: "control",
    type: "text",
    maxlength: String(MAX_TITLE),
    autocomplete: "off",
    oninput: (e) => {
      state.title = e.target.value;
      updateSubmit();
    },
  });
  const boxes = {};
  for (const q of QUESTIONS) {
    boxes[q.key] = h("textarea", {
      id: `r-${q.key}`,
      class: "control answer",
      rows: "3",
      required: true,
      oninput: (e) => {
        state.answers[q.key] = e.target.value;
        updateSubmit();
      },
    });
  }
  const submitButton = h("button", { type: "submit", class: "btn btn-primary btn-big" }, "Submit to my portfolio");
  const feelingButtons = FEELINGS.map((f) => h("button", {
    type: "button", class: "chip", "data-feeling": f.key, "aria-pressed": "false",
    onclick: () => {
      state.feeling = state.feeling === f.key ? null : f.key;
      for (const b of feelingButtons) b.setAttribute("aria-pressed", String(b.dataset.feeling === state.feeling));
    },
  }, f.label));
  // Asked once the work has a name: name it, rate it, then describe it.
  const feelingField = h("div", { class: "field" },
    h("p", { class: "field-label", id: "r-feeling-label" }, "How was it? (optional)"),
    h("div", { class: choiceGrid(feelingButtons.length), role: "group", "aria-labelledby": "r-feeling-label", "data-feelings": "" }, feelingButtons));
  const shareBox = h("input", {
    type: "checkbox", id: "r-share", checked: true, "data-share-work": "",
    onchange: (e) => { state.shared = e.target.checked; },
  });
  const submitNote = h("p", { class: "hint", "aria-live": "polite" });
  const formProblem = h("div", { "aria-live": "assertive" });

  function updateSubmit() {
    const task = getTask();
    const ready = canSubmit(state, task) && !state.saving && state.phase !== "recording" && state.phase !== "starting";
    // Still tappable when not ready, so a tap shows what is missing.
    submitButton.dataset.ready = String(ready);
    const missing = missingAnswers(state.answers).length + (!task && !state.title.trim() ? 1 : 0);
    if (state.phase === "recording") submitNote.textContent = "Stop the recording first.";
    else if (missing) submitNote.textContent = missing === 1 ? "1 answer still to write." : `${missing} answers still to write.`;
    else submitNote.textContent = "";
    for (const q of QUESTIONS) {
      const empty = !state.answers[q.key].trim();
      boxes[q.key].setAttribute("aria-invalid", String(state.tried && empty));
    }
    titleInput.setAttribute("aria-invalid", String(state.tried && !task && !state.title.trim()));
  }

  async function submit(event) {
    event.preventDefault();
    state.tried = true;
    updateSubmit();
    const task = getTask();
    if (state.saving || state.phase === "recording" || state.phase === "starting") return;
    if (!canSubmit(state, task)) {
      const first = !task && !state.title.trim() ? titleInput : boxes[missingAnswers(state.answers)[0]];
      first?.focus();
      return;
    }
    state.saving = true;
    submitButton.textContent = "Saving…";
    updateSubmit();
    formProblem.replaceChildren();
    try {
      const { reflection, audioRecord } = await buildSubmission(state, task, state.recording);
      await onSubmit(reflection, audioRecord, { shared: state.shared, feeling: state.feeling });
      reset();
    } catch (err) {
      formProblem.replaceChildren(
        banner("error", `Not saved yet. ${err.message} Your answers and recording are still here.`),
      );
    } finally {
      state.saving = false;
      submitButton.textContent = "Submit to my portfolio";
      updateSubmit();
    }
  }

  function reset() {
    if (state.recording?.url) URL.revokeObjectURL(state.recording.url);
    Object.assign(state, {
      phase: "idle",
      seconds: 0,
      levels: [],
      recording: null,
      problem: null,
      title: "",
      answers: { q1: "", q2: "", q3: "" },
      tried: false,
      shared: true,
      feeling: null,
    });
    shareBox.checked = true;
    for (const b of feelingButtons) b.setAttribute("aria-pressed", "false");
    titleInput.value = "";
    for (const q of QUESTIONS) boxes[q.key].value = "";
    renderVoice();
    renderForm();
  }

  // The challenge itself, so the student can see what to talk and write about.
  // The card around it is the one place the task is shown. The caller can add a
  // line above the title (project, minutes) and something below the prompt (hints).
  const briefArea = h("div", {});
  let around = { kicker: null, below: null };
  function renderBrief(task) {
    fill(
      briefArea,
      task &&
        h(
          "div",
          { class: "brief stack" },
          around.kicker ?? h("span", { class: "mono" }, "Your challenge"),
          h("h2", { class: "section-title" }, task.title),
          task.prompt && h("p", { class: "prompt" }, task.prompt),
          around.below,
        ),
    );
  }

  function renderForm() {
    const task = getTask();
    renderBrief(task);
    // With a task, its own title is the heading; the generic one is for free reflections.
    heading.hidden = Boolean(task);
    fill(
      formArea,
      !task &&
        h(
          "div",
          { class: "field" },
          h("label", { class: "field-label", for: "r-title" }, "What did I work on?"),
          titleInput,
        ),
      feelingField,
      QUESTIONS.map((q) =>
        h(
          "div",
          { class: "field" },
          h("label", { class: "field-label", for: `r-${q.key}` }, q.label),
          boxes[q.key],
          q.hint && h("p", { class: "hint" }, q.hint),
        ),
      ),
    );
    updateSubmit();
  }

  const heading = h("h2", { class: "section-title", id: "composer-title" }, "Your reflection");
  const node = h(
    "section",
    { class: "card stack composer", "aria-labelledby": "composer-title" },
    heading,
    briefArea,
    voicePanel,
    h(
      "form",
      { class: "form", novalidate: "", onsubmit: submit },
      h("h3", { class: "subhead" }, h("span", { class: "step-no", "aria-hidden": "true" }, "2"), "Write it down"),
      formArea,
      formProblem,
      h("label", { class: "check", for: "r-share" }, shareBox, "Share with my parent"),
      h("div", { class: "actions submit-bar" }, submitButton),
      submitNote,
    ),
  );

  renderVoice();
  renderForm();

  return {
    // Redraws parts that depend on the current challenge; keeps everything typed.
    node(extras = {}) {
      around = { kicker: extras.kicker ?? null, below: extras.below ?? null };
      renderForm();
      return node;
    },
    stopRecording() {
      session?.stop();
    },
    hasUnsaved() {
      return Boolean(
        state.recording || session || state.title.trim() || Object.values(state.answers).some((a) => a.trim()),
      );
    },
  };
}
