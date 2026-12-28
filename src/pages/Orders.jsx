import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import BillModal from '../components/BillModal';
import { dateTimeStr, inr, round2, statusBadge } from '../utils/format';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState({});
  const [filter, setFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [payFilter, setPayFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [settleMode, setSettleMode] = useState(false);
  const [payments, setPayments] = useState([{ method: 'cash', amount: '', ref: '' }]);
  const [transferTo, setTransferTo] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [bill, setBill] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    Promise.all([api.get('/orders'), api.get('/tables'), api.get('/settings')])
      .then(([o, t, s]) => { setOrders(o.data); setTables(t.data); setSettings(s.data || {}); }).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const refreshSelected = async (id) => {
    try { const { data } = await api.get(`/orders/${id}`); setSelected(data); load(); } catch {}
  };

  const openSettle = (o) => {
    setSelected(o); setSettleMode(true);
    setPayments([{ method: 'cash', amount: String(o.balance || o.total || 0), ref: '' }]);
    setError('');
  };

  const submitSettlement = async () => {
    if (!selected) return;
    setSaving(true); setError('');
    try {
      const { data } = await api.patch(`/orders/${selected._id}/payments`, {
        payments: payments.filter(p => Number(p.amount) > 0).map(p => ({ method: p.method, amount: Number(p.amount), ref: p.ref || '' })),
      });
      setSettleMode(false); setSelected(null); load();
      if (data.bill) setBill(data.bill);
    } catch (e) { setError(e.response?.data?.message || 'Settlement failed'); }
    finally { setSaving(false); }
  };

  const reprint = async (id) => {
    try { const { data } = await api.get(`/orders/${id}/bill`); setBill(data); }
    catch (e) { setError(e.response?.data?.message || 'Bill not available'); }
  };
  const cancel = async (o) => {
    const reason = cancelReason.trim() || prompt('Cancellation reason:', 'Guest cancelled');
    if (!reason) return;
    setSaving(true);
    try {
      await api.patch(`/orders/${o._id}/status`, { status: 'cancelled', reason });
      setSelected(null); setCancelReason(''); load();
    } catch (e) { setError(e.response?.data?.message || 'Cancel failed'); }
    finally { setSaving(false); }
  };
  const transfer = async (o) => {
    if (!transferTo) return;
    if (!confirm('Confirm table transfer for this order?')) return;
    await api.patch(`/orders/${o._id}/table`, { table: transferTo });
    setTransferTo(''); refreshSelected(o._id);
  };
  const printKot = (o) => {
    const w = window.open('', '_blank', 'width=420,height=700');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>KOT ${o.kotNo || o.orderNo}</title><style>
      body{font-family:Arial,sans-serif;font-size:14px;padding:16px;max-width:320px;margin:0 auto;color:#111}
      .h{text-align:center;border-bottom:2px dashed #333;padding-bottom:8px;margin-bottom:10px}
      .t{font-size:20px;font-weight:800}.row{display:flex;justify-content:space-between;margin:6px 0}
      .line{border-top:1px dashed #999;margin:10px 0}.sm{font-size:11px;color:#555}
      </style></head><body>
      <div class="h"><div class="t">KOT</div><div>${settings.outletName || 'Restrosoft'}</div>
      <div class="sm">${o.kotNo || o.orderNo} · ${dateTimeStr(o.createdAt)}</div>
      <div class="sm">${o.type}${o.tableName ? ' · Table ' + o.tableName : ''}${o.guests ? ' · ' + o.guests + ' guests' : ''}</div></div>
      ${(o.items || []).map(i => `<div class="row"><span>${i.qty} × ${i.name}${i.variant && i.variant !== 'Regular' ? ' (' + i.variant + ')' : ''}${i.addons?.length ? '<div class="sm">+ ' + i.addons.map(a => a.name).join(', ') + '</div>' : ''}${i.notes ? '<div class="sm">Note: ' + i.notes + '</div>' : ''}</span></div>`).join('')}
      <div class="line"></div><div class="sm">Waiter: ${o.waiter || '—'}</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300);}<\/script></body></html>`);
    w.document.close();
  };

  const filtered = orders.filter(o =>
    (filter === 'all' || o.status === filter) &&
    (typeFilter === 'all' || o.type === typeFilter) &&
    (payFilter === 'all' || o.paymentMethod === payFilter || o.paymentStatus === payFilter) &&
    (!search || [o.orderNo, o.tableName, o.customerName, o.waiter, o.billNo].some(v => String(v || '').toLowerCase().includes(search.toLowerCase())))
  );
  const counts = {
    all: orders.length,
    running: orders.filter(o => o.status === 'running').length,
    completed: orders.filter(o => o.status === 'completed').length,
    unpaid: orders.filter(o => o.paymentStatus !== 'paid' && o.status !== 'cancelled').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  };
  const paymentModes = settings.paymentModes?.length ? settings.paymentModes : ['cash', 'upi', 'card', 'wallet', 'credit', 'complimentary'];
  const paymentTotal = round2(payments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const balance = selected ? round2(Math.max(0, (selected.balance || selected.total || 0) - paymentTotal)) : 0;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Orders &amp; Billing</h1><p className="page-sub">Running KOTs, settlements, table transfers, reprints and voids.</p></div>
        <div className="header-actions">
          <Link className="btn" to="/pos">+ New Order</Link>
          <button className="btn btn-secondary" onClick={load}>Refresh</button>
        </div>
      </div>

      <div className="mini-count-row">
        {Object.entries({ all: 'Total Orders', running: 'Running / KOT', completed: 'Completed', unpaid: 'Unpaid / Due', cancelled: 'Cancelled' }).map(([k, label]) => (
          <button key={k} className={'mini-count' + (filter === k ? ' active' : '')} onClick={() => setFilter(k)}>
            <span>{counts[k] || 0}</span><small>{label}</small>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input className="input search-input" placeholder="Search order no / bill no / table / customer / waiter" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All Types</option><option value="dine-in">Dine-in</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option><option value="online">Online</option>
        </select>
        <select className="input" value={payFilter} onChange={(e) => setPayFilter(e.target.value)}>
          <option value="all">All Payments</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option>
          {paymentModes.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="card">
        <div className="table-wrap"><table>
          <thead><tr><th>Order / KOT</th><th>Type</th><th>Table / Customer</th><th>Waiter</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.map(o => <tr key={o._id}>
              <td><strong>{o.orderNo}</strong><div className="muted" style={{ fontSize: 11 }}>{o.kotNo} · {dateTimeStr(o.createdAt)}</div></td>
              <td style={{ textTransform: 'capitalize' }}>{o.type}</td>
              <td>{o.tableName ? <strong>Table {o.tableName}</strong> : '—'}{o.customerName ? <div className="muted" style={{ fontSize: 11 }}>{o.customerName}</div> : null}{o.guests ? <div className="muted" style={{ fontSize: 11 }}>{o.guests} guests</div> : null}</td>
              <td>{o.waiter || '—'}</td>
              <td>{o.items?.length || 0}</td>
              <td><strong>{inr(o.total)}</strong>{o.discount > 0 && <div className="muted" style={{ fontSize: 10 }}>Disc {inr(o.discount)}</div>}</td>
              <td><span className={'badge ' + statusBadge(o.status)}>{o.status}</span></td>
              <td><span className={'badge ' + statusBadge(o.paymentStatus)}>{o.paymentStatus}</span>{o.paymentMethod && o.paymentMethod !== 'due' && <div className="muted" style={{ fontSize: 10, textTransform: 'capitalize' }}>{o.paymentMethod}</div>}</td>
              <td><div className="split">
                <button className="btn btn-secondary btn-sm" onClick={() => { setSelected(o); setSettleMode(false); setError(''); }}>View</button>
                {o.status === 'running' && <button className="btn btn-sm" onClick={() => openSettle(o)}>Settle</button>}
                {o.status === 'completed' && <button className="btn btn-secondary btn-sm" onClick={() => reprint(o._id)}>🖨 Bill</button>}
                <button className="btn btn-secondary btn-sm" title="Print KOT" onClick={() => printKot(o)}>KOT</button>
              </div></td>
            </tr>)}
            {filtered.length === 0 && <tr><td colSpan={9} className="empty">No orders match your filters. Create one in POS Billing.</td></tr>}
          </tbody>
        </table></div>
      </div>

      {selected && <div className="modal-backdrop" onClick={() => { setSelected(null); setSettleMode(false); }}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>{selected.orderNo} · {selected.billNo || selected.kotNo || 'Draft'}</h3><button className="btn btn-secondary btn-sm" onClick={() => { setSelected(null); setSettleMode(false); }}>✕</button></div>
          <div className="modal-body">
            <div className="chip-row mb-16">
              <span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{selected.type}</span>
              {selected.tableName && <span className="badge badge-blue">Table {selected.tableName}</span>}
              {selected.guests > 0 && <span className="badge badge-gray">{selected.guests} guests</span>}
              <span className={'badge ' + statusBadge(selected.status)}>{selected.status}</span>
              <span className={'badge ' + statusBadge(selected.paymentStatus)}>{selected.paymentStatus}</span>
              <span className="muted" style={{ fontSize: 12, alignSelf: 'center' }}>Waiter: {selected.waiter || '—'} · {dateTimeStr(selected.createdAt)}</span>
            </div>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Variant / Add-ons</th><th>Qty</th><th>Rate</th><th>Amount</th><th>KOT</th></tr></thead><tbody>
              {selected.items?.map((it, i) => <tr key={i}>
                <td>{it.name}{it.notes ? <div className="muted" style={{ fontSize: 11 }}>{it.notes}</div> : null}</td>
                <td className="muted" style={{ fontSize: 11 }}>{[it.variant, ...(it.addons || []).map(a => '+ ' + a.name)].filter(x => x && x !== 'Regular').join(', ') || '—'}</td>
                <td>{it.qty}</td><td>{inr(it.price)}</td><td>{inr(it.price * it.qty - Number(it.itemDiscount || 0))}</td>
                <td><span className={'badge ' + statusBadge(it.status)}>{it.status}</span></td>
              </tr>)}
            </tbody></table></div>
            <div className="cart-totals">
              <div className="cart-row"><span>Subtotal</span><span>{inr(selected.subtotal)}</span></div>
              <div className="cart-row"><span>Tax (CGST {inr(selected.cgst, 2)} + SGST {inr(selected.sgst, 2)})</span><span>{inr(selected.tax, 2)}</span></div>
              {selected.serviceCharge > 0 && <div className="cart-row"><span>Service Charge</span><span>{inr(selected.serviceCharge)}</span></div>}
              {selected.discount > 0 && <div className="cart-row"><span>Discount {selected.coupon ? `(${selected.coupon})` : ''}</span><span>-{inr(selected.discount)}</span></div>}
              {selected.tip > 0 && <div className="cart-row"><span>Tip</span><span>{inr(selected.tip)}</span></div>}
              {selected.roundOff ? <div className="cart-row"><span>Round Off</span><span>{selected.roundOff > 0 ? '+' : ''}{selected.roundOff}</span></div> : null}
              <div className="cart-row total"><span>Total</span><span>{inr(selected.total)}</span></div>
              {selected.payments?.length > 0 && <div className="cart-row"><span>Paid ({selected.payments.map(p => `${p.method}: ${inr(p.amount)}`).join(' + ')})</span><span>{inr(selected.paid)}</span></div>}
              {selected.change > 0 && <div className="cart-row"><span>Change Returned</span><span>{inr(selected.change)}</span></div>}
              {selected.status === 'running' && <div className="cart-row"><span>Balance Due</span><span className="danger-text">{inr(selected.balance ?? selected.total)}</span></div>}
            </div>

            {selected.status === 'running' && !settleMode && <div className="form-grid" style={{ marginTop: 14 }}>
              <div className="field"><label>Transfer Table</label>
                <div className="split">
                  <select className="input" value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
                    <option value="">Select table</option>
                    {tables.filter(t => t.status === 'available').map(t => <option key={t._id} value={t._id}>{t.name} · {t.floor}</option>)}
                  </select>
                  <button className="btn btn-secondary btn-sm" disabled={!transferTo} onClick={() => transfer(selected)}>Transfer</button>
                </div>
              </div>
              <div className="field"><label>Cancel / Void Order</label>
                <div className="split">
                  <input className="input" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason (required)" />
                  <button className="btn btn-danger btn-sm" onClick={() => cancel(selected)}>Void</button>
                </div>
              </div>
            </div>}

            {settleMode && selected.status === 'running' && <>
              <div className="section-label" style={{ marginTop: 16, marginBottom: 8 }}>Settlement · Balance {inr(selected.balance ?? selected.total)}</div>
              {payments.map((p, i) => (
                <div className="payment-row" key={i}>
                  <select className="input" value={p.method} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, method: e.target.value } : x))}>
                    {paymentModes.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <input className="input" type="number" min="0" placeholder="Amount" value={p.amount} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
                  <input className="input" placeholder="Ref / UTR" value={p.ref} onChange={(e) => setPayments(prev => prev.map((x, j) => j === i ? { ...x, ref: e.target.value } : x))} />
                  {payments.length > 1 && <button className="btn btn-danger btn-sm" onClick={() => setPayments(prev => prev.filter((_, j) => j !== i))}>✕</button>}
                </div>
              ))}
              <div className="split" style={{ marginTop: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setPayments(prev => [...prev, { method: 'upi', amount: '', ref: '' }])}>+ Add Split</button>
                <button className="btn btn-secondary btn-sm" onClick={() => setPayments([{ method: 'cash', amount: String(selected.balance ?? selected.total), ref: '' }])}>Full Balance</button>
                <span style={{ marginLeft: 'auto', alignSelf: 'center' }} className={balance > 0.5 ? 'danger-text' : 'success-text'}>{balance > 0.5 ? `Short ${inr(balance)}` : 'Ready to settle'}</span>
              </div>
              {error && <div className="alert-error" style={{ marginTop: 10 }}>{error}</div>}
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setSettleMode(false)}>Back</button>
                <button className="btn" disabled={saving || balance > 0.5} onClick={submitSettlement}>{saving ? 'Saving...' : 'Confirm Payment & Print Bill'}</button>
              </div>
            </>}

            {!settleMode && <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => printKot(selected)}>Print KOT</button>
              {selected.status === 'completed' && <button className="btn btn-secondary" onClick={() => reprint(selected._id)}>Reprint Bill</button>}
              {selected.status === 'running' && <button className="btn" onClick={() => { setSettleMode(true); setPayments([{ method: 'cash', amount: String(selected.balance ?? selected.total), ref: '' }]); }}>Settle Bill</button>}
            </div>}
          </div>
        </div>
      </div>}

      {bill && <BillModal bill={bill} onClose={() => setBill(null)} />}
    </div>
  );
}
