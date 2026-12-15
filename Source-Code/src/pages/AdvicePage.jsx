import { useState } from 'react';
import { replyAdvice, sendAdvice } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, RoleGate, Table } from '../components.jsx';

export default function AdvicePage() {
  const { state, run, role } = useApp();
  const [text, setText] = useState('');
  const [picks, setPicks] = useState({});

  return (
    <div className="stack">
      <Card title="Ask the CPS for advice">
        <RoleGate roles={['Department Head']}>
          <Field label="Product you need advice on"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="laboratory stool" /></Field>
          <div className="actions"><button onClick={() => { if (!run(sendAdvice, role, text).error) setText(''); }}>Send request</button></div>
        </RoleGate>
      </Card>

      <Card title="Requests">
        <Table
          head={['Request', 'Product', 'Status', 'Answer']}
          empty="No advice requests yet"
          rows={state.advice.map((a) => [
            a.id,
            a.description,
            <Badge key="s" tone={a.status === 'Open' ? 'warn' : 'good'}>{a.status}</Badge>,
            a.reply ? `${a.reply.institution}, telephone ${a.reply.phone}` : role === 'CPS Advisor' ? (
              <div key="r" className="actions tight">
                <select value={picks[a.id] || ''} onChange={(e) => setPicks({ ...picks, [a.id]: e.target.value })}>
                  <option value="">Past order</option>
                  {state.pastOrders.map((p) => <option key={p.id} value={p.id}>{`${p.id}: ${p.description}, ${p.institution}`}</option>)}
                </select>
                <button onClick={() => run(replyAdvice, a.id, picks[a.id])}>Reply</button>
              </div>
            ) : 'Waiting for the CPS',
          ])}
        />
      </Card>
    </div>
  );
}
