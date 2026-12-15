# Pebbleshire Purchasing: Agile Project

Agile project for the Pebbleshire County Council Education Department purchasing case study, produced for the CSE4403 Agile Software Development course at the Arab Academy for Science, Technology, and Maritime Transport (College of Computing and Information Technology, Alexandria).

The project covers the full Agile cycle: personas, problem analysis, epics, user stories with acceptance criteria, prioritisation, estimation, sprint planning, velocity, burn charts and test cases. It is evidenced on a Trello board and includes a working React prototype of the system.

**Trello board:** https://trello.com/invite/b/6b1ebfc7c2d5740fe3722745/ATTIba22c7f25987001153c5002f0a893e22B94C22D6/cse4403-pebbleshire-purchasing

## The case

The Education Department buys furniture, stationery and equipment for its institutions. Each institution receives a yearly capitation, divides it into cost-centre budgets, raises purchase orders, checks deliveries and invoices, and pays suppliers. The Central Purchasing Section (CPS) keeps supplier information and advises institutions. The paper process makes balances hard to see, allows orders beyond budget and leaves invoices unmatched to deliveries.

## Project at a glance

| Item | Result |
| --- | --- |
| Epics | 4 |
| User stories | 20 (all INVEST) |
| Acceptance criteria | 43 |
| Test cases | 43 (positive and negative), covering every acceptance criterion |
| Story points | 96 in total, 24 per sprint |
| Sprints | Sprint 0 (planning) and Sprints 1 to 4 |
| Velocity | 24 points per sprint |
| MoSCoW | Must 53 points (10 stories), Should 33 points (7 stories), Could 10 points (3 stories) |

### Epics

| Epic | Theme | Stories | Sprint |
| --- | --- | --- | --- |
| E1 | Budget and capitation | US-01 to US-05 | 1 |
| E2 | Purchase orders | US-06 to US-11 | 2 |
| E3 | Goods, invoices and payment | US-12 to US-16 | 3 |
| E4 | Suppliers and intelligence | US-17 to US-20 | 4 |

### Personas

Head of Institution, Department Head, Purchasing Administrator, Accounts Clerk and CPS Advisor.

### Sprint calendar

The sprint dates follow an academic timeline: Sprint 0 from 5 to 11 October 2026, Sprint 1 from 12 to 25 October, Sprint 2 from 26 October to 8 November, Sprint 3 from 9 to 22 November and Sprint 4 from 23 November to 6 December 2026. The Trello activity was recorded on 13 December 2026, so the burn charts are provided in two forms: planned on the academic calendar and recorded from the board activity log.

### Trello board

Lists: Backlog, Sprint 0 Planning, Sprint 1 to Sprint 4 and Done. Each story card carries its acceptance criteria and test cases as checklists, a Status field (To do, In progress, In review, Approved, Done), a story-point estimate and review comments from four roles: Developer and Scrum Master, Tester, Product Owner and Stakeholder.

## Repository contents

```
Report/             Agile-Project-Report.docx and .pdf (full project report)
Presentation/       Pebbleshire-Purchasing-Presentation.html (open in a browser)
Trello-Evidence/
  Screenshots/      board, card and sprint screenshots
  Charts/           burndown, burnup, velocity and MoSCoW charts
  Prototype-UI/     screenshots of the prototype
Workbook/           Agile-Project-Workbook.xlsx (backlog, sprint plan, velocity, burn data, traceability)
Source-Code/        React prototype of the purchasing system
```

## Prototype

The prototype implements the 20 user stories as working screens.

| Area | What it does |
| --- | --- |
| Budget and capitation | Shows the yearly capitation, collects itemised departmental bids, compares them with the capitation, sets cost-centre budgets and shows live balances |
| Purchase orders | Creates orders with product codes from the County stores price list, checks each order against the cost-centre balance, approves or rejects it, records it, sends copies and cancels approved orders |
| Goods, invoices and payment | Checks deliveries against orders, matches invoices to orders and deliveries (three-way check), forwards invoices to Accounts, marks them as paid and reconciles the monthly expenditure report |
| Suppliers and intelligence | Maintains suppliers, catalogues and special offers with end dates, searches past orders by item description and handles advice requests to the CPS |

The application has no sign-in. Choose a role in the top bar to act as Head of Institution, Department Head, Purchasing Administrator, Accounts Clerk or CPS Advisor.

### Run the prototype

Requires Node.js 18 or later.

```bash
cd Source-Code
npm install
npm run dev
```

The application opens at `http://localhost:5173`.

### Test

```bash
cd Source-Code
npm test
```

The suite contains 43 tests, one for each acceptance criterion. Each test name starts with its test case ID, for example `TC-US13-02`.

### Build

```bash
cd Source-Code
npm run build
npm run preview
```

Data is kept in the browser's local storage. Use **Restore sample data** in the sidebar to return to the initial sample data.

## Built with

React 18, Vite and Vitest.

## Author

Ahmed Kotb, College of Computing and Information Technology, AASTMT, Alexandria.
Course: CSE4403 Agile Software Development. Lecturer: Dr. Ghada Kadous.
