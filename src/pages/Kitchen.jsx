import { useEffect, useRef, useState } from 'react';
import api from '../api';
import { minutesAgo } from '../utils/format';

const COLUMNS = [
  { key: 'new', label: 'New', statuses: ['pending'], badge: 'badge-yellow' },
  { key: 'preparing', label: 'Preparing', statuses: ['preparing'], badge: 'badge-blue' },
  { key: 'ready', label: 'Ready', statuses: ['ready', 'served'], badge: 'badge-green' },
];

export default function Kitchen() {
  const [orders, setOrders] = useState([]);
  const [station, setStation] = useState('all');
  const [sound, setSound] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const known = useRef(new Set());

  const load = () => api.get('/orders?status=running').then(r => {
    const list = r.data || [];
    if (sound && known.current.size > 0 && list.some(o => !known.current.has(o._id))) beep();
    known.current = new Set(list.map(o => o._id));
    setOrders(list);
  }).catch(() => {});

  const beep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.2);
    } catch {}
  };

  useEffect(() => {
    load();
    const id = setInterval(() => { load(); setClock(Date.now()); }, 8000);
    return () => clearInterval(id);
  }, [sound]);

  const setItemStatus = async (orderId, itemId, status) => {
    await api.patch(`/orders/${orderId}/kot-item`, { itemId, status });
    load();
  };
  const setAllItems = async (o, status) => {
    for (const it of o.items) await api.patch(`/orders/${o._id}/kot-item`, { itemId: it._id, status });
    load();
  };
  const rejectTicket = async (o) => {
    const reason = prompt(`Reject ${o.kotNo || o.orderNo}? Reason:`, 'Item unavailable');
    if (!reason) return;
    for (const it of o.items) await api.patch(`/orders/${o._id}/kot-item`, { itemId: it._id, status: 'cancelled' });
    await api.patch(`/orders/${o._id}/status`, { status: 'cancelled', reason });
    load();
  };
  const printKot = (o) => {
    const w = window.open('', '_blank', 'width=420,height=700');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>KOT ${o.kotNo || o.orderNo}</title><style>
      body{font-family:Arial,sans-serif;font-size:14px;padding:16px;max-width:320px;margin:0 auto;color:#111}
      .h{text-align:center;border-bottom:2px dashed #333;padding-bottom:8px;margin-bottom:10px}
      .t{font-size:20px;font-weight:800}.row{display:flex;justify-content:space-between;margin:6px 0}
      .line{border-top:1px dashed #999;margin:10px 0}.sm{font-size:11px;color:#555}
      </style></head><body><div class="h"><div class="t">KOT</div><div>${o.kotNo || o.orderNo}</div>
      <div class="sm">${o.tableName || o.type} · ${o.guests || 0} guests · ${new Date(o.createdAt).toLocaleString('en-IN')}</div></div>
      ${o.items.map(i => `<div class="row"><span>${i.qty} × ${i.name}${i.variant && i.variant !== 'Regular' ? ' (' + i.variant + ')' : ''}</span></div>${i.notes ? '<div class="sm">' + i.notes + '</div>' : ''}`).join('')}
      <div class="line"></div><div class="sm">Waiter: ${o.waiter || '—'}</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300);}<\/script></body></html>`);
    w.document.close();
  };

  const stations = ['all', ...new Set(orders.flatMap(o => (o.items || []).map(i => i.station).filter(Boolean)))];
  const visible = orders.map(o => ({
    ...o,
    mins: minutesAgo(o.createdAt),
    items: (o.items || []).filter(i => station === 'all' || i.station === station),
  })).filter(o => o.items.length > 0 && (!overdueOnly || o.mins > 30));
  const colItems = (col) => visible.filter(o => {
    const sts = o.items.map(i => i.status || 'pending');
    if (col.key === 'new') return sts.some(s => s === 'pending');
    if (col.key === 'preparing') return !sts.some(s => s === 'pending') && sts.some(s => s === 'preparing');
    return sts.every(s => ['ready', 'served'].includes(s));
  });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Kitchen / KOT Display</h1><p className="page-sub">New, Preparing and Ready boards · station filter, overdue alerts &amp; item-level control.</p></div>
        <div className="header-actions">
          <button className={'pill' + (sound ? ' active' : '')} onClick={() => setSound(!sound)}>{sound ? '🔔 Sound On' : '🔕 Sound Off'}</button>
          <button className={'pill' + (overdueOnly ? ' active' : '')} onClick={() => setOverdueOnly(!overdueOnly)}>Overdue Only</button>
          <button className="btn btn-secondary btn-sm" onClick={load}>Refresh</button>
        </div>
      </div>
      <div className="toolbar chip-row" style={{ marginBottom: 16 }}>
        {stations.map(s => <button key={s} className={'pill' + (station === s ? ' active' : '')} onClick={() => setStation(s)}>{s === 'all' ? 'All Stations' : s}</button>)}
        <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }} data-clock={clock}>{visible.length} active ticket(s)</span>
      </div>

      <div className="kds-board">
        {COLUMNS.map(col => {
          const list = colItems(col);
          return <div className="kds-column" key={col.key}>
            <div className="kds-col-head"><strong>{col.label}</strong><span className="badge badge-gray">{list.length}</span></div>
            <div className="kds-col-body">
              {list.length === 0 && <div className="empty" style={{ padding: 20 }}>No {col.label.toLowerCase()} tickets</div>}
              {list.map(o => (
                <div className={'kot-card' + (o.mins > 30 ? ' kot-overdue' : '')} key={o._id}>
                  <div className="kot-card-header">
                    <div>
                      <div className="kot-order">{o.kotNo || o.orderNo}</div>
                      <div className="kot-meta">
                        {o.tableName ? `Table ${o.tableName}` : o.type} · {o.guests || 0} guests · {o.mins} min ago
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={'badge ' + (o.mins > 30 ? 'badge-red' : 'badge-yellow')}>{o.mins > 30 ? `Overdue ${o.mins}m` : 'On time'}</span>
                      <div className="muted" style={{ fontSize: 10, marginTop: 4 }}>{o.waiter || '—'}</div>
                    </div>
                  </div>
                  <div className="kot-items">
                    {o.items.map((it, idx) => <div className="kot-item" key={it._id || idx}>
                      <div>
                        <div className="kot-item-name">{it.qty} × {it.name}</div>
                        {it.variant && it.variant !== 'Regular' && <div className="muted" style={{ fontSize: 11 }}>{it.variant}</div>}
                        {it.addons?.length > 0 && <div className="muted" style={{ fontSize: 11 }}>+ {it.addons.map(a => a.name).join(', ')}</div>}
                        {it.notes && <div className="badge badge-gray" style={{ marginTop: 4 }}>{it.notes}</div>}
                        <div className="muted" style={{ fontSize: 11 }}>{it.station}</div>
                      </div>
                      <select className="input" style={{ width: 118, padding: '6px 8px', fontSize: 12 }} value={it.status || 'pending'} onChange={(e) => setItemStatus(o._id, it._id, e.target.value)}>
                        <option value="pending">Pending</option>
                        <option value="preparing">Preparing</option>
                        <option value="ready">Ready</option>
                        <option value="served">Served</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>)}
                  </div>
                  <div className="kot-footer">
                    <button className="btn btn-secondary btn-sm" onClick={() => printKot(o)}>KOT</button>
                    {col.key !== 'ready' && <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => setAllItems(o, col.key === 'new' ? 'preparing' : 'ready')}>
                      {col.key === 'new' ? 'Approve / Start' : 'Mark Ready'}
                    </button>}
                    {col.key === 'new' && <button className="btn btn-danger btn-sm" onClick={() => rejectTicket(o)}>Reject</button>}
                    {col.key === 'ready' && <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => setAllItems(o, 'served')}>Mark Served</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>;
        })}
      </div>
    </div>
  );
}
