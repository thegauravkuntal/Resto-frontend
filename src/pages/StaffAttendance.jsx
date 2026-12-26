import { useEffect, useState } from 'react';
import api from '../api';

const todayKey = () => new Date().toISOString().slice(0, 10);
const empty = { name: '', role: 'waiter', phone: '', shift: 'Morning', salary: '' };

export default function StaffAttendance() {
  const [staff, setStaff] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [form, setForm] = useState(empty);
  const [date, setDate] = useState(todayKey());
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get('/staff').then(r => setStaff(r.data || [])).catch(() => {});
    api.get('/attendance?date=' + encodeURIComponent(date)).then(r => setAttendance(r.data || [])).catch(() => setAttendance([]));
  };
  useEffect(() => { load(); }, [date]);

  const saveStaff = async (e) => {
    e.preventDefault();
    await api.post('/staff', { ...form, salary: Number(form.salary || 0) });
    setForm(empty); load();
  };
  const delStaff = async (id) => { if (confirm('Delete staff member?')) { await api.delete('/staff/' + id); load(); } };

  const mark = async (staffId, status) => {
    await api.post('/attendance', { staffId, date, status, checkIn: status === 'Present' || status === 'Half Day' ? new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '' });
    setMsg('Attendance saved'); setTimeout(() => setMsg(''), 1500); load();
  };

  const statusOf = (id) => attendance.find(a => (a.staff?._id || a.staff) === id)?.status || 'Not Marked';
  const checkInOf = (id) => attendance.find(a => (a.staff?._id || a.staff) === id)?.checkIn || '-';
  const present = attendance.filter(a => a.status === 'Present').length;
  const half = attendance.filter(a => a.status === 'Half Day').length;
  const leave = attendance.filter(a => a.status === 'Leave' || a.status === 'Absent').length;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Staff &amp; Attendance</h1><p className="page-sub">Manage staff roles, shifts, and daily attendance for your restaurant team.</p></div>
        <div className="header-actions"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 180 }} /></div>
      </div>
      {msg && <div className="badge badge-green mb-16" style={{ padding: '10px 16px' }}>{msg}</div>}

      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card"><div className="stat-label">Total Staff</div><div className="stat-value">{staff.length}</div><div className="stat-meta">Active team members</div></div>
        <div className="stat-card accent"><div className="stat-label">Present</div><div className="stat-value">{present}</div><div className="stat-meta">Marked present on {date}</div></div>
        <div className="stat-card"><div className="stat-label">Half Day</div><div className="stat-value">{half}</div><div className="stat-meta">Partial attendance</div></div>
        <div className="stat-card"><div className="stat-label">Leave / Absent</div><div className="stat-value">{leave}</div><div className="stat-meta">Not available today</div></div>
      </div>

      <div className="grid-2-equal" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Attendance Register</div><span className="muted" style={{ fontSize: 12 }}>{date}</span></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Staff</th><th>Role</th><th>Shift</th><th>Check-in</th><th>Status</th><th>Mark</th></tr></thead>
            <tbody>
              {staff.map(s => {
                const st = statusOf(s._id);
                return <tr key={s._id}>
                  <td><strong>{s.name}</strong><div className="muted" style={{ fontSize: 11 }}>{s.phone || ''}</div></td>
                  <td><span className="badge badge-blue">{s.role}</span></td>
                  <td>{s.shift}</td>
                  <td>{checkInOf(s._id)}</td>
                  <td><span className={'badge ' + (st === 'Present' ? 'badge-green' : st === 'Half Day' ? 'badge-yellow' : st === 'Leave' || st === 'Absent' ? 'badge-red' : 'badge-gray')}>{st}</span></td>
                  <td><div className="split" style={{ flexWrap: 'wrap' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => mark(s._id, 'Present')}>P</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => mark(s._id, 'Half Day')}>HD</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => mark(s._id, 'Leave')}>L</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => mark(s._id, 'Absent')}>A</button>
                  </div></td>
                </tr>;
              })}
              {staff.length === 0 && <tr><td colSpan={6} className="empty">No staff added yet.</td></tr>}
            </tbody>
          </table></div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Add Staff Member</div></div>
          <div className="card-body">
            <form onSubmit={saveStaff}>
              <div className="form-grid">
                <div className="field"><label>Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="field"><label>Role</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="manager">Manager</option><option value="cashier">Cashier</option><option value="captain">Captain</option><option value="waiter">Waiter</option><option value="kitchen">Kitchen Staff</option><option value="cleaner">Cleaner</option>
                </select></div>
                <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="field"><label>Shift</label><select className="input" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}><option>Morning</option><option>Evening</option><option>Full Day</option><option>Night</option></select></div>
                <div className="field" style={{ gridColumn: '1/-1' }}><label>Monthly Salary (₹)</label><input className="input" type="number" min="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
              </div>
              <div className="form-actions"><button className="btn">Add Staff</button></div>
            </form>
            <div className="section-title mt-16">Staff List</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {staff.map(s => <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                <div><div style={{ fontWeight: 600, color: 'var(--text-strong)' }}>{s.name}</div><div className="muted" style={{ fontSize: 12 }}>{s.role} · {s.shift}{s.salary ? ` · ₹${Number(s.salary).toLocaleString('en-IN')}` : ''}</div></div>
                <button className="btn btn-danger btn-sm" onClick={() => delStaff(s._id)}>✕</button>
              </div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
