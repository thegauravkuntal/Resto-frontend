import { useEffect, useState } from 'react';
import api from '../api';

const emptyUser = { name: '', email: '', password: '', role: 'cashier', phone: '' };

export default function Settings() {
  const [tab, setTab] = useState('outlet');
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState(emptyUser);
  const [msg, setMsg] = useState('');

  const load = () => Promise.all([api.get('/settings'), api.get('/users')]).then(([s, u]) => { setSettings(s.data); setUsers(u.data); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const saveSettings = async (e) => { e.preventDefault(); await api.put('/settings', settings); setMsg('Settings saved'); setTimeout(() => setMsg(''), 2500); };
  const addUser = async (e) => { e.preventDefault(); await api.post('/users', userForm); setUserForm(emptyUser); load(); };
  const delUser = async (id) => { if (confirm('Delete staff login?')) { await api.delete(`/users/${id}`); load(); } };

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Settings &amp; Staff Control</h1><p className="page-sub">Outlet profile, tax, payment config, role-based access and subscription scope.</p></div></div>
      {msg && <div className="badge badge-green mb-16" style={{ padding: '10px 16px' }}>{msg}</div>}
      <div className="toolbar chip-row">
        {[['outlet', 'Outlet & Billing'], ['staff', 'Staff & Roles'], ['plan', 'Plan & Scope']].map(([k, l]) =>
          <button key={k} className={'pill' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'outlet' && settings && <div className="card" style={{ maxWidth: 760 }}>
        <div className="card-header"><div className="card-title">Outlet Profile &amp; Billing Rules</div></div>
        <div className="card-body"><form onSubmit={saveSettings}><div className="form-grid">
          {[['outletName', 'Outlet Name'], ['phone', 'Phone'], ['email', 'Email'], ['gstin', 'GSTIN'], ['upiId', 'UPI ID (for QR)']].map(([k, l]) =>
            <div className="field" key={k}><label>{l}</label><input className="input" value={settings[k] || ''} onChange={(e) => setSettings({ ...settings, [k]: e.target.value })} /></div>)}
          <div className="field"><label>Default Tax %</label><input className="input" type="number" min="0" value={settings.taxPercent || 0} onChange={(e) => setSettings({ ...settings, taxPercent: Number(e.target.value) })} /></div>
          <div className="field"><label>Service Charge %</label><input className="input" type="number" min="0" value={settings.serviceChargePercent || 0} onChange={(e) => setSettings({ ...settings, serviceChargePercent: Number(e.target.value) })} /></div>
          <div className="field" style={{ gridColumn: '1/-1' }}><label>Address</label><input className="input" value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
          <div className="field" style={{ gridColumn: '1/-1' }}><label>Receipt Footer</label><input className="input" value={settings.receiptFooter || ''} onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })} /></div>
        </div><div className="form-actions"><button className="btn">Save Settings</button></div></form></div>
      </div>}

      {tab === 'staff' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <div className="card"><div className="card-header"><div className="card-title">Staff Logins ({users.length})</div></div>
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
            {users.map(u => <tr key={u._id}><td><strong>{u.name}</strong></td><td>{u.email}</td><td><span className="badge badge-blue">{u.role}</span></td><td><span className={'badge ' + (u.isActive ? 'badge-green' : 'badge-red')}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
              <td><button className="btn btn-danger btn-sm" onClick={() => delUser(u._id)}>âœ•</button></td></tr>)}
          </tbody></table></div>
        </div>
        <div className="card"><div className="card-header"><div className="card-title">Add Staff Login</div></div>
          <div className="card-body"><form onSubmit={addUser}><div className="form-grid">
            <div className="field"><label>Name *</label><input className="input" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required /></div>
            <div className="field"><label>Email *</label><input className="input" type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required /></div>
            <div className="field"><label>Password *</label><input className="input" type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required /></div>
            <div className="field"><label>Role</label><select className="input" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
              <option value="owner">Owner</option><option value="manager">Manager</option><option value="cashier">Cashier</option><option value="captain">Captain</option><option value="waiter">Waiter</option><option value="kitchen">Kitchen Staff</option>
            </select></div>
            <div className="field"><label>Phone</label><input className="input" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} /></div>
          </div><div className="form-actions"><button className="btn">Create Login</button></div></form></div>
        </div>
      </div>}

      {tab === 'plan' && <div className="card"><div className="card-header"><div className="card-title">Restrosoft Subscription Plans Â· AIVENSYS</div></div><div className="card-body">
        <div className="table-wrap"><table><thead><tr><th>Plan</th><th>Annual / Outlet</th><th>Included Capabilities</th></tr></thead><tbody>
          <tr><td><strong>Essential</strong></td><td>â‚¹7,999</td><td>POS billing, menu &amp; variants, KOT print, table management, tax/discounts/payments, 20+ reports, staff roles, cloud backup</td></tr>
          <tr><td><strong>Growth</strong> <span className="badge badge-green">Recommended</span></td><td>â‚¹14,999</td><td>Everything in Essential + inventory, purchases &amp; suppliers, recipe mapping, customer database, QR menu, 50+ reports, multi-terminal</td></tr>
          <tr><td><strong>Premium</strong></td><td>â‚¹24,999</td><td>Everything in Growth + KDS, captain ordering, loyalty &amp; feedback, online ordering page, reconciliation, multi-outlet dashboard, priority support</td></tr>
        </tbody></table></div>
        <div className="section-title mt-16">Available Add-ons</div>
        <div className="chip-row">
          {[['Kitchen Display System', 'â‚¹4,999/yr'], ['Captain / Waiter App', 'â‚¹3,999/yr'], ['QR Menu & Ordering', 'â‚¹3,999/yr'], ['Restaurant Website', 'From â‚¹7,500 setup'], ['Loyalty & Feedback', 'â‚¹3,499/yr'], ['Multi-Outlet Control', 'Custom quote'], ['Central Kitchen', 'Custom quote'], ['Custom API / ERP Link', 'Custom quote']].map(([n, p]) =>
            <span className="badge badge-gray" key={n}>{n}: {p}</span>)}
        </div>
        <p className="muted mt-16" style={{ fontSize: 12 }}>Prices are indicative annual subscription fees per outlet, exclusive of applicable GST. Hardware, third-party subscriptions, aggregator charges and integration availability depend on approved scope. Demo credentials above are for the local installation.</p>
      </div></div>}
    </div>
  );
}

