import { useEffect, useState } from 'react';
import api from '../api';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const empty = { name: '', phone: '', email: '', address: '', birthday: '', notes: '' };

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const load = () => api.get('/customers').then(r => setRows(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editId) await api.put(`/customers/${editId}`, form); else await api.post('/customers', form);
    setForm(empty); setEditId(null); load();
  };
  const del = async (id) => { if (confirm('Delete customer?')) { await api.delete(`/customers/${id}`); load(); } };
  const filtered = rows.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search));

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Customer Relationship</h1><p className="page-sub">Profiles, visit history, loyalty points and offers.</p></div></div>
      <div className="grid-2-equal" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Customers ({rows.length})</div><input className="input" style={{ width: 180 }} placeholder="Search name / phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Visits</th><th>Spent</th><th>Points</th><th></th></tr></thead><tbody>
            {filtered.map(c => <tr key={c._id}>
              <td><strong>{c.name}</strong></td><td>{c.phone || '—'}</td><td>{c.visits}</td><td>{inr(c.totalSpent)}</td>
              <td><span className="badge badge-green">{c.loyaltyPoints} pts</span></td>
              <td><div className="split">
                <button className="btn btn-secondary btn-sm" onClick={() => { setForm({ ...c }); setEditId(c._id); }}>Edit</button>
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
              <div className="field"><label>Birthday</label><input className="input" type="date" value={form.birthday ? form.birthday.slice(0,10) : ''} onChange={(e) => setForm({ ...form, birthday: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: '1/-1' }}><label>Address</label><input className="input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: '1/-1' }}><label>Notes</label><textarea className="input" rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="form-actions"><button className="btn">{editId ? 'Update' : 'Add Customer'}</button></div>
          </form></div>
        </div>
      </div>
    </div>
  );
}
