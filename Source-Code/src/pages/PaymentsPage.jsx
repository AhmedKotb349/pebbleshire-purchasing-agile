import { useState } from 'react';
import { fmt, markPaid, paidList, paymentQueue, raiseWithCountyHall, reconcile } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Card, Field, RoleGate, Table } from '../components.jsx';

export default function PaymentsPage() {
  const { state, run } = useApp();
  const [dates, setDates] = useState({});
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState('');
  const [result, setResult] = useState(null);
  const queue = paymentQueue(state);

  return (
    <div className="stack">
      <Card title="Payment queue">
        <RoleGate roles={['Accounts Clerk']}>
          <Table
            head={['Institution', 'Invoice', 'Orders', 'Total', 'Payment date', '']}
            empty="No invoices waiting for payment"
            rows={queue.map((i) => [
              i.institution, i.number, i.orderNos.join(', '), fmt(i.total),
              <input key="d" type="date" value={dates[i.number] || ''} onChange={(e) => setDates({ ...dates, [i.number]: e.target.value })} />,
              <button key="b" onClick={() => run(markPaid, i.number, dates[i.number])}>Mark as paid</button>,
            ])}
          />
        </RoleGate>
        <h4>Paid invoices</h4>
        <Field label="Month"><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
        <Table head={['Invoice', 'Orders', 'Total', 'Paid on']} rows={paidList(state, month).map((i) => [i.number, i.orderNos.join(', '), fmt(i.total), i.paidDate])} empty="No invoices paid in this month" />
      </Card>

      <Card title="Monthly expenditure report reconciliation">
        <RoleGate roles={['Head of Institution']}>
          <Field label="Report lines (invoice number, amount)">
            <textarea rows="5" value={report} onChange={(e) => setReport(e.target.value)} placeholder={'INV-2201,130\nINV-2202,80'} />
          </Field>
          <div className="actions"><button onClick={() => setResult(reconcile(state, report))}>Run reconciliation</button></div>
          {result && (
            <div className="stack">
              <p className="callout good">Matched: {result.matched.map((m) => m.number).join(', ') || 'none'}</p>
              <p className="callout warn">Unmatched: {result.unmatched.map((m) => `${m.number} (${fmt(m.amount)})`).join(', ') || 'none'}</p>
              <Table
                head={['Invoice', 'Reported', 'Recorded', 'Difference', '']}
                empty="No discrepancies"
                rows={result.discrepancies.map((d) => [d.number, fmt(d.reported), fmt(d.recorded), fmt(d.difference), <button key="r" className="ghost" onClick={() => run(raiseWithCountyHall, d.number)}>Raise with County Hall</button>])}
              />
            </div>
          )}
          {state.raised.length > 0 && <p className="muted">Raised with County Hall: {state.raised.map((r) => r.number).join(', ')}</p>}
        </RoleGate>
      </Card>
    </div>
  );
}
