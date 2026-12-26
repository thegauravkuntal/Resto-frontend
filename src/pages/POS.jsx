import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api';
import BillModal from '../components/BillModal';

const inr = (n) => 'â‚¹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

const foodIcon = (it) => {
  if (it.icon) return it.icon;
  const n = (it.name||'').toLowerCase();
  if (n.includes('paneer tikka')) return '🍢';
  if (n.includes('manchur')) return '🥟';
  if (n.includes('wing')) return '🍗';
  if (n.includes('butter chicken')) return '🍛';
  if (n.includes('paneer')) return '🧀';
  if (n.includes('dal')) return '🥘';
  if (n.includes('garlic naan')) return '🥖';
  if (n.includes('naan') || n.includes('roti') || n.includes('bread')) return '🫓';
  if (n.includes('biryani')) return '🍚';
  if (n.includes('rice')) return '🍚';
  if (n.includes('chai') || n.includes('tea')) return '☕';
  if (n.includes('coffee')) return '🥤';
  if (n.includes('juice') || n.includes('shake') || n.includes('cold')) return '🥤';
  if (n.includes('gulab') || n.includes('jamun') || n.includes('dessert') || n.includes('sweet')) return '🍮';
  if (n.includes('cake') || n.includes('pastry')) return '🍰';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('burger')) return '🍔';
  if (n.includes('momo')) return '🥟';
  if (n.includes('noodle') || n.includes('chow')) return '🍜';
  if (n.includes('sandwich')) return '🥪';
  if (n.includes('salad')) return '🥗';
  if (n.includes('soup')) return '🍲';
  if (n.includes('fish')) return '🐟';
  if (n.includes('egg')) return '🥚';
  if (n.includes('chicken') || n.includes('mutton')) return '🍗';
  return it.type === 'non-veg' ? '🍗' : '🍽️';
};

