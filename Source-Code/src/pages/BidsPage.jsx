import { useState } from 'react';
import { COST_CENTRES, compareBids, fmt, setBidding, submitBid, totalOf } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, ItemRows, RoleGate, Table } from '../components.jsx';

export default function BidsPage() {
  const { state, run } = useApp();
  const blank = [{ description: '', quantity: '', unitPrice: '' }];
  const [dept, setDept] = useState(COST_CENTRES[0]);
  const [items, setItems] = useState(blank);
  const cmp = compareBids(state);

  return (
    <div className="grid">
      <Card title="Submit an itemised bid" aside={<Badge tone={state.biddingOpen ? 'good' : 'bad'}>{state.biddingOpen ? 'Bidding open' : 'Bidding closed'}</Badge>}>
        <RoleGate roles={['Department Head']}>
          <Field label="Department">
            <select value={dept} onChange={(e) => setDept(e.target.value)}>{COST_CENTRES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <ItemRows items={items} setItems={setItems} />
          <p className="muted">Bid total: <strong>{fmt(totalOf(items))}</strong></p>
          <div className="actions">
            <button onClick={() => { if (!run(submitBid, dept, items).error) setItems(blank); }}>Submit bid</button>
          </div>
        </RoleGate>
        <RoleGate roles={['Head of Institution']}>
          <div className="actions"><button className="ghost" onClick={() => run(setBidding, !state.biddingOpen)}>{state.biddingOpen ? 'Close bidding' : 'Open bidding'}</button></div>
        </RoleGate>
      </Card>

      <Card title="Bids against the capitation">
        <div className="stats">
          <div><span>Total of bids</span><strong>{fmt(cmp.totalBids)}</strong></div>
          <div><span>Capitation</span><strong>{fmt(cmp.capitation)}</strong></div>
          <div><span>Difference</span><strong>{fmt(cmp.difference)}</strong></div>
        </div>
        {cmp.over && <p className="callout bad">Over capitation by {fmt(cmp.excess)}</p>}
        <Table
          head={['Bid', 'Department', 'Total', 'Status']}
          rows={state.bids.map((b) => [b.id, b.department, fmt(b.total), <Badge key="s" tone="good">{b.status}</Badge>])}
          empty="No bids submitted yet"
        />
      </Card>
    </div>
  );
}
