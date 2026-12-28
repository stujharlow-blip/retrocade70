/* One word check for anything a player types that others may see: player names, team names, clan names. */
const BAD = /\b(fuck|shit|bitch|sex|porn|cunt|slut|whore|rape|dick\b|penis|vagina|nigg|fag|retard|kys|kill yourself|nazi|hitler)|\bass(hole)?\b/i;
export function badWord(s) {
  const t = String(s ?? '').trim();
  if (BAD.test(t) || /(fuck|shit|cunt|nigg|porn|whore)/i.test(t.replace(/[^a-z]/gi, ''))) return 'Pick a different word.';
  if (/\d(?:[ .,-]?\d){6,}/.test(t)) return 'No phone numbers.';
  if (/(https?|www)|\b(dot ?(com|net|org)|gmail|yahoo|discord|snap ?chat|instagram|tiktok)\b/i.test(t)) return 'No links or contacts.';
  return '';
}
