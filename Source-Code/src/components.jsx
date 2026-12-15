import { useApp } from './store.jsx';

export function RoleGate({ roles, children }) {
  const { role } = useApp();
  if (roles.includes(role)) return children;
  return <p className="note">Switch the role to {roles.join(' or ')} to use this section.</p>;
}

export const Field = ({ label, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

export const Badge = ({ tone = 'neutral', children }) => <span className={`badge ${tone}`}>{children}</span>;

export const Card = ({ title, children, aside }) => (
  <section className="card">
    <header>
      <h3>{title}</h3>
      {aside}
    </header>
    {children}
  </section>
);

export const Table = ({ head, rows, empty = 'Nothing to show yet' }) =>
  rows.length === 0 ? (
    <p className="muted">{empty}</p>
  ) : (
    <div className="scroll">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );

export const orderTone = (o) =>
  ({ Approved: 'good', Rejected: 'bad', Cancelled: 'bad', Draft: 'neutral' }[o.status] || (o.check === 'Over budget' ? 'bad' : 'warn'));

export function ItemRows({ items, setItems, withCode = false, errorAt }) {
  const set = (i, k, v) => setItems(items.map((it, n) => (n === i ? { ...it, [k]: v } : it)));
  return (
    <div className="items">
      {items.map((it, i) => (
        <div className={`item-row${withCode ? ' coded' : ''}`} key={i}>
          <input placeholder="Description" value={it.description} disabled={it.fromStores} onChange={(e) => set(i, 'description', e.target.value)} />
          <input type="number" min="0" placeholder="Qty" value={it.quantity} onChange={(e) => set(i, 'quantity', e.target.value)} />
          <input type="number" min="0" step="0.01" placeholder="Unit price" value={it.unitPrice} readOnly={it.fromStores} onChange={(e) => set(i, 'unitPrice', e.target.value)} />
          {withCode && (
            <input
              placeholder="Code"
              className={errorAt && errorAt.index === i && errorAt.field === 'code' ? 'invalid' : ''}
              value={it.code || ''}
              readOnly={it.fromStores}
              onChange={(e) => set(i, 'code', e.target.value)}
            />
          )}
          <button type="button" className="ghost" onClick={() => setItems(items.filter((_, n) => n !== i))} aria-label="Remove item">×</button>
        </div>
      ))}
      <button type="button" className="ghost" onClick={() => setItems([...items, { description: '', quantity: '', unitPrice: '', code: '' }])}>+ Add item</button>
    </div>
  );
}
