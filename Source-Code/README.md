# Pebbleshire Purchasing

A web prototype of the purchasing system for the Pebbleshire County Council Education Department. Institutions manage their yearly capitation, cost-centre budgets and purchase orders; deliveries and invoices are checked before payment; and the Central Purchasing Section (CPS) keeps supplier information and advises institutions using past purchase orders.

The system was built for the CSE4403 Agile Software Development course (Arab Academy for Science, Technology, and Maritime Transport) from the Pebbleshire purchasing case study. It implements 20 user stories grouped in four epics.

## Features

| Epic | Area | What it does |
| --- | --- | --- |
| E1 | Budget and capitation | Shows the yearly capitation, collects itemised departmental bids, compares bids with the capitation, sets cost-centre budgets and shows live balances |
| E2 | Purchase orders | Creates orders with product codes, orders from the County stores price list, checks every order against the cost-centre balance, approves or rejects it, records it, sends copies and cancels approved orders |
| E3 | Goods, invoices and payment | Checks deliveries against orders, matches invoices to orders and deliveries (three-way check), records and forwards invoices to Accounts, marks invoices as paid and reconciles the monthly expenditure report |
| E4 | Suppliers and intelligence | Maintains suppliers, catalogues and special offers with end dates, shows active offers while ordering, searches past orders by item description and handles advice requests to the CPS |

### Roles

The application has no sign-in. Choose a role in the top bar to act as:

- Head of Institution
- Department Head
- Purchasing Administrator
- Accounts Clerk
- CPS Advisor

Each section shows the actions available to the selected role.

### Business rules

- A cost-centre budget can only be saved when a capitation is recorded and the budgets do not exceed it.
- Every order item needs a product code from the institution's code list (`0140` seating and laboratory furniture, `0170` filing, racking and shelving, `0185` stationery).
- An order is routed to the Head only when it is within the cost-centre balance; otherwise the shortfall is shown.
- Approving an order records its number and date, reduces the balance and logs the supplier, CPS and institution copies.
- An invoice can be passed for payment only when it matches the order and the delivery note.
- Offers past their end date are shown as expired and are not offered for new orders.

## Getting started

### Prerequisites

- Node.js 18 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

The application opens at `http://localhost:5173`.

### Test

```bash
npm test
```

The test suite contains 43 test cases, one for each acceptance criterion of the 20 user stories. Each test name starts with its test case ID (for example `TC-US13-02`).

### Production build

```bash
npm run build
npm run preview
```

## Project structure

```
src/
  lib/
    logic.js          business rules (budgets, orders, deliveries, invoices, suppliers, search)
    logic.test.js     test cases TC-US01-01 to TC-US20-02
  pages/              one page per area (budget, bids, orders, deliveries, invoices, payments, suppliers, past orders, advice)
  components.jsx      shared interface components
  store.jsx           application state and role selection
  App.jsx             layout and navigation
  styles.css          styling
```

## Data

State is kept in the browser's local storage, so data persists between visits on the same browser. Use **Restore sample data** in the sidebar to return to the initial sample data: a capitation of 1000 for 2027, budgets for Maths (400), Science (350) and History (200), two suppliers with offers and three past orders.

## Built with

- React 18
- Vite
- Vitest
