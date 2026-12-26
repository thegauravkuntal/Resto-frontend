// Self-contained in-memory demo adapter for the live Vercel demo.
// Activated automatically when VITE_API_URL is not set on a deployed host.
// Set VITE_API_URL to your real backend origin to switch back to the live API.

const uid = (() => { let n = 1000; return () => 'd' + (++n).toString(36) + Date.now().toString(36).slice(-4); })();
const now = () => new Date().toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();
const ymd = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
const clone = (x) => JSON.parse(JSON.stringify(x));

const settings = {
  _id: uid(), outletName: 'Restrosoft Demo Restaurant', address: 'Main Street, City',
  phone: '9876543210', email: 'hello@restrosoft.com', gstin: '22AAAAA0000A1Z5',
  upiId: 'demo@upi', taxPercent: 5, serviceChargePercent: 0,
  receiptFooter: 'Thank you! Visit again.',
};

const users = [
  { _id: uid(), name: 'Admin', email: 'admin@restrosoft.com', password: 'admin123', role: 'owner', phone: '9999999999' },
  { _id: uid(), name: 'Waiter', email: 'waiter@restrosoft.com', password: 'waiter123', role: 'waiter', phone: '9999999998' },
];

const categories = ['Starters', 'Main Course', 'Breads', 'Rice & Biryani', 'Beverages', 'Desserts']
  .map((name, i) => ({ _id: 'cat' + (i + 1), name, sortOrder: i + 1 }));
const catId = (name) => categories.find(c => c.name === name)?._id;

