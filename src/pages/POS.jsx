import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import BillModal from '../components/BillModal';
import { foodIcon, inr, round2 } from '../utils/format';

const PAYMENT_LABELS = {
  cash: 'Cash', upi: 'UPI', card: 'Card', wallet: 'Wallet',
  credit: 'Credit', complimentary: 'Complimentary', other: 'Other', online: 'Online',
};
const emptyAddon = (groups) => (groups[0]?.items || []).map(x => ({ name: x.name, price: Number(x.price || 0), selected: false }));

export default function POS() {
  const [params] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({});
  const [addonGroups, setAddonGroups] = useState([]);
  const [offers, setOffers] = useState([]);
  const [heldOrders, setHeldOrders] = useState([]);
  const [waiters, setWaiters] = useState([]);

  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState('all');
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('dine-in');
  const [tableId, setTableId] = useState(params.get('table') || '');
  const [guests, setGuests] = useState(2);
  const [waiter, setWaiter] = useState('Amit Singh');
  const [customerId, setCustomerId] = useState('');
  const [notes, setNotes] = useState('');
  const [discountMode, setDiscountMode] = useState('flat');
  const [discountValue, setDiscountValue] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkout, setCheckout] = useState(false);
  const [tip, setTip] = useState(0);
  const [payments, setPayments] = useState([{ method: 'cash', amount: '', ref: '' }]);
  const [tendered, setTendered] = useState('');
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [bill, setBill] = useState(null);
  const [customizing, setCustomizing] = useState(null);
  const [showHeld, setShowHeld] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const cartRef = useRef(null);
  const searchRef = useRef(null);

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2600); };
  const loadHeld = () => api.get('/held-orders').then(r => setHeldOrders(r.data)).catch(() => {});

  useEffect(() => {
    Promise.all([
      api.get('/categories'), api.get('/menu?available=true'), api.get('/tables'),
      api.get('/customers'), api.get('/settings'), api.get('/addon-groups'),
      api.get('/offers'), api.get('/held-orders'), api.get('/staff'),
    ]).then(([c, m, t, cu, s, ag, of, h, st]) => {
      setCategories(c.data); setItems(m.data); setTables(t.data);
      setCustomers(cu.data); setSettings(s.data || {}); setAddonGroups(ag.data || []);
      setOffers(of.data || []); setHeldOrders(h.data || []);
      setWaiters((st.data || []).filter(x => ['waiter', 'captain'].includes(x.role)).map(x => x.name));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!params.get('table')) return;
    const t = tables.find(x => x._id === params.get('table'));
    if (t) { setTableId(t._id); setGuests(t.seats || 2); }
  }, [params, tables]);

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F4' && cart.length) { e.preventDefault(); openCheckout(); }
      if (e.key === 'Escape') { setCustomizing(null); setShowHeld(false); setCheckout(false); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const filtered = useMemo(() => items.filter((it) =>
    (cat === 'all' || it.category?._id === cat || it.category === cat) &&
    (vegFilter === 'all' || it.type === vegFilter) &&
    ((it.name || '').toLowerCase().includes(search.toLowerCase()) || (it.category?.name || '').toLowerCase().includes(search.toLowerCase()))
  ), [items, cat, search, vegFilter]);

  const itemAddons = (it) => {
    if (!addonGroups.length) return (it.addons || []).map(name => ({ name, price: 0 }));
    return addonGroups.flatMap(g => (g.items || []).map(x => ({ name: x.name, price: Number(x.price || 0), group: g.name })));
  };

  const openCustomize = (item, existing = null) => {
    const variants = (item.variants?.length ? item.variants : [{ name: 'Regular', priceDelta: 0 }]);
    setCustomizing({
      editingKey: existing?._key || null,
      item,
      variant: existing?.variant || variants[0].name,
      variantDelta: existing?.variantDelta ?? variants[0].priceDelta ?? 0,
      addons: existing?.addons?.length
        ? existing.addons.map(a => ({ ...a, selected: true }))
        : itemAddons(item).map(a => ({ ...a, selected: false })),
      qty: existing?.qty || 1,
      notes: existing?.notes || '',
      itemDiscount: existing?.itemDiscount || 0,
    });
  };

  const unitPrice = (c) => Number(c.item.price || 0) + Number(c.variantDelta || 0) +
    (c.addons || []).filter(a => a.selected).reduce((s, a) => s + Number(a.price || 0), 0);

  const addCustomized = () => {
    if (!customizing) return;
    const c = customizing;
    const line = {
      _key: c.editingKey || (c.item._id + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5)),
      menuItem: c.item._id, name: c.item.name, price: unitPrice(c), qty: Number(c.qty || 1),
      variant: c.variant, variantDelta: Number(c.variantDelta || 0),
      addons: (c.addons || []).filter(a => a.selected).map(a => ({ name: a.name, price: Number(a.price || 0) })),
      notes: c.notes, itemDiscount: Number(c.itemDiscount || 0),
      station: c.item.station, taxPercent: c.item.taxPercent ?? settings.taxPercent ?? 5, status: 'pending',
    };
    setCart(prev => c.editingKey ? prev.map(x => x._key === c.editingKey ? line : x) : [...prev, line]);
    setCustomizing(null);
  };

  const changeQty = (key, delta) => setCart(p => p.map(x => x._key === key ? { ...x, qty: x.qty + delta } : x).filter(x => x.qty > 0));
  const removeLine = (key) => setCart(p => p.filter(x => x._key !== key));

  const subtotal = round2(cart.reduce((s, x) => s + x.price * x.qty - Number(x.itemDiscount || 0), 0));
  const manualDiscount = round2(discountMode === 'percent'
    ? Math.min(subtotal, subtotal * Number(discountValue || 0) / 100)
    : Number(discountValue || 0));
  const couponDiscount = appliedCoupon ? Number(appliedCoupon.discountAmount || 0) : 0;
  const totalDiscount = round2(manualDiscount + couponDiscount);
  const tax = round2(cart.reduce((s, x) => s + Math.max(0, x.price * x.qty - Number(x.itemDiscount || 0)) * (Number(x.taxPercent ?? 5) / 100), 0));
  const cgst = round2(tax / 2), sgst = round2(tax - cgst);
  const serviceCharge = round2(subtotal * (Number(settings.serviceChargePercent || 0) / 100));
  const tipAmt = round2(Number(tip || 0));
  const rawTotal = Math.max(0, subtotal + tax + serviceCharge - totalDiscount + tipAmt);
  const roundedTotal = settings.roundOff !== false ? Math.round(rawTotal) : rawTotal;
  const roundOffDelta = round2(roundedTotal - rawTotal);
  const total = round2(Math.max(0, roundedTotal));
  const moreThanZero = (v) => Number(v || 0) > 0;

  const applyCoupon = async () => {
    try {
      const { data } = await api.post('/offers/validate', { code: couponCode, subtotal });
      setAppliedCoupon(data); setDiscountValue(''); notify(`Coupon ${data.code} applied: ${inr(data.discountAmount)} off`);
    } catch (e) { setAppliedCoupon(null); setError(e.response?.data?.message || 'Invalid coupon'); setTimeout(() => setError(''), 3000); }
  };

  const openCheckout = () => {
    setPayments([{ method: 'cash', amount: String(total), ref: '' }]);
    setTendered(String(total));
    setTip(0);
    setCheckout(true);
  };

  const paymentTotal = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const changeAmount = round2(Math.max(0, Number(tendered || 0) - total));
  const balance = round2(Math.max(0, total - paymentTotal));

  const buildPayload = (complete) => {
    const selectedTable = tables.find(t => t._id === tableId);
    const selectedCustomer = customers.find(c => c._id === customerId);
    return {
      type: orderType,
      table: orderType === 'dine-in' && tableId ? tableId : null,
      tableName: selectedTable?.name || '',
      guests: orderType === 'dine-in' ? Number(guests || 0) : 0,
      waiter,
      customer: customerId || null,
      customerName: selectedCustomer?.name || '',
      customerPhone: selectedCustomer?.phone || '',
      items: cart.map(({ _key, variantDelta, ...rest }) => rest),
      discount: totalDiscount,
      discountType: appliedCoupon ? 'coupon' : discountMode,
      discountReason: appliedCoupon ? `Coupon ${appliedCoupon.code}` : discountReason,
      coupon: appliedCoupon?.code || '',
      serviceChargePercent: settings.serviceChargePercent || 0,
      tip: tipAmt,
      status: complete ? 'completed' : 'running',
      paymentStatus: complete ? 'paid' : 'unpaid',
      paymentMethod: complete ? payments.find(p => moreThanZero(p.amount))?.method || 'cash' : 'due',
      payments: complete ? payments.filter(p => moreThanZero(p.amount)).map(p => ({ method: p.method, amount: Number(p.amount), ref: p.ref || '' })) : [],
      notes,
    };
  };

  const placeOrder = async (complete = false) => {
    if (!cart.length) return;
    if (orderType === 'dine-in' && !tableId) { setError('Please select a table for dine-in order'); setTimeout(() => setError(''), 3000); return; }
    if (complete && balance > 0.5) { setError(`Short payment · balance ${inr(balance)}`); setTimeout(() => setError(''), 3000); return; }
    setSaving(true); setError('');
    try {
      const { data } = await api.post('/orders', buildPayload(complete));
      setReceipt(data);
      if (data.bill) setBill(data.bill);
      setCart([]); setDiscountValue(''); setDiscountReason(''); setCouponCode(''); setAppliedCoupon(null);
      setNotes(''); setTableId(''); setCustomerId(''); setCheckout(false); setTip(0);
      const t = tables.find(x => x._id === data.table);
      if (t) setTables(p => p.map(x => x._id === t._id ? { ...x, status: 'occupied' } : x));
      notify(`${complete ? 'Bill settled' : 'KOT sent'} · ${data.orderNo}`);
    } catch (e) { setError(e.response?.data?.message || 'Failed to create order'); setTimeout(() => setError(''), 3500); }
    finally { setSaving(false); }
  };

  const holdBill = async () => {
    if (!cart.length) return;
    try {
      await api.post('/held-orders', { label: orderType === 'dine-in' ? `Table ${tables.find(t => t._id === tableId)?.name || '-'}` : orderType, payload: buildPayload(false), total });
      setCart([]); setAppliedCoupon(null); setDiscountValue(''); setNotes('');
      loadHeld(); notify('Bill parked / held');
    } catch { setError('Could not hold bill'); }
  };

  const resumeHeld = (h) => {
    const p = h.payload || {};
    setCart((p.items || []).map((it, i) => ({ ...it, _key: 'h' + i + Date.now() })));
    setOrderType(p.type || 'dine-in'); setTableId(p.table || ''); setGuests(p.guests || 2);
    setCustomerId(p.customer || ''); setNotes(p.notes || ''); setShowHeld(false);
    api.delete(`/held-orders/${h._id}`).then(loadHeld);
    notify(`Resumed ${h.label || 'held bill'}`);
  };

  const paymentModes = settings.paymentModes?.length ? settings.paymentModes : ['cash', 'upi', 'card', 'wallet', 'credit', 'complimentary'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">POS Billing</h1>
          <p className="page-sub">Fast dine-in, takeaway & delivery billing · variants, offers, split payments & KOT.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => setShowHeld(true)}>Parked Bills ({heldOrders.length})</button>
          <Link className="btn btn-secondary" to="/orders">Orders</Link>
          <span className="muted" style={{ fontSize: 11, alignSelf: 'center' }}>F2 Search · F4 Pay</span>
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      {toast && <div className="alert-success" style={{ marginBottom: 12 }}>{toast}</div>}

      <div className="pos-top-panel">
        <div className="chip-row">
          {['dine-in', 'takeaway', 'delivery', 'online'].map(t => (
            <button key={t} className={'pill' + (orderType === t ? ' active' : '')} onClick={() => setOrderType(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
          ))}
        </div>
        <div className="pos-meta-grid">
          {orderType === 'dine-in' && <div className="field"><label>Table *</label>
            <select className="input" value={tableId} onChange={(e) => setTableId(e.target.value)}>
              <option value="">Select Table *</option>
              {tables.filter(t => t.status === 'available' || t._id === tableId).map(t => <option key={t._id} value={t._id}>{t.name} · {t.floor} ({t.seats} seats)</option>)}
            </select>
          </div>}
          {orderType === 'dine-in' && <div className="field"><label>Guests</label>
            <input className="input" type="number" min="1" max="30" value={guests} onChange={(e) => setGuests(e.target.value)} />
          </div>}
          <div className="field"><label>Waiter / Captain</label>
            <select className="input" value={waiter} onChange={(e) => setWaiter(e.target.value)}>
              <option value="">Select Staff</option>
              {waiters.map(w => <option key={w} value={w}>{w}</option>)}
              {!waiters.includes(waiter) && waiter && <option value={waiter}>{waiter}</option>}
            </select>
          </div>
          <div className="field"><label>Customer</label>
            <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Walk-in Customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name}{c.phone ? ' · ' + c.phone : ''}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="pos-layout">
        <div className="pos-menu">
          <div className="toolbar">
            <input ref={searchRef} className="input search-input" placeholder="Search menu items... (F2)" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="chip-row">
              {['all', 'veg', 'non-veg'].map(v => <button key={v} className={'pill' + (vegFilter === v ? ' active' : '')} onClick={() => setVegFilter(v)} style={{ textTransform: 'capitalize' }}>{v}</button>)}
            </div>
          </div>
          <div className="cat-pills">
            <button className={'pill' + (cat === 'all' ? ' active' : '')} onClick={() => setCat('all')}>All Items</button>
            {categories.map(c => <button key={c._id} className={'pill' + (cat === c._id ? ' active' : '')} onClick={() => setCat(c._id)}>{c.name}</button>)}
          </div>
          <div className="menu-grid">
            {filtered.map(it => (
              <div className="menu-card" key={it._id} onClick={() => openCustomize(it)} style={{ padding: 0, overflow: 'hidden' }}>
                <div className="menu-card-icon" style={{ position: 'relative' }}>
                  {foodIcon(it)}
                  {it.variants?.length > 1 && <span className="menu-variant-tag">Variants</span>}
                </div>
                <div style={{ padding: 12 }}>
                  <div className="name"><span className={'veg-dot' + (it.type === 'non-veg' ? ' non' : '')} />{it.name}</div>
                  <div className="meta">{it.category?.name} · {it.station}</div>
                  <div className="price">{inr(it.price)}</div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <div className="empty" style={{ gridColumn: '1/-1' }}>No items found. Add menu items in Food Menu.</div>}
          </div>
        </div>

        <div className="pos-cart" ref={cartRef}>
          <div className="cart-header">
            <h3>Current Order · <span style={{ textTransform: 'capitalize' }}>{orderType}</span></h3>
            <div className="chip-row" style={{ marginTop: 6 }}>
              {orderType === 'dine-in' && tableId
                ? <span className="badge badge-blue">Table {tables.find(t => t._id === tableId)?.name} · {guests} guests</span>
                : orderType === 'dine-in' && <span className="badge badge-yellow">Select a table</span>}
              {waiter && <span className="badge badge-gray">{waiter}</span>}
            </div>
          </div>
          <div className="cart-items">
            {cart.length === 0 ? <div className="empty">Cart is empty. Click a menu item to add.</div> : cart.map(x => (
              <div className="cart-item" key={x._key}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="ci-name"><span className={'veg-dot' + (x.type === 'non-veg' ? ' non' : '')} />{x.name}</div>
                  <div className="ci-price">{inr(x.price)} × {x.qty}{x.variant && x.variant !== 'Regular' ? ` · ${x.variant}` : ''} = {inr(x.price * x.qty - Number(x.itemDiscount || 0))}</div>
                  {x.addons?.length > 0 && <div className="muted" style={{ fontSize: 11 }}>+ {x.addons.map(a => a.name).join(', ')}</div>}
                  {x.notes && <div className="muted" style={{ fontSize: 11 }}>Note: {x.notes}</div>}
                  <div className="split" style={{ marginTop: 6 }}>
                    <button className="link-btn" onClick={() => { const it = items.find(m => m._id === x.menuItem); if (it) openCustomize(it, x); }}>Edit</button>
                    <button className="link-btn danger" onClick={() => removeLine(x._key)}>Remove</button>
                  </div>
                </div>
                <div className="qty-ctrl">
                  <button className="qty-btn" onClick={() => changeQty(x._key, -1)}>−</button>
                  <strong style={{ fontSize: 13 }}>{x.qty}</strong>
                  <button className="qty-btn" onClick={() => changeQty(x._key, 1)}>+</button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-totals">
            <div className="cart-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            <div className="cart-row"><span>Tax (CGST {inr(cgst, 2)} + SGST {inr(sgst, 2)})</span><span>{inr(tax, 2)}</span></div>
            {serviceCharge > 0 && <div className="cart-row"><span>Service Charge</span><span>{inr(serviceCharge, 2)}</span></div>}
            <div className="cart-row">
              <span>Discount</span>
              <div className="split" style={{ gap: 4 }}>
                <select className="input" style={{ width: 64, padding: '4px 6px', fontSize: 12 }} value={discountMode} onChange={(e) => setDiscountMode(e.target.value)}>
                  <option value="flat">₹</option><option value="percent">%</option>
                </select>
                <input className="input" type="number" min="0" style={{ width: 84, padding: '4px 8px', textAlign: 'right' }} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="0" />
              </div>
            </div>
            {moreThanZero(discountValue) && <div className="cart-row"><span>Discount Reason</span><input className="input" style={{ width: 140, padding: '4px 8px', fontSize: 11 }} value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} placeholder="e.g. Loyalty" /></div>}
            <div className="cart-row">
              <span>Coupon</span>
              <div className="split" style={{ gap: 4 }}>
                <input className="input" style={{ width: 112, padding: '4px 8px', fontSize: 11 }} value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Code" />
                <button className="btn btn-secondary btn-sm" onClick={applyCoupon} disabled={!couponCode}>Apply</button>
              </div>
            </div>
            {appliedCoupon && <div className="cart-row"><span className="success-text">{appliedCoupon.code} applied</span><button className="link-btn danger" onClick={() => { setAppliedCoupon(null); setCouponCode(''); }}>Remove</button></div>}
            <div className="cart-row total"><span>Total {roundOffDelta ? `(round ${roundOffDelta > 0 ? '+' : ''}${roundOffDelta})` : ''}</span><span>{inr(total)}</span></div>
          </div>
          <div className="cart-actions">
            <input className="input" placeholder="Order instructions (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="split">
              <button className="btn btn-secondary" disabled={!cart.length || saving} onClick={holdBill}>Hold</button>
              <button className="btn btn-secondary" disabled={!cart.length || saving} onClick={() => placeOrder(false)}>Send to Kitchen (KOT)</button>
            </div>
            <button className="btn" disabled={!cart.length || saving} onClick={openCheckout}>Bill &amp; Settle · {inr(total)}</button>
          </div>
        </div>
      </div>

      {cart.length > 0 && <div className="pos-mobile-bar">
        <div>
          <div className="pos-mobile-count">{cart.reduce((s, x) => s + x.qty, 0)} item(s) in cart</div>
          <div className="pos-mobile-total">{inr(total)}</div>
        </div>
        <button className="btn" onClick={() => cartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>View Cart</button>
      </div>}

      {/* Item customization */}
      {customizing && <div className="modal-backdrop" onClick={() => setCustomizing(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{foodIcon(customizing.item)} {customizing.item.name}</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setCustomizing(null)}>✕</button>
          </div>
          <div className="modal-body">
            {(customizing.item.variants?.length ? customizing.item.variants : [{ name: 'Regular', priceDelta: 0 }]).map(v => (
              <label className="option-row" key={v.name}>
                <input type="radio" name="variant" checked={customizing.variant === v.name}
                  onChange={() => setCustomizing({ ...customizing, variant: v.name, variantDelta: Number(v.priceDelta || 0) })} />
                <span style={{ flex: 1 }}>{v.name}</span>
                <strong>{v.priceDelta ? `+${inr(v.priceDelta)}` : 'Included'}</strong>
              </label>
            ))}
            {customizing.addons.length > 0 && <>
              <div className="section-label" style={{ marginTop: 14 }}>Add-ons</div>
              {customizing.addons.map((a, i) => (
                <label className="option-row" key={a.name + i}>
                  <input type="checkbox" checked={!!a.selected}
                    onChange={() => setCustomizing({ ...customizing, addons: customizing.addons.map((x, j) => j === i ? { ...x, selected: !x.selected } : x) })} />
                  <span style={{ flex: 1 }}>{a.name}</span>
                  <strong>{a.price ? `+${inr(a.price)}` : 'Free'}</strong>
                </label>
              ))}
            </>}
            <div className="form-grid" style={{ marginTop: 14 }}>
              <div className="field"><label>Quantity</label>
                <div className="qty-ctrl" style={{ width: 'fit-content' }}>
                  <button className="qty-btn" onClick={() => setCustomizing({ ...customizing, qty: Math.max(1, customizing.qty - 1) })}>−</button>
                  <strong>{customizing.qty}</strong>
                  <button className="qty-btn" onClick={() => setCustomizing({ ...customizing, qty: customizing.qty + 1 })}>+</button>
                </div>
              </div>
              <div className="field"><label>Item Discount (₹)</label><input className="input" type="number" min="0" value={customizing.itemDiscount} onChange={(e) => setCustomizing({ ...customizing, itemDiscount: e.target.value })} /></div>
            </div>
            <div className="field" style={{ marginTop: 10 }}><label>Special Instructions</label>
              <input className="input" value={customizing.notes} onChange={(e) => setCustomizing({ ...customizing, notes: e.target.value })} placeholder="e.g. less spicy, no onion" />
            </div>
            <div className="cart-row total" style={{ marginTop: 14 }}><span>Line Total</span><span>{inr((unitPrice(customizing) * customizing.qty) - Number(customizing.itemDiscount || 0))}</span></div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setCustomizing(null)}>Cancel</button>
              <button className="btn" onClick={addCustomized}>{customizing.editingKey ? 'Update Item' : 'Add to Order'}</button>
            </div>
          </div>
        </div>
      </div>}

      {/* Parked bills */}
      {showHeld && <div className="modal-backdrop" onClick={() => setShowHeld(false)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Parked / Held Bills</h3><button className="btn btn-secondary btn-sm" onClick={() => setShowHeld(false)}>✕</button></div>
          <div className="modal-body">
            {heldOrders.length === 0 ? <div className="empty">No parked bills.</div> : heldOrders.map(h => (
              <div className="held-row" key={h._id}>
                <div><strong>{h.label}</strong><div className="muted" style={{ fontSize: 11 }}>{new Date(h.heldAt).toLocaleString('en-IN')} · {h.payload?.items?.length || 0} items</div></div>
                <div className="split"><strong>{inr(h.total)}</strong>
                  <button className="btn btn-sm" onClick={() => resumeHeld(h)}>Resume</button>
                  <button className="btn btn-danger btn-sm" onClick={() => api.delete(`/held-orders/${h._id}`).then(loadHeld)}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>}

      {/* Advanced checkout / split payment */}
      {checkout && <div className="modal-backdrop" onClick={() => setCheckout(false)}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Settle Bill · Split Payments</h3><button className="btn btn-secondary btn-sm" onClick={() => setCheckout(false)}>✕</button></div>
          <div className="modal-body">
            <div className="cart-row total" style={{ marginBottom: 14 }}><span>Payable</span><span>{inr(total)}</span></div>
            <div className="field"><label>Tip (₹)</label><input className="input" type="number" min="0" value={tip} onChange={(e) => { setTip(e.target.value); setPayments(p => p.map((x, i) => i === 0 ? { ...x, amount: '' } : x)); }} placeholder="0" /></div>
            <div className="section-label" style={{ marginTop: 14, marginBottom: 8 }}>Payment Split</div>
            {payments.map((p, i) => (
              <div className="payment-row" key={i}>
                <select className="input" value={p.method} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, method: e.target.value } : x))}>
                  {paymentModes.map(m => <option key={m} value={m}>{PAYMENT_LABELS[m] || m}</option>)}
                  {!paymentModes.includes(p.method) && <option value={p.method}>{PAYMENT_LABELS[p.method] || p.method}</option>}
                </select>
                <input className="input" type="number" min="0" placeholder="Amount" value={p.amount} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
                <input className="input" placeholder="Ref / UTR" value={p.ref} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, ref: e.target.value } : x))} />
                {payments.length > 1 && <button className="btn btn-danger btn-sm" onClick={() => setPayments(prev => prev.filter((_, j) => j !== i))}>✕</button>}
              </div>
            ))}
            <div className="split" style={{ marginTop: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setPayments(prev => [...prev, { method: 'upi', amount: '', ref: '' }])}>+ Add Split</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setPayments([{ method: 'cash', amount: String(total), ref: '' }])}>Full Amount</button>
            </div>
            <div className="form-grid" style={{ marginTop: 14 }}>
              <div className="field"><label>Cash Tendered</label><input className="input" type="number" min="0" value={tendered} onChange={(e) => setTendered(e.target.value)} /></div>
              <div className="field"><label>Change to Return</label><input className="input" value={inr(changeAmount)} readOnly /></div>
            </div>
            <div className="cart-totals" style={{ marginTop: 12 }}>
              <div className="cart-row"><span>Paid via Splits</span><span>{inr(paymentTotal)}</span></div>
              <div className="cart-row"><span>Balance</span><span className={balance > 0.5 ? 'danger-text' : 'success-text'}>{inr(balance)}</span></div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setCheckout(false)}>Cancel</button>
              <button className="btn" disabled={saving || balance > 0.5} onClick={() => placeOrder(true)}>{saving ? 'Saving...' : 'Confirm Payment & Print Bill'}</button>
            </div>
          </div>
        </div>
      </div>}

      {receipt && !bill && <div className="modal-backdrop" onClick={() => setReceipt(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>KOT Sent · {receipt.orderNo}</h3><button className="btn btn-secondary btn-sm" onClick={() => setReceipt(null)}>✕</button></div>
          <div className="modal-body">
            <div id="print-bill" className="bill-paper" style={{ border: 'none', padding: 0, width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{settings.outletName || 'Restrosoft'}</div>
              <div className="muted" style={{ fontSize: 12 }}>{settings.address}</div>
              <div className="badge badge-green" style={{ marginTop: 10 }}>{receipt.kotNo} · Running / Kitchen</div>
            </div>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>
              {receipt.items.map((it, i) => <tr key={i}><td>{it.name}{it.variant && it.variant !== 'Regular' ? ` (${it.variant})` : ''}{it.addons?.length ? <div className="muted" style={{ fontSize: 11 }}>+ {it.addons.map(a => a.name).join(', ')}</div> : null}{it.notes ? <div className="muted" style={{ fontSize: 11 }}>Note: {it.notes}</div> : null}</td><td>{it.qty}</td><td>{inr(it.price * it.qty)}</td></tr>)}
            </tbody></table></div>
            <div className="cart-totals" style={{ marginTop: 12 }}>
              <div className="cart-row"><span>Subtotal</span><span>{inr(receipt.subtotal)}</span></div>
              <div className="cart-row"><span>Tax</span><span>{inr(receipt.tax)}</span></div>
              {receipt.discount > 0 && <div className="cart-row"><span>Discount</span><span>-{inr(receipt.discount)}</span></div>}
              <div className="cart-row total"><span>Total</span><span>{inr(receipt.total)}</span></div>
            </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => window.print()}>Print KOT</button>
              <button className="btn" onClick={() => setReceipt(null)}>Done</button>
            </div>
          </div>
        </div>
      </div>}

      {bill && <BillModal bill={bill} onClose={() => { setBill(null); setReceipt(null); }} />}
    </div>
  );
}
