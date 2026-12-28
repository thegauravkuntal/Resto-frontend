// Self-contained in-memory (+ localStorage) demo adapter for the live Vercel demo.
// Activated automatically when VITE_DEMO=true or no VITE_API_URL on a deployed host.
// Set VITE_DEMO=false and VITE_API_URL=<backend-url> to switch to the real API.

const STORE_KEY = 'restrosoft_demo_v3';
const uid = (() => { let n = 1000; return () => 'd' + (++n).toString(36) + Date.now().toString(36).slice(-4); })();
const now = () => new Date().toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();
const ymd = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
const ok = (config, data) => Promise.resolve({ data, status: 200, config, headers: {} });
const fail = (config, status, message) => Promise.reject({ response: { status, data: { message } }, config });
const body = (config) => {
  if (!config.data) return {};
  if (typeof config.data === 'string') { try { return JSON.parse(config.data); } catch { return {}; } }
  return config.data;
};
const arr = (config) => Array.isArray(config.data) ? config.data : [];

function seed() {
  const settings = {
    outletName: 'Restrosoft Demo Restaurant', address: 'Main Street, City',
    phone: '9876543210', email: 'hello@restrosoft.com', gstin: '22AAAAA0000A1Z5',
    upiId: 'demo@upi', taxPercent: 5, cgstPercent: 2.5, sgstPercent: 2.5,
    serviceChargePercent: 0, roundOff: true, invoicePrefix: 'INV', billSize: '105mm',
    showGstinOnBill: true, showQrOnBill: true, receiptFooter: 'Thank you! Visit again.',
    openingCash: 2000, currency: 'INR',
    outlets: [{ name: 'Main Outlet', address: 'Main Street, City', active: true }],
    paymentModes: ['cash', 'upi', 'card', 'wallet', 'credit', 'complimentary'],
  };
  const users = [
    { _id: 'usr1', name: 'Admin', email: 'admin@restrosoft.com', password: 'admin123', role: 'owner', phone: '9999999999' },
    { _id: 'usr2', name: 'Manager', email: 'manager@restrosoft.com', password: 'manager123', role: 'manager', phone: '9999999997' },
    { _id: 'usr3', name: 'Cashier', email: 'cashier@restrosoft.com', password: 'cashier123', role: 'cashier', phone: '9999999996' },
    { _id: 'usr4', name: 'Waiter', email: 'waiter@restrosoft.com', password: 'waiter123', role: 'waiter', phone: '9999999998' },
    { _id: 'usr5', name: 'Chef Vikram', email: 'kitchen@restrosoft.com', password: 'kitchen123', role: 'kitchen', phone: '9999999995' },
  ];
  const categories = ['Starters', 'Main Course', 'Breads', 'Rice & Biryani', 'Beverages', 'Desserts']
    .map((name, i) => ({ _id: 'cat' + (i + 1), name, sortOrder: i + 1 }));
  const catId = (name) => categories.find(c => c.name === name)?._id;
  const menuRaw = [
    ['Paneer Tikka', 'Starters', 220, 'veg', 'Tandoor', '🍢'],
    ['Veg Manchurian', 'Starters', 180, 'veg', 'Chinese', '🥟'],
    ['Chicken Wings', 'Starters', 260, 'non-veg', 'Main Kitchen', '🍗'],
    ['Veg Soup', 'Starters', 140, 'veg', 'Main Kitchen', '🍲'],
    ['French Fries', 'Starters', 130, 'veg', 'Chinese', '🍟'],
    ['Butter Chicken', 'Main Course', 320, 'non-veg', 'Main Kitchen', '🍛'],
    ['Paneer Butter Masala', 'Main Course', 260, 'veg', 'Main Kitchen', '🧀'],
    ['Dal Tadka', 'Main Course', 160, 'veg', 'Main Kitchen', '🥘'],
    ['Butter Naan', 'Breads', 45, 'veg', 'Tandoor', '🫓'],
    ['Garlic Naan', 'Breads', 60, 'veg', 'Tandoor', '🥖'],
    ['Veg Biryani', 'Rice & Biryani', 220, 'veg', 'Main Kitchen', '🍚'],
    ['Chicken Biryani', 'Rice & Biryani', 280, 'non-veg', 'Main Kitchen', '🍗'],
    ['Masala Chai', 'Beverages', 40, 'veg', 'Beverage', '☕'],
    ['Cold Coffee', 'Beverages', 120, 'veg', 'Beverage', '🥤'],
    ['Gulab Jamun', 'Desserts', 90, 'veg', 'Dessert', '🍮'],
  ];
  const menu = menuRaw.map(([name, category, price, type, station, icon], i) => ({
    _id: 'men' + (i + 1), name, sku: 'SKU-' + String(i + 1).padStart(3, '0'), category: catId(category),
    price, type, station, icon, image: '', description: '', taxPercent: 5, isAvailable: true, archived: false,
    variants: [{ name: 'Regular', priceDelta: 0 }, { name: 'Large', priceDelta: Math.round(price * 0.35) }],
    addons: ['Extra Cheese ₹40', 'Extra Spicy', 'Takeaway Pack ₹10'].slice(0, i % 3 === 0 ? 3 : 2),
  }));
  const addonGroups = [
    { _id: 'add1', name: 'Extras', items: [{ name: 'Extra Cheese', price: 40 }, { name: 'Extra Paneer', price: 60 }, { name: 'Extra Spicy', price: 0 }, { name: 'Takeaway Pack', price: 10 }] },
    { _id: 'add2', name: 'Beverage Options', items: [{ name: 'Less Sugar', price: 0 }, { name: 'Extra Shot', price: 30 }, { name: 'Ice Cream Top', price: 50 }] },
  ];
  const tables = [
    ['T1', 'Ground Floor', 2], ['T2', 'Ground Floor', 4], ['T3', 'Ground Floor', 4], ['T4', 'Ground Floor', 6],
    ['T5', 'First Floor', 2], ['T6', 'First Floor', 4], ['T7', 'First Floor', 4], ['T8', 'First Floor', 6],
    ['T9', 'Outdoor', 4], ['T10', 'Outdoor', 6], ['T11', 'Ground Floor', 4], ['T12', 'First Floor', 2],
  ].map(([name, floor, seats], i) => ({ _id: 'tbl' + (i + 1), name, floor, seats, status: 'available', guests: 0, occupiedSince: null, currentOrder: null }));
  const customers = [
    { _id: 'cus1', name: 'Walk-in Customer', phone: '', email: '', visits: 1, totalSpent: 420, loyaltyPoints: 4, birthday: '', notes: '' },
    { _id: 'cus2', name: 'Rahul Sharma', phone: '9876500001', email: 'rahul@example.com', visits: 3, totalSpent: 2400, loyaltyPoints: 24, birthday: '1992-05-14', notes: 'Regular guest, prefers window seat' },
    { _id: 'cus3', name: 'Priya Singh', phone: '9876500002', email: 'priya@example.com', visits: 1, totalSpent: 850, loyaltyPoints: 8, birthday: '', notes: '' },
  ];
  const suppliers = [
    { _id: 'sup1', name: 'Fresh Farms', phone: '9000000001', address: 'Market Road' },
    { _id: 'sup2', name: 'Metro Wholesale', phone: '9000000002', address: 'Wholesale Hub' },
  ];
  const inventory = [
    ['Paneer', 'Dairy', 'kg', 10, 3, 320], ['Chicken', 'Meat', 'kg', 15, 5, 220],
    ['Tomato', 'Vegetables', 'kg', 3, 5, 40], ['Onion', 'Vegetables', 'kg', 18, 5, 35],
    ['Cooking Oil', 'Grocery', 'ltr', 20, 5, 140], ['Basmati Rice', 'Grocery', 'kg', 25, 10, 90],
  ].map(([name, category, unit, stock, minStock, costPrice], i) => ({
    _id: 'inv' + (i + 1), name, category, unit, stock, minStock, costPrice,
    supplier: suppliers[0]._id, lastUpdated: now(),
  }));
  const purchases = [];
  const stockLogs = [];
  const reservations = [
    { _id: 'res1', guestName: 'Anjali Mehta', phone: '9876512345', date: ymd(), time: '08:00 PM', guests: 4, table: 'tbl2', tableLabel: 'T2', status: 'booked', notes: 'Birthday dinner', createdAt: now() },
  ];
  const staff = [
    { _id: 'stf1', name: 'Ramesh Kumar', role: 'manager', phone: '9876500101', shift: 'Full Day', salary: 22000, status: 'active', joinedAt: daysAgo(120) },
    { _id: 'stf2', name: 'Suresh Patel', role: 'cashier', phone: '9876500102', shift: 'Morning', salary: 15000, status: 'active', joinedAt: daysAgo(90) },
    { _id: 'stf3', name: 'Amit Singh', role: 'waiter', phone: '9876500103', shift: 'Evening', salary: 12000, status: 'active', joinedAt: daysAgo(60) },
    { _id: 'stf4', name: 'Vikram Rao', role: 'kitchen', phone: '9876500104', shift: 'Full Day', salary: 18000, status: 'active', joinedAt: daysAgo(45) },
    { _id: 'stf5', name: 'Neha Sharma', role: 'captain', phone: '9876500105', shift: 'Morning', salary: 16000, status: 'active', joinedAt: daysAgo(30) },
  ];
  const attendance = [
    { _id: uid(), staff: 'stf1', date: ymd(), status: 'Present', checkIn: '09:05 AM' },
    { _id: uid(), staff: 'stf2', date: ymd(), status: 'Present', checkIn: '09:15 AM' },
    { _id: uid(), staff: 'stf3', date: ymd(), status: 'Half Day', checkIn: '01:10 PM' },
    { _id: uid(), staff: 'stf4', date: ymd(), status: 'Present', checkIn: '08:55 AM' },
  ];
  const onlineOrders = [
    { _id: uid(), orderNo: 'ONL-1001', source: 'Zomato', customerName: 'Ankit Verma', phone: '9876511111', items: [{ name: 'Paneer Butter Masala', qty: 1 }, { name: 'Butter Naan', qty: 2 }], total: 368, commission: 55, paymentMethod: 'Online', status: 'new', createdAt: now() },
    { _id: uid(), orderNo: 'ONL-1002', source: 'Swiggy', customerName: 'Pooja Mehta', phone: '9876522222', items: [{ name: 'Chicken Biryani', qty: 1 }, { name: 'Cold Coffee', qty: 1 }], total: 420, commission: 63, paymentMethod: 'Online', status: 'preparing', createdAt: daysAgo(0) },
    { _id: uid(), orderNo: 'ONL-1003', source: 'Website', customerName: 'Rahul Jain', phone: '9876533333', items: [{ name: 'Veg Biryani', qty: 2 }, { name: 'Gulab Jamun', qty: 2 }], total: 640, commission: 0, paymentMethod: 'UPI', status: 'ready', createdAt: daysAgo(0) },
    { _id: uid(), orderNo: 'ONL-1004', source: 'Zomato', customerName: 'Sneha Kapoor', phone: '9876544444', items: [{ name: 'Masala Chai', qty: 2 }, { name: 'Paneer Tikka', qty: 1 }], total: 315, commission: 47, paymentMethod: 'Online', status: 'completed', createdAt: daysAgo(1) },
  ];
  const offers = [
    { _id: 'off1', code: 'WELCOME10', title: '10% off on orders above ₹300', type: 'percent', value: 10, minOrder: 300, maxDiscount: 150, usageCount: 12, active: true, expiresAt: daysAgo(-30), autoApply: false },
    { _id: 'off2', code: 'FLAT100', title: '₹100 off on orders above ₹800', type: 'flat', value: 100, minOrder: 800, maxDiscount: 100, usageCount: 5, active: true, expiresAt: daysAgo(-30), autoApply: false },
    { _id: 'off3', code: 'STAFF20', title: '20% staff meal discount', type: 'percent', value: 20, minOrder: 0, maxDiscount: 200, usageCount: 3, active: true, expiresAt: daysAgo(-30), autoApply: false },
  ];
  const expenses = [
    { _id: uid(), date: ymd(), category: 'Utilities', description: 'Electricity bill', amount: 850, paymentMethod: 'cash', createdAt: now() },
  ];
  const dayClosures = [];
  const heldOrders = [];

  const seedTotals = (items) => {
    const subtotal = round2(items.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0));
    const tax = round2(subtotal * (Number(settings.taxPercent || 0) / 100));
    const cgst = round2(tax / 2), sgst = round2(tax - cgst);
    const raw = Math.max(0, subtotal + tax);
    const rounded = settings.roundOff ? Math.round(raw) : raw;
    return { subtotal, tax, cgst, sgst, serviceCharge: 0, discount: 0, tip: 0, roundOff: round2(rounded - raw), total: round2(rounded), paid: 0, balance: 0 };
  };

  let billSeq = 1;
  const mkOrder = (orderNo, date, table, type, itemSpecs, status, paymentMethod = 'cash') => {
    const items = itemSpecs.map(([name, price, qty, station, st], i) => ({
      _id: uid(), name, price, qty, taxPercent: 5, station,
      status: st || 'ready', notes: '', addons: [], variant: 'Regular', itemDiscount: 0, idx: i,
    }));
    const t = seedTotals(items);
    const payments = status === 'completed' ? [{ method: paymentMethod, amount: t.total, at: date, ref: '' }] : [];
    const o = {
      _id: uid(), orderNo, kotNo: 'KOT-' + orderNo.split('-').slice(-1)[0], createdAt: date, type,
      table: table?._id || null, tableName: table?.name || '', floor: table?.floor || '',
      guests: table?.seats || 2, waiter: 'Amit Singh',
      customer: null, customerName: '', customerPhone: '',
      items, ...t, discount: 0, discountType: 'flat', discountReason: '', coupon: '',
      status, paymentStatus: status === 'completed' ? 'paid' : 'unpaid',
      paymentMethod: status === 'completed' ? paymentMethod : 'due', payments, change: 0,
      notes: '', billNo: null, billGeneratedAt: null, cancelledReason: '',
    };
    if (status === 'completed') { o.billNo = `INV-${ymd()}-${String(billSeq++).padStart(4, '0')}`; o.billGeneratedAt = date; }
    return o;
  };

  const orders = [];
  for (let d = 6; d >= 0; d--) {
    const dt = new Date(Date.now() - d * 86400000); dt.setHours(13, 15, 0, 0);
    const count = d === 0 ? 3 : 2;
    for (let j = 0; j < count; j++) {
      const table = tables[(d + j * 2) % tables.length];
      const specs = j === 0
        ? [['Butter Chicken', 320, 2, 'Main Kitchen'], ['Butter Naan', 45, 2, 'Tandoor'], ['Cold Coffee', 120, 1, 'Beverage']]
        : [['Paneer Tikka', 220, 1, 'Tandoor'], ['Veg Biryani', 220, 2, 'Main Kitchen']];
      const isRunning = d === 0 && j === 2;
      const o = mkOrder(`ORD-${ymd()}-${String(orders.length + 1).padStart(4, '0')}`, dt.toISOString(), table, 'dine-in', specs, isRunning ? 'running' : 'completed', j % 2 ? 'upi' : 'cash');
      if (isRunning) { table.status = 'occupied'; table.guests = 4; table.occupiedSince = dt.toISOString(); table.currentOrder = o._id; o.items.forEach(it => { it.status = 'pending'; }); }
      orders.push(o);
    }
  }

  const recipes = {
    'Paneer Tikka': [['Paneer', 0.2]], 'Paneer Butter Masala': [['Paneer', 0.25], ['Tomato', 0.2]],
    'Butter Chicken': [['Chicken', 0.3], ['Tomato', 0.2]], 'Chicken Wings': [['Chicken', 0.25]],
    'Chicken Biryani': [['Chicken', 0.25], ['Basmati Rice', 0.2]], 'Veg Biryani': [['Basmati Rice', 0.2], ['Onion', 0.1]],
    'Dal Tadka': [['Onion', 0.1], ['Tomato', 0.1]], 'Veg Manchurian': [['Onion', 0.1]],
  };
  return {
    version: 3, billSeq, recipes, settings, users, categories, menu, addonGroups, tables, customers, suppliers,
    inventory, purchases, stockLogs, reservations, staff, attendance, onlineOrders,
    offers, expenses, dayClosures, heldOrders, orders,
  };
}

