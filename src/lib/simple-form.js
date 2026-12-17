// Biểu mẫu đơn giản dùng chung: định dạng ô tiền khi gõ, đồng bộ mọi ô có `name` với đường dẫn để chia sẻ được kết quả.
// Ô tiền: input[data-kind="money"]; ô số: input[data-kind="num"] (cho phép dấu phẩy thập phân); select; checkbox; radio.
import { parseVnd } from './tax-rules.js';

export const parseNum = (s) => {
  const n = Number(String(s ?? '').replace(/[^\d,.-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export function readSimpleForm(form) {
  const v = {};
  for (const el of form.querySelectorAll('[name]')) {
    if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; continue; }
    if (el.type === 'checkbox') { v[el.name] = el.checked; continue; }
    if (el.dataset.kind === 'money') v[el.name] = parseVnd(el.value);
    else if (el.dataset.kind === 'num') v[el.name] = parseNum(el.value);
    else v[el.name] = el.value;
  }
  return v;
}

export function bindSimpleForm(form, onChange) {
  const p = new URLSearchParams(location.search);
  const fromUrl = [...p.keys()].length > 0;
  for (const el of form.querySelectorAll('[name]')) {
    if (!fromUrl || !p.has(el.name)) {
      if (fromUrl && el.type === 'checkbox') el.checked = false;
      continue;
    }
    const val = p.get(el.name);
    if (el.type === 'radio') el.checked = el.value === val;
    else if (el.type === 'checkbox') el.checked = val === '1';
    else if (el.dataset.kind === 'money') el.value = parseVnd(val) ? parseVnd(val).toLocaleString('vi-VN') : '';
    else el.value = val;
  }
  for (const el of form.querySelectorAll('input[data-kind="money"]')) {
    el.addEventListener('input', () => {
      const n = parseVnd(el.value);
      el.value = n ? n.toLocaleString('vi-VN') : '';
    });
  }
  form.addEventListener('submit', (e) => e.preventDefault());
  const run = () => {
    const v = readSimpleForm(form);
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(v)) {
      if (val === true) q.set(k, '1');
      else if (val === false || val === '' || val === 0) continue;
      else q.set(k, String(val));
    }
    history.replaceState(null, '', q.toString() ? `?${q}` : location.pathname);
    onChange(v);
  };
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  run();
}
