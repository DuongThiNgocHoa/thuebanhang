// Đọc biểu mẫu chi phí (tiền và phần trăm), đồng bộ đường dẫn, định dạng khi gõ.
import { parseVnd } from './tax-rules.js';

export const parsePct = (s) => {
  const n = Number(String(s ?? '').replace(/[^\d,.]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export function readCostForm(form) {
  const state = {};
  for (const el of form.querySelectorAll('input[data-kind]')) {
    state[el.name] = el.dataset.kind === 'pct' ? parsePct(el.value) : parseVnd(el.value);
  }
  state.includeTax = form.elements.includeTax.checked;
  state.category = form.elements.category.value;
  return state;
}

function writeField(el, n) {
  if (el.dataset.kind === 'pct') el.value = n ? String(n).replace('.', ',') : '';
  else el.value = n ? Number(n).toLocaleString('vi-VN') : '';
}

export function bindCostForm(form, onChange) {
  const p = new URLSearchParams(location.search);
  if ([...p.keys()].length) {
    // Ô tiền, phí: đường dẫn quyết định (vắng mặt = 0). Ô lãi mong muốn giữ giá trị mặc định nếu đường dẫn không có.
    for (const el of form.querySelectorAll('input[data-kind]')) {
      const v = p.get(el.name);
      if (v === null && el.name.startsWith('target')) continue;
      writeField(el, v ? Number(v) : 0);
    }
    if (p.has('thue')) form.elements.includeTax.checked = p.get('thue') !== '0';
    if (p.has('nganh')) form.elements.category.value = p.get('nganh');
  }

  for (const el of form.querySelectorAll('input[data-kind="money"]')) {
    el.addEventListener('input', () => writeField(el, parseVnd(el.value)));
  }
  for (const btn of form.querySelectorAll('[data-hint-field]')) {
    btn.addEventListener('click', () => {
      const el = form.elements[btn.dataset.hintField];
      writeField(el, Number(btn.dataset.hintValue));
      run();
    });
  }
  form.addEventListener('submit', (e) => e.preventDefault());

  function run() {
    const s = readCostForm(form);
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(s)) {
      if (k === 'includeTax') { if (!v) q.set('thue', '0'); }
      else if (k === 'category') { if (v !== 'hang_hoa') q.set('nganh', v); }
      else if (v) q.set(k, String(v));
    }
    const qs = q.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    onChange(s);
  }
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
}
