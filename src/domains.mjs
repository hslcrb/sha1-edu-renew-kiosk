// Keep IDN comparisons in the ASCII representation used by URL.origin.
export const ORIGINS = Object.freeze([
  'https://edu.kioskrenew.rhee.life',
  new URL('https://한봄바이브코딩앱제작.rhee.life').origin
]);

export function partner(origin) {
  const index = ORIGINS.indexOf(origin);
  return index === -1 ? null : ORIGINS[1-index];
}
