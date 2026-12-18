'use client';

import { useState } from 'react';
import CollegePage, { Notice, PageHeader } from '@/components/CollegePage';
import { Badge, Card, EmptyState, btnPrimary, btnSecondary, fieldError, fieldLabel, inputCls, td, th } from '@/components/ui';
import { Modal, notify } from '@/components/overlays';
import { formatDate } from '@/lib/data';
import { downloadFile, esc, htmlDocument } from '@/lib/download';
import { CYCLES, formatMoney, payInvoice, paymentSummary, today } from '@/lib/college';

const METHODS = ['Bank transfer', 'Card', 'Cheque'];

function invoiceHtml(inv, profile, kind) {
  const receipt = kind === 'receipt';
  const title = receipt ? `Receipt ${inv.receipt}` : `Invoice ${inv.no}`;
  return htmlDocument(title, `
    <h1>${esc(title)}</h1><div class="muted">ACBSP Accreditation Portal · simulated billing</div>
    <table><tr><th>Billed to</th><th>${receipt ? 'Paid on' : 'Due date'}</th><th>Cycle</th></tr>
    <tr><td>${esc(profile.name)}<br>${esc(profile.address)}<br>${esc(profile.email)}</td><td>${esc(receipt ? inv.paidOn : inv.due)}</td><td>${esc(inv.cycle)}</td></tr></table>
    <table><tr><th>Description</th><th class="right">Amount</th></tr>
    <tr><td>${esc(inv.description)} (${esc(inv.no)})</td><td class="right">${esc(formatMoney(inv.amount))}</td></tr>
    <tr class="total"><td>Total ${receipt ? 'paid' : 'due'}</td><td class="right">${esc(formatMoney(inv.amount))}</td></tr></table>
    <p>Status: <span class="badge">${esc(inv.status)}</span>${receipt ? ` · Method: ${esc(inv.method)}` : ''}</p>`);
}