let state;
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  state = saved && saved.version === 3 ? saved : seed();
} catch { state = seed(); }
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {} };
if (typeof state.billSeq !== 'number') state.billSeq = 1;
if (!state.recipes) state.recipes = {
  'Paneer Tikka': [['Paneer', 0.2]], 'Paneer Butter Masala': [['Paneer', 0.25], ['Tomato', 0.2]],
  'Butter Chicken': [['Chicken', 0.3], ['Tomato', 0.2]], 'Chicken Wings': [['Chicken', 0.25]],
  'Chicken Biryani': [['Chicken', 0.25], ['Basmati Rice', 0.2]], 'Veg Biryani': [['Basmati Rice', 0.2], ['Onion', 0.1]],
  'Dal Tadka': [['Onion', 0.1], ['Tomato', 0.1]], 'Veg Manchurian': [['Onion', 0.1]],
};
const nextBillNo = () => `INV-${ymd()}-${String(state.billSeq++).padStart(4, '0')}`;

const calcTotals = (items, opts = {}) => {
  const s = state.settings || {};
  const subtotal = round2((items || []).reduce((acc, it) => {
    const addonTotal = (it.addons || []).reduce((a, x) => a + Number(x.price || 0), 0);
    return acc + (Number(it.price || 0) + addonTotal) * Number(it.qty || 1) - Number(it.itemDiscount || 0);
  }, 0));
  const tax = round2((items || []).reduce((acc, it) => {
    const addonTotal = (it.addons || []).reduce((a, x) => a + Number(x.price || 0), 0);
    return acc + Math.max(0, (Number(it.price || 0) + addonTotal) * Number(it.qty || 1) - Number(it.itemDiscount || 0)) * (Number(it.taxPercent ?? s.taxPercent ?? 5) / 100);
  }, 0));
  const cgst = round2(tax / 2), sgst = round2(tax - cgst);
  const serviceCharge = round2(subtotal * (Number(opts.serviceChargePercent ?? s.serviceChargePercent ?? 0) / 100));
  const discount = round2(Math.max(0, Number(opts.discount || 0)));
  const tip = round2(Math.max(0, Number(opts.tip || 0)));
  const raw = Math.max(0, subtotal + tax + serviceCharge - discount + tip);
  const rounded = s.roundOff !== false ? Math.round(raw) : raw;
  const roundOff = round2(rounded - raw);
  const total = round2(Math.max(0, rounded));
  const paid = round2((opts.payments || []).reduce((acc, p) => acc + Number(p.amount || 0), 0));
  return { subtotal, tax, cgst, sgst, serviceCharge, discount, tip, roundOff, total, paid, balance: round2(Math.max(0, total - paid)) };
};

