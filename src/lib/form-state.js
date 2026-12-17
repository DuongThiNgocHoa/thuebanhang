// Đọc, ghi trạng thái biểu mẫu và đồng bộ với đường dẫn để chia sẻ được kết quả.
import { CHANNELS, CATEGORIES, parseVnd } from './tax-rules.js';

export function readForm(form) {
  const revenue = {};
  for (const c of CHANNELS) revenue[c.id] = parseVnd(form.elements[c.id]?.value);
  const category = form.elements.nganh?.value || 'hang_hoa';
  const withheldActual = parseVnd(form.elements.datru?.value);
  const vatReduction = Boolean(form.elements.giam?.checked);
  return { revenue, category, withheldActual, vatReduction };
}

export function loadFromUrl(form) {
  const p = new URLSearchParams(location.search);
  // Có tham số kênh trong đường dẫn (link chia sẻ) thì đường dẫn quyết định toàn bộ, kênh vắng mặt là 0.
  if (CHANNELS.some((c) => p.has(c.id))) {
    for (const c of CHANNELS) {
      const n = parseVnd(p.get(c.id));
      form.elements[c.id].value = n ? n.toLocaleString('vi-VN') : '';
    }
  }
  const cat = p.get('nganh');
  if (cat && CATEGORIES[cat]) form.elements.nganh.value = cat;
  const datru = parseVnd(p.get('datru'));
  if (datru && form.elements.datru) form.elements.datru.value = datru.toLocaleString('vi-VN');
  if (p.get('giam') === '1' && form.elements.giam) form.elements.giam.checked = true;
}

export function saveToUrl({ revenue, category, withheldActual, vatReduction }) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(revenue)) if (v) p.set(k, String(v));
  if (category !== 'hang_hoa') p.set('nganh', category);
  if (withheldActual) p.set('datru', String(withheldActual));
  if (vatReduction) p.set('giam', '1');
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

/** Gắn sự kiện: định dạng số khi gõ, gọi `onChange` mỗi lần thay đổi. */
export function bindForm(form, onChange) {
  loadFromUrl(form);
  form.addEventListener('submit', (e) => e.preventDefault());
  for (const input of form.querySelectorAll('input[inputmode="numeric"]')) {
    input.addEventListener('input', () => {
      const n = parseVnd(input.value);
      input.value = n ? n.toLocaleString('vi-VN') : '';
    });
  }
  const run = () => {
    const state = readForm(form);
    saveToUrl(state);
    onChange(state);
  };
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
}

export async function copyLink(button) {
  try {
    await navigator.clipboard.writeText(location.href);
    const old = button.textContent;
    button.textContent = 'Đã sao chép';
    setTimeout(() => (button.textContent = old), 1500);
  } catch {
    prompt('Sao chép đường dẫn này:', location.href);
  }
}
