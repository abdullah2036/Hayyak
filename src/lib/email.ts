/**
 * Email addresses as people type them on a phone, made sendable. Used by the server and by the forms.
 * An Arabic keyboard gives Arabic digits (٧٧ instead of 77) and can slip in invisible direction marks. Mail
 * servers accept such an address and then bounce it as "address not found", so they are fixed before anything is saved.
 */
const AR = '٠١٢٣٤٥٦٧٨٩';
const FA = '۰۱۲۳۴۵۶۷۸۹';
const INVISIBLE = new RegExp('[\\s\\u00ad\\u061c\\u180e\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2069\\ufeff]', 'g');

export function normalizeEmail(raw: string) {
  return String(raw || '')
    .normalize('NFKC') // full-width ＠ and letters become plain ones
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٫۔]/g, '.')
    .replace(INVISIBLE, '')
    .toLowerCase();
}

/** Plain addresses only: what every mail provider people here use can deliver to. */
export const EMAIL_RE = /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*@([a-z0-9](-*[a-z0-9])*\.)+([a-z]{2,24}|xn--[a-z0-9-]{2,30})$/;

const KNOWN: Record<string, string[]> = {
  'gmail.com': ['gmail.co', 'gmail.cm', 'gmail.om', 'gmail.con', 'gmail.comm', 'gmail.coom', 'gmail.cpm', 'gmail.vom', 'gmail.xom', 'gmail.cim', 'gmail.clm', 'gmail.com.sa', 'gmai.com', 'gmial.com', 'gmal.com', 'gmil.com', 'gamil.com', 'gmaill.com', 'gnail.com', 'gimal.com', 'gmali.com', 'gmaik.com', 'gemail.com', 'gmeil.com'],
  'hotmail.com': ['hotmail.co', 'hotmail.con', 'hotmail.cm', 'hotmial.com', 'hotmal.com', 'hotmai.com', 'hotmil.com', 'homail.com', 'hotamil.com', 'hotmaill.com', 'hormail.com'],
  'outlook.com': ['outlook.co', 'outlook.con', 'outlook.cm', 'outlok.com', 'outllok.com', 'otlook.com', 'outlouk.com', 'outloook.com'],
  'icloud.com': ['icloud.co', 'icloud.con', 'icloud.cm', 'iclod.com', 'icould.com', 'iclould.com', 'icoud.com', 'icloud.om'],
  'yahoo.com': ['yahoo.co', 'yahoo.con', 'yahoo.cm', 'yaho.com', 'yahooo.com', 'yhoo.com', 'yaoo.com'],
  'live.com': ['live.con', 'live.cm'],
};
const TYPO = new Map(Object.entries(KNOWN).flatMap(([good, bad]) => bad.map((b) => [b, good] as const)));

/** The address the person most likely meant, when the domain is a known misspelling. */
export function emailTypo(email: string) {
  const at = email.lastIndexOf('@');
  if (at < 1) return '';
  const domain = email.slice(at + 1);
  const fix = TYPO.get(domain) || (domain.endsWith('.con') ? domain.slice(0, -4) + '.com' : '');
  return fix ? `${email.slice(0, at)}@${fix}` : '';
}

/** '' when the address is fine, otherwise the message to show. */
export function emailProblem(email: string) {
  if (!email || email.length > 200 || !EMAIL_RE.test(email)) return 'اكتب بريد صحيح بالحروف الإنجليزية';
  const fix = emailTypo(email);
  return fix ? `تأكد من الإيميل، تقصد ${fix}؟` : '';
}