const makeBill = (o) => {
  const s = state.settings || {};
  return {
    billNo: o.billNo, orderNo: o.orderNo, kotNo: o.kotNo, date: o.billGeneratedAt || o.createdAt,
    outlet: {
      name: s.outletName, address: s.address, phone: s.phone,
      email: s.email, gstin: s.gstin, upiId: s.upiId,
      footer: s.receiptFooter, showGstinOnBill: s.showGstinOnBill, showQrOnBill: s.showQrOnBill,
    },
    type: o.type, table: o.tableName, tableName: o.tableName, floor: o.floor,
    guests: o.guests, waiter: o.waiter, customerName: o.customerName, customerPhone: o.customerPhone,
    items: (o.items || []).filter(i => i.status !== 'cancelled').map(i => ({
      name: i.name, qty: i.qty, price: i.price, variant: i.variant, addons: i.addons,
      notes: i.notes, amount: round2((Number(i.price) + (i.addons || []).reduce((a, x) => a + Number(x.price || 0), 0)) * Number(i.qty) - Number(i.itemDiscount || 0)),
    })),
    subtotal: o.subtotal, tax: o.tax, cgst: o.cgst, sgst: o.sgst,
    serviceCharge: o.serviceCharge, discount: o.discount, discountType: o.discountType,
    discountReason: o.discountReason, coupon: o.coupon, tip: o.tip, roundOff: o.roundOff,
    total: o.total, paid: o.paid, balance: o.balance, change: o.change,
    payments: o.payments || [], paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus,
  };
};

