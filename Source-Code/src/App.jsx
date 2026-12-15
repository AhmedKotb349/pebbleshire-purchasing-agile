import { useState } from 'react';
import { ROLES } from './lib/logic.js';
import { useApp } from './store.jsx';
import BudgetPage from './pages/BudgetPage.jsx';
import BidsPage from './pages/BidsPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import DeliveryPage from './pages/DeliveryPage.jsx';
import InvoicesPage from './pages/InvoicesPage.jsx';
import PaymentsPage from './pages/PaymentsPage.jsx';
import SuppliersPage from './pages/SuppliersPage.jsx';
import PastOrdersPage from './pages/PastOrdersPage.jsx';
import AdvicePage from './pages/AdvicePage.jsx';

const PAGES = [
  { id: 'budget', label: 'Budget', epic: 'E1', view: BudgetPage },
  { id: 'bids', label: 'Bids', epic: 'E1', view: BidsPage },
  { id: 'orders', label: 'Purchase orders', epic: 'E2', view: OrdersPage },
  { id: 'delivery', label: 'Deliveries', epic: 'E3', view: DeliveryPage },
  { id: 'invoices', label: 'Invoices', epic: 'E3', view: InvoicesPage },
  { id: 'payments', label: 'Payments and reconciliation', epic: 'E3', view: PaymentsPage },
  { id: 'suppliers', label: 'Suppliers and offers', epic: 'E4', view: SuppliersPage },
  { id: 'past', label: 'Past orders', epic: 'E4', view: PastOrdersPage },
  { id: 'advice', label: 'Advice requests', epic: 'E4', view: AdvicePage },
];

export default function App() {
  const [page, setPage] = useState('budget');
  const { role, setRole, toast, reset } = useApp();
  const Current = PAGES.find((p) => p.id === page).view;

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <strong>Pebbleshire</strong>
          <span>Purchasing system</span>
        </div>
        <nav>
          {PAGES.map((p) => (
            <button key={p.id} className={p.id === page ? 'active' : ''} onClick={() => setPage(p.id)}>
              <small>{p.epic}</small>
              {p.label}
            </button>
          ))}
        </nav>
        <button className="ghost reset" onClick={reset}>Restore sample data</button>
      </aside>
      <main>
        <header className="top">
          <h1>{PAGES.find((p) => p.id === page).label}</h1>
          <label className="role">
            Signed in as
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </header>
        <Current />
      </main>
      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </div>
  );
}
