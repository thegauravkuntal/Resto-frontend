import { useEffect, useState } from 'react';
import api from '../api';
import { csvDownload, inr, round2 } from '../utils/format';

const KINDS = [
  ['sales', 'Sales Report'],
  ['orders', 'Order Register'],
  ['items', 'Item Sales'],
  ['tax', 'GST / Tax Summary'],
  ['payments', 'Payment Breakdown'],
  ['discounts', 'Discounts & Coupons'],
  ['staff', 'Staff Performance'],
];

export default function Reports() {
  const [kind, setKind] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('all');
  const [payment, setPayment] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    const q = new URLSearchParams({ type: kind });
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    if (type !== 'all') q.set('orderType', type);
    if (payment !== 'all') q.set('payment', payment);
    api.get(`/dashboard/reports?${q}`).then(r => setData(r.data)).catch(() => setError('Unable to load report'));
  };
  useEffect(() => { load(); }, [kind]);

  const t = data?.totals || {};
  const sales = t.sales ?? data?.totalSales ?? 0;
  const tax = t.tax ?? data?.totalTax ?? 0;
  const discount = t.discount ?? data?.totalDiscount ?? 0;
  const orders = t.orders ?? data?.orderCount ?? 0;
  const avgBill = t.avgBill ?? (orders ? round2(sales / orders) : 0);
  const maxItem = Math.max(...(data?.topItems || []).map(x => Number(x.amount || 0)), 1);

  const exportCsv = () => {
    if (!data?.rows?.length) return;
    csvDownload(`restrosoft-${kind}-${from || 'all'}-${to || 'today'}.csv`, [data.headers, ...data.rows]);
  };

  return (
    <div id="print-report">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports &amp; Control</h1>
          <p className="page-sub">Sales, GST, payment modes, item movement, discount ledger and staff performance.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={exportCsv} disabled={!data?.rows?.length}>Export CSV</button>
          <button className="btn btn-secondary" onClick={() => window.print()}>Print Report</button>
        </div>
      </div>

      <div className="toolbar chip-row" style={{ marginBottom: 16 }}>
        {KINDS.map(([k, label]) => <button key={k} className={'pill' + (kind === k ? ' active' : '')} onClick={() => setKind(k)}>{label}</button>)}
      </div>

      <div className="toolbar">
        <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All Order Types</option><option value="dine-in">Dine-in</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option><option value="online">Online</option>
        </select>
        <select className="input" value={payment} onChange={(e) => setPayment(e.target.value)}>
          <option value="all">All Payments</option><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="wallet">Wallet</option><option value="credit">Credit</option>
        </select>
        <button className="btn" onClick={load}>Generate Report</button>
        <button className="btn btn-secondary" onClick={() => { setFrom(''); setTo(''); setType('all'); setPayment('all'); setTimeout(load, 0); }}>Clear</button>
      </div>

      {error && <div className="alert-error mb-16">{error}</div>}
      {!data ? <div className="card card-body">Loading report...</div> : <>
        <div className="mini-count-row">
          <div className="mini-count"><span>{inr(sales)}</span><small>Net Sales</small></div>
          <div className="mini-count"><span>{orders}</span><small>{kind === 'items' ? 'Items' : 'Orders / Entries'}</small></div>
          <div className="mini-count"><span>{inr(avgBill)}</span><small>Average Bill</small></div>
          <div className="mini-count"><span>{inr(tax)}</span><small>Tax Collected</small></div>
          <div className="mini-count"><span>{inr(discount)}</span><small>Discounts</small></div>
          {t.qty !== undefined && <div className="mini-count"><span>{t.qty}</span><small>Qty Sold</small></div>}
        </div>

        {(kind === 'sales' || kind === 'items') && data.topItems?.length > 0 && <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header"><div className="card-title">Top Selling Items</div><span className="muted" style={{ fontSize: 12 }}>Revenue by item</span></div>
          <div className="card-body">
            <div className="hz-bars">
              {data.topItems.slice(0, 8).map((it) => (
                <div className="hz-bar-col" key={it.name} title={`${it.name}: ${inr(it.amount)} (${it.qty} sold)`}>
                  <div className="hz-bar-val">{inr(it.amount)}</div>
                  <div className="hz-bar" style={{ height: `${Math.max(4, (Number(it.amount || 0) / maxItem) * 100)}%`, background: 'var(--primary)' }} />
                  <div className="hz-bar-label" title={it.name}>{it.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>}

        {kind === 'tax' && <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header"><div className="card-title">GST Breakdown</div></div>
          <div className="card-body">
            <div className="form-grid">
              <div className="field"><label>Taxable Value</label><input className="input" value={inr(t.sales ?? sales)} readOnly /></div>
              <div className="field"><label>CGST</label><input className="input" value={inr(data.byTax?.CGST || 0, 2)} readOnly /></div>
              <div className="field"><label>SGST</label><input className="input" value={inr(data.byTax?.SGST || 0, 2)} readOnly /></div>
              <div className="field"><label>Total Tax</label><input className="input" value={inr(tax, 2)} readOnly /></div>
            </div>
          </div>
        </div>}

        {kind === 'payments' && Object.keys(data.byPayment || {}).length > 0 && <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header"><div className="card-title">Collection by Mode</div></div>
          <div className="card-body chip-row">
            {Object.entries(data.byPayment).map(([k, v]) => <span className="badge badge-green" key={k} style={{ textTransform: 'capitalize', padding: '8px 12px' }}>{k}: {inr(v, 2)} ({sales ? round2(v / sales * 100) : 0}%)</span>)}
          </div>
        </div>}

        <div className="card">
          <div className="card-header"><div className="card-title">{KINDS.find(([k]) => k === kind)?.[1]} · {data.rows?.length || 0} rows</div></div>
          <div className="table-wrap"><table>
            <thead><tr>{(data.headers || []).map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {(data.rows || []).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v ?? '—'}</td>)}</tr>)}
              {!data.rows?.length && <tr><td colSpan={Math.max(1, data.headers?.length || 1)} className="empty">No records for selected filters.</td></tr>}
            </tbody>
          </table></div>
        </div>
      </>}
    </div>
  );
}
