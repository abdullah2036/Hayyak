/**
 * Phones reload a tab when its owner comes back from Mail or an authenticator app. The step someone is on is kept in this
 * tab for as long as an emailed code lives, so they land where they were instead of at the start. Never a password or a code.
 */
const LIFE = 10 * 60_000;
export function saveStep(key, o) {
  try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), ...o })); } catch { /* private mode */ }
}
export function loadStep(key) {
  try {
    const o = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (o && Date.now() - o.t < LIFE) return o;
  } catch { /* private mode */ }
  return null;
}
export function dropStep(key) {
  try { sessionStorage.removeItem(key); } catch { /* private mode */ }
}
