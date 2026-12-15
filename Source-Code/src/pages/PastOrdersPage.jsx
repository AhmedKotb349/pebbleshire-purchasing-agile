import { useState } from 'react';
import { fmt, searchPastOrders } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Card, Field, RoleGate, Table } from '../components.jsx';

export default function PastOrdersPage() {
  const { state } = useApp();
  const [term, setTerm] = useState('');
  const [searched, setSearched] = useState('');
  const r = searched ? searchPastOrders(state, searched) : null;

  return (
    <Card title="Search past purchase orders by description">
      <RoleGate roles={['CPS Advisor']}>
        <div className="row">
          <Field label="Item description"><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="laboratory stool" /></Field>
          <button className="inline" onClick={() => setSearched(term)}>Search</button>
        </div>
        {r && r.message && <p className="callout warn">{r.message}</p>}
        {r && r.results.length > 0 && (
          <Table
            head={['Institution', 'Supplier', 'Date', 'Description', 'Code', 'Quantity', 'Unit price']}
            rows={r.results.map((p) => [p.institution, p.supplier, p.date, p.description, p.code, p.quantity, fmt(p.unitPrice)])}
          />
        )}
      </RoleGate>
    </Card>
  );
}
