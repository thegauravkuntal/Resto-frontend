import { useEffect, useState } from 'react';
import api from '../api';
import BillModal from '../components/BillModal';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const badge = (s) => s === 'completed' || s === 'paid' ? 'badge-green' : s === 'cancelled' ? 'badge-red' : s === 'running' ? 'badge-yellow' : 'badge-blue';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [payMethod, setPayMethod] = useState('cash');
  const [bill, setBill] = useState(null);

  const load = () => api.get('/orders').then(r => setOrders(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const settle = async (id) => {
    const { data } = await api.patch(`/orders/${id}/status`, { status: 'completed', paymentStatus: 'paid', paymentMethod: payMethod });
    setSelected(null); load();
    if (data.bill) setBill(data.bill);
  };
  const reprint = async (id) => {
    try { const { data } = await api.get(`/orders/${id}/bill`); setBill(data); }
    catch (e) { alert(e.response?.data?.message || 'Bill not available'); }
  };
  const cancel = async (id) => {
    if (!confirm('Cancel this order?')) return;
    await api.patch(`/orders/${id}/status`, { status: 'cancelled' }); load();
  };

  const filtered = orders.filter(o =>
    (filter === 'all' || o.status === filter) &&
    (!search || o.orderNo.toLowerCase().includes(search.toLowerCase()) || (o.tableName || o.table?.name || '').toLowerCase().includes(search.toLowerCase()) || (o.customerName || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Orders</h1><p className="page-sub">Running orders, billing history and settlements.</p></div>
        <button className="btn btn-secondary" onClick={load}>Refresh</button>
      </div>
      <div className="toolbar">
        <input className="input search-input" placeholder="Search order no / table / customer" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All Orders</option><option value="running">Running</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div className="card">
        <div className="table-wrap"><table>
          <thead><tr><th>Order No</th><th>Type</th><th>Table / Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.map(o => <tr key={o._id}>
              <td><strong>{o.orderNo}</strong><div className="muted" style={{ fontSize: 11 }}>{new Date(o.createdAt).toLocaleString('en-IN')}</div></td>
              <td style={{ textTransform: 'capitalize' }}>{o.type}</td>
              <td>{o.tableName || o.table?.name ? <strong>{o.tableName || o.table?.name}</strong> : '—'}{o.customerName ? <div className="muted" style={{ fontSize: 11 }}>{o.customerName}</div> : null}</td>
              <td>{o.items?.length || 0}</td>
              <td><strong>{inr(o.total)}</strong></td>
              <td><span className={'badge ' + badge(o.status)}>{o.status}</span></td>
              <td><span className={'badge ' + badge(o.paymentStatus)}>{o.paymentStatus} {o.paymentStatus === 'paid' ? '· ' + o.paymentMethod : ''}</span></td>
              <td><div className="split">
                <button className="btn btn-secondary btn-sm" onClick={() => { setSelected(o); setPayMethod(o.paymentMethod || 'cash'); }}>View</button>
                {o.status === 'running' && <button className="btn btn-sm" onClick={() => { setSelected(o); setPayMethod('cash'); }}>Settle</button>}
                {o.status === 'completed' && <button className="btn btn-secondary btn-sm" onClick={() => reprint(o._id)}>🖨 Bill</button>}
              </div></td>
            </tr>)}
            {filtered.length === 0 && <tr><td colSpan={8} className="empty">No orders yet. Create one in POS Billing.</td></tr>}
          </tbody>
        </table></div>
      </div>

      {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>{selected.orderNo}</h3><button className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>✕</button></div>
          <div className="modal-body">
            <div className="chip-row mb-16">
              <span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>{selected.type}</span>
              {(selected.tableName || selected.table?.name) && <span className="badge badge-blue">Table {selected.tableName || selected.table?.name}</span>}
              <span className={'badge ' + badge(selected.status)}>{selected.status}</span>
            </div>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>KOT</th></tr></thead><tbody>
              {selected.items?.map((it, i) => <tr key={i}>
                <td>{it.name}{it.notes ? <div className="muted" style={{ fontSize: 11 }}>{it.notes}</div> : null}</td>
                <td>{it.qty}</td><td>{inr(it.price)}</td>
                <td><span className="badge badge-gray">{it.status}</span></td>
              </tr>)}
            </tbody></table></div>
            <div className="cart-totals">
              <div className="cart-row"><span>Subtotal</span><span>{inr(selected.subtotal)}</span></div>
              <div className="cart-row"><span>Tax</span><span>{inr(selected.tax)}</span></div>
              <div className="cart-row"><span>Discount</span><span>-{inr(selected.discount)}</span></div>
              <div className="cart-row total"><span>Total</span><span>{inr(selected.total)}</span></div>
            </div>
            {selected.status === 'running' && <>
              <div className="field mt-16"><label>Payment Method</label>
                <select className="input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                  <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option>
                </select>
              </div>
              <div className="form-actions">
                <button className="btn btn-danger" onClick={() => cancel(selected._id)}>Cancel Order</button>
                <button className="btn" onClick={() => settle(selected._id)}>Settle &amp; Complete</button>
              </div>
            </>}
            {selected.status === 'completed' && <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => reprint(selected._id)}>🖨 Reprint Bill</button>
            </div>}
          </div>
        </div>
      </div>}

      {bill && <BillModal bill={bill} onClose={() => setBill(null)} />}
    </div>
  );
}
