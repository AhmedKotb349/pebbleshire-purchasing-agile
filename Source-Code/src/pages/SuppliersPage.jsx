import { useState } from 'react';
import { PRODUCT_CODES, addSupplier, offerStatus, searchSuppliers } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Badge, Card, Field, RoleGate, Table } from '../components.jsx';

export default function SuppliersPage() {
  const { state, run } = useApp();
  const blank = { name: '', contact: '', catalogue: '', title: '', code: '0140', endDate: '' };
  const [f, setF] = useState(blank);
  const [term, setTerm] = useState('');
  const found = searchSuppliers(state, term);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="stack">
      <Card title="Add a supplier">
        <RoleGate roles={['CPS Advisor']}>
          <div className="row">
            <Field label="Name"><input value={f.name} onChange={set('name')} /></Field>
            <Field label="Contact"><input value={f.contact} onChange={set('contact')} /></Field>
            <Field label="Catalogue"><input value={f.catalogue} onChange={set('catalogue')} /></Field>
          </div>
          <div className="row">
            <Field label="Special offer"><input value={f.title} onChange={set('title')} /></Field>
            <Field label="Product code"><select value={f.code} onChange={set('code')}>{Object.keys(PRODUCT_CODES).map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Offer ends"><input type="date" value={f.endDate} onChange={set('endDate')} /></Field>
          </div>
          <div className="actions">
            <button onClick={() => { const r = run(addSupplier, { ...f, offer: f.title ? { title: f.title, code: f.code, endDate: f.endDate } : null }); if (!r.error) setF(blank); }}>Save supplier</button>
          </div>
        </RoleGate>
      </Card>

      <Card title="Suppliers and offers">
        <Field label="Search"><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Supplier, catalogue or offer" /></Field>
        <Table head={['Supplier', 'Contact', 'Catalogue']} rows={found.suppliers.map((s) => [s.name, s.contact, s.catalogue])} empty="No suppliers found" />
        <Table
          head={['Offer', 'Supplier', 'Code', 'Ends', 'Status']}
          rows={found.offers.map((o) => [o.title, o.supplier, o.code, o.endDate, <Badge key="s" tone={offerStatus(o) === 'Active' ? 'good' : 'bad'}>{offerStatus(o)}</Badge>])}
          empty="No offers found"
        />
      </Card>
    </div>
  );
}