const consumeStock = (items) => {
  (items || []).forEach(it => {
    (state.recipes[it.name] || []).forEach(([ing, perQty]) => {
      const inv = state.inventory.find(x => x.name === ing);
      if (!inv) return;
      const delta = round2(-perQty * Number(it.qty || 1));
      inv.stock = Math.max(0, round2(inv.stock + delta));
      inv.lastUpdated = now();
      state.stockLogs.unshift({ _id: uid(), item: inv._id, name: inv.name, type: 'consumption', delta, reason: `Order item: ${it.name}`, at: now() });
    });
  });
};
save();

const summary = () => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const todayOrders = state.orders.filter(o => new Date(o.createdAt) >= start);
  const validToday = todayOrders.filter(o => o.status !== 'cancelled');
  const todaySales = validToday.reduce((s, o) => s + Number(o.total || 0), 0);
  const totalRevenue = state.orders.filter(o => o.status === 'completed').reduce((s, o) => s + Number(o.total || 0), 0);
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(start); d.setDate(start.getDate() - i);
    const end = new Date(d); end.setDate(d.getDate() + 1);
    const dayOrders = state.orders.filter(o => new Date(o.createdAt) >= d && new Date(o.createdAt) < end && o.status !== 'cancelled');
    week.push({ date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), sales: dayOrders.reduce((s, o) => s + Number(o.total || 0), 0), orders: dayOrders.length });
  }
  const itemMap = {};
  validToday.forEach(o => (o.items || []).forEach(it => {
    if (!itemMap[it.name]) itemMap[it.name] = { name: it.name, qty: 0, amount: 0 };
    itemMap[it.name].qty += Number(it.qty || 0);
    itemMap[it.name].amount += Number(it.price || 0) * Number(it.qty || 0);
  }));
  const topItems = Object.values(itemMap).sort((a, b) => b.amount - a.amount).slice(0, 5);
  const paymentBreakdown = {};
  validToday.forEach(o => {
    const pays = (o.payments && o.payments.length) ? o.payments : (o.paymentMethod !== 'due' ? [{ method: o.paymentMethod, amount: o.total }] : []);
    pays.forEach(p => { paymentBreakdown[p.method] = (paymentBreakdown[p.method] || 0) + Number(p.amount || 0); });
  });
  const lowStock = state.inventory.filter(i => i.stock <= i.minStock);
  const runningOrders = state.orders.filter(o => o.status === 'running').length;
  const overdueKots = state.orders.filter(o => o.status === 'running' && (Date.now() - new Date(o.createdAt).getTime()) > 30 * 60000).length;
  return {
    todaySales, todayCount: validToday.length, runningOrders, totalRevenue,
    avgBill: validToday.length ? round2(todaySales / validToday.length) : 0,
    todayTax: round2(validToday.reduce((s, o) => s + Number(o.tax || 0), 0)),
    todayDiscount: round2(validToday.reduce((s, o) => s + Number(o.discount || 0), 0)),
    customers: state.customers.length, menuItems: state.menu.filter(m => !m.archived).length,
    tables: {
      total: state.tables.length,
      available: state.tables.filter(t => t.status === 'available').length,
      occupied: state.tables.filter(t => t.status === 'occupied').length,
      reserved: state.tables.filter(t => t.status === 'reserved').length,
      billing: state.tables.filter(t => t.status === 'billing').length,
    },
    lowStock, overdueKots, pendingOnline: state.onlineOrders.filter(o => o.status === 'new').length,
    week, topItems, paymentBreakdown,
    alerts: [
      ...lowStock.map(i => ({ type: 'stock', message: `Low stock: ${i.name} (${i.stock} ${i.unit} left)` })),
      ...(overdueKots ? [{ type: 'kot', message: `${overdueKots} KOT overdue` }] : []),
      ...(state.onlineOrders.filter(o => o.status === 'new').length ? [{ type: 'online', message: `${state.onlineOrders.filter(o => o.status === 'new').length} new online order(s)` }] : []),
    ],
  };
};

const filteredOrders = (query = '') => {
  const q = new URLSearchParams(query.replace(/^\?/, ''));
  const from = q.get('from'), to = q.get('to'), type = q.get('orderType') || q.get('type'), payment = q.get('payment'), status = q.get('status');
  return state.orders.filter(o => {
    if (o.status === 'cancelled') return false;
    const t = new Date(o.createdAt);
    if (from && t < new Date(from)) return false;
    if (to && t > new Date(new Date(to).setHours(23, 59, 59, 999))) return false;
    if (type && type !== 'all' && !['sales', 'orders', 'items', 'tax', 'payments', 'discounts', 'staff'].includes(type) && o.type !== type) return false;
    if (payment && payment !== 'all' && o.paymentMethod !== payment && !(o.payments || []).some(p => p.method === payment)) return false;
    if (status && status !== 'all' && o.status !== status) return false;
    return true;
  });
};

