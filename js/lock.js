// The parent PIN. A light lock so a child does not wander into the parent
// side on their own device; it is not real security. Only a salted SHA-256
// hash is kept, in this device's settings (js/settings.js), never in backups.

export const PIN_PATTERN = /^\d{4}$/;

const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

// crypto.subtle exists only on https or localhost addresses.
export function pinSupported() {
  return Boolean(globalThis.crypto?.subtle && globalThis.crypto.getRandomValues);
}

export function newSalt() {
  return hex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

export async function hashPin(pin, salt) {
  if (!pinSupported()) throw new Error("A PIN needs the app's secure (https) address.");
  if (!PIN_PATTERN.test(pin)) throw new Error("The PIN must be 4 digits.");
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return hex(await globalThis.crypto.subtle.digest("SHA-256", data));
}

// True when the PIN matches the stored hash. A malformed PIN or a missing
// hash never matches.
export async function checkPin(pin, { pinHash, pinSalt }) {
  if (!pinHash || !pinSalt || !PIN_PATTERN.test(String(pin))) return false;
  return (await hashPin(String(pin), pinSalt)) === pinHash;
}
