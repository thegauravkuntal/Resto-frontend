export const inr = (n, decimals = 0) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });

export const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

export const dateStr = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export const timeStr = (d = new Date()) =>
  new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

export const dateTimeStr = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';

export const minutesAgo = (d) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 60000));

export const foodIcon = (it) => {
  if (it?.icon) return it.icon;
  const n = (it?.name || '').toLowerCase();
  if (n.includes('paneer tikka')) return '🍢';
  if (n.includes('manchur') || n.includes('momo') || n.includes('spring roll')) return '🥟';
  if (n.includes('wing') || n.includes('chicken') || n.includes('mutton')) return '🍗';
  if (n.includes('butter chicken') || n.includes('curry')) return '🍛';
  if (n.includes('paneer')) return '🧀';
  if (n.includes('dal') || n.includes('soup')) return '🥘';
  if (n.includes('garlic bread') || n.includes('garlic naan')) return '🥖';
  if (n.includes('naan') || n.includes('roti') || n.includes('bread')) return '🫓';
  if (n.includes('biryani') || n.includes('rice') || n.includes('fries')) return '🍚';
  if (n.includes('chai') || n.includes('tea')) return '☕';
  if (n.includes('coffee') || n.includes('juice') || n.includes('shake') || n.includes('cold') || n.includes('drink')) return '🥤';
  if (n.includes('gulab') || n.includes('jamun') || n.includes('dessert') || n.includes('sweet')) return '🍮';
  if (n.includes('cake') || n.includes('pastry')) return '🍰';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('burger')) return '🍔';
  if (n.includes('noodle') || n.includes('chow')) return '🍜';
  if (n.includes('sandwich')) return '🥪';
  if (n.includes('salad')) return '🥗';
  if (n.includes('fish')) return '🐟';
  if (n.includes('egg')) return '🥚';
  return it?.type === 'non-veg' ? '🍗' : '🍽️';
};

export const statusBadge = (s) => {
  const v = String(s || '').toLowerCase();
  if (['completed', 'paid', 'available', 'active', 'present', 'ready', 'served', 'approved', 'confirmed', 'booked', 'settled'].includes(v)) return 'badge-green';
  if (['cancelled', 'rejected', 'absent', 'low', 'overdue', 'unpaid', 'off'].includes(v)) return 'badge-red';
  if (['running', 'preparing', 'occupied', 'billing', 'half day', 'pending', 'new', 'hold', 'parked'].includes(v)) return 'badge-yellow';
  return 'badge-blue';
};

export const csvDownload = (filename, rows) => {
  if (!rows.length) return;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [rows[0].map(esc).join(','), ...rows.slice(1).map(r => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
