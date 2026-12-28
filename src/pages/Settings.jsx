import { useEffect, useState } from 'react';
import api from '../api';

const emptyUser = { name: '', email: '', password: '', role: 'cashier', phone: '' };

export default function Settings() {
  const [tab, setTab] = useState('outlet');
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState(emptyUser);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => Promise.all([api.get('/settings'), api.get('/users')]).then(([s, u]) => { setSettings(s.data); setUsers(u.data); }).catch(() => {});
  useEffect(() => { load(); }, []);
  const notify = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };

  const saveSettings = async (e) => {
    e.preventDefault(); setError('');
    await api.put('/settings', settings); notify('Settings saved');
  };
  const addUser = async (e) => { e.preventDefault(); await api.post('/users', userForm); setUserForm(emptyUser); load(); notify('Staff login created'); };
  const delUser = async (id) => { if (confirm('Delete staff login?')) { await api.delete(`/users/${id}`); load(); } };
  const resetDemo = async () => {
    if (!confirm('Reset all demo data (orders, menu, stock, settings) to fresh seed?')) return;
    await api.post('/settings/reset');
    load(); notify('Demo data reset');
  };
  const toggleMode = (mode) => {
    const list = settings.paymentModes || ['cash', 'upi', 'card', 'wallet', 'credit', 'complimentary'];
    setSettings({ ...settings, paymentModes: list.includes(mode) ? list.filter(x => x !== mode) : [...list, mode] });
  };

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Settings &amp; Staff Control</h1><p className="page-sub">Outlet profile, GST, bill format, payment modes, roles and demo data control.</p></div></div>
      {msg && <div className="alert-success mb-16">{msg}</div>}
      {error && <div className="alert-error mb-16">{error}</div>}
      <div className="toolbar chip-row">
        {[['outlet', 'Outlet & Billing'], ['tax', 'Tax & Payments'], ['staff', 'Staff & Roles'], ['plan', 'Plan & Scope']].map(([k, l]) =>
          <button key={k} className={'pill' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {settings && (tab === 'outlet' || tab === 'tax') && <div className="card" style={{ maxWidth: 820 }}>
        <div className="card-header"><div className="card-title">{tab === 'outlet' ? 'Outlet Profile & Bill Header' : 'Tax, Rounding & Payment Modes'}</div></div>
        <div className="card-body"><form onSubmit={saveSettings}>
          {tab === 'outlet' && <div className="form-grid">
            {[['outletName', 'Outlet Name'], ['phone', 'Phone'], ['email', 'Email'], ['gstin', 'GSTIN'], ['upiId', 'UPI ID (for QR)'], ['invoicePrefix', 'Invoice Prefix']].map(([k, l]) =>
              <div className="field" key={k}><label>{l}</label><input className="input" value={settings[k] || ''} onChange={(e) => setSettings({ ...settings, [k]: e.target.value })} /></div>)}
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Address</label><input className="input" value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Receipt Footer</label><input className="input" value={settings.receiptFooter || ''} onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })} /></div>
            <div className="field"><label>Bill Paper Width</label><select className="input" value={settings.billSize || '105mm'} onChange={(e) => setSettings({ ...settings, billSize: e.target.value })}><option value="80mm">80mm (Thermal)</option><option value="105mm">105mm (Standard)</option></select></div>
            <div className="field"><label>Opening Cash (₹)</label><input className="input" type="number" min="0" value={settings.openingCash || 0} onChange={(e) => setSettings({ ...settings, openingCash: Number(e.target.value) })} /></div>
          </div>}
          {tab === 'tax' && <>
            <div className="form-grid">
              <div className="field"><label>Default Tax % (CGST + SGST)</label><input className="input" type="number" min="0" step="0.5" value={settings.taxPercent || 0} onChange={(e) => setSettings({ ...settings, taxPercent: Number(e.target.value), cgstPercent: Number(e.target.value) / 2, sgstPercent: Number(e.target.value) / 2 })} /></div>
              <div className="field"><label>CGST %</label><input className="input" type="number" min="0" step="0.5" value={settings.cgstPercent ?? Number((settings.taxPercent || 0) / 2)} onChange={(e) => setSettings({ ...settings, cgstPercent: Number(e.target.value) })} /></div>
              <div className="field"><label>SGST %</label><input className="input" type="number" min="0" step="0.5" value={settings.sgstPercent ?? Number((settings.taxPercent || 0) / 2)} onChange={(e) => setSettings({ ...settings, sgstPercent: Number(e.target.value) })} /></div>
              <div className="field"><label>Service Charge %</label><input className="input" type="number" min="0" step="0.5" value={settings.serviceChargePercent || 0} onChange={(e) => setSettings({ ...settings, serviceChargePercent: Number(e.target.value) })} /></div>
            </div>
            <div className="split" style={{ marginTop: 12, flexWrap: 'wrap' }}>
              <label className="option-row" style={{ border: 'none', padding: 0 }}><input type="checkbox" checked={settings.roundOff !== false} onChange={(e) => setSettings({ ...settings, roundOff: e.target.checked })} /> Round off bill total</label>
              <label className="option-row" style={{ border: 'none', padding: 0 }}><input type="checkbox" checked={settings.showGstinOnBill !== false} onChange={(e) => setSettings({ ...settings, showGstinOnBill: e.target.checked })} /> Show GSTIN on bill</label>
              <label className="option-row" style={{ border: 'none', padding: 0 }}><input type="checkbox" checked={settings.showQrOnBill !== false} onChange={(e) => setSettings({ ...settings, showQrOnBill: e.target.checked })} /> Show UPI QR on bill</label>
            </div>
            <div className="section-label" style={{ marginTop: 16 }}>Payment Modes</div>
            <div className="chip-row">
              {['cash', 'upi', 'card', 'wallet', 'credit', 'complimentary'].map(m => (
                <button type="button" key={m} className={'pill' + ((settings.paymentModes || ['cash', 'upi', 'card']).includes(m) ? ' active' : '')} onClick={() => toggleMode(m)} style={{ textTransform: 'capitalize' }}>{m}</button>
              ))}
            </div>
          </>}
          <div className="form-actions"><button className="btn">Save Settings</button></div>
        </form></div>
      </div>}

      {tab === 'staff' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <div className="card"><div className="card-header"><div className="card-title">Staff Logins ({users.length})</div></div>
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>
            {users.map(u => <tr key={u._id}><td><strong>{u.name}</strong></td><td>{u.email}</td><td><span className="badge badge-blue">{u.role}</span></td>
              <td><button className="btn btn-danger btn-sm" onClick={() => delUser(u._id)}>✕</button></td></tr>)}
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

      {tab === 'plan' && <div className="card"><div className="card-header"><div className="card-title">Restrosoft Subscription Plans · AIVENSYS</div></div><div className="card-body">
        <div className="table-wrap"><table><thead><tr><th>Plan</th><th>Annual / Outlet</th><th>Included Capabilities</th></tr></thead><tbody>
          <tr><td><strong>Essential</strong></td><td>₹7,999</td><td>POS billing, menu &amp; variants, KOT print, table management, tax/discounts/payments, 20+ reports, staff roles, cloud backup</td></tr>
          <tr><td><strong>Growth</strong> <span className="badge badge-green">Recommended</span></td><td>₹14,999</td><td>Everything in Essential + inventory, purchases &amp; suppliers, recipe mapping, customer database, QR menu, 50+ reports, multi-terminal</td></tr>
          <tr><td><strong>Premium</strong> <span className="badge badge-blue">Advanced Demo</span></td><td>₹24,999</td><td>Everything in Growth + KDS, captain ordering, loyalty &amp; feedback, online ordering page, reconciliation, multi-outlet dashboard, priority support</td></tr>
        </tbody></table></div>
        <div className="section-label mt-16">Available Add-ons</div>
        <div className="chip-row">
          {[['Kitchen Display System', '₹4,999/yr'], ['Captain / Waiter App', '₹3,999/yr'], ['QR Menu & Ordering', '₹3,999/yr'], ['Restaurant Website', 'From ₹7,500 setup'], ['Loyalty & Feedback', '₹3,499/yr'], ['Multi-Outlet Control', 'Custom quote'], ['Central Kitchen', 'Custom quote'], ['Custom API / ERP Link', 'Custom quote']].map(([n, p]) =>
            <span className="badge badge-gray" key={n}>{n}: {p}</span>)}
        </div>
        <div className="form-actions" style={{ marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={resetDemo}>Reset Demo Data (Fresh Seed)</button>
        </div>
        <p className="muted mt-16" style={{ fontSize: 12 }}>Prices are indicative annual subscription fees per outlet, exclusive of applicable GST. Demo data is stored locally in this browser and can be reset anytime.</p>
      </div></div>}
    </div>
  );
}
