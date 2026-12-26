import { useEffect, useState } from 'react';
import api from '../api';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const sources = ['all', 'Zomato', 'Swiggy', 'Website'];

export default function OnlineOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [source, setSource] = useState('all');

  const load = () => api.get('/online-orders').then(r => setOrders(r.data || [])).catch(() => setOrders([]));
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => { await api.patch(`/online-orders/${id}/status`, { status }); load(); };
  const visible = orders.filter(o => (filter === 'all' || o.status === filter) && (source === 'all' || o.source === source));
  const counts = {
    new: orders.filter(o => o.status === 'new').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    ready: orders.filter(o => o.status === 'ready').length,
    completed: orders.filter(o => o.status === 'completed').length,
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Online Orders</h1><p className="page-sub">Central view for Zomato, Swiggy, and website orders — accept, prepare, and track status.</p></div>
      </div>

      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">New Orders</div><div className="stat-value">{counts.new}</div><div className="stat-meta">Waiting for acceptance</div></div>
        <div className="stat-card accent"><div className="stat-label">Preparing</div><div className="stat-value">{counts.preparing}</div><div className="stat-meta">In kitchen</div></div>
        <div className="stat-card"><div className="stat-label">Ready</div><div className="stat-value">{counts.ready}</div><div className="stat-meta">Ready for pickup/delivery</div></div>
        <div className="stat-card"><div className="stat-label">Completed</div><div className="stat-value">{counts.completed}</div><div className="stat-meta">Delivered / picked up</div></div>
      </div>

      <div className="toolbar chip-row">
        {['all', 'new', 'preparing', 'ready', 'completed', 'cancelled'].map(s => <button key={s} className={'pill' + (filter === s ? ' active' : '')} onClick={() => setFilter(s)}>{s === 'all' ? 'All Status' : s}</button>)}
        <span style={{ width: 1, height: 24, background: 'var(--line)', margin: '0 4px' }} />
        {sources.map(s => <button key={s} className={'pill' + (source === s ? ' active' : '')} onClick={() => setSource(s)}>{s === 'all' ? 'All Channels' : s}</button>)}
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">Online Order Queue ({visible.length})</div></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Order</th><th>Channel</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {visible.map(o => <tr key={o._id}>
              <td><strong>{o.orderNo}</strong><div className="muted" style={{ fontSize: 11 }}>{new Date(o.createdAt).toLocaleString('en-IN')}</div></td>
              <td><span className={'badge ' + (o.source === 'Zomato' ? 'badge-red' : o.source === 'Swiggy' ? 'badge-yellow' : 'badge-blue')}>{o.source}</span></td>
              <td>{o.customerName}<div className="muted" style={{ fontSize: 11 }}>{o.phone || ''}</div></td>
              <td style={{ minWidth: 180 }}>{(o.items || []).map(i => `${i.qty}x ${i.name}`).join(', ')}</td>
              <td><strong>{inr(o.total)}</strong></td>
              <td><span className="badge badge-gray">{o.paymentMethod}</span></td>
              <td><span className={'badge ' + (o.status === 'completed' ? 'badge-green' : o.status === 'cancelled' ? 'badge-red' : o.status === 'new' ? 'badge-blue' : 'badge-yellow')}>{o.status}</span></td>
              <td><div className="split" style={{ flexWrap: 'wrap' }}>
                {o.status === 'new' && <button className="btn btn-sm" onClick={() => setStatus(o._id, 'preparing')}>Accept</button>}
                {o.status === 'preparing' && <button className="btn btn-sm" onClick={() => setStatus(o._id, 'ready')}>Mark Ready</button>}
                {o.status === 'ready' && <button className="btn btn-sm" onClick={() => setStatus(o._id, 'completed')}>Complete</button>}
                {(o.status === 'new' || o.status === 'preparing') && <button className="btn btn-danger btn-sm" onClick={() => setStatus(o._id, 'cancelled')}>Cancel</button>}
              </div></td>
            </tr>)}
            {visible.length === 0 && <tr><td colSpan={8} className="empty">No online orders for this filter.</td></tr>}
          </tbody>
        </table></div>
      </div>
    </div>
  );
}
