import { useEffect, useState } from 'react';
import api from '../api';
import { inr } from '../utils/format';

const empty = { name: '', phone: '', email: '', address: '', birthday: '', notes: '', loyaltyPoints: 0 };

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  const load = () => api.get('/customers').then(r => setRows(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, loyaltyPoints: Number(form.loyaltyPoints || 0) };
    if (editId) await api.put(`/customers/${editId}`, payload); else await api.post('/customers', payload);
    setForm(empty); setEditId(null); load();
  };
  const del = async (id) => { if (confirm('Delete customer?')) { await api.delete(`/customers/${id}`); load(); } };
  const filtered = rows.filter(c => !search || [c.name, c.phone, c.email].some(v => String(v || '').toLowerCase().includes(search.toLowerCase())));
  const tier = (pts) => pts >= 200 ? 'Gold' : pts >= 50 ? 'Silver' : 'Bronze';

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Customer Relationship &amp; Loyalty</h1><p className="page-sub">Guest profiles, visit spend, loyalty points (1 pt / ₹100) and preferences.</p></div></div>
      <div className="mini-count-row">
        <div className="mini-count"><span>{rows.length}</span><small>Total Guests</small></div>
        <div className="mini-count"><span>{inr(rows.reduce((s, c) => s + Number(c.totalSpent || 0), 0))}</span><small>Lifetime Spend</small></div>
        <div className="mini-count"><span>{rows.reduce((s, c) => s + Number(c.visits || 0), 0)}</span><small>Total Visits</small></div>
        <div className="mini-count"><span>{rows.reduce((s, c) => s + Number(c.loyaltyPoints || 0), 0)}</span><small>Loyalty Points</small></div>
      </div>
      <div className="grid-2-equal" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Customers ({filtered.length})</div><input className="input" style={{ width: 180 }} placeholder="Search name / phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="table-wrap"><table><thead><tr><th>Guest</th><th>Phone</th><th>Visits</th><th>Spent</th><th>Points / Tier</th><th></th></tr></thead><tbody>
            {filtered.map(c => <tr key={c._id}>
              <td><strong>{c.name}</strong>{c.notes ? <div className="muted" style={{ fontSize: 10 }}>{c.notes}</div> : null}</td>
              <td>{c.phone || '—'}</td><td>{c.visits || 0}</td><td>{inr(c.totalSpent)}</td>
              <td><span className="badge badge-green">{c.loyaltyPoints || 0} pts</span> <span className="badge badge-gray">{tier(c.loyaltyPoints || 0)}</span></td>
              <td><div className="split">
                <button className="btn btn-secondary btn-sm" onClick={() => { setForm({ ...empty, ...c }); setEditId(c._id); }}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => del(c._id)}>✕</button>
              </div></td>
            </tr>)}
            {filtered.length === 0 && <tr><td colSpan={6} className="empty">No customers yet</td></tr>}
          </tbody></table></div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">{editId ? 'Edit Customer' : 'Add Customer'}</div>{editId && <button className="btn btn-secondary btn-sm" onClick={() => { setForm(empty); setEditId(null); }}>Cancel</button>}</div>
          <div className="card-body"><form onSubmit={save}>
            <div className="form-grid">
              <div className="field"><label>Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="field"><label>Phone</label><input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="field"><label>Email</label><input className="input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label>Birthday</label><input className="input" type="date" value={form.birthday ? String(form.birthday).slice(0, 10) : ''} onChange={(e) => setForm({ ...form, birthday: e.target.value })} /></div>
              <div className="field"><label>Loyalty Points</label><input className="input" type="number" min="0" value={form.loyaltyPoints || 0} onChange={(e) => setForm({ ...form, loyaltyPoints: e.target.value })} /></div>
              <div className="field"><label>Tier</label><input className="input" value={tier(Number(form.loyaltyPoints || 0))} readOnly /></div>
              <div className="field" style={{ gridColumn: '1/-1' }}><label>Address</label><input className="input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: '1/-1' }}><label>Notes / Preferences</label><textarea className="input" rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="form-actions"><button className="btn">{editId ? 'Update' : 'Add Customer'}</button></div>
          </form></div>
        </div>
      </div>
    </div>
  );
}
