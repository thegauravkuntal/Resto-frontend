import { useEffect, useState } from 'react';
import api from '../api';
import { dateTimeStr, inr, statusBadge } from '../utils/format';

const emptyRaw = { name: '', category: 'Vegetables', unit: 'kg', stock: '', minStock: '', costPrice: '', supplier: '' };
const emptySup = { name: '', phone: '', address: '', gstin: '' };

export default function Inventory() {
  const [tab, setTab] = useState('stock');
  const [stock, setStock] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [logs, setLogs] = useState([]);
  const [raw, setRaw] = useState(emptyRaw);
  const [sup, setSup] = useState(emptySup);
  const [purchaseItems, setPurchaseItems] = useState([{ item: '', qty: '', costPrice: '' }]);
  const [purchaseSupplier, setPurchaseSupplier] = useState('');
  const [adjusting, setAdjusting] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ delta: '', reason: '' });
  const [error, setError] = useState('');

  const load = () => Promise.all([api.get('/inventory'), api.get('/suppliers'), api.get('/purchases'), api.get('/stock-logs')])
    .then(([s, su, p, l]) => { setStock(s.data); setSuppliers(su.data); setPurchases(p.data); setLogs(l.data || []); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const addStock = async (e) => {
    e.preventDefault();
    await api.post('/inventory', { ...raw, stock: Number(raw.stock || 0), minStock: Number(raw.minStock || 0), costPrice: Number(raw.costPrice || 0), supplier: raw.supplier || null, lastUpdated: new Date().toISOString() });
    setRaw(emptyRaw); load();
  };
  const submitAdjust = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api.patch(`/inventory/${adjusting._id}/adjust`, { delta: Number(adjustForm.delta || 0), reason: adjustForm.reason.trim(), type: 'adjustment' });
      setAdjusting(null); setAdjustForm({ delta: '', reason: '' }); load();
    } catch (err) { setError(err.response?.data?.message || 'Adjustment failed'); }
  };
  const addSup = async (e) => { e.preventDefault(); await api.post('/suppliers', sup); setSup(emptySup); load(); };
  const del = async (path) => { if (confirm('Delete?')) { await api.delete(path); load(); } };

  const pTotal = purchaseItems.reduce((s, x) => s + Number(x.qty || 0) * Number(x.costPrice || 0), 0);
  const savePurchase = async (e) => {
    e.preventDefault();
    const items = purchaseItems.filter(x => x.item).map(x => {
      const inv = stock.find(i => i._id === x.item);
      return { item: x.item, name: inv?.name, unit: inv?.unit, qty: Number(x.qty || 0), costPrice: Number(x.costPrice || 0), total: Number(x.qty || 0) * Number(x.costPrice || 0) };
    });
    if (!items.length) return alert('Add at least one item');
    await api.post('/purchases', { supplier: purchaseSupplier || null, supplierName: suppliers.find(s => s._id === purchaseSupplier)?.name || '', items, totalAmount: pTotal });
    setPurchaseItems([{ item: '', qty: '', costPrice: '' }]); setPurchaseSupplier(''); load();
  };

  const low = stock.filter(i => Number(i.stock) <= Number(i.minStock));

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Inventory &amp; Purchase</h1><p className="page-sub">Raw-material stock, low-stock alerts, audit log, suppliers and purchase entries.</p></div></div>
      {low.length > 0 && <div className="alert-error mb-16"><strong>Low stock alert:</strong> {low.map(i => `${i.name} (${i.stock} ${i.unit} left)`).join(' · ')}</div>}
      {error && <div className="alert-error mb-16">{error}</div>}
      <div className="toolbar chip-row">
        {[['stock', `Raw Stock (${stock.length})`], ['logs', 'Stock Log'], ['suppliers', 'Suppliers'], ['purchase', 'Purchase Entry'], ['history', 'Purchase History']].map(([k, l]) =>
          <button key={k} className={'pill' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'stock' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div className="card"><div className="card-header"><div className="card-title">Stock Items</div></div>
          <div className="table-wrap"><table><thead><tr><th>Item</th><th>Stock</th><th>Min</th><th>Cost</th><th>Actions</th></tr></thead><tbody>
            {stock.map(i => <tr key={i._id}>
              <td><strong>{i.name}</strong><div className="muted" style={{ fontSize: 11 }}>{i.category} · {i.supplier?.name || 'No supplier'}</div></td>
              <td><span className={'badge ' + (Number(i.stock) <= Number(i.minStock) ? 'badge-red' : 'badge-green')}>{i.stock} {i.unit}</span></td>
              <td>{i.minStock} {i.unit}</td><td>{inr(i.costPrice)}/{i.unit}</td>
              <td><div className="split"><button className="btn btn-secondary btn-sm" onClick={() => { setAdjusting(i); setAdjustForm({ delta: '', reason: '' }); }}>± Adjust</button><button className="btn btn-danger btn-sm" onClick={() => del(`/inventory/${i._id}`)}>✕</button></div></td>
            </tr>)}
            {stock.length === 0 && <tr><td colSpan={5} className="empty">No inventory items</td></tr>}
          </tbody></table></div>
        </div>
        <div className="card"><div className="card-header"><div className="card-title">Add Raw Material</div></div>
          <div className="card-body"><form onSubmit={addStock}><div className="form-grid">
            <div className="field"><label>Name *</label><input className="input" value={raw.name} onChange={(e) => setRaw({ ...raw, name: e.target.value })} required /></div>
            <div className="field"><label>Category</label><input className="input" value={raw.category} onChange={(e) => setRaw({ ...raw, category: e.target.value })} /></div>
            <div className="field"><label>Unit</label><input className="input" value={raw.unit} onChange={(e) => setRaw({ ...raw, unit: e.target.value })} /></div>
            <div className="field"><label>Opening Stock</label><input className="input" type="number" value={raw.stock} onChange={(e) => setRaw({ ...raw, stock: e.target.value })} /></div>
            <div className="field"><label>Min Stock Alert</label><input className="input" type="number" value={raw.minStock} onChange={(e) => setRaw({ ...raw, minStock: e.target.value })} /></div>
            <div className="field"><label>Cost Price</label><input className="input" type="number" value={raw.costPrice} onChange={(e) => setRaw({ ...raw, costPrice: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Supplier</label><select className="input" value={raw.supplier} onChange={(e) => setRaw({ ...raw, supplier: e.target.value })}><option value="">None</option>{suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
          </div><div className="form-actions"><button className="btn">Add Item</button></div></form></div>
        </div>
      </div>}

      {tab === 'logs' && <div className="card">
        <div className="card-header"><div className="card-title">Stock Movement / Audit Log ({logs.length})</div></div>
        <div className="table-wrap"><table><thead><tr><th>Time</th><th>Item</th><th>Type</th><th>Change</th><th>Reason</th></tr></thead><tbody>
          {logs.map(l => <tr key={l._id}>
            <td className="muted" style={{ fontSize: 11 }}>{dateTimeStr(l.at)}</td>
            <td><strong>{l.name}</strong></td>
            <td style={{ textTransform: 'capitalize' }}>{l.type}</td>
            <td className={Number(l.delta) < 0 ? 'danger-text' : 'success-text'}><strong>{Number(l.delta) > 0 ? '+' : ''}{l.delta}</strong></td>
            <td className="muted" style={{ fontSize: 11 }}>{l.reason}</td>
          </tr>)}
          {logs.length === 0 && <tr><td colSpan={5} className="empty">No stock movements yet. Billing an order deducts ingredients automatically.</td></tr>}
        </tbody></table></div>
      </div>}

      {tab === 'suppliers' && <div className="grid-2-equal" style={{ gridTemplateColumns: '1.2fr 1fr' }}>
        <div className="card"><div className="card-header"><div className="card-title">Suppliers</div></div>
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>GSTIN</th><th></th></tr></thead><tbody>
            {suppliers.map(s => <tr key={s._id}><td><strong>{s.name}</strong></td><td>{s.phone || '—'}</td><td>{s.gstin || '—'}</td><td><button className="btn btn-danger btn-sm" onClick={() => del(`/suppliers/${s._id}`)}>✕</button></td></tr>)}
            {suppliers.length === 0 && <tr><td colSpan={4} className="empty">No suppliers</td></tr>}
          </tbody></table></div>
        </div>
        <div className="card"><div className="card-header"><div className="card-title">Add Supplier</div></div>
          <div className="card-body"><form onSubmit={addSup}><div className="form-grid">
            <div className="field"><label>Name *</label><input className="input" value={sup.name} onChange={(e) => setSup({ ...sup, name: e.target.value })} required /></div>
            <div className="field"><label>Phone</label><input className="input" value={sup.phone} onChange={(e) => setSup({ ...sup, phone: e.target.value })} /></div>
            <div className="field"><label>GSTIN</label><input className="input" value={sup.gstin} onChange={(e) => setSup({ ...sup, gstin: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}><label>Address</label><input className="input" value={sup.address} onChange={(e) => setSup({ ...sup, address: e.target.value })} /></div>
          </div><div className="form-actions"><button className="btn">Add Supplier</button></div></form></div>
        </div>
      </div>}

      {tab === 'purchase' && <div className="card"><div className="card-header"><div className="card-title">New Purchase Entry</div></div>
        <div className="card-body"><form onSubmit={savePurchase}>
          <div className="field mb-16" style={{ maxWidth: 320 }}><label>Supplier</label><select className="input" value={purchaseSupplier} onChange={(e) => setPurchaseSupplier(e.target.value)}><option value="">Select supplier</option>{suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
          <div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Cost / Unit</th><th>Total</th><th></th></tr></thead><tbody>
            {purchaseItems.map((x, idx) => <tr key={idx}>
              <td><select className="input" value={x.item} onChange={(e) => { const p = [...purchaseItems]; const inv = stock.find(i => i._id === e.target.value); p[idx] = { ...x, item: e.target.value, costPrice: inv?.costPrice || '' }; setPurchaseItems(p); }}><option value="">Select item</option>{stock.map(i => <option key={i._id} value={i._id}>{i.name} ({i.unit})</option>)}</select></td>
              <td><input className="input" type="number" min="0" value={x.qty} onChange={(e) => { const p = [...purchaseItems]; p[idx].qty = e.target.value; setPurchaseItems(p); }} /></td>
              <td><input className="input" type="number" min="0" value={x.costPrice} onChange={(e) => { const p = [...purchaseItems]; p[idx].costPrice = e.target.value; setPurchaseItems(p); }} /></td>
              <td><strong>{inr(Number(x.qty || 0) * Number(x.costPrice || 0))}</strong></td>
              <td><button type="button" className="btn btn-danger btn-sm" onClick={() => setPurchaseItems(purchaseItems.filter((_, i) => i !== idx))}>✕</button></td>
            </tr>)}
          </tbody></table></div>
          <div className="split mt-16" style={{ justifyContent: 'space-between' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPurchaseItems([...purchaseItems, { item: '', qty: '', costPrice: '' }])}>+ Add Row</button>
            <div className="split"><strong>Grand Total: {inr(pTotal)}</strong><button className="btn">Save Purchase &amp; Update Stock</button></div>
          </div>
        </form></div>
      </div>}

      {tab === 'history' && <div className="card"><div className="card-header"><div className="card-title">Purchase History</div></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Supplier</th><th>Items</th><th>Amount</th></tr></thead><tbody>
          {purchases.map(p => <tr key={p._id}><td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td><td>{p.supplierName || '—'}</td><td>{p.items?.map(i => `${i.name} ×${i.qty}`).join(', ')}</td><td><strong>{inr(p.totalAmount)}</strong></td></tr>)}
          {purchases.length === 0 && <tr><td colSpan={4} className="empty">No purchases recorded</td></tr>}
        </tbody></table></div>
      </div>}

      {adjusting && <div className="modal-backdrop" onClick={() => setAdjusting(null)}>
        <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3>Adjust Stock · {adjusting.name}</h3><button className="btn btn-secondary btn-sm" onClick={() => setAdjusting(null)}>✕</button></div>
          <div className="modal-body"><form onSubmit={submitAdjust}>
            <div className="muted mb-16">Current stock: <strong>{adjusting.stock} {adjusting.unit}</strong></div>
            <div className="field"><label>Quantity Change (+ add / − deduct)</label><input className="input" type="number" value={adjustForm.delta} onChange={(e) => setAdjustForm({ ...adjustForm, delta: e.target.value })} placeholder="e.g. +5 or -2" required /></div>
            <div className="field" style={{ marginTop: 12 }}><label>Reason *</label><input className="input" value={adjustForm.reason} onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })} placeholder="e.g. Spoilage / Stock count / Delivery" required /></div>
            <div className="form-actions"><button className="btn btn-secondary" type="button" onClick={() => setAdjusting(null)}>Cancel</button><button className="btn">Save Adjustment</button></div>
          </form></div>
        </div>
      </div>}
    </div>
  );
}
