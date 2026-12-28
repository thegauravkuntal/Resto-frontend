import { useEffect, useState } from 'react';
import api from '../api';
import { dateTimeStr, inr, statusBadge } from '../utils/format';

const emptyOffer = {
  code: '', title: '', type: 'percent', value: 10, minOrder: 0,
  maxDiscount: '', expiresAt: '', active: true, autoApply: false,
};

export default function Offers() {
  const [tab, setTab] = useState('offers');
  const [offers, setOffers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [form, setForm] = useState(emptyOffer);
  const [editing, setEditing] = useState(null);
  const [groupForm, setGroupForm] = useState({ name: '', items: [{ name: '', price: 0 }] });
  const [editingGroup, setEditingGroup] = useState(null);
  const [testCode, setTestCode] = useState('');
  const [testSubtotal, setTestSubtotal] = useState(500);
  const [testResult, setTestResult] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => Promise.all([api.get('/offers'), api.get('/addon-groups')])
    .then(([o, g]) => { setOffers(o.data); setGroups(g.data || []); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const notify = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };
  const saveOffer = async (e) => {
    e.preventDefault(); setError('');
    const payload = {
      ...form, code: form.code.trim().toUpperCase(), value: Number(form.value || 0),
      minOrder: Number(form.minOrder || 0),
      maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
      expiresAt: form.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString(),
    };
    try {
      if (editing) await api.put(`/offers/${editing}`, payload);
      else await api.post('/offers', payload);
      setForm(emptyOffer); setEditing(null); load(); notify(editing ? 'Offer updated' : 'Offer created');
    } catch (err) { setError(err.response?.data?.message || 'Could not save offer'); }
  };
  const toggleOffer = async (o) => { await api.put(`/offers/${o._id}`, { active: !o.active }); load(); };
  const deleteOffer = async (o) => { if (confirm(`Delete coupon ${o.code}?`)) { await api.delete(`/offers/${o._id}`); load(); } };
  const testCoupon = async () => {
    setTestResult(null); setError('');
    try {
      const { data } = await api.post('/offers/validate', { code: testCode, subtotal: Number(testSubtotal || 0) });
      setTestResult({ ok: true, text: `${data.code} valid · ${inr(data.discountAmount)} discount` });
    } catch (e) { setTestResult({ ok: false, text: e.response?.data?.message || 'Invalid coupon' }); }
  };

  const saveGroup = async (e) => {
    e.preventDefault();
    const payload = { name: groupForm.name.trim(), items: groupForm.items.filter(x => x.name.trim()).map(x => ({ name: x.name.trim(), price: Number(x.price || 0) })) };
    if (!payload.name || !payload.items.length) return;
    if (editingGroup) await api.put(`/addon-groups/${editingGroup}`, payload);
    else await api.post('/addon-groups', payload);
    setGroupForm({ name: '', items: [{ name: '', price: 0 }] }); setEditingGroup(null); load(); notify('Add-on group saved');
  };
  const editGroup = (g) => {
    setEditingGroup(g._id);
    setGroupForm({ name: g.name, items: (g.items || []).length ? g.items.map(x => ({ ...x })) : [{ name: '', price: 0 }] });
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Offers, Coupons &amp; Add-ons</h1><p className="page-sub">Discount rules, coupon codes, validity, usage tracking and item modifier groups.</p></div>
      </div>
      {msg && <div className="alert-success mb-16">{msg}</div>}
      {error && <div className="alert-error mb-16">{error}</div>}
      <div className="toolbar chip-row">
        <button className={'pill' + (tab === 'offers' ? ' active' : '')} onClick={() => setTab('offers')}>Coupons &amp; Offers ({offers.length})</button>
        <button className={'pill' + (tab === 'addons' ? ' active' : '')} onClick={() => setTab('addons')}>Add-on Groups ({groups.length})</button>
      </div>

      {tab === 'offers' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.25fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Coupons ({offers.length})</div><button className="btn btn-secondary btn-sm" onClick={load}>Refresh</button></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Code / Title</th><th>Discount</th><th>Min Order</th><th>Used</th><th>Valid Till</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {offers.map(o => <tr key={o._id}>
                <td><strong>{o.code}</strong><div className="muted" style={{ fontSize: 11 }}>{o.title}</div></td>
                <td>{o.type === 'percent' ? `${o.value}%` : inr(o.value)}{o.maxDiscount ? <div className="muted" style={{ fontSize: 10 }}>Max {inr(o.maxDiscount)}</div> : null}</td>
                <td>{inr(o.minOrder)}</td>
                <td>{o.usageCount || 0}</td>
                <td className="muted" style={{ fontSize: 11 }}>{o.expiresAt ? new Date(o.expiresAt).toLocaleDateString('en-IN') : 'No expiry'}</td>
                <td><span className={'badge ' + statusBadge(o.active ? 'active' : 'off')}>{o.active ? 'Active' : 'Inactive'}</span></td>
                <td><div className="split">
                  <button className="btn btn-secondary btn-sm" onClick={() => { setEditing(o._id); setForm({ ...emptyOffer, ...o, maxDiscount: o.maxDiscount ?? '', expiresAt: o.expiresAt ? o.expiresAt.slice(0, 10) : '' }); }}>Edit</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => toggleOffer(o)}>{o.active ? 'Pause' : 'Enable'}</button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteOffer(o)}>✕</button>
                </div></td>
              </tr>)}
              {offers.length === 0 && <tr><td colSpan={7} className="empty">No coupons yet. Create one on the right.</td></tr>}
            </tbody>
          </table></div>
        </div>
        <div>
          <div className="card">
            <div className="card-header"><div className="card-title">{editing ? 'Edit Coupon' : 'Create Coupon / Offer'}</div>{editing && <button className="link-btn" onClick={() => { setEditing(null); setForm(emptyOffer); }}>Cancel edit</button>}</div>
            <div className="card-body"><form onSubmit={saveOffer}>
              <div className="form-grid">
                <div className="field"><label>Coupon Code *</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. FESTIVE15" required /></div>
                <div className="field"><label>Discount Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percent">Percentage (%)</option><option value="flat">Flat Amount (₹)</option></select></div>
                <div className="field" style={{ gridColumn: '1/-1' }}><label>Title / Description</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="15% off on orders above ₹500" /></div>
                <div className="field"><label>{form.type === 'percent' ? 'Discount %' : 'Discount ₹'}</label><input className="input" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required /></div>
                <div className="field"><label>Min Order (₹)</label><input className="input" type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} /></div>
                <div className="field"><label>Max Discount (₹, optional)</label><input className="input" type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} /></div>
                <div className="field"><label>Valid Till</label><input className="input" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
              </div>
              <div className="split" style={{ marginTop: 12 }}>
                <label className="option-row" style={{ border: 'none', padding: 0 }}><input type="checkbox" checked={!!form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
                <label className="option-row" style={{ border: 'none', padding: 0 }}><input type="checkbox" checked={!!form.autoApply} onChange={(e) => setForm({ ...form, autoApply: e.target.checked })} /> Auto apply</label>
              </div>
              <div className="form-actions"><button className="btn">{editing ? 'Update Coupon' : 'Create Coupon'}</button></div>
            </form></div>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header"><div className="card-title">Test Coupon in POS</div></div>
            <div className="card-body">
              <div className="form-grid">
                <div className="field"><label>Code</label><input className="input" value={testCode} onChange={(e) => setTestCode(e.target.value.toUpperCase())} placeholder="WELCOME10" /></div>
                <div className="field"><label>Order Subtotal (₹)</label><input className="input" type="number" value={testSubtotal} onChange={(e) => setTestSubtotal(e.target.value)} /></div>
              </div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={testCoupon} disabled={!testCode}>Validate</button></div>
              {testResult && <div className={testResult.ok ? 'alert-success' : 'alert-error'} style={{ marginTop: 10 }}>{testResult.text}</div>}
            </div>
          </div>
        </div>
      </div>}

      {tab === 'addons' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.25fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Modifier / Add-on Groups</div></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Group</th><th>Options</th><th>Actions</th></tr></thead>
            <tbody>
              {groups.map(g => <tr key={g._id}>
                <td><strong>{g.name}</strong></td>
                <td>{(g.items || []).map(i => `${i.name}${i.price ? ` (+${inr(i.price)})` : ''}`).join(' · ')}</td>
                <td><div className="split">
                  <button className="btn btn-secondary btn-sm" onClick={() => editGroup(g)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={async () => { if (confirm(`Delete ${g.name}?`)) { await api.delete(`/addon-groups/${g._id}`); load(); } }}>✕</button>
                </div></td>
              </tr>)}
              {groups.length === 0 && <tr><td colSpan={3} className="empty">No add-on groups configured.</td></tr>}
            </tbody>
          </table></div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">{editingGroup ? 'Edit Group' : 'New Add-on Group'}</div>{editingGroup && <button className="link-btn" onClick={() => { setEditingGroup(null); setGroupForm({ name: '', items: [{ name: '', price: 0 }] }); }}>Cancel edit</button>}</div>
          <div className="card-body"><form onSubmit={saveGroup}>
            <div className="field"><label>Group Name *</label><input className="input" value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} placeholder="e.g. Pizza Toppings" required /></div>
            <div className="section-label" style={{ marginTop: 14 }}>Options</div>
            {groupForm.items.map((it, i) => <div className="payment-row" key={i}>
              <input className="input" placeholder="Option name" value={it.name} onChange={(e) => setGroupForm({ ...groupForm, items: groupForm.items.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} />
              <input className="input" type="number" min="0" placeholder="Extra ₹" value={it.price} onChange={(e) => setGroupForm({ ...groupForm, items: groupForm.items.map((x, j) => j === i ? { ...x, price: e.target.value } : x) })} />
              {groupForm.items.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => setGroupForm({ ...groupForm, items: groupForm.items.filter((_, j) => j !== i) })}>✕</button>}
            </div>)}
            <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setGroupForm({ ...groupForm, items: [...groupForm.items, { name: '', price: 0 }] })}>+ Add Option</button>
            <div className="form-actions"><button className="btn">{editingGroup ? 'Update Group' : 'Create Group'}</button></div>
          </form></div>
        </div>
      </div>}
    </div>
  );
}