const buildReport = (query = '') => {
  const q = new URLSearchParams(query.replace(/^\?/, ''));
  const kind = q.get('type') || 'sales';
  const list = filteredOrders(query);
  const sum = (k) => round2(list.reduce((s, o) => s + Number(o[k] || 0), 0));
  const totalSales = sum('total');
  const byType = {}, byPayment = {}, byTax = {}, byDiscount = {}, byStaff = {};
  const itemMap = {}, dailyMap = {};

  list.forEach(o => {
    byType[o.type] = (byType[o.type] || 0) + Number(o.total || 0);
    const pays = (o.payments && o.payments.length) ? o.payments : (o.paymentMethod !== 'due' ? [{ method: o.paymentMethod, amount: o.total }] : []);
    pays.forEach(p => { byPayment[p.method] = (byPayment[p.method] || 0) + Number(p.amount || 0); });
    const cgst = Number(o.cgst || 0), sgst = Number(o.sgst || 0);
    byTax.CGST = (byTax.CGST || 0) + cgst;
    byTax.SGST = (byTax.SGST || 0) + sgst;
    if (o.discount) byDiscount[o.coupon || o.discountReason || 'Manual Discount'] = (byDiscount[o.coupon || o.discountReason || 'Manual Discount'] || 0) + Number(o.discount || 0);
    const waiter = o.waiter || 'Counter';
    if (!byStaff[waiter]) byStaff[waiter] = { orders: 0, sales: 0, items: 0 };
    byStaff[waiter].orders += 1;
    byStaff[waiter].sales += Number(o.total || 0);
    byStaff[waiter].items += (o.items || []).reduce((s, it) => s + Number(it.qty || 0), 0);
    const day = new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    if (!dailyMap[day]) dailyMap[day] = { date: day, sales: 0, orders: 0 };
    dailyMap[day].sales += Number(o.total || 0);
    dailyMap[day].orders += 1;
    (o.items || []).forEach(it => {
      if (!itemMap[it.name]) itemMap[it.name] = { name: it.name, qty: 0, amount: 0, station: it.station || '' };
      itemMap[it.name].qty += Number(it.qty || 0);
      itemMap[it.name].amount += Number(it.price || 0) * Number(it.qty || 0);
    });
  });
  const topItems = Object.values(itemMap).sort((a, b) => b.amount - a.amount);
  const daily = Object.values(dailyMap);

  let rows = [], headers = [], totals = {};
  if (kind === 'sales' || kind === 'orders') {
    headers = ['Order No', 'Date', 'Type', 'Table', 'Customer', 'Waiter', 'Subtotal', 'Tax', 'Discount', 'Total', 'Payment', 'Status'];
    rows = list.map(o => [o.orderNo, new Date(o.createdAt).toLocaleString('en-IN'), o.type, o.tableName || '—', o.customerName || 'Walk-in', o.waiter || '—', o.subtotal, o.tax, o.discount, o.total, o.paymentMethod, o.status]);
    totals = { orders: list.length, sales: totalSales, tax: sum('tax'), discount: sum('discount'), avgBill: list.length ? round2(totalSales / list.length) : 0 };
  } else if (kind === 'items') {
    headers = ['Item', 'Station', 'Qty Sold', 'Revenue'];
    rows = topItems.map(i => [i.name, i.station, i.qty, round2(i.amount)]);
    totals = { orders: topItems.length, sales: round2(topItems.reduce((s, i) => s + i.amount, 0)), qty: topItems.reduce((s, i) => s + i.qty, 0) };
  } else if (kind === 'tax') {
    headers = ['Component', 'Amount'];
    rows = [['Taxable Sales', sum('subtotal')], ['CGST', byTax.CGST || 0], ['SGST', byTax.SGST || 0], ['Total Tax', sum('tax')], ['Service Charge', sum('serviceCharge')]];
    totals = { orders: list.length, sales: sum('subtotal'), tax: sum('tax') };
  } else if (kind === 'payments') {
    headers = ['Payment Mode', 'Amount', 'Share %'];
    rows = Object.entries(byPayment).map(([k, v]) => [k, round2(v), totalSales ? round2(v / totalSales * 100) : 0]);
    totals = { orders: list.length, sales: totalSales, modes: rows.length };
  } else if (kind === 'discounts') {
    headers = ['Offer / Reason', 'Discount Amount'];
    rows = Object.entries(byDiscount).map(([k, v]) => [k, round2(v)]);
    totals = { orders: rows.length, sales: sum('discount'), discount: sum('discount') };
  } else if (kind === 'staff') {
    headers = ['Staff', 'Orders', 'Items', 'Sales'];
    rows = Object.entries(byStaff).map(([k, v]) => [k, v.orders, v.items, round2(v.sales)]);
    totals = { orders: list.length, sales: totalSales, staff: rows.length };
  }
  return { kind, headers, rows, totals, byType, byPayment, byTax, byDiscount, byStaff, topItems, daily, filters: { from: q.get('from') || '', to: q.get('to') || '', type: q.get('type') || 'all', payment: q.get('payment') || 'all' } };
};

const dayCloseSummary = () => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = state.orders.filter(o => new Date(o.createdAt) >= start && o.status !== 'cancelled');
  const byPayment = {};
  today.forEach(o => {
    const pays = (o.payments && o.payments.length) ? o.payments : (o.paymentMethod !== 'due' ? [{ method: o.paymentMethod, amount: o.total }] : []);
    pays.forEach(p => { byPayment[p.method] = (byPayment[p.method] || 0) + Number(p.amount || 0); });
  });
  const todayExpenses = state.expenses.filter(e => e.date === ymd());
  const expenseTotal = round2(todayExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const closing = state.dayClosures.find(c => c.date === ymd());
  const cashCollected = Number(byPayment.cash || 0);
  return {
    date: ymd(), openingCash: Number(state.settings.openingCash || 0),
    cashCollected, cashExpenses: round2(todayExpenses.filter(e => e.paymentMethod === 'cash').reduce((s, e) => s + Number(e.amount || 0), 0)),
    expectedCash: round2(Number(state.settings.openingCash || 0) + cashCollected - round2(todayExpenses.filter(e => e.paymentMethod === 'cash').reduce((s, e) => s + Number(e.amount || 0), 0))),
    byPayment, sales: round2(today.reduce((s, o) => s + Number(o.total || 0), 0)),
    tax: round2(today.reduce((s, o) => s + Number(o.tax || 0), 0)),
    discount: round2(today.reduce((s, o) => s + Number(o.discount || 0), 0)),
    orders: today.length, expenses: todayExpenses, expenseTotal,
    closed: !!closing, closing, history: state.dayClosures,
  };
};

