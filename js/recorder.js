// Microphone recording. The format is chosen at runtime, the format actually
// used is reported with the recording, and input levels come from a real
// AnalyserNode. Recording stops (keeping what was captured) when the app is
// hidden, the microphone is taken away or the maximum length is reached.

export const PREFERRED_TYPES = ["audio/webm;codecs=opus", "audio/mp4"];
export const MAX_SECONDS = 600;

// Returns the first preferred type the browser can record, or "" for the
// browser's default.
export function pickMimeType(isTypeSupported) {
  if (typeof isTypeSupported !== "function") return "";
  for (const type of PREFERRED_TYPES) {
    try {
      if (isTypeSupported(type)) return type;
    } catch {
      // Some browsers throw for types they do not know; try the next one.
    }
  }
  return "";
}

// The type stored with a recording: what the blob says, else what the
// recorder says, else what was asked for.
export function resolveMimeType(blobType, recorderType, requested) {
  for (const t of [blobType, recorderType, requested]) {
    if (typeof t === "string" && t.trim()) return t.trim();
  }
  return "audio/webm";
}

export class RecorderError extends Error {
  constructor(code, message, cause) {
    super(message);
    this.name = "RecorderError";
    this.code = code;
    this.cause = cause;
  }
}

export function describeMicError(err) {
  const name = err?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
    return new RecorderError(
      "denied",
      "The microphone is blocked. Ask a parent to allow the microphone for this app in Settings, then try again. You can still type your answers.",
      err,
    );
  }
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") {
    return new RecorderError("no-mic", "No microphone was found on this device. You can still type your answers.", err);
  }
  if (name === "NotReadableError" || name === "AbortError" || name === "TrackStartError") {
    return new RecorderError(
      "busy",
      "The microphone is being used by something else, such as a call. Close it and try again.",
      err,
    );
  }
  return new RecorderError("failed", "Recording could not start on this device. You can still type your answers.", err);
}

export function recordingSupported() {
  return Boolean(
    globalThis.isSecureContext !== false && globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder,
  );
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Root-mean-square level of 8-bit time-domain samples, from 0 to 1.
export function levelFromSamples(samples) {
  if (!samples?.length) return 0;
  let sum = 0;
  for (const v of samples) {
    const x = (v - 128) / 128;
    sum += x * x;
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 2.5);
}

// Starts recording. Callbacks:
//   onLevel(level 0-1), onTick(seconds), onStop({ blob, mimeType, durationSec, reason })
// reason is "user", "hidden", "ended", "limit" or "error".
export async function startRecording({ onLevel = () => {}, onTick = () => {}, onStop = () => {} } = {}) {
  if (globalThis.isSecureContext === false) {
    throw new RecorderError("insecure", "Recording needs the app's secure (https) address.");
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new RecorderError("unsupported", "This browser cannot record sound. You can still type your answers.");
  }
  if (!globalThis.MediaRecorder) {
    throw new RecorderError("unsupported", "This browser cannot record sound. Update the device, or type your answers.");
  }

  // Created inside the tap, so iOS allows it to run.
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
  let audioContext = null;
  try {
    audioContext = AudioCtx ? new AudioCtx() : null;
  } catch {
    audioContext = null;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    audioContext?.close().catch(() => {});
    throw describeMicError(err);
  }

  const requested = pickMimeType(MediaRecorder.isTypeSupported?.bind(MediaRecorder));
  let recorder;
  try {
    recorder = requested ? new MediaRecorder(stream, { mimeType: requested }) : new MediaRecorder(stream);
  } catch (err) {
    try {
      recorder = new MediaRecorder(stream);
    } catch (again) {
      stream.getTracks().forEach((t) => t.stop());
      audioContext?.close().catch(() => {});
      throw new RecorderError("failed", "Recording could not start on this device. You can still type your answers.", again);
    }
  }

  const chunks = [];
  let startedAt = 0;
  let stopReason = "user";
  let finished = false;
  let frame = 0;
  let clock = 0;

  let analyser = null;
  let samples = null;
  if (audioContext) {
    try {
      if (audioContext.state === "suspended") await audioContext.resume();
      const source = audioContext.createMediaStreamSource(stream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      samples = new Uint8Array(analyser.fftSize);
    } catch {
      analyser = null;
    }
  }

  const elapsed = () => (startedAt ? (performance.now() - startedAt) / 1000 : 0);

  function drawLevels() {
    if (finished) return;
    if (analyser) {
      analyser.getByteTimeDomainData(samples);
      onLevel(levelFromSamples(samples));
    }
    frame = requestAnimationFrame(drawLevels);
  }

  function cleanUp() {
    cancelAnimationFrame(frame);
    clearInterval(clock);
    document.removeEventListener("visibilitychange", onHidden);
    globalThis.removeEventListener("pagehide", onPageHide);
    for (const track of stream.getTracks()) {
      track.removeEventListener("ended", onTrackEnded);
      track.stop();
    }
    audioContext?.close().catch(() => {});
  }

  function stop(reason = "user") {
    if (finished) return;
    stopReason = reason;
    if (recorder.state !== "inactive") {
      try {
        recorder.stop();
        return;
      } catch {
        // Fall through and finish with what was captured.
      }
    }
    finish();
  }

  function finish() {
    if (finished) return;
    finished = true;
    const durationSec = Math.round(elapsed());
    cleanUp();
    const mimeType = resolveMimeType(chunks[0]?.type, recorder.mimeType, requested);
    const blob = new Blob(chunks, { type: mimeType });
    onStop({ blob, mimeType, durationSec, reason: stopReason });
  }

  function onHidden() {
    if (document.visibilityState === "hidden") stop("hidden");
  }
  function onPageHide() {
    stop("hidden");
  }
  function onTrackEnded() {
    stop("ended");
  }

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  recorder.onstop = () => finish();
  recorder.onerror = () => {
    stopReason = "error";
    if (recorder.state === "inactive") finish();
    else stop("error");
  };

  document.addEventListener("visibilitychange", onHidden);
  globalThis.addEventListener("pagehide", onPageHide);
  for (const track of stream.getTracks()) track.addEventListener("ended", onTrackEnded);

  try {
    // Small slices, so an interruption keeps everything up to that moment.
    recorder.start(1000);
  } catch (err) {
    finished = true;
    cleanUp();
    throw new RecorderError("failed", "Recording could not start on this device. You can still type your answers.", err);
  }
  startedAt = performance.now();
  clock = setInterval(() => {
    const seconds = elapsed();
    onTick(seconds);
    if (seconds >= MAX_SECONDS) stop("limit");
  }, 250);
  drawLevels();

  return {
    stop: () => stop("user"),
    get mimeType() {
      return resolveMimeType("", recorder.mimeType, requested);
    },
  };
}
