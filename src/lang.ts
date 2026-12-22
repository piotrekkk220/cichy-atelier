export const demo = import.meta.env.MODE === 'demo';
const url = typeof location === 'undefined' ? new URL('http://localhost/') : new URL(location.href);
const file = demo && url.pathname.match(/\/index(?:-(dom|stol|cisza))?(-en)?\.html$/);
export const en = url.searchParams.has('lang') ? url.searchParams.get('lang') === 'en' : !!(file && file[2]);
export const slug = url.searchParams.get('projekt') || (file && file[1]) || null;
export const t = (pl: string, english: string) => (en ? english : pl);

export function demoPage(id: string | null, english: boolean) {
  const project = id && ['dom', 'stol', 'cisza'].includes(id) ? '-' + id : '';
  const suffix = project + (english ? '-en' : '');
  return suffix ? './index' + suffix + '.html' : './';
}

export const home = demo ? demoPage(null, en) : en ? './?lang=en' : './';
export const projectUrl = (id: string) =>
  demo ? demoPage(id, en) : home + (en ? '&' : '?') + 'projekt=' + id;
export const switchLang = demo
  ? demoPage(slug, !en)
  : './?' + (slug ? 'projekt=' + encodeURIComponent(slug) + '&' : '') + (en ? 'lang=pl' : 'lang=en');
export const frame = (id: number) => import.meta.env.BASE_URL + 'fotografie/view' + id + '.webp';

export const photo = (view: number, large = false) =>
  import.meta.env.BASE_URL + 'fotografie/cycles/' + view + (large ? '' : '-small') + '.webp';
