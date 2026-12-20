const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n) => String(n).padStart(2, "0");

// config/locales/{ja,en,zh}.yml の date.formats.long と同じ書式
export function formatDate(iso, locale) {
  const [y, m, d] = iso.split("-").map(Number);
  if (locale === "en") return `${MONTHS[m - 1]} ${d}, ${y}`;
  if (locale === "zh") return `${y}年${m}月${pad(d)}日`;
  return `${y}年${m}月${d}日(${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}

// 端末の日付で、今日から days 日後を返す
export function localDate(days = 0, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
