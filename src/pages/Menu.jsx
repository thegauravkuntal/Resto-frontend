import { useEffect, useState } from 'react';
import api from '../api';
import { foodIcon, inr, statusBadge } from '../utils/format';

const emptyItem = {
  name: '', sku: '', category: '', price: '', description: '', type: 'veg',
  station: 'Main Kitchen', taxPercent: 5, isAvailable: true, icon: '',
  variants: [{ name: 'Regular', priceDelta: 0 }], addonsText: '',
};

export default function Menu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('items');
  const [form, setForm] = useState(emptyItem);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');

  const load = () => Promise.all([api.get('/menu'), api.get('/categories')]).then(([m, c]) => { setItems(m.data); setCategories(c.data); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const setVariant = (i, key, val) => setForm(f => ({ ...f, variants: (f.variants || []).map((v, j) => j === i ? { ...v, [key]: val } : v) }));

  const saveItem = async (e) => {
    e.preventDefault();
    const variants = (form.variants || []).filter(v => v?.name?.trim()).map(v => ({ name: v.name.trim(), priceDelta: Number(v.priceDelta || 0) }));
    const payload = {
      ...form, category: form.category || categories[0]?._id, price: Number(form.price || 0),
      taxPercent: Number(form.taxPercent || 0),
      variants: variants.length ? variants : [{ name: 'Regular', priceDelta: 0 }],
      addons: String(form.addonsText || '').split(',').map(s => s.trim()).filter(Boolean),
    };
    delete payload.addonsText;
    if (editId) await api.put(`/menu/${editId}`, payload); else await api.post('/menu', payload);
    setForm(emptyItem); setEditId(null); load();
  };
  const saveCat = async (e) => {
    e.preventDefault();
    await api.post('/categories', catForm);
    setCatForm({ name: '', description: '' }); load();
  };
  const del = async (path) => { if (confirm('Delete?')) { await api.delete(path); load(); } };
  const cancelEdit = () => { setForm(emptyItem); setEditId(null); };

  const filtered = items.filter(i =>
    (!search || (i.name || '').toLowerCase().includes(search.toLowerCase())) &&
    (vegFilter === 'all' || i.type === vegFilter) &&
    (catFilter === 'all' || (i.category?._id || i.category) === catFilter)
  );

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Food Menu &amp; Pricing</h1><p className="page-sub">Categories, variants, add-on hints, station routing, availability and tax.</p></div>
        <div className="chip-row">
          <button className={'pill' + (tab === 'items' ? ' active' : '')} onClick={() => setTab('items')}>Food Items ({items.length})</button>
          <button className={'pill' + (tab === 'categories' ? ' active' : '')} onClick={() => setTab('categories')}>Categories ({categories.length})</button>
        </div>
      </div>

      {tab === 'items' && <>
        <div className="toolbar chip-row">
          <input className="input search-input" placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All Categories</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          {['all', 'veg', 'non-veg'].map(v => <button key={v} className={'pill' + (vegFilter === v ? ' active' : '')} onClick={() => setVegFilter(v)} style={{ textTransform: 'capitalize' }}>{v}</button>)}
        </div>
        <div className="grid-2-equal" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
          <div className="card">
            <div className="card-header"><div className="card-title">Food Items ({filtered.length})</div></div>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Category / Station</th><th>Price</th><th>Variants</th><th>Avail.</th><th></th></tr></thead><tbody>
              {filtered.map(i => <tr key={i._id}>
                <td><div className="split" style={{ gap: 8, flexWrap: 'nowrap' }}><span className="menu-card-icon" style={{ width: 38, height: 38, fontSize: 20, borderRadius: 9 }}>{foodIcon(i)}</span><div><span className={'veg-dot' + (i.type === 'non-veg' ? ' non' : '')} /><strong>{i.name}</strong>{i.sku && <div className="muted" style={{ fontSize: 10 }}>{i.sku}</div>}</div></div></td>
                <td>{i.category?.name}<div className="muted" style={{ fontSize: 10 }}>{i.station}</div></td>
                <td><strong>{inr(i.price)}</strong></td>
                <td className="muted" style={{ fontSize: 11 }}>{(i.variants || []).map(v => `${v.name}${v.priceDelta ? ` +${inr(v.priceDelta)}` : ''}`).join(' · ') || 'Regular'}</td>
                <td><button className={'badge ' + statusBadge(i.isAvailable ? 'active' : 'off')} style={{ border: 'none' }} onClick={async () => { await api.put(`/menu/${i._id}`, { isAvailable: !i.isAvailable }); load(); }}>{i.isAvailable ? 'Available' : 'Off'}</button></td>
                <td><div className="split">
                  <button className="btn btn-secondary btn-sm" onClick={() => { setForm({ ...emptyItem, ...i, addonsText: (i.addons || []).map(a => typeof a === 'string' ? a : a.name).join(', ') }); setEditId(i._id); }}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => del(`/menu/${i._id}`)}>✕</button>
                </div></td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan={6} className="empty">No menu items match filters.</td></tr>}
            </tbody></table></div>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">{editId ? 'Edit Food Item' : 'Add Food Item'}</div>{editId && <button className="btn btn-secondary btn-sm" onClick={cancelEdit}>Cancel</button>}</div>
            <div className="card-body">
              <form onSubmit={saveItem}>
                <div className="form-grid">
                  <div className="field"><label>Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                  <div className="field"><label>SKU / Code</label><input className="input" value={form.sku || ''} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU-016" /></div>
                  <div className="field"><label>Category *</label><select className="input" value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                    <option value="">Select</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select></div>
                  <div className="field"><label>Base Price (₹) *</label><input className="input" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
                  <div className="field"><label>Food Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="veg">Veg</option><option value="non-veg">Non-veg</option><option value="egg">Egg</option><option value="other">Other</option></select></div>
                  <div className="field"><label>Kitchen Station</label><input className="input" list="stations" value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} /><datalist id="stations">{['Main Kitchen', 'Tandoor', 'Chinese', 'Beverage', 'Dessert'].map(s => <option key={s} value={s} />)}</datalist></div>
                  <div className="field"><label>Tax %</label><input className="input" type="number" min="0" value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: e.target.value })} /></div>
                  <div className="field"><label>Icon (emoji, auto if blank)</label><input className="input" value={form.icon || ''} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Auto from name" /></div>
                </div>
                <div className="section-label" style={{ marginTop: 14 }}>Variants (size / portion)</div>
                {(form.variants || []).map((v, i) => <div className="payment-row" key={i}>
                  <input className="input" placeholder="Variant name" value={v.name} onChange={(e) => setVariant(i, 'name', e.target.value)} />
                  <input className="input" type="number" placeholder="Extra ₹" value={v.priceDelta} onChange={(e) => setVariant(i, 'priceDelta', e.target.value)} />
                  {(form.variants || []).length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => setForm(f => ({ ...f, variants: f.variants.filter((_, j) => j !== i) }))}>✕</button>}
                </div>)}
                <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setForm(f => ({ ...f, variants: [...(f.variants || []), { name: '', priceDelta: 0 }] }))}>+ Add Variant</button>
                <div className="field" style={{ marginTop: 14 }}><label>Quick Add-on Hints (comma separated)</label><input className="input" value={form.addonsText || ''} onChange={(e) => setForm({ ...form, addonsText: e.target.value })} placeholder="Extra Cheese, Extra Spicy" /></div>
                <div className="field" style={{ marginTop: 10 }}><label>Description</label><input className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <label className="option-row" style={{ marginTop: 12 }}><input type="checkbox" checked={!!form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available for ordering</label>
                <div className="form-actions"><button className="btn">{editId ? 'Update Item' : 'Add Item'}</button></div>
              </form>
            </div>
          </div>
        </div>
      </>}

      {tab === 'categories' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Categories</div></div>
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Items</th><th></th></tr></thead><tbody>
            {categories.map(c => <tr key={c._id}><td><strong>{c.name}</strong></td><td>{items.filter(i => (i.category?._id || i.category) === c._id).length}</td>
              <td><button className="btn btn-danger btn-sm" onClick={() => del(`/categories/${c._id}`)}>✕</button></td></tr>)}
          </tbody></table></div>
        </div>
        <div className="card"><div className="card-header"><div className="card-title">Add Category</div></div>
          <div className="card-body"><form onSubmit={saveCat}>
            <div className="field"><label>Name *</label><input className="input" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required /></div>
            <div className="field mt-16"><label>Description</label><input className="input" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} /></div>
            <div className="form-actions"><button className="btn">Add Category</button></div>
          </form></div>
        </div>
      </div>}
    </div>
  );
}
