// 读数 (a number with its unit, e.g. 「0.128 安」) keep the body text colour inside grey summaries.
// To turn this off, set EMPHASIZE_READINGS to false: summaries are then plain grey text again.
export const EMPHASIZE_READINGS = true;

// Physical units only: counts such as 「24 个动作」 are not readings. Longer names come before their prefixes.
const units = ['毫米', '厘米', '公里', '千米', '微米', '毫安', '毫伏', '千克', '公斤', '毫升', '毫秒', '分钟', '小时', '摄氏度', '米', '安', '伏', '瓦', '欧', '克', '升', '秒', '度', '°C', '°', '℃', '%',
 'mm', 'cm', 'km', 'mA', 'mV', 'kg', 'ml', 'ms', 'min', 'rpm', 'm', 'A', 'V', 'W', 'Ω', 'g', 'L', 's', 'h'];
const number = '\\d+(?:[.,]\\d+)*';
const pattern = new RegExp(`${number}(?:\\s?[–~×x-]\\s?${number})*\\s?(?:${units.join('|')})(?![A-Za-z])`, 'g');

export type TextPart = { text: string; reading: boolean };
export function splitReadings(text: string, enabled = EMPHASIZE_READINGS): TextPart[] {
 if (!enabled) return [{ text, reading: false }];
 const parts: TextPart[] = [];
 let end = 0;
 for (const match of text.matchAll(pattern)) {
  if (match.index > end) parts.push({ text: text.slice(end, match.index), reading: false });
  parts.push({ text: match[0], reading: true });
  end = match.index + match[0].length;
 }
 if (end < text.length) parts.push({ text: text.slice(end), reading: false });
 return parts;
}
