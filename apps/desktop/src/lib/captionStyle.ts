import { writable } from 'svelte/store';

export const palettes = [
  { name: '暖金', played: '#ffdb89', pending: '#ffffff', subtitle: '#f2ede4' },
  { name: '海风', played: '#65e6ff', pending: '#f3faff', subtitle: '#b4d8ff' },
  { name: '薄荷', played: '#80f6bf', pending: '#effff6', subtitle: '#bbe7d4' },
  { name: '桃花', played: '#ff98bb', pending: '#fff7fa', subtitle: '#ffd0e0' },
  { name: '暮紫', played: '#d7abff', pending: '#faf6ff', subtitle: '#d4cefa' },
];

export const fonts = {
  system: '系统默认', yahei: '微软雅黑', black: '黑体', segoe: 'Segoe UI', custom: '其他本机字体',
};
const families = { system: '', yahei: 'Microsoft YaHei', black: 'SimHei', segoe: 'Segoe UI' };
export const layouts = { bilingual: '双语', next: '预告下一句', single: '仅原文' };
export const aligns = { left: '左对齐', center: '居中', right: '右对齐' };
const defaults = {
  size: 34, panel: false, progress: true, bold: true, custom: '',
  layout: 'bilingual' as keyof typeof layouts, align: 'center' as keyof typeof aligns,
  font: 'system' as keyof typeof fonts,
  played: palettes[0].played, pending: palettes[0].pending, subtitle: palettes[0].subtitle,
};
export type CaptionStyle = typeof defaults;
export function fontStack(s: CaptionStyle) {
  const name = s.font === 'custom' ? s.custom.trim() : families[s.font];
  return name ? `"${CSS.escape(name)}", var(--font-lyric)` : 'var(--font-lyric)';
}

const key = 'desktop-lyrics-style';
function readStyle(): CaptionStyle {
  try {
    const saved = localStorage.getItem(key);
    const s = saved ? JSON.parse(saved) : {
      size: Number(localStorage.getItem('lyrics-size')) || defaults.size,
      layout: localStorage.getItem('lyrics-translation') === 'off' ? 'next' : 'bilingual',
      panel: localStorage.getItem('lyrics-panel') === 'on',
    };
    const result = { ...defaults };
    if (Number.isInteger(s.size)) result.size = Math.max(18, Math.min(60, s.size));
    for (const field of ['progress', 'bold', 'panel'] as const) {
      if (typeof s[field] === 'boolean') result[field] = s[field];
    }
    for (const field of ['played', 'pending', 'subtitle'] as const) {
      if (/^#[0-9a-f]{6}$/i.test(s[field])) result[field] = s[field];
    }
    if (Object.hasOwn(layouts, s.layout)) result.layout = s.layout;
    if (Object.hasOwn(aligns, s.align)) result.align = s.align;
    if (Object.hasOwn(fonts, s.font)) result.font = s.font;
    if (typeof s.custom === 'string') result.custom = s.custom.slice(0, 80);
    return result;
  } catch { return { ...defaults }; }
}

// 两个 WebView 共享同源存储。只有用户操作写入，接收端不回写。
export const captionStyle = writable(readStyle(), set => {
  const refresh = (e: StorageEvent) => { if (e.key === key || !e.key) set(readStyle()); };
  window.addEventListener('storage', refresh);
  set(readStyle());
  return () => window.removeEventListener('storage', refresh);
});
export function changeStyle(patch: Partial<CaptionStyle>) {
  const next = { ...readStyle(), ...patch };
  localStorage.setItem(key, JSON.stringify(next));
  captionStyle.set(next);
}
export function resetStyle() { changeStyle(defaults); }
