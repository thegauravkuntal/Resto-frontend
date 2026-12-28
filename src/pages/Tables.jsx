import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { minutesAgo, qrSvgPathSafe } from '../utils/tablesHelpers';

const STATUS_LABEL = { available: 'Free', occupied: 'Occupied', reserved: 'Reserved', billing: 'Billing' };
const STATUS_BADGE = { available: 'badge-green', occupied: 'badge-yellow', reserved: 'badge-blue', billing: 'badge-red' };

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [floor, setFloor] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [qrTable, setQrTable] = useState(null);
  const [settings, setSettings] = useState({});
  const [actionModal, setActionModal] = useState(null);
  const [target, setTarget] = useState('');
  const [guests, setGuests] = useState(2);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => Promise.all([api.get('/tables'), api.get('/orders'), api.get('/settings')])
    .then(([t, o, s]) => { setTables(t.data); setOrders(o.data); setSettings(s.data || {}); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const floors = ['all', ...new Set(tables.map(t => t.floor))];
  const visible = tables.filter(t => (floor === 'all' || t.floor === floor) && (statusFilter === 'all' || t.status === statusFilter));
  const counts = {
    total: tables.length,
    available: tables.filter(t => t.status === 'available').length,
    occupied: tables.filter(t => t.status === 'occupied').length,
    reserved: tables.filter(t => t.status === 'reserved').length,
    billing: tables.filter(t => t.status === 'billing').length,
  };

  const setStatus = async (id, status, extra = {}) => {
    try {
      await api.put(`/tables/${id}/action`, { status, ...extra });
      load(); setActionModal(null); setError('');
    } catch (e) { setError(e.response?.data?.message || 'Action failed'); }
  };

  const orderOf = (t) => orders.find(o => o._id === t.currentOrder) || orders.find(o => o.table === t._id && o.status === 'running');

  const mergeTables = async () => {
    if (!actionModal || !target) return;
    const source = actionModal;
    const sourceOrder = orderOf(source);
    const targetOrder = orderOf(tables.find(t => t._id === target));
    if (!sourceOrder || !targetOrder) { setError('Both tables must have running orders to merge'); return; }
    if (!confirm(`Merge ${source.name} (${sourceOrder.orderNo}) into ${tables.find(t => t._id === target)?.name} (${targetOrder.orderNo})?`)) return;
    try {
      await api.post(`/orders/${sourceOrder._id}/merge`, { targetOrderId: targetOrder._id });
      load(); setActionModal(null); setError('');
    } catch (e) { setError(e.response?.data?.message || 'Merge failed'); }
  };

  const transferOrder = async () => {
    if (!actionModal || !target) return;
    const o = orderOf(actionModal);
    if (!o) { setError('No running order on this table'); return; }
    if (!confirm(`Transfer ${o.orderNo} to ${tables.find(t => t._id === target)?.name}?`)) return;
    await api.patch(`/orders/${o._id}/table`, { table: target });
    load(); setActionModal(null);
  };

  const qrLink = (t) => `${window.location.origin}/menu?table=${encodeURIComponent(t.name)}&tableId=${encodeURIComponent(t._id)}`;
  const qr = qrTable ? qrSvgPathSafe(qrLink(qrTable)) : null;

  const printQr = () => {
    const el = document.getElementById('qr-print-area');
    if (!el) return window.print();
    const w = window.open('', '_blank', 'width=520,height=700');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Table QR - ${qrTable?.name || ''}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#1A1A1A}.card{max-width:360px;margin:0 auto;border:2px solid #7A1F2B;border-radius:18px;padding:28px;text-align:center}.brand{font-size:13px;letter-spacing:1px;color:#7A1F2B;font-weight:700;text-transform:uppercase}.outlet{font-size:24px;font-weight:800;margin:8px 0 4px}.table{font-size:34px;font-weight:800;margin:14px 0;color:#5E1620}.meta{color:#696969;margin-bottom:14px}.link{font-size:10px;color:#696969;word-break:break-all;margin-top:10px}.foot{margin-top:14px;font-size:13px;color:#7A1F2B;font-weight:600}</style>
      </head><body>${el.innerHTML}<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300);}<\/script></body></html>`);
    w.document.close();
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Tables &amp; QR</h1><p className="page-sub">Live floor status, QR ordering, table transfer, merge and billing actions.</p></div>
        <div className="header-actions">
          <Link className="btn" to="/pos">+ New Table Order</Link>
          <button className="btn btn-secondary" onClick={load}>Refresh</button>
        </div>
      </div>

      <div className="mini-count-row">
        {[['total', 'All Tables'], ['available', 'Free'], ['occupied', 'Occupied'], ['reserved', 'Reserved'], ['billing', 'Billing']].map(([k, label]) => (
          <button key={k} className={'mini-count' + (statusFilter === (k === 'total' ? 'all' : k) ? ' active' : '')}
            onClick={() => setStatusFilter(k === 'total' ? 'all' : k)}>
            <span>{counts[k]}</span><small>{label}</small>
          </button>
        ))}
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="toolbar chip-row">
        {floors.map(f => <button key={f} className={'pill' + (floor === f ? ' active' : '')} onClick={() => setFloor(f)}>{f === 'all' ? 'All Floors' : f}</button>)}
      </div>
      <div className="table-grid">
        {visible.map(t => {
          const o = orderOf(t);
          return <div className={'table-card ' + t.status} key={t._id}>
            <div className="t-name">Table {t.name}</div>
            <div className="t-meta">{t.floor} · {t.seats} seats</div>
            <div className="t-status"><span className={'badge ' + STATUS_BADGE[t.status]}>{STATUS_LABEL[t.status] || t.status}</span></div>
            {t.status === 'occupied' && <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>
              {t.guests || 0} guests · {t.occupiedSince ? `${minutesAgo(t.occupiedSince)} min elapsed` : 'Just seated'}
              {o && <div>Order: {o.orderNo} · ₹{Math.round(o.total || 0)}</div>}
            </div>}
            {t.status === 'reserved' && <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>Reserved</div>}
            <div className="split" style={{ justifyContent: 'center', marginTop: 12 }}>
              {t.status === 'occupied' || t.status === 'billing'
                ? <button className="btn btn-sm" onClick={() => navigate(`/pos?table=${t._id}`)}>Open / Add Items</button>
                : <button className="btn btn-sm" onClick={() => { setGuests(t.seats); setActionModal({ table: t, mode: 'occupy' }); }}>Open Table</button>}
              <button className="btn btn-secondary btn-sm" onClick={() => setQrTable(t)}>QR</button>
              <button className="btn btn-secondary btn-sm" onClick={() => { setTarget(''); setActionModal({ table: t, mode: 'manage' }); }}>Actions</button>
            </div>
          </div>;
        })}
      </div>

      {actionModal && <div className="modal-backdrop" onClick={() => setActionModal(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Table {actionModal.table.name} · {actionModal.mode === 'occupy' ? 'Open Table' : 'Manage Table'}</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setActionModal(null)}>✕</button></div>
          <div className="modal-body">
            {actionModal.mode === 'occupy' ? <>
              <div className="field"><label>Number of Guests</label><input className="input" type="number" min="1" max="30" value={guests} onChange={(e) => setGuests(e.target.value)} /></div>
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setActionModal(null)}>Cancel</button>
                <button className="btn" onClick={() => { setStatus(actionModal.table._id, 'occupied', { guests }); navigate(`/pos?table=${actionModal.table._id}`); }}>Seat &amp; Open POS</button>
              </div>
            </> : <>
              <div className="field"><label>Quick Status</label>
                <div className="split" style={{ flexWrap: 'wrap' }}>
                  {['available', 'occupied', 'reserved', 'billing'].map(s => <button key={s} className="btn btn-secondary btn-sm" style={{ textTransform: 'capitalize' }} onClick={() => setStatus(actionModal.table._id, s)}>{STATUS_LABEL[s]}</button>)}
                </div>
              </div>
              <div className="field" style={{ marginTop: 14 }}><label>Transfer Order / Merge Table</label>
                <div className="split">
                  <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
                    <option value="">Select target table</option>
                    {tables.filter(t => t._id !== actionModal.table._id).map(t => <option key={t._id} value={t._id}>{t.name} · {t.floor} ({STATUS_LABEL[t.status]})</option>)}
                  </select>
                  <button className="btn btn-secondary btn-sm" disabled={!target} onClick={transferOrder}>Transfer</button>
                  <button className="btn btn-secondary btn-sm" disabled={!target} onClick={mergeTables}>Merge</button>
                </div>
              </div>
              <div className="form-actions">
                {orderOf(actionModal.table) && <button className="btn" onClick={() => { navigate(`/orders`); setActionModal(null); }}>Start Billing</button>}
                <button className="btn btn-secondary" onClick={() => setActionModal(null)}>Close</button>
              </div>
            </>}
          </div>
        </div>
      </div>}

      {qrTable && qr && <div className="modal-backdrop" onClick={() => setQrTable(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Table QR · {qrTable.name}</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setQrTable(null)}>Close</button>
          </div>
          <div className="modal-body">
            <div id="qr-print-area">
              <div className="card" style={{ maxWidth: 360, margin: '0 auto', textAlign: 'center', padding: 24, border: '2px solid var(--primary)' }}>
                <div style={{ fontSize: 12, letterSpacing: 1, color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase' }}>Restrosoft by AIVENSYS</div>
                <div style={{ fontSize: 22, fontWeight: 800, margin: '8px 0 4px', color: 'var(--text-strong)' }}>{settings.outletName || 'Restrosoft Restaurant'}</div>
                <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Scan to view menu / place order</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary-text)', margin: '10px 0' }}>{qrTable.name}</div>
                <div className="muted" style={{ marginBottom: 14 }}>{qrTable.floor} · {qrTable.seats} seats</div>
                <svg viewBox={`0 0 ${qr.width} ${qr.height}`} width="230" height="230" style={{ background: '#fff', padding: 6, borderRadius: 8 }}>
                  <rect width={qr.width} height={qr.height} fill="#fff" />
                  <path d={qr.path} fill="#111" />
                </svg>
                <div className="muted" style={{ fontSize: 10, wordBreak: 'break-all', marginTop: 12 }}>{qrLink(qrTable)}</div>
                <div style={{ marginTop: 12, fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>Thank you! Visit again.</div>
              </div>
            </div>
            <div className="form-actions" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={printQr}>Print / Save QR</button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  );
}