export function demoAdapter(config) {
  const full = String(config.url || '');
  const url = full.split('?')[0].replace(/^\/?api\//, '/');
  const query = full.includes('?') ? '?' + full.split('?')[1] : '';
  const method = (config.method || 'get').toLowerCase();
  const parts = url.split('/').filter(Boolean);
  const h = config.headers || {};
  const token = (typeof h.get === 'function' ? h.get('Authorization') : (h.Authorization || h.authorization)) || '';

  if (parts[0] === 'auth' && parts[1] === 'login' && method === 'post') {
    const { email, password } = body(config);
    const user = state.users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase() && u.password === password);
    if (!user) return fail(config, 401, 'Invalid email or password');
    const { password: _p, ...safe } = user;
    return ok(config, { token: 'demo-' + user._id, user: safe });
  }
  if (!token) return fail(config, 401, 'Unauthorized');
  const [res, id, action, sub] = parts;
  const b = () => body(config);

  switch (res) {
    case 'notifications':
      return ok(config, summary().alerts);

    case 'settings': {
      if (method === 'put' || method === 'post') {
        if (action === 'reset') { state = seed(); save(); return ok(config, clone(state.settings)); }
        Object.assign(state.settings, b());
        save();
      }
      return ok(config, clone(state.settings));
    }

    case 'users':
      if (method === 'get') return ok(config, state.users.map(({ password: _p, ...u }) => u));
      if (method === 'post') {
        const u = { _id: uid(), name: 'New User', email: '', password: '123456', role: 'waiter', phone: '', ...b() };
        state.users.push(u); save();
        const { password: _p, ...safe } = u; return ok(config, safe);
      }
      if (method === 'delete') { state.users = state.users.filter(u => u._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'categories':
      if (method === 'get') return ok(config, clone(state.categories));
      if (method === 'post') { const c = { _id: uid(), ...b() }; state.categories.push(c); save(); return ok(config, clone(c)); }
      if (method === 'put' && id) { const c = state.categories.find(x => x._id === id); if (c) Object.assign(c, b()); save(); return ok(config, clone(c)); }
      if (method === 'delete' && id) { state.categories = state.categories.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'addon-groups':
      if (method === 'get') return ok(config, clone(state.addonGroups));
      if (method === 'post') { const g = { _id: uid(), ...b() }; state.addonGroups.push(g); save(); return ok(config, clone(g)); }
      if (method === 'put' && id) { const g = state.addonGroups.find(x => x._id === id); if (g) Object.assign(g, b()); save(); return ok(config, clone(g)); }
      if (method === 'delete' && id) { state.addonGroups = state.addonGroups.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'menu':
      if (method === 'get') {
        let list = state.menu.filter(m => !m.archived).map(m => ({ ...m, category: state.categories.find(c => c._id === m.category) || null }));
        if (query.includes('available=true')) list = list.filter(m => m.isAvailable);
        return ok(config, clone(list));
      }
      if (method === 'post') {
        const m = { _id: uid(), isAvailable: true, archived: false, taxPercent: state.settings.taxPercent, variants: [{ name: 'Regular', priceDelta: 0 }], addons: [], ...b() };
        state.menu.push(m); save(); return ok(config, clone(m));
      }
      if ((method === 'put' || method === 'patch') && action === 'archive') {
        const m = state.menu.find(x => x._id === id); if (m) m.archived = true; save(); return ok(config, clone(m));
      }
      if (method === 'put' || method === 'patch') {
        const m = state.menu.find(x => x._id === id); if (m) Object.assign(m, b()); save(); return ok(config, clone(m));
      }
      if (method === 'delete' && id) { state.menu = state.menu.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'tables':
      if (method === 'get') return ok(config, clone(state.tables));
      if (method === 'post') { const t = { _id: uid(), status: 'available', guests: 0, occupiedSince: null, currentOrder: null, ...b() }; state.tables.push(t); save(); return ok(config, clone(t)); }
      if (method === 'put' && action === 'action') {
        const t = state.tables.find(x => x._id === id);
        if (!t) return fail(config, 404, 'Table not found');
        const { status, guests } = b();
        if (status) {
          t.status = status;
          if (status === 'available') { t.guests = 0; t.occupiedSince = null; t.currentOrder = null; }
          else if (status === 'occupied') { t.guests = Number(guests || t.guests || t.seats); t.occupiedSince = t.occupiedSince || now(); }
        } else if (guests !== undefined) t.guests = Number(guests);
        save(); return ok(config, clone(t));
      }
      if (method === 'put' && id) { const t = state.tables.find(x => x._id === id); if (t) Object.assign(t, b()); save(); return ok(config, clone(t)); }
      if (method === 'delete' && id) { state.tables = state.tables.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'customers':
      if (method === 'get') return ok(config, clone(state.customers));
      if (method === 'post') { const c = { _id: uid(), visits: 0, totalSpent: 0, loyaltyPoints: 0, ...b() }; state.customers.push(c); save(); return ok(config, clone(c)); }
      if (method === 'put' && id) { const c = state.customers.find(x => x._id === id); if (c) Object.assign(c, b()); save(); return ok(config, clone(c)); }
      if (method === 'delete' && id) { state.customers = state.customers.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'suppliers':
      if (method === 'get') return ok(config, clone(state.suppliers));
      if (method === 'post') { const s = { _id: uid(), ...b() }; state.suppliers.push(s); save(); return ok(config, clone(s)); }
      if (method === 'delete' && id) { state.suppliers = state.suppliers.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'inventory':
      if (method === 'get') return ok(config, clone(state.inventory.map(i => ({ ...i, supplier: state.suppliers.find(s => s._id === i.supplier) || null }))));
      if (method === 'post') { const it = { _id: uid(), lastUpdated: now(), ...b() }; state.inventory.push(it); save(); return ok(config, clone(it)); }
      if ((method === 'patch' || method === 'put') && action === 'adjust') {
        const it = state.inventory.find(x => x._id === id);
        if (!it) return fail(config, 404, 'Item not found');
        const data = b();
        const delta = Number(data.delta || 0);
        const reason = String(data.reason || '').trim();
        if (!reason) return fail(config, 400, 'Reason is required for stock adjustment');
        it.stock = Math.max(0, round2(it.stock + delta));
        it.lastUpdated = now();
        state.stockLogs.unshift({ _id: uid(), item: it._id, name: it.name, type: data.type || 'adjustment', delta, reason, at: now() });
        save(); return ok(config, clone(it));
      }
      if (method === 'put' && id) { const it = state.inventory.find(x => x._id === id); if (it) Object.assign(it, b(), { lastUpdated: now() }); save(); return ok(config, clone(it)); }
      if (method === 'delete' && id) { state.inventory = state.inventory.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'stock-logs':
      return ok(config, clone(state.stockLogs));

    case 'purchases':
      if (method === 'get') return ok(config, clone(state.purchases));
      if (method === 'post') {
        const p = { _id: uid(), createdAt: now(), ...b() };
        state.purchases.unshift(p);
        (p.items || []).forEach(line => {
          const it = state.inventory.find(x => x._id === (line.item || line.inventory));
          if (!it) return;
          const qty = Number(line.qty || 0);
          it.stock = round2(it.stock + qty);
          it.lastUpdated = now();
          state.stockLogs.unshift({ _id: uid(), item: it._id, name: it.name, type: 'purchase', delta: qty, reason: `Purchase · ${p.supplierName || 'Supplier'}`, at: now() });
        });
        save(); return ok(config, clone(p));
      }
      break;

    case 'reservations':
      if (method === 'get') return ok(config, clone(state.reservations));
      if (method === 'post') { const r = { _id: uid(), status: 'booked', createdAt: now(), ...b() }; state.reservations.unshift(r); save(); return ok(config, clone(r)); }
      if (method === 'put' && id) { const r = state.reservations.find(x => x._id === id); if (r) Object.assign(r, b()); save(); return ok(config, clone(r)); }
      if (method === 'delete' && id) { state.reservations = state.reservations.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'staff':
      if (method === 'get') return ok(config, clone(state.staff));
      if (method === 'post') { const s = { _id: uid(), status: 'active', joinedAt: now(), ...b() }; state.staff.unshift(s); save(); return ok(config, clone(s)); }
      if ((method === 'put' || method === 'patch') && id) { const s = state.staff.find(x => x._id === id); if (s) Object.assign(s, b()); save(); return ok(config, clone(s)); }
      if (method === 'delete' && id) { state.staff = state.staff.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'attendance':
      if (method === 'get') {
        const date = new URLSearchParams(query.replace(/^\?/, '')).get('date');
        const list = state.attendance.filter(a => !date || a.date === date).map(a => ({ ...a, staff: state.staff.find(s => s._id === (a.staff?._id || a.staff)) || a.staff }));
        return ok(config, clone(list));
      }
      if (method === 'post') {
        const data = b();
        const key = data.staffId || data.staff;
        const idx = state.attendance.findIndex(a => (a.staff?._id || a.staff) === key && a.date === data.date);
        const rec = { _id: idx >= 0 ? state.attendance[idx]._id : uid(), staff: key, date: data.date, status: data.status, checkIn: data.checkIn || '' };
        if (idx >= 0) state.attendance[idx] = rec; else state.attendance.unshift(rec);
        save(); return ok(config, { ...rec, staff: state.staff.find(s => s._id === key) || key });
      }
      break;

    case 'online-orders':
      if (method === 'get') return ok(config, clone(state.onlineOrders));
      if (method === 'patch' && action === 'status') {
        const o = state.onlineOrders.find(x => x._id === id); if (o) o.status = b().status || o.status;
        save(); return ok(config, clone(o));
      }
      break;

    case 'offers': {
      if (method === 'post' && action === 'validate') {
        const { code, subtotal } = b();
        const off = state.offers.find(o => o.code.toLowerCase() === String(code || '').trim().toLowerCase() && o.active);
        if (!off) return fail(config, 400, 'Invalid or inactive coupon code');
        if (new Date(off.expiresAt) < new Date()) return fail(config, 400, 'Coupon has expired');
        if (Number(subtotal || 0) < Number(off.minOrder || 0)) return fail(config, 400, `Minimum order ₹${off.minOrder} required`);
        let amount = off.type === 'percent' ? Number(subtotal) * Number(off.value) / 100 : Number(off.value);
        amount = Math.min(amount, Number(off.maxDiscount || amount));
        return ok(config, { ...clone(off), discountAmount: round2(amount) });
      }
      if (method === 'get') return ok(config, clone(state.offers));
      if (method === 'post') { const o = { _id: uid(), usageCount: 0, active: true, ...b() }; state.offers.push(o); save(); return ok(config, clone(o)); }
      if (method === 'put' && id) { const o = state.offers.find(x => x._id === id); if (o) Object.assign(o, b()); save(); return ok(config, clone(o)); }
      if (method === 'delete' && id) { state.offers = state.offers.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;
    }

    case 'held-orders':
      if (method === 'get') return ok(config, clone(state.heldOrders));
      if (method === 'post') { const h = { _id: uid(), heldAt: now(), ...b() }; state.heldOrders.unshift(h); save(); return ok(config, clone(h)); }
      if (method === 'delete' && id) { state.heldOrders = state.heldOrders.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'expenses':
      if (method === 'get') return ok(config, clone(state.expenses));
      if (method === 'post') { const e = { _id: uid(), date: ymd(), createdAt: now(), ...b() }; state.expenses.unshift(e); save(); return ok(config, clone(e)); }
      if (method === 'delete' && id) { state.expenses = state.expenses.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;

    case 'day-close':
      if (method === 'get') return ok(config, dayCloseSummary());
      if (method === 'post') {
        const data = b();
        const rec = {
          _id: uid(), date: ymd(), closedAt: now(), ...data,
          summary: dayCloseSummary(),
        };
        state.dayClosures = state.dayClosures.filter(c => c.date !== ymd());
        state.dayClosures.unshift(rec);
        state.settings.openingCash = Number(data.nextOpeningCash ?? data.closingCash ?? 0);
        save(); return ok(config, clone(rec));
      }
      break;

    case 'dashboard':
      if (parts[1] === 'summary') return ok(config, summary());
      if (parts[1] === 'reports') return ok(config, buildReport(query));
      break;

    case 'orders': {
      if (method === 'get' && parts[1] === 'waiter-view') {
        return ok(config, {
          orders: clone(state.orders), tables: clone(state.tables),
          stats: {
            totalOrders: state.orders.length, running: state.orders.filter(o => o.status === 'running').length,
            completed: state.orders.filter(o => o.status === 'completed').length,
            cancelled: state.orders.filter(o => o.status === 'cancelled').length,
            tableOrders: state.orders.filter(o => o.type === 'dine-in').length,
          },
        });
      }
      if (method === 'get' && id && action === 'bill') {
        const o = state.orders.find(x => x._id === id);
        return o ? ok(config, makeBill(o)) : fail(config, 404, 'Order not found');
      }
      if (method === 'get' && id) {
        const o = state.orders.find(x => x._id === id);
        return o ? ok(config, clone(o)) : fail(config, 404, 'Order not found');
      }
      if (method === 'get') {
        const st = new URLSearchParams(query.replace(/^\?/, '')).get('status');
        return ok(config, clone(st ? state.orders.filter(o => o.status === st) : state.orders));
      }
      if (method === 'post') {
        const data = b();
        const t = state.tables.find(x => x._id === data.table) || state.tables.find(x => x.name === data.tableName);
        const orderNo = `ORD-${ymd()}-${String(state.orders.length + 1).padStart(4, '0')}`;
        const items = (data.items || []).map(it => ({
          _id: uid(), variant: 'Regular', addons: [], notes: '', itemDiscount: 0,
          taxPercent: state.settings.taxPercent, status: data.status === 'completed' ? 'ready' : 'pending', ...it,
        }));
        const totals = calcTotals(items, data);
        const complete = data.status === 'completed';
        const pays = complete ? (data.payments?.length ? data.payments : [{ method: data.paymentMethod || 'cash', amount: totals.total, ref: '', at: now() }]) : [];
        const paid = round2(pays.reduce((s, p) => s + Number(p.amount || 0), 0));
        const o = {
          _id: uid(), orderNo, kotNo: 'KOT-' + orderNo.split('-').slice(-1)[0], createdAt: now(), type: data.type || 'dine-in',
          table: t?._id || null, tableName: data.tableName || t?.name || '', floor: t?.floor || '',
          guests: Number(data.guests || 0), waiter: data.waiter || 'Amit Singh',
          customer: data.customer || null, customerName: data.customerName || '',
          customerPhone: data.customerPhone || '',
          items, ...totals, discountType: data.discountType || 'flat', discountReason: data.discountReason || '',
          coupon: data.coupon || '', status: data.status || 'running',
          paymentStatus: paid >= totals.total && totals.total > 0 ? 'paid' : 'unpaid',
          paymentMethod: pays[0]?.method || 'due', payments: pays,
          change: round2(Math.max(0, paid - totals.total)),
          notes: data.notes || '', billNo: null, billGeneratedAt: null, cancelledReason: '',
        };
        if (complete) { o.billNo = nextBillNo(); o.billGeneratedAt = o.createdAt; }
        if (t && !complete) { t.status = 'occupied'; t.guests = o.guests || t.seats; t.occupiedSince = t.occupiedSince || now(); t.currentOrder = o._id; }
        if (complete) consumeStock(items);
        if (o.customer) {
          const c = state.customers.find(x => x._id === o.customer);
          if (c) { c.visits += 1; c.totalSpent = round2(c.totalSpent + o.total); c.loyaltyPoints += Math.floor(o.total / 100); }
        }
        if (data.coupon) { const off = state.offers.find(x => x.code.toLowerCase() === data.coupon.toLowerCase()); if (off) off.usageCount += 1; }
        state.orders.unshift(o); save();
        return ok(config, { ...clone(o), bill: o.billNo ? makeBill(o) : null });
      }
      if (method === 'patch' && action === 'status') {
        const o = state.orders.find(x => x._id === id);
        if (!o) return fail(config, 404, 'Order not found');
        const data = b();
        if (data.status === 'cancelled' && !data.reason) return fail(config, 400, 'Cancellation reason is required');
        Object.assign(o, data);
        if (data.status === 'completed' && !o.billNo) {
          o.billNo = nextBillNo();
          o.billGeneratedAt = now(); o.paymentStatus = 'paid';
          if (!o.payments?.length) o.payments = [{ method: o.paymentMethod || 'cash', amount: o.total, ref: '', at: now() }];
          o.paid = o.total; o.balance = 0;
          consumeStock(o.items);
        }
        if (data.status === 'completed' || data.status === 'cancelled') {
          const t = state.tables.find(x => x._id === o.table);
          if (t && t.currentOrder === o._id) { t.status = 'available'; t.guests = 0; t.occupiedSince = null; t.currentOrder = null; }
        }
        save(); return ok(config, { ...clone(o), bill: o.billNo ? makeBill(o) : null });
      }
      if (method === 'patch' && action === 'payments') {
        const o = state.orders.find(x => x._id === id);
        if (!o) return fail(config, 404, 'Order not found');
        if (o.paymentStatus === 'paid') return fail(config, 400, 'Order is already paid');
        const data = b();
        const payments = (data.payments || []).filter(p => Number(p.amount) > 0).map(p => ({ ...p, at: now() }));
        const paid = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
        if (paid + 0.5 < Number(o.total || 0)) return fail(config, 400, `Short payment · balance ${round2(o.total - paid)}`);
        o.payments = payments; o.paid = paid; o.balance = 0;
        o.change = round2(Math.max(0, paid - o.total));
        o.paymentMethod = payments[0]?.method || 'cash';
        o.paymentStatus = 'paid'; o.status = 'completed';
        o.billNo = o.billNo || nextBillNo();
        o.billGeneratedAt = now();
        const t = state.tables.find(x => x._id === o.table);
        if (t && t.currentOrder === o._id) { t.status = 'available'; t.guests = 0; t.occupiedSince = null; t.currentOrder = null; }
        consumeStock(o.items);
        if (o.customer) {
          const c = state.customers.find(x => x._id === o.customer);
          if (c) { c.visits += 1; c.totalSpent = round2(c.totalSpent + o.total); c.loyaltyPoints += Math.floor(o.total / 100); }
        }
        save(); return ok(config, { ...clone(o), bill: makeBill(o) });
      }
      if (method === 'patch' && action === 'kot-item') {
        const o = state.orders.find(x => x._id === id);
        const it = o?.items.find(x => x._id === b().itemId);
        if (it) it.status = b().status;
        save(); return ok(config, clone(o));
      }
      if (method === 'patch' && action === 'table') {
        const o = state.orders.find(x => x._id === id);
        const t = state.tables.find(x => x._id === b().table);
        if (o && t) {
          const old = state.tables.find(x => x._id === o.table);
          if (old && old.currentOrder === o._id) { old.status = 'available'; old.currentOrder = null; old.guests = 0; old.occupiedSince = null; }
          o.table = t._id; o.tableName = t.name; o.floor = t.floor;
          t.status = 'occupied'; t.currentOrder = o._id; t.guests = o.guests || t.seats; t.occupiedSince = t.occupiedSince || now();
        }
        save(); return ok(config, clone(o));
      }
      if (method === 'patch' && action === 'item' && sub) {
        const o = state.orders.find(x => x._id === id);
        const it = o?.items.find(x => x._id === sub);
        if (it) Object.assign(it, b());
        save(); return ok(config, clone(o));
      }
      if (method === 'post' && action === 'add-items') {
        const o = state.orders.find(x => x._id === id);
        if (!o) return fail(config, 404, 'Order not found');
        (b().items || []).forEach(it => o.items.push({ _id: uid(), variant: 'Regular', addons: [], notes: '', itemDiscount: 0, taxPercent: state.settings.taxPercent, status: 'pending', ...it }));
        Object.assign(o, calcTotals(o.items, o));
        if (o.status === 'completed') { o.status = 'running'; o.paymentStatus = 'unpaid'; }
        save(); return ok(config, clone(o));
      }
      if (method === 'post' && action === 'merge') {
        const o = state.orders.find(x => x._id === id);
        const target = state.orders.find(x => x._id === b().targetOrderId);
        if (!o || !target) return fail(config, 404, 'Order not found');
        target.items.push(...o.items);
        target.notes = [target.notes, o.notes, `Merged ${o.orderNo}`].filter(Boolean).join(' | ');
        Object.assign(target, calcTotals(target.items, target));
        o.status = 'cancelled'; o.cancelledReason = `Merged into ${target.orderNo}`;
        const t = state.tables.find(x => x._id === o.table);
        if (t && t.currentOrder === o._id) { t.status = 'available'; t.currentOrder = null; t.guests = 0; t.occupiedSince = null; }
        save(); return ok(config, clone(target));
      }
      if (method === 'delete' && id) { state.orders = state.orders.filter(x => x._id !== id); save(); return ok(config, { deleted: true }); }
      break;
    }
  }
  return fail(config, 404, `Demo endpoint not found: ${method.toUpperCase()} ${url}`);
}
