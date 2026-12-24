import { useEffect, useState } from 'react';
import api from '../api';

const empty = { customerName: '', phone: '', partySize: 2, date: new Date().toISOString().slice(0,10), time: '19:00', notes: '' };

export default function Reservations() {
  const [rows, setRows] = useState([]);
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState(empty);
  const load = () => Promise.all([api.get('/reservations'), api.get('/tables')]).then(([r, t]) => { setRows(r.data); setTables(t.data); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async (e) => { e.preventDefault(); await api.post('/reservations', { ...form, date: new Date(form.date) }); setForm(empty); load(); };
  const status = async (id, s) => { await api.put(`/reservations/${id}`, { status: s }); load(); };
  const del = async (id) => { if (confirm('Delete?')) { await api.delete(`/reservations/${id}`); load(); } };
  const badgeOf = (s) => ({ pending: 'badge-yellow', confirmed: 'badge-blue', seated: 'badge-green', completed: 'badge-green', cancelled: 'badge-red' }[s] || 'badge-gray');

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Reservations &amp; Waitlist</h1><p className="page-sub">Manage bookings, seating and arrival status.</p></div></div>
      <div className="grid-2-equal" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div className="card"><div className="card-header"><div className="card-title">Bookings ({rows.length})</div></div>
          <div className="table-wrap"><table><thead><tr><th>Guest</th><th>Date / Time</th><th>Party</th><th>Table</th><th>Status</th><th></th></tr></thead><tbody>
            {rows.map(r => <tr key={r._id}>
              <td><strong>{r.customerName}</strong><div className="muted" style={{ fontSize: 11 }}>{r.phone}</div></td>
              <td>{new Date(r.date).toLocaleDateString('en-IN')} · {r.time}</td><td>{r.partySize}</td><td>{r.table?.name || '—'}</td>
              <td><span className={'badge ' + badgeOf(r.status)}>{r.status}</span></td>
              <td><div className="split">
                {r.status !== 'seated' && <button className="btn btn-secondary btn-sm" onClick={() => status(r._id, 'seated')}>Seat</button>}
                <button className="btn btn-danger btn-sm" onClick={() => del(r._id)}>✕</button>
              </div></td>
            </tr>)}
            {rows.length === 0 && <tr><td colSpan={6} className="empty">No reservations yet</td></tr>}
          </tbody></table></div>
        </div>
        <div className="card"><div className="card-header"><div className="card-title">New Reservation</div></div>
          <div className="card-body"><form onSubmit={save}><div className="form-grid">
            <div className="field"><label>Guest Name *</label><input className="input" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></div>
            <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="field"><label>Date *</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>
            <div className="field"><label>Time</label><input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
            <div className="field"><label>Party Size</label><input className="input" type="number" min="1" value={form.partySize} onChange={(e) => setForm({ ...form, partySize: e.target.value })} /></div>
            <div className="field"><label>Table</label><select className="input" value={form.table || ''} onChange={(e) => setForm({ ...form, table: e.target.value })}><option value="">Assign later</option>{tables.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</select></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Notes</label><input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div><div className="form-actions"><button className="btn">Create Reservation</button></div></form></div>
        </div>
      </div>
    </div>
  );
}
