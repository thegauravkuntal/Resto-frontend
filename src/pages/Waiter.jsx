import { useEffect, useMemo, useState } from 'react';
import api from '../api';

const badgeOf = (s) => ({ running: 'badge-yellow', completed: 'badge-green', cancelled: 'badge-red' }[s] || 'badge-gray');
const itemBadge = (s) => ({ pending: 'badge-yellow', preparing: 'badge-blue', ready: 'badge-green', served: 'badge-green', cancelled: 'badge-red' }[s] || 'badge-gray');
const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export default function Waiter() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('tables');
  const [filterTable, setFilterTable] = useState('all');
  const [busy, setBusy] = useState(null);

  const load = () => api.get('/orders/waiter-view').then(r => setData(r.data)).catch(() => {});
  useEffect(() => { load(); const id = setInterval(load, 8000); return () => clearInterval(id); }, []);

  const markServed = async (orderId, itemId) => {
    setBusy(itemId);
    try { await api.patch(`/orders/${orderId}/kot-item`, { itemId, status: 'served' }); load(); }
    finally { setBusy(null); }
  };
  const markAllServed = async (order) => {
    setBusy(order._id);
    try {
      for (const it of order.items || []) {
        if (it.status !== 'served' && it.status !== 'cancelled') await api.patch(`/orders/${order._id}/kot-item`, { itemId: it._id, status: 'served' });
      }
      load();
    } finally { setBusy(null); }
  };

  const byTable = useMemo(() => {
    if (!data) return [];
    return (data.tables || []).map(t => ({
      table: t,
      orders: data.orders.filter(o => o.table === t._id || o.table?._id === t._id),
    }));
  }, [data]);

  const visibleOrders = useMemo(() => {
    if (!data) return [];
    return data.orders.filter(o => filterTable === 'all' || (o.table?._id || o.table) === filterTable);
  }, [data, filterTable]);

  if (!data) return <div className="card card-body">Loading orders...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Waiter View · Orders</h1>
          <p className="page-sub">Live order flow: kitne order aaye, kis table par, aur kya serve hona baaki hai.</p>
        </div>
        <button className="btn btn-secondary" onClick={load}>Refresh</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card accent"><div className="stat-label">Total Orders Today</div><div className="stat-value">{data.stats.totalOrders}</div><div className="stat-meta">{data.stats.tableOrders} dine-in table orders</div></div>
        <div className="stat-card"><div className="stat-label">Running Orders</div><div className="stat-value">{data.stats.running}</div><div className="stat-meta">Need service attention</div></div>
        <div className="stat-card"><div className="stat-label">Completed</div><div className="stat-value">{data.stats.completed}</div><div className="stat-meta">Billed &amp; settled</div></div>
        <div className="stat-card"><div className="stat-label">Tables With Orders</div><div className="stat-value">{byTable.filter(x => x.orders.some(o => o.status === 'running')).length} / {data.tables.length}</div><div className="stat-meta">Occupied / total tables</div></div>
      </div>

      <div className="toolbar chip-row">
        <button className={'pill' + (tab === 'tables' ? ' active' : '')} onClick={() => setTab('tables')}>Table-wise Orders</button>
        <button className={'pill' + (tab === 'all' ? ' active' : '')} onClick={() => setTab('all')}>All Orders List ({data.orders.length})</button>
        {tab === 'all' && <select className="input" value={filterTable} onChange={(e) => setFilterTable(e.target.value)}>
          <option value="all">All Tables</option>
          {data.tables.map(t => <option key={t._id} value={t._id}>{t.name} · {t.floor}</option>)}
        </select>}
      </div>

      {tab === 'tables' && <div className="kot-grid">
        {byTable.map(({ table, orders }) => {
          const active = orders.filter(o => o.status === 'running');
          return (
            <div className="kot-card" key={table._id}>
              <div className="kot-card-header">
                <div>
                  <div className="kot-order">Table {table.name}</div>
                  <div className="kot-meta">{table.floor} · {table.seats} seats · {orders.length} order{orders.length === 1 ? '' : 's'} today</div>
                </div>
                <span className={'badge ' + (table.status === 'occupied' ? 'badge-yellow' : table.status === 'reserved' ? 'badge-blue' : 'badge-green')}>{table.status}</span>
              </div>
              <div className="kot-items">
                {orders.length === 0 ? <div className="empty" style={{ padding: 14 }}>No orders on this table</div> : orders.map(o => (
                  <div key={o._id} style={{ padding: '10px 0', borderBottom: '1px dashed var(--dash)' }}>
                    <div className="split" style={{ justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: 12 }}>{o.orderNo} · {time(o.createdAt)}</strong>
                      <span className={'badge ' + badgeOf(o.status)}>{o.status}</span>
                    </div>
                    {(o.items || []).map((it, i) => <div className="kot-item" key={it._id || i} style={{ padding: '6px 0' }}>
                      <div>
                        <div className="kot-item-name">{it.qty} × {it.name}</div>
                        {it.notes && <div className="badge badge-gray" style={{ marginTop: 3 }}>Note: {it.notes}</div>}
                        <div className="muted" style={{ fontSize: 11 }}>{it.station}</div>
                      </div>
                      <div className="split">
                        <span className={'badge ' + itemBadge(it.status)}>{it.status}</span>
                        {o.status === 'running' && it.status !== 'served' && it.status !== 'cancelled' &&
                          <button className="btn btn-sm" disabled={busy === it._id} onClick={() => markServed(o._id, it._id)}>Serve</button>}
                      </div>
                    </div>)}
                    {o.status === 'running' && <>
                      {o.notes && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Order note: {o.notes}</div>}
                      <button className="btn btn-secondary btn-sm mt-16" disabled={busy === o._id} onClick={() => markAllServed(o)}>Mark All Served</button>
                    </>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>}

      {tab === 'all' && <div className="card">
        <div className="card-header"><div className="card-title">All Orders Today ({visibleOrders.length})</div></div>
        <div className="table-wrap"><table><thead><tr><th>Order / Time</th><th>Type</th><th>Table</th><th>Items</th><th>Status</th><th></th></tr></thead><tbody>
          {visibleOrders.map(o => <tr key={o._id}>
            <td><strong>{o.orderNo}</strong><div className="muted" style={{ fontSize: 11 }}>{time(o.createdAt)}</div></td>
            <td style={{ textTransform: 'capitalize' }}>{o.type}</td>
            <td>{o.tableName || o.table?.name ? <strong>{o.tableName || o.table?.name}</strong> : '—'}</td>
            <td style={{ maxWidth: 360 }}>
              {(o.items || []).map((it, i) => <div key={i} style={{ fontSize: 12 }}>
                {it.qty} × {it.name} <span className="muted">({it.status})</span>
                {it.notes && <div className="badge badge-gray" style={{ margin: '2px 0' }}>{it.notes}</div>}
              </div>)}
              {o.notes && <div className="muted" style={{ fontSize: 11 }}>Note: {o.notes}</div>}
            </td>
            <td><span className={'badge ' + badgeOf(o.status)}>{o.status}</span></td>
            <td>{o.status === 'running' && <button className="btn btn-sm" disabled={busy === o._id} onClick={() => markAllServed(o)}>Mark Served</button>}</td>
          </tr>)}
          {visibleOrders.length === 0 && <tr><td colSpan={6} className="empty">No orders yet today</td></tr>}
        </tbody></table></div>
      </div>}
    </div>
  );
}