function Payments({ session, data, update, readOnly }) {
  const col = data.college;
  const [cycle, setCycle] = useState('all');
  const [paying, setPaying] = useState(null);
  const [method, setMethod] = useState(METHODS[0]);
  const [payer, setPayer] = useState('');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [doc, setDoc] = useState(null); // { inv, kind }

  const list = col.invoices.filter((i) => cycle === 'all' || i.cycle === cycle);
  const sum = paymentSummary(list);
  const overdue = (i) => i.status !== 'Paid' && i.due < today();

  function openPay(inv) {
    setPaying(inv); setMethod(METHODS[0]); setPayer(col.profile.contactPerson || ''); setAgree(false); setErr('');
  }
  function confirmPay(e) {
    e.preventDefault();
    if (!payer.trim()) { setErr('Please enter the payer name.'); return; }
    if (!agree) { setErr('Please confirm that this is a simulated payment.'); return; }
    const no = paying.no;
    if (update((d) => payInvoice(d, no, method, session.institutionId))) notify(`Payment recorded for ${no}. Receipt ${no.replace('INV', 'RCPT')} is ready.`);
    setPaying(null);
  }
  function download(inv, kind) {
    downloadFile(`${kind === 'receipt' ? inv.receipt : inv.no}.html`, invoiceHtml(inv, col.profile, kind), 'text/html');
    notify(`${kind === 'receipt' ? 'Receipt' : 'Invoice'} downloaded.`);
  }

  return (
    <>
      <PageHeader crumb="Payments" title="Accreditation Fees & Payments">
        <select aria-label="Filter by cycle" className={`${inputCls} w-auto`} value={cycle} onChange={(e) => setCycle(e.target.value)}>
          <option value="all">All cycles</option>{CYCLES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </PageHeader>
      <Notice icon="bi-credit-card-2-front">
        <strong>Simulated payment gateway:</strong> payments and receipts are recorded in this browser for demonstration. No money is taken and no card details are asked for.
      </Notice>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><div className="text-[13px] text-muted">Total invoiced</div><div className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{formatMoney(sum.invoiced)}</div></Card>
        <Card><div className="text-[13px] text-muted">Paid</div><div className="mt-1 text-2xl font-extrabold tabular-nums text-success-ink">{formatMoney(sum.paid)}</div></Card>
        <Card><div className="text-[13px] text-muted">Outstanding</div><div className={`mt-1 text-2xl font-extrabold tabular-nums ${sum.outstanding ? 'text-warning-ink' : 'text-ink'}`}>{formatMoney(sum.outstanding)}</div><div className="text-xs text-muted">{sum.pendingCount} invoice{sum.pendingCount === 1 ? '' : 's'} pending</div></Card>
      </div>

      <Card className="p-0!">
        <div className="px-5 pt-5"><h2 className="mb-4 flex items-center gap-2 font-semibold text-ink"><i className="bi bi-receipt text-accent-ink" />Invoices and payment history</h2></div>
        {list.length === 0 ? <EmptyState icon="bi-receipt" title="No invoices for this cycle" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="border-y border-line bg-subtle"><tr><th className={`${th} pl-5`}>Invoice</th><th className={th}>Description</th><th className={th}>Cycle</th><th className={`${th} text-right`}>Amount</th><th className={th}>Paid / due</th><th className={th}>Status</th><th className={`${th} pr-5 text-right`}>Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {list.map((i) => (
                  <tr key={i.no} className="text-sm text-ink transition-colors hover:bg-subtle">
                    <td className={`${td} pl-5 font-semibold`}>{i.no}</td>
                    <td className={td}>{i.description}</td>
                    <td className={td}>{i.cycle}</td>
                    <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(i.amount)}</td>
                    <td className={td}>{i.status === 'Paid' ? formatDate(i.paidOn) : <span className={overdue(i) ? 'text-danger-ink' : ''}>Due {formatDate(i.due)}</span>}</td>
                    <td className={td}><Badge tone={i.status === 'Paid' ? 'success' : overdue(i) ? 'danger' : 'warning'}>{i.status === 'Paid' ? 'Paid' : overdue(i) ? 'Overdue' : 'Pending'}</Badge></td>
                    <td className={`${td} pr-5`}>
                      <div className="flex justify-end gap-1.5">
                        <button type="button" className={`${btnSecondary} px-2.5! py-1!`} onClick={() => setDoc({ inv: i, kind: 'invoice' })} aria-label={`Invoice ${i.no}`}><i className="bi bi-file-earmark-text" />Invoice</button>
                        {i.status === 'Paid'
                          ? <button type="button" className={`${btnSecondary} px-2.5! py-1!`} onClick={() => setDoc({ inv: i, kind: 'receipt' })} aria-label={`Receipt for ${i.no}`}><i className="bi bi-receipt" />Receipt</button>
                          : <button type="button" className={`${btnPrimary} px-2.5! py-1!`} disabled={readOnly} onClick={() => openPay(i)} aria-label={`Pay ${i.no}`}><i className="bi bi-credit-card" />Pay now</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!paying} title={paying ? `Pay ${paying.no}` : ''} icon="bi-credit-card" onClose={() => setPaying(null)}
        footer={<><button type="button" className={btnSecondary} onClick={() => setPaying(null)}>Cancel</button><button type="submit" form="payForm" className={btnPrimary}>Confirm payment</button></>}>
        {paying && (
          <form id="payForm" onSubmit={confirmPay} className="space-y-4">
            <div className="rounded-xl bg-subtle p-4"><div className="text-sm text-muted">{paying.description} · {paying.cycle}</div><div className="text-3xl font-extrabold tabular-nums text-ink">{formatMoney(paying.amount)}</div></div>
            <div><label htmlFor="payMethod" className={fieldLabel}>Payment method</label><select id="payMethod" className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
            <div><label htmlFor="payPayer" className={fieldLabel}>Payer name</label><input id="payPayer" className={inputCls} value={payer} onChange={(e) => { setPayer(e.target.value); setErr(''); }} /></div>
            <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-accent" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErr(''); }} />I understand this is a simulated payment and no money is transferred.</label>
            {err && <p className={fieldError}>{err}</p>}
          </form>
        )}
      </Modal>

      <Modal open={!!doc} wide title={doc ? (doc.kind === 'receipt' ? `Receipt ${doc.inv.receipt}` : `Invoice ${doc.inv.no}`) : ''} icon="bi-file-earmark-text" onClose={() => setDoc(null)}
        footer={doc && <><button type="button" className={btnSecondary} onClick={() => setDoc(null)}>Close</button><button type="button" className={btnPrimary} onClick={() => download(doc.inv, doc.kind)}><i className="bi bi-download" />Download</button></>}>
        {doc && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div><div className="text-muted">Billed to</div><div className="font-semibold text-ink">{col.profile.name}</div><div className="text-muted">{col.profile.address}</div></div>
              <div><div className="text-muted">{doc.kind === 'receipt' ? 'Paid on' : 'Due date'}</div><div className="font-semibold text-ink">{formatDate(doc.kind === 'receipt' ? doc.inv.paidOn : doc.inv.due)}</div></div>
              <div><div className="text-muted">Cycle</div><div className="font-semibold text-ink">{doc.inv.cycle}</div></div>
            </div>
            <table className="w-full">
              <thead className="border-y border-line bg-subtle"><tr><th className={th}>Description</th><th className={`${th} text-right`}>Amount</th></tr></thead>
              <tbody><tr><td className={`${td} text-ink`}>{doc.inv.description} ({doc.inv.no})</td><td className={`${td} text-right tabular-nums text-ink`}>{formatMoney(doc.inv.amount)}</td></tr>
                <tr className="border-t border-line font-bold"><td className={`${td} text-ink`}>Total {doc.kind === 'receipt' ? 'paid' : 'due'}</td><td className={`${td} text-right tabular-nums text-ink`}>{formatMoney(doc.inv.amount)}</td></tr></tbody>
            </table>
            <div className="flex items-center gap-2"><Badge tone={doc.inv.status === 'Paid' ? 'success' : 'warning'}>{doc.inv.status}</Badge>{doc.kind === 'receipt' && <span className="text-muted">Paid by {doc.inv.method}</span>}</div>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function PaymentsPage() {
  return <CollegePage module="payments" title="Payments & Invoices" subtitle="Accreditation fees, invoices and receipts" Body={Payments} />;
}
