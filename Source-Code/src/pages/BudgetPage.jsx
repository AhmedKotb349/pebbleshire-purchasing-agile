import { useState } from 'react';
import { COST_CENTRES, approvedSpend, balanceOf, budgetOf, capitationView, fmt, recordCapitation, removeCapitation, saveBudgets } from '../lib/logic.js';
import { useApp } from '../store.jsx';
import { Card, Field, RoleGate, Table } from '../components.jsx';

export default function BudgetPage() {
  const { state, run } = useApp();
  const cap = capitationView(state);
  const [year, setYear] = useState(state.capitation ? state.capitation.year : 2027);
  const [amount, setAmount] = useState(state.capitation ? state.capitation.amount : '');
  const [amounts, setAmounts] = useState(() => Object.fromEntries(COST_CENTRES.map((c) => [c, budgetOf(state, c) ? budgetOf(state, c).amount : ''])));

  return (
    <div className="grid">
      <Card title="Yearly capitation">
        {cap.message ? (
          <p className="callout bad">{cap.message}</p>
        ) : (
          <p className="big">{fmt(cap.amount)} <small>for budget year {cap.year}</small></p>
        )}
        <RoleGate roles={['Head of Institution']}>
          <div className="row">
            <Field label="Budget year"><input type="number" value={year} onChange={(e) => setYear(e.target.value)} /></Field>
            <Field label="Capitation allocated by County Hall"><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          </div>
          <div className="actions">
            <button onClick={() => run(recordCapitation, year, amount)}>Record capitation</button>
            <button className="ghost" onClick={() => run(removeCapitation)}>Clear capitation</button>
          </div>
        </RoleGate>
      </Card>

      <Card title="Cost-centre budgets">
        <RoleGate roles={['Head of Institution']}>
          <div className="row">
            {COST_CENTRES.map((c) => (
              <Field key={c} label={c}><input type="number" min="0" value={amounts[c]} onChange={(e) => setAmounts({ ...amounts, [c]: e.target.value })} /></Field>
            ))}
          </div>
          <div className="actions"><button onClick={() => run(saveBudgets, amounts)}>Save budgets</button></div>
        </RoleGate>
      </Card>

      <Card title="Live budget balance">
        <Table
          head={['Cost centre', 'Approved budget', 'Approved orders', 'Balance']}
          rows={state.budgets.map((b) => [b.costCentre, fmt(b.amount), fmt(approvedSpend(state, b.costCentre)), <strong key="b">{fmt(balanceOf(state, b.costCentre))}</strong>])}
          empty="No budgets set yet"
        />
      </Card>
    </div>
  );
}