const menuRaw = [
  ['Paneer Tikka', 'Starters', 220, 'veg', 'Tandoor', 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&h=400&fit=crop'],
  ['Veg Manchurian', 'Starters', 180, 'veg', 'Chinese', 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=500&h=400&fit=crop'],
  ['Chicken Wings', 'Starters', 260, 'non-veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1608039755401-742074f0548d?w=500&h=400&fit=crop'],
  ['Butter Chicken', 'Main Course', 320, 'non-veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&h=400&fit=crop'],
  ['Paneer Butter Masala', 'Main Course', 260, 'veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&h=400&fit=crop'],
  ['Dal Tadka', 'Main Course', 160, 'veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&h=400&fit=crop'],
  ['Butter Naan', 'Breads', 45, 'veg', 'Tandoor', 'https://images.unsplash.com/photo-1600628421055-4d30de868b8f?w=500&h=400&fit=crop'],
  ['Garlic Naan', 'Breads', 60, 'veg', 'Tandoor', 'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?w=500&h=400&fit=crop'],
  ['Veg Biryani', 'Rice & Biryani', 220, 'veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&h=400&fit=crop'],
  ['Chicken Biryani', 'Rice & Biryani', 280, 'non-veg', 'Main Kitchen', 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=500&h=400&fit=crop'],
  ['Masala Chai', 'Beverages', 40, 'veg', 'Beverage', 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=500&h=400&fit=crop'],
  ['Cold Coffee', 'Beverages', 120, 'veg', 'Beverage', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&h=400&fit=crop'],
  ['Gulab Jamun', 'Desserts', 90, 'veg', 'Dessert', 'https://images.unsplash.com/photo-1666190050431-7778f09f1ae3?w=500&h=400&fit=crop'],
];
const menu = menuRaw.map(([name, category, price, type, station, image], i) => ({
  _id: 'men' + (i + 1), name, category: catId(category), price, type, station, image, taxPercent: 5, isAvailable: true,
}));

const tables = [
  ['T1', 'Ground Floor', 2], ['T2', 'Ground Floor', 4], ['T3', 'Ground Floor', 4], ['T4', 'Ground Floor', 6],
  ['T5', 'First Floor', 2], ['T6', 'First Floor', 4], ['T7', 'First Floor', 4], ['T8', 'Outdoor', 6],
].map(([name, floor, seats], i) => ({ _id: 'tbl' + (i + 1), name, floor, seats, status: 'available', currentOrder: null }));

const customers = [
  { _id: 'cus1', name: 'Walk-in Customer', phone: '', email: '', visits: 1, totalSpent: 420, loyaltyPoints: 4 },
  { _id: 'cus2', name: 'Rahul Sharma', phone: '9876500001', email: 'rahul@example.com', visits: 3, totalSpent: 2400, loyaltyPoints: 24 },
  { _id: 'cus3', name: 'Priya Singh', phone: '9876500002', email: 'priya@example.com', visits: 1, totalSpent: 850, loyaltyPoints: 8 },
];

const suppliers = [{ _id: 'sup1', name: 'Fresh Farms', phone: '9000000001', address: 'Market Road' }];
const inventory = [
  ['Paneer', 'kg', 10, 3, 320], ['Chicken', 'kg', 15, 5, 220], ['Tomato', 'kg', 4, 5, 40],
  ['Cooking Oil', 'ltr', 20, 5, 140], ['Basmati Rice', 'kg', 25, 10, 90],
].map(([name, unit, stock, minStock, costPrice], i) => ({
  _id: 'inv' + (i + 1), name, unit, stock, minStock, costPrice, supplier: suppliers[0]._id,
}));
const purchases = [];
const reservations = [];

const staff = [
  { _id: 'stf1', name: 'Ramesh Kumar', role: 'manager', phone: '9876500101', shift: 'Full Day', salary: 22000, status: 'active', joinedAt: daysAgo(120) },
  { _id: 'stf2', name: 'Suresh Patel', role: 'cashier', phone: '9876500102', shift: 'Morning', salary: 15000, status: 'active', joinedAt: daysAgo(90) },
  { _id: 'stf3', name: 'Amit Singh', role: 'waiter', phone: '9876500103', shift: 'Evening', salary: 12000, status: 'active', joinedAt: daysAgo(60) },
  { _id: 'stf4', name: 'Vikram Rao', role: 'kitchen', phone: '9876500104', shift: 'Full Day', salary: 18000, status: 'active', joinedAt: daysAgo(45) },
  { _id: 'stf5', name: 'Neha Sharma', role: 'captain', phone: '9876500105', shift: 'Morning', salary: 16000, status: 'active', joinedAt: daysAgo(30) },
];

const attendance = [
  { _id: uid(), staff: 'stf1', date: new Date().toISOString().slice(0, 10), status: 'Present', checkIn: '09:05 AM' },
  { _id: uid(), staff: 'stf2', date: new Date().toISOString().slice(0, 10), status: 'Present', checkIn: '09:15 AM' },
  { _id: uid(), staff: 'stf3', date: new Date().toISOString().slice(0, 10), status: 'Half Day', checkIn: '01:10 PM' },
  { _id: uid(), staff: 'stf4', date: new Date().toISOString().slice(0, 10), status: 'Present', checkIn: '08:55 AM' },
];

const onlineOrders = [
  { _id: uid(), orderNo: 'ONL-1001', source: 'Zomato', customerName: 'Ankit Verma', phone: '9876511111', items: [{ name: 'Paneer Butter Masala', qty: 1 }, { name: 'Butter Naan', qty: 2 }], total: 368, paymentMethod: 'Online', status: 'new', createdAt: now() },
  { _id: uid(), orderNo: 'ONL-1002', source: 'Swiggy', customerName: 'Pooja Mehta', phone: '9876522222', items: [{ name: 'Chicken Biryani', qty: 1 }, { name: 'Cold Coffee', qty: 1 }], total: 420, paymentMethod: 'Online', status: 'preparing', createdAt: daysAgo(0) },
  { _id: uid(), orderNo: 'ONL-1003', source: 'Website', customerName: 'Rahul Jain', phone: '9876533333', items: [{ name: 'Veg Biryani', qty: 2 }, { name: 'Gulab Jamun', qty: 2 }], total: 640, paymentMethod: 'UPI', status: 'ready', createdAt: daysAgo(0) },
  { _id: uid(), orderNo: 'ONL-1004', source: 'Zomato', customerName: 'Sneha Kapoor', phone: '9876544444', items: [{ name: 'Masala Chai', qty: 2 }, { name: 'Paneer Tikka', qty: 1 }], total: 315, paymentMethod: 'Online', status: 'completed', createdAt: daysAgo(1) },
];

const calc = (items, discount = 0, serviceChargePercent = 0) => {
  const subtotal = items.reduce((s, it) => s + Number(it.price) * Number(it.qty || 1), 0);
  const tax = items.reduce((s, it) => s + Number(it.price) * Number(it.qty || 1) * (Number(it.taxPercent || 5) / 100), 0);
  const serviceCharge = subtotal * (Number(serviceChargePercent) / 100);
  return { subtotal, tax, serviceCharge, total: Math.max(0, subtotal + tax + serviceCharge - Number(discount || 0)) };
};

const makeBill = (o) => ({
  billNo: o.billNo, orderNo: o.orderNo, date: o.billGeneratedAt || o.createdAt,
  outlet: { name: settings.outletName, address: settings.address, phone: settings.phone, email: settings.email, gstin: settings.gstin, upiId: settings.upiId, footer: settings.receiptFooter },
  type: o.type, table: o.tableName, tableName: o.tableName, customerName: o.customerName,
  items: (o.items || []).filter(i => i.status !== 'cancelled').map(i => ({ name: i.name, qty: i.qty, price: i.price, notes: i.notes, amount: i.price * i.qty })),
  subtotal: o.subtotal, tax: o.tax, serviceCharge: o.serviceCharge || 0, discount: o.discount,
  total: o.total, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus,
});

const mkOrder = (orderNo, date, table, type, itemSpecs, status, paymentMethod = 'cash') => {
  const items = itemSpecs.map(([name, price, qty, station, st], i) => ({
    _id: uid(), name, price, qty, taxPercent: 5, station, status: st || 'ready', notes: '', _order: orderNo, idx: i,
  }));
  const t = calc(items, 0, 0);
  const o = {
    _id: uid(), orderNo, createdAt: date, type,
    table: table?._id || null, tableObj: table ? { _id: table._id, name: table.name, floor: table.floor, seats: table.seats } : null,
    tableName: table?.name || '', customer: null, customerName: '',
    items, ...t, discount: 0, status, paymentStatus: status === 'completed' ? 'paid' : 'unpaid',
    paymentMethod: status === 'completed' ? paymentMethod : 'due', notes: '',
    billNo: null, billGeneratedAt: null,
  };
  if (status === 'completed') { o.billNo = 'BILL-' + orderNo.split('-').slice(1).join('-'); o.billGeneratedAt = date; }
  return o;
};

const today = new Date(); today.setHours(12, 0, 0, 0);
const y = ymd();
const weekSales = [3200, 4500, 2800, 5600, 4100, 6300, 0];
const orders = [];
let billSeq = 1;
for (let d = 6; d >= 0; d--) {
  const dt = new Date(Date.now() - d * 86400000); dt.setHours(13, 15, 0, 0);
  const count = d === 0 ? 3 : 2;
  for (let j = 0; j < count; j++) {
    const table = tables[(d + j * 2) % tables.length];
    const specs = j === 0
      ? [['Butter Chicken', 320, 2, 'Main Kitchen'], ['Butter Naan', 45, 2, 'Tandoor'], ['Cold Coffee', 120, 1, 'Beverage']]
      : [['Paneer Tikka', 220, 1, 'Tandoor'], ['Veg Biryani', 220, 2, 'Main Kitchen']];
    const isRunning = d === 0 && j === 2;
    const o = mkOrder(`ORD-${y}-${String(orders.length + 1).padStart(4, '0')}`, dt.toISOString(), table, 'dine-in', specs, isRunning ? 'running' : 'completed', j % 2 ? 'upi' : 'cash');
    if (!isRunning) { o.billNo = `BILL-${y}-${String(billSeq++).padStart(4, '0')}`; o.billGeneratedAt = dt.toISOString(); }
    else { table.status = 'occupied'; table.currentOrder = o._id; o.items.forEach(it => { it.status = 'pending'; }); }
    orders.push(o);
  }
}

const summary = () => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter(o => new Date(o.createdAt) >= start);
  const todaySales = todayOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
  const totalRevenue = orders.filter(o => o.status === 'completed').reduce((s, o) => s + o.total, 0);
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(start); d.setDate(start.getDate() - i);
    const end = new Date(d); end.setDate(d.getDate() + 1);
    const dayOrders = orders.filter(o => new Date(o.createdAt) >= d && new Date(o.createdAt) < end && o.status !== 'cancelled');
    week.push({ date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), sales: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length });
  }
  const itemMap = {};
  todayOrders.forEach(o => (o.items || []).forEach(it => { itemMap[it.name] = (itemMap[it.name] || 0) + it.qty; }));
  const topItems = Object.entries(itemMap).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5);
  const paymentBreakdown = {};
  todayOrders.filter(o => o.status !== 'cancelled').forEach(o => { paymentBreakdown[o.paymentMethod] = (paymentBreakdown[o.paymentMethod] || 0) + o.total; });
  return {
    todaySales, todayCount: todayOrders.length, runningOrders: orders.filter(o => o.status === 'running').length,
    totalRevenue, customers: customers.length, menuItems: menu.length,
    tables: {
      total: tables.length, available: tables.filter(t => t.status === 'available').length,
      occupied: tables.filter(t => t.status === 'occupied').length, reserved: tables.filter(t => t.status === 'reserved').length,
    },
    lowStock: inventory.filter(i => i.stock <= i.minStock), week, topItems, paymentBreakdown,
  };
};

const reports = (query = '') => {
  const q = new URLSearchParams(query.replace(/^\?/, ''));
  const from = q.get('from'), to = q.get('to');
  const list = orders.filter(o => {
    if (o.status === 'cancelled') return false;
    const t = new Date(o.createdAt);
    if (from && t < new Date(from)) return false;
    if (to && t > new Date(new Date(to).setHours(23, 59, 59, 999))) return false;
    return true;
  });
  const totalSales = list.reduce((s, o) => s + o.total, 0);
  const byType = {}, byPayment = {}, byCategory = {};
  list.forEach(o => {
    byType[o.type] = (byType[o.type] || 0) + o.total;
    byPayment[o.paymentMethod] = (byPayment[o.paymentMethod] || 0) + o.total;
    (o.items || []).forEach(it => { byCategory[it.name] = (byCategory[it.name] || 0) + it.qty * it.price; });
  });
  return {
    totalSales, totalTax: list.reduce((s, o) => s + o.tax, 0), totalDiscount: list.reduce((s, o) => s + o.discount, 0),
    avgBill: list.length ? totalSales / list.length : 0, orderCount: list.length,
    byType, byPayment,
    topItems: Object.entries(byCategory).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 10),
  };
};

