import { useEffect, useState } from 'react';
import api from '../api';

export default function Kitchen() {
  const [orders, setOrders] = useState([]);
  const [station, setStation] = useState('all');
  const load = () => api.get('/orders?status=running').then(r => setOrders(r.data)).catch(() => {});
  useEffect(() => { load(); const id = setInterval(load, 8000); return () => clearInterval(id); }, []);

  const setItemStatus = async (orderId, itemId, status) => {
    await api.patch(`/orders/${orderId}/kot-item`, { itemId, status });
    load();
  };

  const stations = [...new Set(['all', ...orders.flatMap(o => (o.items || []).map(i => i.station).filter(Boolean))])];
  const visible = orders.map(o => ({ ...o, items: (o.items || []).filter(i => station === 'all' || i.station === station) })).filter(o => o.items.length > 0);
  const minutesAgo = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 60000);

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Kitchen Display / KOT</h1><p className="page-sub">Station-wise live kitchen queue and preparation status.</p></div>
        <div className="header-actions">
          <div className="chip-row">
            {stations.map(s => <button key={s} className={'pill' + (station === s ? ' active' : '')} onClick={() => setStation(s)}>{s}</button>)}
          </div>
          <button className="btn btn-secondary btn-sm" onClick={load}>Refresh</button>
        </div>
      </div>
      <div className="kot-grid">
        {visible.map(o => (
          <div className="kot-card" key={o._id}>
            <div className="kot-card-header">
              <div>
                <div className="kot-order">{o.orderNo}</div>
                <div className="kot-meta">{o.tableName || o.table?.name || o.type} · {minutesAgo(o.createdAt)} min ago</div>
              </div>
              <span className="badge badge-yellow">{o.kotStatus}</span>
            </div>
            <div className="kot-items">
              {o.items.map((it, idx) => <div className="kot-item" key={it._id || idx}>
                <div>
                  <div className="kot-item-name">{it.qty} × {it.name}</div>
                  {it.notes && <div className="badge badge-gray" style={{ marginTop: 4 }}>{it.notes}</div>}
                  <div className="muted" style={{ fontSize: 11 }}>{it.station}</div>
                </div>
                <select className="input" style={{ width: 120, padding: '6px 8px', fontSize: 12 }} value={it.status} onChange={(e) => setItemStatus(o._id, it._id, e.target.value)}>
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="served">Served</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>)}
            </div>
            <div className="kot-footer">
              <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => window.print()}>Reprint KOT</button>
              <button className="btn btn-sm" style={{ flex: 1 }} onClick={async () => {
                for (const it of o.items) await api.patch(`/orders/${o._id}/kot-item`, { itemId: it._id, status: 'ready' });
                load();
              }}>Mark All Ready</button>
            </div>
          </div>
        ))}
        {visible.length === 0 && <div className="card card-body empty">No active kitchen tickets.</div>}
      </div>
    </div>
  );
}
