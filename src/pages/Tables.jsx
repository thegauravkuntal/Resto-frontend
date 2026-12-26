import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [floor, setFloor] = useState('all');
  const [qrTable, setQrTable] = useState(null);
  const [settings, setSettings] = useState({});
  const load = () => {
    api.get('/tables').then(r => setTables(r.data)).catch(() => {});
    api.get('/settings').then(r => setSettings(r.data || {})).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const floors = ['all', ...new Set(tables.map(t => t.floor))];
  const visible = tables.filter(t => floor === 'all' || t.floor === floor);

  const setStatus = async (id, status) => {
    await api.put(`/tables/${id}`, { status, currentOrder: status === 'available' ? null : undefined });
    load();
  };

  const qrLink = (t) => {
    const base = window.location.origin;
    return `${base}/menu?table=${encodeURIComponent(t.name)}&tableId=${encodeURIComponent(t._id)}`;
  };
  const qrImg = (t) => `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(qrLink(t))}`;

  const printQr = () => {
    const el = document.getElementById('qr-print-area');
    if (!el) return window.print();
    const w = window.open('', '_blank', 'width=520,height=700');
    w.document.write(`<!doctype html><html><head><title>Table QR - ${qrTable?.name || ''}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#2C1810}.card{max-width:360px;margin:0 auto;border:2px solid #8B5A3C;border-radius:18px;padding:28px;text-align:center}.brand{font-size:14px;letter-spacing:1px;color:#8B5A3C;font-weight:700;text-transform:uppercase}.outlet{font-size:24px;font-weight:800;margin:8px 0 4px}.table{font-size:34px;font-weight:800;margin:14px 0;color:#5C331F}.meta{color:#696969;margin-bottom:14px}img{width:240px;height:240px}.link{font-size:11px;color:#696969;word-break:break-all;margin-top:12px}.foot{margin-top:14px;font-size:13px;color:#8B5A3C;font-weight:600}</style>
      </head><body>${el.innerHTML}<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300);}</script></body></html>`);
    w.document.close();
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Tables &amp; QR</h1><p className="page-sub">Floor layout, table status, and QR codes for scan-to-menu / table ordering.</p></div>
        <Link className="btn" to="/pos">+ New Table Order</Link>
      </div>
      <div className="toolbar chip-row">
        {floors.map(f => <button key={f} className={'pill' + (floor === f ? ' active' : '')} onClick={() => setFloor(f)}>{f === 'all' ? 'All Floors' : f}</button>)}
      </div>
      <div className="table-grid">
        {visible.map(t => <div className={'table-card ' + t.status} key={t._id}>
          <div className="t-name">{t.name}</div>
          <div className="t-meta">{t.floor} Â· {t.seats} seats</div>
          <div className="t-status"><span className={'badge ' + (t.status === 'available' ? 'badge-green' : t.status === 'occupied' ? 'badge-yellow' : 'badge-blue')}>{t.status}</span></div>
          {t.currentOrder && <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>Order: {t.currentOrder.orderNo}</div>}
          <div className="split" style={{ justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            {t.status === 'occupied'
              ? <Link className="btn btn-sm" to="/orders">Open Order</Link>
              : <button className="btn btn-secondary btn-sm" onClick={() => setStatus(t._id, 'occupied')}>Mark Occupied</button>}
            {t.status !== 'available' && <button className="btn btn-secondary btn-sm" onClick={() => setStatus(t._id, 'available')}>Free</button>}
            <button className="btn btn-secondary btn-sm" onClick={() => setQrTable(t)}>QR</button>
          </div>
        </div>)}
      </div>

      {qrTable && <div className="modal-backdrop" onClick={() => setQrTable(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Table QR Â· {qrTable.name}</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setQrTable(null)}>Close</button>
          </div>
          <div className="modal-body">
            <div id="qr-print-area">
              <div className="card" style={{ maxWidth: 360, margin: '0 auto', textAlign: 'center', padding: 24, border: '2px solid var(--primary)' }}>
                <div className="brand" style={{ fontSize: 12, letterSpacing: 1, color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase' }}>Restrosoft by AIVENSYS</div>
                <div className="outlet" style={{ fontSize: 22, fontWeight: 800, margin: '8px 0 4px', color: 'var(--text-strong)' }}>{settings.outletName || 'Restrosoft Restaurant'}</div>
                <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Scan to view menu / place order</div>
                <div className="table" style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary-text)', margin: '10px 0' }}>{qrTable.name}</div>
                <div className="meta" style={{ color: 'var(--muted)', marginBottom: 14 }}>{qrTable.floor} Â· {qrTable.seats} seats</div>
                <img src={qrImg(qrTable)} alt={`QR for ${qrTable.name}`} style={{ width: 240, height: 240, maxWidth: '100%', borderRadius: 8, background: '#fff', padding: 8 }} />
                <div className="link" style={{ fontSize: 11, color: 'var(--muted)', wordBreak: 'break-all', marginTop: 12 }}>{qrLink(qrTable)}</div>
                <div className="foot" style={{ marginTop: 12, fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>Thank you! Visit again.</div>
              </div>
            </div>
            <div className="form-actions" style={{ justifyContent: 'center' }}>
              <button className="btn" onClick={printQr}>Print / Save QR</button>
              <a className="btn btn-secondary" href={qrImg(qrTable)} target="_blank" rel="noreferrer">Open QR Image</a>
            </div>
          </div>
        </div>
      </div>}
    </div>
  );
}

