import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [floor, setFloor] = useState('all');
  const load = () => api.get('/tables').then(r => setTables(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const floors = ['all', ...new Set(tables.map(t => t.floor))];
  const visible = tables.filter(t => floor === 'all' || t.floor === floor);

  const setStatus = async (id, status) => {
    await api.put(`/tables/${id}`, { status, currentOrder: status === 'available' ? null : undefined });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Table &amp; Order Management</h1><p className="page-sub">Floor layout, running table orders and status.</p></div>
        <Link className="btn" to="/pos">+ New Table Order</Link>
      </div>
      <div className="toolbar chip-row">
        {floors.map(f => <button key={f} className={'pill' + (floor === f ? ' active' : '')} onClick={() => setFloor(f)}>{f === 'all' ? 'All Floors' : f}</button>)}
      </div>
      <div className="table-grid">
        {visible.map(t => <div className={'table-card ' + t.status} key={t._id}>
          <div className="t-name">{t.name}</div>
          <div className="t-meta">{t.floor} · {t.seats} seats</div>
          <div className="t-status"><span className={'badge ' + (t.status === 'available' ? 'badge-green' : t.status === 'occupied' ? 'badge-yellow' : 'badge-blue')}>{t.status}</span></div>
          {t.currentOrder && <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>Order: {t.currentOrder.orderNo}</div>}
          <div className="split" style={{ justifyContent: 'center', marginTop: 12 }}>
            {t.status === 'occupied'
              ? <Link className="btn btn-sm" to="/orders">Open Order</Link>
              : <button className="btn btn-secondary btn-sm" onClick={() => setStatus(t._id, 'occupied')}>Mark Occupied</button>}
            {t.status !== 'available' && <button className="btn btn-secondary btn-sm" onClick={() => setStatus(t._id, 'available')}>Free</button>}
          </div>
        </div>)}
      </div>
    </div>
  );
}