const ok = (config, data) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
const fail = (config, status, message) => {
  const err = new Error(message);
  err.config = config;
  err.response = { data: { message }, status, statusText: 'Error', headers: {}, config };
  return Promise.reject(err);
};
const body = (config) => {
  try {
    const parsed = typeof config.data === 'string' ? JSON.parse(config.data) : (config.data || {});
    return parsed && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
};
const arr = (config) => Array.isArray(config.data) ? config.data : [];

export function demoAdapter(config) {
  const url = (config.url || '').split('?')[0];
  const query = (config.url || '').includes('?') ? '?' + config.url.split('?')[1] : '';
  const method = (config.method || 'get').toLowerCase();
  const parts = url.split('/').filter(Boolean); // e.g. ['orders', '123', 'status']
  const h = config.headers || {};
  const token = (typeof h.get === 'function' ? h.get('Authorization') : (h.Authorization || h.authorization)) || '';

  // Login
  if (parts[0] === 'auth' && parts[1] === 'login' && method === 'post') {
    const { email, password } = body(config);
    const user = users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase() && u.password === password);
    if (!user) return fail(config, 401, 'Invalid email or password');
    const { password: _p, ...safe } = user;
    return Promise.resolve(ok(config, { token: 'demo-' + user._id, user: safe }));
  }

  if (!token) return fail(config, 401, 'Unauthorized');

  const [res, id, action] = parts;

  switch (res) {
    case 'settings':
      if (method === 'put') Object.assign(settings, body(config));
      return Promise.resolve(ok(config, clone(settings)));

    case 'users':
      if (method === 'get') return Promise.resolve(ok(config, users.map(({ password: _p, ...u }) => u)));
      if (method === 'post') { const u = { _id: uid(), ...body(config), role: body(config).role || 'waiter' }; users.push(u); const { password: _p, ...safe } = u; return Promise.resolve(ok(config, safe)); }
      if (method === 'delete') { const i = users.findIndex(u => u._id === id); if (i >= 0) users.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'categories':
      if (method === 'get') return Promise.resolve(ok(config, clone(categories)));
      if (method === 'post') { const c = { _id: uid(), ...body(config) }; categories.push(c); return Promise.resolve(ok(config, c)); }
      break;

    case 'menu':
      if (method === 'get') {
        let list = menu.map(m => ({ ...m, category: categories.find(c => c._id === m.category) || null }));
        if (query.includes('available=true')) list = list.filter(m => m.isAvailable);
        return Promise.resolve(ok(config, clone(list)));
      }
      if (method === 'post') { const m = { _id: uid(), isAvailable: true, taxPercent: 5, ...body(config) }; menu.push(m); return Promise.resolve(ok(config, m)); }
      if (method === 'put' || method === 'patch') { const m = menu.find(x => x._id === id); if (m) Object.assign(m, body(config)); return Promise.resolve(ok(config, m)); }
      if (method === 'delete') { const i = menu.findIndex(x => x._id === id); if (i >= 0) menu.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'tables':
      if (method === 'get') return Promise.resolve(ok(config, clone(tables)));
      if (method === 'put') { const t = tables.find(x => x._id === id); if (t) Object.assign(t, body(config)); return Promise.resolve(ok(config, t)); }
      break;

    case 'customers':
      if (method === 'get') return Promise.resolve(ok(config, clone(customers)));
      if (method === 'post') { const c = { _id: uid(), visits: 0, totalSpent: 0, loyaltyPoints: 0, ...body(config) }; customers.push(c); return Promise.resolve(ok(config, c)); }
      if (method === 'put') { const c = customers.find(x => x._id === id); if (c) Object.assign(c, body(config)); return Promise.resolve(ok(config, c)); }
      if (method === 'delete') { const i = customers.findIndex(x => x._id === id); if (i >= 0) customers.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'inventory':
      if (method === 'get') return Promise.resolve(ok(config, clone(inventory)));
      if (method === 'post') { const it = { _id: uid(), ...body(config) }; inventory.push(it); return Promise.resolve(ok(config, it)); }
      if (method === 'patch' && action === 'adjust') { const it = inventory.find(x => x._id === id); if (it) it.stock = Math.max(0, it.stock + Number(body(config).delta || 0)); return Promise.resolve(ok(config, it)); }
      if (method === 'delete') { const i = inventory.findIndex(x => x._id === id); if (i >= 0) inventory.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'suppliers':
      if (method === 'get') return Promise.resolve(ok(config, clone(suppliers)));
      if (method === 'post') { const s = { _id: uid(), ...body(config) }; suppliers.push(s); return Promise.resolve(ok(config, s)); }
      if (method === 'delete') { const i = suppliers.findIndex(x => x._id === id); if (i >= 0) suppliers.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'purchases':
      if (method === 'get') return Promise.resolve(ok(config, clone(purchases)));
      if (method === 'post') { const p = { _id: uid(), createdAt: now(), ...body(config) }; purchases.unshift(p); return Promise.resolve(ok(config, p)); }
      break;

    case 'reservations':
      if (method === 'get') return Promise.resolve(ok(config, clone(reservations)));
      if (method === 'post') { const r = { _id: uid(), status: 'booked', createdAt: now(), ...body(config) }; reservations.unshift(r); return Promise.resolve(ok(config, r)); }
      if (method === 'put') { const r = reservations.find(x => x._id === id); if (r) Object.assign(r, body(config)); return Promise.resolve(ok(config, r)); }
      if (method === 'delete') { const i = reservations.findIndex(x => x._id === id); if (i >= 0) reservations.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'staff':
      if (method === 'get') return Promise.resolve(ok(config, clone(staff)));
      if (method === 'post') { const s = { _id: uid(), status: 'active', joinedAt: now(), ...body(config) }; staff.unshift(s); return Promise.resolve(ok(config, s)); }
      if (method === 'put' || method === 'patch') { const s = staff.find(x => x._id === id); if (s) Object.assign(s, body(config)); return Promise.resolve(ok(config, s)); }
      if (method === 'delete') { const i = staff.findIndex(x => x._id === id); if (i >= 0) staff.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;

    case 'attendance': {
      if (method === 'get') {
        const q = new URLSearchParams(query.replace(/^\?/, ''));
        const date = q.get('date');
        const list = attendance.filter(a => !date || a.date === date).map(a => ({ ...a, staff: staff.find(s => s._id === (a.staff?._id || a.staff)) || a.staff }));
        return Promise.resolve(ok(config, clone(list)));
      }
      if (method === 'post') {
        const b = body(config);
        const idx = attendance.findIndex(a => (a.staff?._id || a.staff) === b.staffId && a.date === b.date);
        const rec = { _id: idx >= 0 ? attendance[idx]._id : uid(), staff: b.staffId, date: b.date, status: b.status, checkIn: b.checkIn || '' };
        if (idx >= 0) attendance[idx] = rec; else attendance.unshift(rec);
        return Promise.resolve(ok(config, { ...rec, staff: staff.find(s => s._id === b.staffId) || b.staffId }));
      }
      break;
    }

    case 'online-orders':
      if (method === 'get') return Promise.resolve(ok(config, clone(onlineOrders)));
      if (method === 'patch' && action === 'status') {
        const o = onlineOrders.find(x => x._id === id);
        if (o) o.status = body(config).status || o.status;
        return Promise.resolve(ok(config, clone(o)));
      }
      break;

    case 'dashboard':
      if (parts[1] === 'summary') return Promise.resolve(ok(config, summary()));
      if (parts[1] === 'reports') return Promise.resolve(ok(config, reports(query)));
      break;

    case 'orders': {
      if (method === 'get' && parts[1] === 'waiter-view') {
        return Promise.resolve(ok(config, {
          orders: clone(orders), tables: clone(tables),
          stats: {
            totalOrders: orders.length, running: orders.filter(o => o.status === 'running').length,
            completed: orders.filter(o => o.status === 'completed').length,
            cancelled: orders.filter(o => o.status === 'cancelled').length,
            tableOrders: orders.filter(o => o.type === 'dine-in').length,
          },
        }));
      }
      if (method === 'get' && parts[1] && parts[2] === 'bill') {
        const o = orders.find(x => x._id === parts[1]);
        return o ? Promise.resolve(ok(config, makeBill(o))) : fail(config, 404, 'Order not found');
      }
      if (method === 'get' && id) {
        const o = orders.find(x => x._id === id);
        return o ? Promise.resolve(ok(config, clone(o))) : fail(config, 404, 'Order not found');
      }
      if (method === 'get') {
        const st = new URLSearchParams(query.replace(/^\?/, '')).get('status');
        return Promise.resolve(ok(config, clone(st ? orders.filter(o => o.status === st) : orders)));
      }
      if (method === 'post') {
        const b = body(config);
        const t = tables.find(x => x._id === b.table) || tables.find(x => x.name === b.tableName);
        const orderNo = `ORD-${ymd()}-${String(orders.length + 1).padStart(4, '0')}`;
        const items = arr(config).length ? arr(config) : (b.items || []).map((it, i) => ({ ...it, _id: uid(), status: it.status || 'pending' }));
        const t2 = calc(items, b.discount || 0, b.serviceChargePercent || 0);
        const o = {
          _id: uid(), orderNo, createdAt: now(), type: b.type || 'dine-in',
          table: t?._id || null, tableObj: t ? { _id: t._id, name: t.name, floor: t.floor, seats: t.seats } : null,
          tableName: b.tableName || t?.name || '', customer: b.customer || null, customerName: b.customerName || '',
          items, ...t2, discount: Number(b.discount || 0), status: b.status || 'running',
          paymentStatus: b.paymentStatus || 'unpaid', paymentMethod: b.paymentMethod || 'due', notes: b.notes || '',
          billNo: null, billGeneratedAt: null,
        };
        if (o.status === 'completed') { o.billNo = `BILL-${ymd()}-${String(billSeq++).padStart(4, '0')}`; o.billGeneratedAt = o.createdAt; o.paymentStatus = 'paid'; }
        if (t && o.status === 'running') { t.status = 'occupied'; t.currentOrder = o._id; }
        orders.unshift(o);
        return Promise.resolve(ok(config, { ...clone(o), bill: o.billNo ? makeBill(o) : null }));
      }
      if (method === 'patch' && action === 'status') {
        const o = orders.find(x => x._id === id);
        if (!o) return fail(config, 404, 'Order not found');
        const b = body(config);
        Object.assign(o, b);
        if (o.status === 'completed' && !o.billNo) { o.billNo = `BILL-${ymd()}-${String(billSeq++).padStart(4, '0')}`; o.billGeneratedAt = now(); o.paymentStatus = 'paid'; }
        if (o.status === 'completed' || o.status === 'cancelled') {
          const t = tables.find(x => x._id === o.table);
          if (t && t.currentOrder === o._id) { t.status = 'available'; t.currentOrder = null; }
        }
        return Promise.resolve(ok(config, { ...clone(o), bill: o.billNo ? makeBill(o) : null }));
      }
      if (method === 'patch' && action === 'kot-item') {
        const o = orders.find(x => x._id === id);
        const it = o?.items.find(x => x._id === body(config).itemId);
        if (it) it.status = body(config).status;
        return Promise.resolve(ok(config, clone(o)));
      }
      if (method === 'patch' && action === 'table') {
        const o = orders.find(x => x._id === id);
        const t = tables.find(x => x._id === body(config).table);
        if (o && t) { o.table = t._id; o.tableName = t.name; o.tableObj = { _id: t._id, name: t.name, floor: t.floor, seats: t.seats }; }
        return Promise.resolve(ok(config, clone(o)));
      }
      if (method === 'delete') { const i = orders.findIndex(x => x._id === id); if (i >= 0) orders.splice(i, 1); return Promise.resolve(ok(config, { deleted: true })); }
      break;
    }
  }
  return fail(config, 404, `Demo endpoint not found: ${method.toUpperCase()} ${url}`);
}

