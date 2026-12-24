import { useEffect } from 'react';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const dt = (d) => d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';

export default function BillModal({ bill, onClose, autoPrint = true }) {
  useEffect(() => {
    if (!bill || !autoPrint) return;
    const t = setTimeout(() => window.print(), 350);
    return () => clearTimeout(t);
  }, [bill, autoPrint]);

  if (!bill) return null;
  const o = bill.outlet || {};

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Bill · {bill.billNo}</h3>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="bill-paper" id="print-bill">
            <div className="bill-title">{o.name || 'Restaurant'}</div>
            {o.address && <div className="bill-sub">{o.address}</div>}
            {(o.phone || o.gstin) && <div className="bill-sub">{[o.phone && `Ph: ${o.phone}`, o.gstin && `GSTIN: ${o.gstin}`].filter(Boolean).join('  |  ')}</div>}
            <div className="bill-line" />
            <div className="bill-row"><span>Bill No</span><strong>{bill.billNo}</strong></div>
            <div className="bill-row"><span>Date</span><span>{dt(bill.date)}</span></div>
            <div className="bill-row"><span>Order No</span><span>{bill.orderNo}</span></div>
            <div className="bill-row"><span>Type</span><span style={{ textTransform: 'capitalize' }}>{bill.type}</span></div>
            {(bill.tableName || bill.table) && <div className="bill-row"><span>Table</span><strong>{bill.tableName || bill.table}</strong></div>}
            {bill.customerName && <div className="bill-row"><span>Customer</span><span>{bill.customerName}</span></div>}
            <div className="bill-line" />
            <div className="bill-row bill-head"><span style={{ flex: 1 }}>ITEM</span><span style={{ width: 34, textAlign: 'center' }}>QTY</span><span style={{ width: 66, textAlign: 'right' }}>AMOUNT</span></div>
            {(bill.items || []).map((it, i) => (
              <div key={i}>
                <div className="bill-row">
                  <span style={{ flex: 1 }}>{it.name}</span>
                  <span style={{ width: 34, textAlign: 'center' }}>{it.qty}</span>
                  <span style={{ width: 66, textAlign: 'right' }}>{inr(it.amount)}</span>
                </div>
                {it.notes && <div className="bill-note">Note: {it.notes}</div>}
              </div>
            ))}
            <div className="bill-line" />
            <div className="bill-row"><span>Subtotal</span><span>{inr(bill.subtotal)}</span></div>
            <div className="bill-row"><span>Tax</span><span>{inr(bill.tax)}</span></div>
            {bill.serviceCharge > 0 && <div className="bill-row"><span>Service Charge</span><span>{inr(bill.serviceCharge)}</span></div>}
            {bill.discount > 0 && <div className="bill-row"><span>Discount</span><span>-{inr(bill.discount)}</span></div>}
            <div className="bill-row bill-total"><span>TOTAL</span><span>{inr(bill.total)}</span></div>
            <div className="bill-line" />
            <div className="bill-row"><span>Payment</span><strong style={{ textTransform: 'capitalize' }}>{bill.paymentMethod} · {bill.paymentStatus}</strong></div>
            <div className="bill-thanks">{o.footer || 'Thank you! Visit again.'}</div>
          </div>
          <div className="form-actions">
            <button className="btn btn-secondary" onClick={onClose}>Close</button>
            <button className="btn" onClick={() => window.print()}>Print Bill</button>
          </div>
        </div>
      </div>
    </div>
  );
}
