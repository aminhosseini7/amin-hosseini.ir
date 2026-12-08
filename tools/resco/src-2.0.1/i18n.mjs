let selected = 'en';
let translations = new Map();
export const language = () => selected;
export const locale = () => selected === 'fa' ? 'fa-IR' : 'en-US';

export function preferredLanguage() {
  try { return localStorage.getItem('resco-language') === 'fa' ? 'fa' : 'en'; }
  catch { return 'en'; }
}

export async function setLanguage(next) {
  if (next === 'fa' && translations.size === 0) {
    const { default: phrases } = await import('./fa.mjs');
    translations = new Map(phrases.trim().split('\n').filter(Boolean).map((row) => row.split('|')));
  }
  selected = next === 'fa' ? 'fa' : 'en';
  document.documentElement.lang = selected;
  document.documentElement.dir = selected === 'fa' ? 'rtl' : 'ltr';
  try { localStorage.setItem('resco-language', selected); } catch {}
}

export function t(value) {
  if (selected !== 'fa' || typeof value !== 'string') return value;
  return translations.get(value) ?? value;
}

export function message(value) {
  if (selected !== 'fa' || typeof value !== 'string') return value;
  const direct = t(value);
  if (direct !== value) return direct;
  const required = /^(.*?) is required\.$/.exec(value);
  if (required) return `واردکردن «${t(required[1])}» الزامی است.`;
  const number = /^(.*?) must be (?:an integer|a number) from (.*?) to (.*?)\.$/.exec(value);
  if (number) return `«${t(number[1])}» باید در بازهٔ ${number[2]} تا ${number[3]} باشد.`;
  const reference = /^(.+?) does not exist\.$/.exec(value);
  if (reference) return `«${reference[1]}» یافت نشد.`;
  const typed = /^(.*?) must be (?:text|true or false)\.$/.exec(value);
  if (typed) return `نوع مقدار «${t(typed[1])}» معتبر نیست.`;
  return value;
}
