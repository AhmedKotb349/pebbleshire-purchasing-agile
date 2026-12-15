import { useState } from 'react';
import { enterInvoice, forwardInvoice, fmt, matchInvoice, passForPayment, recordInvoice, totalOf } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, ItemRows, RoleGate, Table } from '../components.jsx';

function EnterInvoice() {
  const { state, run } = useApp();
  const ready = state.orders.filter((o) => o.status === 'Approved' && state.deliveries.some((d) => d.orderNo === o.no));
  const [no, setNo] = useState('');
  const order = ready.find((o) => o.no === (no || (ready[0] && ready[0].no)));
  const [number, setNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState(null);
  const lines = items || (order ? order.items.map((i) => ({ ...i })) : []);

  return (
    <Card title="Enter an invoice">
      <RoleGate roles={['Purchasing Administrator']}>
        {!order ? <p className="muted">An order needs a recorded delivery before its invoice can be entered.</p> : (
          <>
            <div className="row">
              <Field label="Purchase order">
                <select value={order.no} onChange={(e) => { setNo(e.target.value); setItems(null); }}>{ready.map((o) => <option key={o.no}>{o.no}</option>)}</select>
              </Field>
              <Field label="Invoice number"><input value={number} onChange={(e) => setNumber(e.target.value)} /></Field>
              <Field label="Invoice date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            <ItemRows items={lines} setItems={setItems} />
            <p className="muted">Invoice total: <strong>{fmt(totalOf(lines))}</strong></p>
            <div className="actions">
              <button onClick={() => { if (!run(enterInvoice, { number, date, orderNo: order.no, items: lines }).error) { setNumber(''); setItems(null); } }}>Enter invoice</button>
            </div>
          </>
        )}
      </RoleGate>
    </Card>
  );
}

function InvoiceCard({ inv }) {
  const { state, run, role } = useApp();
  const m = matchInvoice(state, inv);
  const [orderNos, setOrderNos] = useState(inv.orderNos.join(', '));
  const [date, setDate] = useState(inv.date);
  const tone = { Entered: 'warn', 'Passed for payment': 'good', Recorded: 'good', 'Sent to Accounts': 'good', Paid: 'good' }[inv.status];

  return (
    <Card title={`Invoice ${inv.number}`} aside={<Badge tone={tone}>{inv.status}</Badge>}>
      <Table
        head={['Item', 'Order qty', 'Delivered qty', 'Invoice qty', 'Order price', 'Invoice price']}
        rows={m.rows.map((r) => [r.description, r.orderQty, r.deliveredQty, r.invoiceQty, fmt(r.orderPrice), fmt(r.invoicePrice)])}
      />
      <div className="stats">
        <div><span>Order total</span><strong>{fmt(m.orderTotal)}</strong></div>
        <div><span>Invoice total</span><strong>{fmt(m.invoiceTotal)}</strong></div>
        <div><span>Delivery</span><strong>{m.deliveryResult}</strong></div>
        <div><span>Three-way check</span><Badge tone={m.status === 'Match' ? 'good' : 'bad'}>{m.status}</Badge></div>
      </div>
      <div className="actions">
        {inv.status === 'Entered' && role === 'Head of Institution' && (
          <button disabled={!m.canPass} onClick={() => run(passForPayment, inv.number, 'Head of Institution')}>Pass for payment</button>
        )}
        {inv.status === 'Passed for payment' && role === 'Purchasing Administrator' && (
          <>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <input value={orderNos} onChange={(e) => setOrderNos(e.target.value)} placeholder="PO-1001, PO-1002" />
            <button onClick={() => run(recordInvoice, inv.number, { date, orderNos: orderNos.split(',') })}>Save to invoice record</button>
          </>
        )}
        {inv.status === 'Recorded' && role === 'Purchasing Administrator' && <button onClick={() => run(forwardInvoice, inv.number)}>Forward to Accounts</button>}
      </div>
      {inv.passedBy && <p className="muted">Passed for payment by {inv.passedBy} on {inv.passedDate}. Orders: {inv.orderNos.join(', ')}. {inv.sentAt && `Sent to Accounts at ${inv.sentAt.replace('T', ' ').slice(0, 16)}.`}</p>}
    </Card>
  );
}

export default function InvoicesPage() {
  const { state } = useApp();
  return (
    <div className="stack">
      <EnterInvoice />
      {state.invoices.length === 0 ? <p className="muted">No invoices entered yet</p> : state.invoices.map((i) => <InvoiceCard key={i.number} inv={i} />)}
    </div>
  );
}
