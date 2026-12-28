import { useEffect, useState } from 'react';
import api from '../api';
import { dateTimeStr, inr, round2 } from '../utils/format';

const EXPENSE_CATS = ['Utilities', 'Rent', 'Raw Materials', 'Staff / Wages', 'Transport', 'Cleaning', 'Marketing', 'Maintenance', 'Other'];

export default function DayClose() {
  const [data, setData] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [expForm, setExpForm] = useState({ category: 'Utilities', description: '', amount: '', paymentMethod: 'cash' });
  const [countedCash, setCountedCash] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => Promise.all([api.get('/day-close'), api.get('/expenses')])
    .then(([d, e]) => {
      setData(d.data);
      setExpenses(e.data || []);
      setCountedCash(String(d.data.expectedCash ?? 0));
    }).catch(() => {});
  useEffect(() => { load(); }, []);

  const notify = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2800); };
  const addExpense = async (e) => {
    e.preventDefault(); setError('');
    try {
      await api.post('/expenses', { ...expForm, amount: Number(expForm.amount || 0) });
      setExpForm({ category: 'Utilities', description: '', amount: '', paymentMethod: 'cash' });
      load(); notify('Expense recorded');
    } catch (err) { setError(err.response?.data?.message || 'Could not save expense'); }
  };
  const deleteExpense = async (id) => { if (confirm('Delete this expense?')) { await api.delete(`/expenses/${id}`); load(); } };
  const closeDay = async () => {
    if (!data || data.closed) return;
    if (!confirm('Confirm day close? Next day opening cash will be set to the counted cash amount.')) return;
    setError('');
    try {
      await api.post('/day-close', {
        countedCash: Number(countedCash || 0),
        closingCash: Number(countedCash || 0),
        nextOpeningCash: Number(countedCash || 0),
        variance: round2(Number(countedCash || 0) - Number(data.expectedCash || 0)),
        notes,
      });
      await load(); notify('Day closed successfully');
    } catch (err) { setError(err.response?.data?.message || 'Day close failed'); }
  };

  if (!data) return <div className="card"><div className="card-body">Loading day close...</div></div>;
  const cashInHand = Number(countedCash || 0);
  const variance = round2(cashInHand - Number(data.expectedCash || 0));
  const paymentRows = Object.entries(data.byPayment || {});

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Day Close &amp; Settlement</h1><p className="page-sub">Shift reconciliation, cash drawer count, expense ledger and printable day-end summary.</p></div>
        <div className="header-actions">
          <span className="badge badge-gray">Date: {data.date}</span>
          <button className="btn btn-secondary" onClick={load}>Refresh</button>
          <button className="btn btn-secondary" onClick={() => window.print()}>Print Summary</button>
        </div>
      </div>
      {msg && <div className="alert-success mb-16">{msg}</div>}
      {error && <div className="alert-error mb-16">{error}</div>}
      {data.closed && <div className="alert-success mb-16">Day closed at {dateTimeStr(data.closing?.closedAt)} · Counted cash {inr(data.closing?.countedCash)} · Variance {inr(data.closing?.variance)}</div>}

      <div id="print-report">
        <div className="mini-count-row">
          <div className="mini-count"><span>{inr(data.sales)}</span><small>Today's Sales</small></div>
          <div className="mini-count"><span>{data.orders}</span><small>Orders</small></div>
          <div className="mini-count"><span>{inr(data.expectedCash)}</span><small>Expected Cash</small></div>
          <div className="mini-count"><span>{inr(data.expenseTotal)}</span><small>Expenses</small></div>
          <div className="mini-count"><span>{inr(data.tax)}</span><small>Tax Collected</small></div>
          <div className="mini-count"><span>{inr(data.discount)}</span><small>Discounts</small></div>
        </div>

        <div className="grid-2-equal">
          <div className="card">
            <div className="card-header"><div className="card-title">Payment Mode Ledger</div></div>
            <div className="table-wrap"><table><thead><tr><th>Mode</th><th>Collected</th><th>Share</th></tr></thead><tbody>
              {paymentRows.map(([mode, amt]) => <tr key={mode}><td style={{ textTransform: 'capitalize' }}><strong>{mode}</strong></td><td>{inr(amt, 2)}</td><td>{data.sales ? round2(amt / data.sales * 100) : 0}%</td></tr>)}
              {!paymentRows.length && <tr><td colSpan={3} className="empty">No payments today.</td></tr>}
            </tbody></table></div>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">Cash Drawer Reconciliation</div></div>
            <div className="card-body">
              <div className="cart-totals">
                <div className="cart-row"><span>Opening Cash</span><span>{inr(data.openingCash)}</span></div>
                <div className="cart-row"><span>+ Cash Sales</span><span>{inr(data.cashCollected)}</span></div>
                <div className="cart-row"><span>− Cash Expenses</span><span>-{inr(data.cashExpenses)}</span></div>
                <div className="cart-row total"><span>Expected Cash</span><span>{inr(data.expectedCash)}</span></div>
              </div>
              <div className="form-grid" style={{ marginTop: 14 }}>
                <div className="field"><label>Counted Cash (₹)</label><input className="input" type="number" min="0" step="0.01" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} disabled={data.closed} /></div>
                <div className="field"><label>Variance</label><input className="input" value={variance === 0 ? '0.00 · Matched' : `${variance > 0 ? '+' : ''}${variance} · ${variance > 0 ? 'Excess' : 'Short'}`} readOnly style={{ color: variance === 0 ? 'var(--success)' : 'var(--danger)' }} /></div>
              </div>
              <div className="field" style={{ marginTop: 12 }}><label>Day Close Notes</label><input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional shift notes" disabled={data.closed} /></div>
              <div className="form-actions">
                <button className="btn" disabled={data.closed} onClick={closeDay}>{data.closed ? 'Day Already Closed' : 'Confirm Day Close'}</button>
              </div>
              <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>Closing cash becomes next day's opening cash. All figures are saved in demo storage.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2-equal" style={{ marginTop: 18 }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Expenses ({expenses.length})</div></div>
          <div className="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Mode</th><th>Amount</th><th></th></tr></thead><tbody>
            {expenses.map(e => <tr key={e._id}><td className="muted" style={{ fontSize: 11 }}>{e.date}</td><td>{e.category}</td><td>{e.description || '—'}</td><td style={{ textTransform: 'capitalize' }}>{e.paymentMethod}</td><td><strong>{inr(e.amount)}</strong></td><td><button className="btn btn-danger btn-sm" onClick={() => deleteExpense(e._id)}>✕</button></td></tr>)}
            {expenses.length === 0 && <tr><td colSpan={6} className="empty">No expenses recorded today.</td></tr>}
          </tbody></table></div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">Record Expense</div></div>
          <div className="card-body"><form onSubmit={addExpense}><div className="form-grid">
            <div className="field"><label>Category</label><select className="input" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>{EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}</select></div>
            <div className="field"><label>Payment Mode</label><select className="input" value={expForm.paymentMethod} onChange={(e) => setExpForm({ ...expForm, paymentMethod: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank</option></select></div>
            <div className="field"><label>Amount (₹) *</label><input className="input" type="number" min="0" step="0.01" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} required /></div>
            <div className="field"><label>Description</label><input className="input" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} placeholder="e.g. Electricity bill" /></div>
          </div><div className="form-actions"><button className="btn">Add Expense</button></div></form></div>
        </div>
      </div>

      {data.history?.length > 0 && <div className="card" style={{ marginTop: 18 }}>
        <div className="card-header"><div className="card-title">Day Close History</div></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Closed At</th><th>Sales</th><th>Expected Cash</th><th>Counted Cash</th><th>Variance</th><th>Notes</th></tr></thead><tbody>
          {data.history.map(c => <tr key={c._id}><td><strong>{c.date}</strong></td><td className="muted" style={{ fontSize: 11 }}>{dateTimeStr(c.closedAt)}</td><td>{inr(c.summary?.sales)}</td><td>{inr(c.summary?.expectedCash)}</td><td>{inr(c.countedCash)}</td><td className={Number(c.variance) === 0 ? 'success-text' : 'danger-text'}>{inr(c.variance)}</td><td className="muted" style={{ fontSize: 11 }}>{c.notes || '—'}</td></tr>)}
        </tbody></table></div>
      </div>}
    </div>
  );
}
