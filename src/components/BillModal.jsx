import { useEffect } from 'react';
import { inr } from '../utils/format';
import { qrSvgPathSafe } from '../utils/tablesHelpers';

const dt = (d) => d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';

export default function BillModal({ bill, onClose, autoPrint = true }) {
  useEffect(() => {
    if (!bill || !autoPrint) return;
    const t = setTimeout(() => window.print(), 350);
    return () => clearTimeout(t);
  }, [bill, autoPrint]);

  if (!bill) return null;
  const o = bill.outlet || {};
  const upiQr = o.showQrOnBill !== false && o.upiId ? qrSvgPathSafe(`upi://pay?pa=${encodeURIComponent(o.upiId)}&pn=${encodeURIComponent(o.name || 'Restrosoft')}&am=${bill.total || 0}&cu=INR`) : null;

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
            {(o.phone || (o.showGstinOnBill !== false && o.gstin)) && <div className="bill-sub">{[o.phone && `Ph: ${o.phone}`, o.showGstinOnBill !== false && o.gstin && `GSTIN: ${o.gstin}`].filter(Boolean).join('  |  ')}</div>}
            <div className="bill-line" />
            <div className="bill-row"><span>Bill No</span><strong>{bill.billNo}</strong></div>
            <div className="bill-row"><span>Date</span><span>{dt(bill.date)}</span></div>
            <div className="bill-row"><span>Order No</span><span>{bill.orderNo}</span></div>
            <div className="bill-row"><span>Type</span><span style={{ textTransform: 'capitalize' }}>{bill.type}</span></div>
            {(bill.tableName || bill.table) && <div className="bill-row"><span>Table</span><strong>{bill.tableName || bill.table}</strong></div>}
            {bill.guests > 0 && <div className="bill-row"><span>Guests</span><span>{bill.guests}</span></div>}
            {bill.waiter && <div className="bill-row"><span>Served By</span><span>{bill.waiter}</span></div>}
            {bill.customerName && <div className="bill-row"><span>Customer</span><span>{bill.customerName}{bill.customerPhone ? ` · ${bill.customerPhone}` : ''}</span></div>}
            <div className="bill-line" />
            <div className="bill-row bill-head"><span style={{ flex: 1 }}>ITEM</span><span style={{ width: 34, textAlign: 'center' }}>QTY</span><span style={{ width: 66, textAlign: 'right' }}>AMOUNT</span></div>
            {(bill.items || []).map((it, i) => (
              <div key={i}>
                <div className="bill-row">
                  <span style={{ flex: 1 }}>{it.name}{it.variant && it.variant !== 'Regular' ? ` (${it.variant})` : ''}</span>
                  <span style={{ width: 34, textAlign: 'center' }}>{it.qty}</span>
                  <span style={{ width: 66, textAlign: 'right' }}>{inr(it.amount)}</span>
                </div>
                {it.addons?.length > 0 && <div className="bill-note">+ {it.addons.map(a => a.name).join(', ')}</div>}
                {it.notes && <div className="bill-note">Note: {it.notes}</div>}
              </div>
            ))}
            <div className="bill-line" />
            <div className="bill-row"><span>Subtotal</span><span>{inr(bill.subtotal)}</span></div>
            {bill.cgst > 0 && <div className="bill-row"><span>CGST</span><span>{inr(bill.cgst, 2)}</span></div>}
            {bill.sgst > 0 && <div className="bill-row"><span>SGST</span><span>{inr(bill.sgst, 2)}</span></div>}
            {!(bill.cgst > 0) && <div className="bill-row"><span>Tax</span><span>{inr(bill.tax)}</span></div>}
            {bill.serviceCharge > 0 && <div className="bill-row"><span>Service Charge</span><span>{inr(bill.serviceCharge)}</span></div>}
            {bill.discount > 0 && <div className="bill-row"><span>Discount{bill.coupon ? ` (${bill.coupon})` : bill.discountReason ? ` (${bill.discountReason})` : ''}</span><span>-{inr(bill.discount)}</span></div>}
            {bill.tip > 0 && <div className="bill-row"><span>Tip</span><span>{inr(bill.tip)}</span></div>}
            {bill.roundOff ? <div className="bill-row"><span>Round Off</span><span>{bill.roundOff > 0 ? '+' : ''}{bill.roundOff}</span></div> : null}
            <div className="bill-row bill-total"><span>TOTAL</span><span>{inr(bill.total)}</span></div>
            <div className="bill-line" />
            {bill.payments?.length > 1 ? bill.payments.map((p, i) => (
              <div className="bill-row" key={i}><span style={{ textTransform: 'capitalize' }}>{p.method}{p.ref ? ` (${p.ref})` : ''}</span><strong>{inr(p.amount)}</strong></div>
            )) : <div className="bill-row"><span>Payment</span><strong style={{ textTransform: 'capitalize' }}>{bill.paymentMethod} · {bill.paymentStatus}</strong></div>}
            {bill.change > 0 && <div className="bill-row"><span>Change Returned</span><span>{inr(bill.change)}</span></div>}
            {upiQr && <div style={{ textAlign: 'center', marginTop: 10 }}>
              <svg viewBox={`0 0 ${upiQr.width} ${upiQr.height}`} width="96" height="96" style={{ background: '#fff' }}><rect width={upiQr.width} height={upiQr.height} fill="#fff" /><path d={upiQr.path} fill="#111" /></svg>
              <div className="bill-sub" style={{ fontSize: 10 }}>Scan &amp; Pay · {o.upiId}</div>
            </div>}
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
