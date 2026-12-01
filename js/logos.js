// Optional university logos kept only on this computer (see
// scripts/fetch_logos.py). Without them the app shows letter badges.

let logos = {};

export const logoFor = (id) => logos[id] ?? null;

export async function loadLogos() {
  try {
    const response = await fetch("logos/index.json");
    if (!response.ok) return;
    const list = await response.json();
    // Only files inside the app's own logo folder are accepted.
    logos = Object.fromEntries(
      Object.entries(list).filter(([, path]) => /^logos\/[a-z0-9-]+\.png$/.test(path)),
    );
  } catch {
    logos = {};
  }
}
