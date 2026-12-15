import { useState } from 'react';
import {
  COST_CENTRES, approveOrder, awaitingApproval, balanceOf, cancelOrder, createDraft, fmt, offersForCode,
  rejectOrder, searchStores, storeLine, submitNewOrder, submitOrder, totalOf,
} from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, ItemRows, RoleGate, Table, orderTone } from '../components.jsx';

const blankItem = { description: '', quantity: '', unitPrice: '', code: '' };

function OrderForm() {
  const { state, run, role } = useApp();
  const [cc, setCc] = useState(COST_CENTRES[0]);
  const [items, setItems] = useState([blankItem]);
  const [errorAt, setErrorAt] = useState(null);
  const [term, setTerm] = useState('');
  const [qty, setQty] = useState(1);
  const stores = term ? searchStores(term) : null;

  const body = { costCentre: cc, creator: role, items };
  const handle = (fn) => {
    const r = run(fn, body);
    setErrorAt(r.error && r.field ? r : null);
    if (!r.error) { setItems([blankItem]); setTerm(''); }
  };
  const codes = [...new Set(items.map((i) => i.code).filter(Boolean))];

  return (
    <Card title="New purchase order">
      <div className="row">
        <Field label="Cost centre">
          <select value={cc} onChange={(e) => setCc(e.target.value)}>{COST_CENTRES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Current balance"><input readOnly value={fmt(balanceOf(state, cc))} /></Field>
      </div>

      <div className="subcard">
        <h4>County stores price list</h4>
        <div className="row">
          <Field label="Search item"><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Pen, Pencil, Ruler" /></Field>
          <Field label="Quantity"><input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
        </div>
        {stores && stores.message && <p className="callout warn">{stores.message}. Add the item below from an outside supplier.</p>}
        {stores && stores.found.map((f) => (
          <button key={f.description} className="chip" onClick={() => setItems([...items.filter((i) => i.description || i.quantity), storeLine(f.description, qty)])}>
            {f.description} at {f.unitPrice}
          </button>
        ))}
      </div>

      <ItemRows items={items} setItems={setItems} withCode errorAt={errorAt} />
      <p className="muted">Order total: <strong>{fmt(totalOf(items))}</strong></p>

      {codes.map((code) => {
        const o = offersForCode(state, code);
        return (
          <p key={code} className={`callout ${o.active.length ? 'good' : ''}`}>
            Offers for {code}: {o.active.length ? o.active.map((x) => `${x.title} (${x.supplier}, until ${x.endDate})`).join('; ') : o.message}
            {o.expired.length > 0 && <span className="muted"> Expired: {o.expired.map((x) => x.title).join(', ')}</span>}
          </p>
        );
      })}

      <div className="actions">
        <button className="ghost" onClick={() => handle(createDraft)}>Save draft</button>
        <button onClick={() => handle(submitNewOrder)}>Submit order</button>
      </div>
    </Card>
  );
}

function OrderList() {
  const { state, run, role } = useApp();
  const [reasons, setReasons] = useState({});
  const reason = (no) => reasons[no] || '';
  const setReason = (no, v) => setReasons({ ...reasons, [no]: v });

  return (
    <Card title="Purchase orders" aside={<Badge tone="warn">{awaitingApproval(state).length} awaiting approval</Badge>}>
      <Table
        head={['Order', 'Cost centre', 'Total', 'Status', 'Details', 'Action']}
        empty="No orders yet"
        rows={state.orders.map((o) => [
          o.no,
          o.costCentre,
          fmt(o.total),
          <Badge key="s" tone={orderTone(o)}>{o.status}{o.check && o.status === 'Submitted' ? `: ${o.check}` : ''}</Badge>,
          <span key="d" className="muted">
            {o.check === 'Over budget' && `Shortfall ${fmt(o.shortfall)}. `}
            {o.approvedBy && `Approved by ${o.approvedBy} on ${o.approvedDate}. `}
            {o.rejectReason && `Rejected: ${o.rejectReason}. `}
            {o.cancelReason && `Cancelled: ${o.cancelReason}. `}
          </span>,
          <div key="a" className="actions tight">
            {o.status === 'Draft' && role === 'Department Head' && <button onClick={() => run(submitOrder, o.no)}>Submit</button>}
            {o.status === 'Submitted' && o.check === 'Within budget' && role === 'Head of Institution' && (
              <>
                <button onClick={() => run(approveOrder, o.no, 'Head of Institution')}>Approve</button>
                <input placeholder="Reason" value={reason(o.no)} onChange={(e) => setReason(o.no, e.target.value)} />
                <button className="ghost" onClick={() => run(rejectOrder, o.no, reason(o.no), 'Head of Institution')}>Reject</button>
              </>
            )}
            {o.status === 'Approved' && role === 'Purchasing Administrator' && (
              <>
                <input placeholder="Reason" value={reason(o.no)} onChange={(e) => setReason(o.no, e.target.value)} />
                <button className="ghost" onClick={() => run(cancelOrder, o.no, reason(o.no))}>Cancel order</button>
              </>
            )}
          </div>,
        ])}
      />
    </Card>
  );
}

function Logs() {
  const { state } = useApp();
  return (
    <div className="grid two">
      <Card title="Order copies">
        <Table head={['Order', 'Supplier copy', 'CPS copy', 'Institution copy']} rows={state.copies.map((c) => [c.orderNo, c.supplier, c.cps, c.institution])} empty="No copies yet" />
      </Card>
      <Card title="Notifications">
        <Table
          head={['To', 'Message']}
          rows={[...state.notices.map((n) => [n.to, n.text]), ...state.cpsNotices.map((n) => ['CPS', `Order ${n.orderNo} cancelled on ${n.date}: ${n.reason}`])]}
          empty="No notifications"
        />
      </Card>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <div className="stack">
      <RoleGate roles={['Department Head']}><OrderForm /></RoleGate>
      <OrderList />
      <Logs />
    </div>
  );
}