export default function POS() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({});
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('dine-in');
  const [tableId, setTableId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [bill, setBill] = useState(null);
  const cartRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.get('/categories'), api.get('/menu?available=true'), api.get('/tables'),
      api.get('/customers'), api.get('/settings'),
    ]).then(([c, m, t, cu, s]) => {
      setCategories(c.data); setItems(m.data); setTables(t.data); setCustomers(cu.data); setSettings(s.data);
    }).catch(() => {});
  }, []);

  const filtered = useMemo(() => items.filter((it) =>
    (cat === 'all' || it.category?._id === cat || it.category === cat) &&
    (it.name.toLowerCase().includes(search.toLowerCase()) || (it.category?.name || '').toLowerCase().includes(search.toLowerCase()))
  ), [items, cat, search]);

  const add = (item) => {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x._key === item._id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, {
        _key: item._id, menuItem: item._id, name: item.name, price: item.price,
        qty: 1, variant: '', addons: [], notes: '', station: item.station, taxPercent: item.taxPercent || 5, status: 'pending',
      }];
    });
  };
  const changeQty = (key, delta) => setCart((p) => p.map((x) => x._key === key ? { ...x, qty: x.qty + delta } : x).filter((x) => x.qty > 0));
  const setItemNote = (key, notes) => setCart((p) => p.map((x) => x._key === key ? { ...x, notes } : x));

  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const tax = cart.reduce((s, x) => s + x.price * x.qty * (x.taxPercent || 0) / 100, 0);
  const serviceCharge = subtotal * ((settings.serviceChargePercent || 0) / 100);
  const total = Math.max(0, subtotal + tax + serviceCharge - Number(discount || 0));

  const placeOrder = async (complete = false) => {
    if (!cart.length) return;
    if (orderType === 'dine-in' && !tableId) { alert('Please select a table for dine-in order'); return; }
    setSaving(true);
    try {
      const selectedTable = tables.find(t => t._id === tableId);
      const selectedCustomer = customers.find(c => c._id === customerId);
      const payload = {
        type: orderType,
        table: orderType === 'dine-in' && tableId ? tableId : null,
        tableName: selectedTable?.name || '',
        customer: customerId || null,
        customerName: selectedCustomer?.name || '',
        items: cart.map(({ _key, ...rest }) => rest),
        discount: Number(discount || 0),
        serviceChargePercent: settings.serviceChargePercent || 0,
        status: complete ? 'completed' : 'running',
        paymentStatus: complete ? 'paid' : 'unpaid',
        paymentMethod: complete ? paymentMethod : 'due',
        notes,
      };
      const { data } = await api.post('/orders', payload);
      setReceipt(data);
      if (data.bill) setBill(data.bill);
      setCart([]); setDiscount(0); setNotes(''); setTableId(''); setCustomerId(''); setCheckout(false);
      if (orderType === 'dine-in' && data.table) setTables((p) => p.map(t => t._id === data.table ? { ...t, status: 'occupied' } : t));
    } catch (e) { alert(e.response?.data?.message || 'Failed to create order'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">POS Billing</h1>
          <p className="page-sub">Fast order entry for dine-in, takeaway and delivery.</p>
        </div>
        <div className="header-actions">
          <div className="chip-row">
            {['dine-in', 'takeaway', 'delivery'].map(t => (
              <button key={t} className={'pill' + (orderType === t ? ' active' : '')} onClick={() => setOrderType(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="pos-layout">
        <div className="pos-menu">
          <div className="toolbar">
            <input className="input search-input" placeholder="Search menu items..." value={search} onChange={(e) => setSearch(e.target.value)} />
            {orderType === 'dine-in' && (
              <select className="input" style={{ maxWidth: 210 }} value={tableId} onChange={(e) => setTableId(e.target.value)} required>
                <option value="">Select Table *</option>
                {tables.filter(t => t.status === 'available' || t._id === tableId).map(t => <option key={t._id} value={t._id}>Table {t.name} Â· {t.floor}</option>)}
              </select>
            )}
            <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Walk-in Customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name}{c.phone ? ' Â· ' + c.phone : ''}</option>)}
            </select>
          </div>
          <div className="cat-pills">
            <button className={'pill' + (cat === 'all' ? ' active' : '')} onClick={() => setCat('all')}>All Items</button>
            {categories.map(c => <button key={c._id} className={'pill' + (cat === c._id ? ' active' : '')} onClick={() => setCat(c._id)}>{c.name}</button>)}
          </div>
          <div className="menu-grid">
            {filtered.map(it => (
              <div className="menu-card" key={it._id} onClick={() => add(it)} style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ width: '100%', height: 110, background: 'linear-gradient(180deg, var(--bg-soft), var(--surface))', display: 'grid', placeItems: 'center', fontSize: 46, borderBottom: '1px solid var(--line)' }}>
                  {foodIcon(it)}
                </div>
                <div style={{ padding: 12 }}>
                  <div className="name"><span className={'veg-dot' + (it.type === 'non-veg' ? ' non' : '')} />{it.name}</div>
                  <div className="meta">{it.category?.name} · {it.station}</div>
                  <div className="price">{inr(it.price)}</div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <div className="empty" style={{ gridColumn: '1/-1' }}>No items found. Add menu items in Menu section.</div>}
          </div>
        </div>

        <div className="pos-cart" ref={cartRef}>
          <div className="cart-header">
            <h3>Current Order Â· <span style={{ textTransform: 'capitalize' }}>{orderType}</span></h3>
            {orderType === 'dine-in' && tableId
              ? <span className="badge badge-blue" style={{ marginTop: 6 }}>Table {tables.find(t => t._id === tableId)?.name || ''}</span>
              : orderType === 'dine-in' && <span className="badge badge-yellow" style={{ marginTop: 6 }}>Select a table</span>}
          </div>
          <div className="cart-items">
            {cart.length === 0 ? <div className="empty">Cart is empty. Click a menu item to add.</div> : cart.map(x => (
              <div className="cart-item" key={x._key}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="ci-name">{x.name}</div>
                  <div className="ci-price">{inr(x.price)} Ã— {x.qty} = {inr(x.price * x.qty)}</div>
                  <input className="input" style={{ padding: '4px 8px', fontSize: 11, marginTop: 6 }} placeholder="Item note (optional)" value={x.notes} onChange={(e) => setItemNote(x._key, e.target.value)} />
                </div>
                <div className="qty-ctrl">
                  <button className="qty-btn" onClick={() => changeQty(x._key, -1)}>âˆ’</button>
                  <strong style={{ fontSize: 13 }}>{x.qty}</strong>
                  <button className="qty-btn" onClick={() => changeQty(x._key, 1)}>+</button>
                </div>
              </div>
            ))}
          </div>
          <div className="cart-totals">
            <div className="cart-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            <div className="cart-row"><span>Tax</span><span>{inr(tax)}</span></div>
            {serviceCharge > 0 && <div className="cart-row"><span>Service Charge</span><span>{inr(serviceCharge)}</span></div>}
            <div className="cart-row"><span>Discount (â‚¹)</span><input className="input" type="number" min="0" style={{ width: 90, padding: '4px 8px', textAlign: 'right' }} value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
            <div className="cart-row total"><span>Total</span><span>{inr(total)}</span></div>
          </div>
          <div className="cart-actions">
            <input className="input" placeholder="Order instructions (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <button className="btn btn-secondary" disabled={!cart.length || saving} onClick={() => placeOrder(false)}>Send to Kitchen (Running Order)</button>
            <button className="btn" disabled={!cart.length || saving} onClick={() => setCheckout(true)}>Bill &amp; Settle Â· {inr(total)}</button>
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

      {checkout && <div className="modal-backdrop" onClick={() => setCheckout(false)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Settle Bill</h3><button className="btn btn-secondary btn-sm" onClick={() => setCheckout(false)}>âœ•</button></div>
          <div className="modal-body">
            <div className="cart-row total" style={{ marginBottom: 16 }}><span>Payable</span><span>{inr(total)}</span></div>
            <div className="field"><label>Payment Mode</label>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option>
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setCheckout(false)}>Cancel</button>
              <button className="btn" disabled={saving} onClick={() => placeOrder(true)}>{saving ? 'Saving...' : 'Confirm Payment & Print Bill'}</button>
            </div>
          </div>
        </div>
      </div>}

      {receipt && !bill && <div className="modal-backdrop" onClick={() => setReceipt(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Order Created Â· {receipt.orderNo}</h3><button className="btn btn-secondary btn-sm" onClick={() => setReceipt(null)}>âœ•</button></div>
          <div className="modal-body">
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{settings.outletName || 'Restrosoft'}</div>
              <div className="muted" style={{ fontSize: 12 }}>{settings.address}</div>
              <div className="badge badge-green" style={{ marginTop: 10 }}>{receipt.status === 'completed' ? 'Paid' : 'Running / KOT Sent'}</div>
            </div>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>
              {receipt.items.map((it, i) => <tr key={i}><td>{it.name}{it.notes ? <div className="muted" style={{ fontSize: 11 }}>Note: {it.notes}</div> : null}</td><td>{it.qty}</td><td>{inr(it.price * it.qty)}</td></tr>)}
            </tbody></table></div>
            <div className="cart-totals" style={{ marginTop: 12 }}>
              <div className="cart-row"><span>Subtotal</span><span>{inr(receipt.subtotal)}</span></div>
              <div className="cart-row"><span>Tax</span><span>{inr(receipt.tax)}</span></div>
              {receipt.discount > 0 && <div className="cart-row"><span>Discount</span><span>-{inr(receipt.discount)}</span></div>}
              <div className="cart-row total"><span>Total</span><span>{inr(receipt.total)}</span></div>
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

