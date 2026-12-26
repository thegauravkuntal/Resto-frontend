import { useEffect, useState } from 'react';
import api from '../api';

const inr = (n) => 'â‚¹' + Number(n || 0).toLocaleString('en-IN');
const emptyItem = { name: '', category: '', price: '', description: '', type: 'veg', station: 'Main Kitchen', taxPercent: 5, isAvailable: true, icon: '🍽️' };

const foodIcon = (it) => {
  if (it.icon) return it.icon;
  const n = (it.name||'').toLowerCase();
  if (n.includes('paneer tikka')) return '🍢';
  if (n.includes('manchur')) return '🥟';
  if (n.includes('wing')) return '🍗';
  if (n.includes('butter chicken')) return '🍛';
  if (n.includes('paneer')) return '🧀';
  if (n.includes('dal')) return '🥘';
  if (n.includes('garlic naan')) return '🥖';
  if (n.includes('naan') || n.includes('roti') || n.includes('bread')) return '🫓';
  if (n.includes('biryani')) return '🍚';
  if (n.includes('rice')) return '🍚';
  if (n.includes('chai') || n.includes('tea')) return '☕';
  if (n.includes('coffee')) return '🥤';
  if (n.includes('juice') || n.includes('shake') || n.includes('cold')) return '🥤';
  if (n.includes('gulab') || n.includes('jamun') || n.includes('dessert') || n.includes('sweet')) return '🍮';
  if (n.includes('cake') || n.includes('pastry')) return '🍰';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('burger')) return '🍔';
  if (n.includes('momo')) return '🥟';
  if (n.includes('noodle') || n.includes('chow')) return '🍜';
  if (n.includes('sandwich')) return '🥪';
  if (n.includes('salad')) return '🥗';
  if (n.includes('soup')) return '🍲';
  if (n.includes('fish')) return '🐟';
  if (n.includes('egg')) return '🥚';
  if (n.includes('chicken') || n.includes('mutton')) return '🍗';
  return it.type === 'non-veg' ? '🍗' : '🍽️';
};

export default function Menu() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('items');
  const [form, setForm] = useState(emptyItem);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  const load = () => Promise.all([api.get('/menu'), api.get('/categories')]).then(([m, c]) => { setItems(m.data); setCategories(c.data); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const saveItem = async (e) => {
    e.preventDefault();
    const payload = { ...form, category: form.category || categories[0]?._id, price: Number(form.price || 0), taxPercent: Number(form.taxPercent || 0) };
    if (editId) await api.put(`/menu/${editId}`, payload); else await api.post('/menu', payload);
    setForm(emptyItem); setEditId(null); load();
  };
  const saveCat = async (e) => {
    e.preventDefault();
    await api.post('/categories', catForm);
    setCatForm({ name: '', description: '' }); load();
  };
  const del = async (path) => { if (confirm('Delete?')) { await api.delete(path); load(); } };

  const filtered = items.filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Food Menu &amp; Pricing</h1><p className="page-sub">Categories, items, station routing, availability and tax.</p></div>
        <div className="chip-row">
          <button className={'pill' + (tab === 'items' ? ' active' : '')} onClick={() => setTab('items')}>Food Items ({items.length})</button>
          <button className={'pill' + (tab === 'categories' ? ' active' : '')} onClick={() => setTab('categories')}>Categories ({categories.length})</button>
        </div>
      </div>

      {tab === 'items' && <>
        <div className="grid-2-equal" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
          <div className="card">
            <div className="card-header"><div className="card-title">Food Items</div><input className="input" style={{ width: 180 }} placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <div className="table-wrap"><table><thead><tr><th>Image</th><th>Item</th><th>Category</th><th>Station</th><th>Price</th><th>Avail.</th><th></th></tr></thead><tbody>
              {filtered.map(i => <tr key={i._id}>
                <td><div style={{width:46,height:42,borderRadius:10,background:'var(--bg-soft)',border:'1px solid var(--line)',display:'grid',placeItems:'center',fontSize:22}}>{foodIcon(i)}</div></td><td><span className={'veg-dot' + (i.type === 'non-veg' ? ' non' : '')} /><strong>{i.name}</strong></td>
                <td>{i.category?.name}</td><td>{i.station}</td><td>{inr(i.price)}</td>
                <td><button className={'badge ' + (i.isAvailable ? 'badge-green' : 'badge-red')} style={{ border: 'none' }} onClick={async () => { await api.put(`/menu/${i._id}`, { isAvailable: !i.isAvailable }); load(); }}>{i.isAvailable ? 'Available' : 'Off'}</button></td>
                <td><div className="split">
                  <button className="btn btn-secondary btn-sm" onClick={() => { setForm({ ...i, category: i.category?._id || i.category }); setEditId(i._id); }}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => del(`/menu/${i._id}`)}>âœ•</button>
                </div></td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan={6} className="empty">No Food Items</td></tr>}
            </tbody></table></div>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">{editId ? 'Edit Food Item' : 'Add Food Item'}</div>{editId && <button className="btn btn-secondary btn-sm" onClick={() => { setForm(emptyItem); setEditId(null); }}>Cancel</button>}</div>
            <div className="card-body">
              <form onSubmit={saveItem}>
                <div className="form-grid">
                  <div className="field"><label>Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                  <div className="field"><label>Category *</label><select className="input" value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                    <option value="">Select</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select></div>
                  <div className="field"><label>Price (â‚¹) *</label><input className="input" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
                  <div className="field"><label>Food Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="veg">Veg</option><option value="non-veg">Non-veg</option><option value="egg">Egg</option><option value="other">Other</option></select></div>
                  <div className="field"><label>Kitchen Station</label><input className="input" list="stations" value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} /><datalist id="stations">{['Main Kitchen', 'Tandoor', 'Chinese', 'Beverage', 'Dessert'].map(s => <option key={s} value={s} />)}</datalist></div>
                  <div className="field"><label>Tax %</label><input className="input" type="number" min="0" value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: e.target.value })} /></div>
                  <div className="field"><label>Icon (emoji)</label><input className="input" value={form.icon || ''} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="🍛" /></div>
                  <div className="field" style={{ gridColumn: '1/-1' }}><label>Description</label><input className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                </div>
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
              <td><button className="btn btn-danger btn-sm" onClick={() => del(`/categories/${c._id}`)}>âœ•</button></td></tr>)}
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




