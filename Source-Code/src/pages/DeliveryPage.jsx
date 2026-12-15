import { useState } from 'react';
import { contactSupplier, recordDelivery } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, RoleGate, Table } from '../components.jsx';

export default function DeliveryPage() {
  const { state, run } = useApp();
  const approved = state.orders.filter((o) => o.status === 'Approved');
  const [no, setNo] = useState('');
  const order = approved.find((o) => o.no === (no || (approved[0] && approved[0].no)));
  const [qty, setQty] = useState({});
  const [extra, setExtra] = useState({ description: '', quantity: '' });

  const submit = () => {
    const items = order.items.map((it) => ({ description: it.description, quantity: qty[`${order.no}|${it.description}`] ?? '' }));
    if (extra.description) items.push(extra);
    const r = run(recordDelivery, order.no, items);
    if (!r.error) setExtra({ description: '', quantity: '' });
  };

  return (
    <div className="stack">
      <Card title="Record a delivery note">
        <RoleGate roles={['Purchasing Administrator']}>
          {!order ? <p className="muted">There are no approved orders to deliver against.</p> : (
            <>
              <Field label="Purchase order">
                <select value={order.no} onChange={(e) => setNo(e.target.value)}>{approved.map((o) => <option key={o.no}>{o.no}</option>)}</select>
              </Field>
              <Table
                head={['Item', 'Ordered', 'Delivered']}
                rows={order.items.map((it) => [
                  it.description,
                  it.quantity,
                  <input key="q" type="number" min="0" value={qty[`${order.no}|${it.description}`] ?? ''} onChange={(e) => setQty({ ...qty, [`${order.no}|${it.description}`]: e.target.value })} />,
                ])}
              />
              <div className="row">
                <Field label="Extra item on the note"><input value={extra.description} onChange={(e) => setExtra({ ...extra, description: e.target.value })} /></Field>
                <Field label="Quantity"><input type="number" min="0" value={extra.quantity} onChange={(e) => setExtra({ ...extra, quantity: e.target.value })} /></Field>
              </div>
              <div className="actions"><button onClick={submit}>Check and save delivery</button></div>
            </>
          )}
        </RoleGate>
      </Card>

      <Card title="Delivery results">
        <Table
          head={['Order', 'Date', 'Result', 'Issues', 'Action']}
          empty="No deliveries recorded"
          rows={state.deliveries.map((d) => [
            d.orderNo,
            d.date,
            <Badge key="r" tone={d.result === 'Match' ? 'good' : 'bad'}>{d.result}</Badge>,
            d.issues.map((i) => `${i.description}: ${i.delivered} of ${i.ordered}`).join('; ') || 'None',
            d.result === 'Discrepancy' ? <button key="c" className="ghost" onClick={() => run(contactSupplier, d.orderNo)}>Delivery problem: contact supplier</button> : '',
          ])}
        />
      </Card>
    </div>
  );
}
