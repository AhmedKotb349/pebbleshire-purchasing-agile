import { describe, expect, it } from 'vitest';
import * as L from './logic.js';

const must = (r) => {
  if (r.error) throw new Error(r.error);
  return r.state;
};

const stool = { description: 'Lab stool', quantity: 5, unitPrice: 20, code: '0140' };
const pencils = { description: 'Pencils box', quantity: 10, unitPrice: 3, code: '0185' };
const order130 = [stool, pencils];

function approvedOrder(s, items = order130, costCentre = 'Maths') {
  let st = must(L.submitNewOrder(s, { costCentre, creator: 'Department Head', items }));
  const no = st.orders[st.orders.length - 1].no;
  st = must(L.approveOrder(st, no, 'Head A', '2027-01-10'));
  return { s: st, no };
}

function deliveredOrder(s) {
  const { s: st, no } = approvedOrder(s);
  const after = must(L.recordDelivery(st, no, [{ description: 'Lab stool', quantity: 5 }, { description: 'Pencils box', quantity: 10 }], '2027-01-12'));
  return { s: after, no };
}

describe('E1 Budget and Capitation', () => {
  it('TC-US01-01 capitation total and year are displayed', () => {
    expect(L.capitationView(L.initialState())).toEqual({ amount: 1000, year: 2027 });
  });
  it('TC-US01-02 "No capitation recorded" and budget creation rejected', () => {
    const s = must(L.removeCapitation(L.initialState()));
    expect(L.capitationView(s).message).toBe('No capitation recorded');
    expect(L.saveBudgets(s, { Maths: 100 }).error).toBe('No capitation recorded');
  });
  it('TC-US02-01 bid total is the sum of quantity x unit price', () => {
    const r = L.submitBid(L.initialState(), 'Maths', [
      { description: 'Item A', quantity: 10, unitPrice: 5 },
      { description: 'Item B', quantity: 4, unitPrice: 25 },
    ]);
    expect(r.bid.total).toBe(150);
  });
  it('TC-US02-02 submitted bid is listed with status Submitted', () => {
    const s = must(L.submitBid(L.initialState(), 'Maths', [{ description: 'Item A', quantity: 1, unitPrice: 10 }]));
    expect(s.bids[0].status).toBe('Submitted');
  });
  it('TC-US03-01 comparison shows bids, capitation and difference', () => {
    let s = L.initialState();
    for (const v of [400, 300, 200]) s = must(L.submitBid(s, 'Dept', [{ description: 'x', quantity: 1, unitPrice: v }]));
    expect(L.compareBids(s)).toMatchObject({ totalBids: 900, capitation: 1000, difference: 100, over: false });
  });
  it('TC-US03-02 excess is flagged as over capitation', () => {
    let s = L.initialState();
    for (const v of [500, 400, 300]) s = must(L.submitBid(s, 'Dept', [{ description: 'x', quantity: 1, unitPrice: v }]));
    expect(L.compareBids(s)).toMatchObject({ over: true, excess: 200 });
  });
  it('TC-US04-01 budgets saved with opening balances', () => {
    const s = must(L.saveBudgets(L.initialState(), { Maths: 400, Science: 350, History: 200 }));
    expect(s.budgets.map((b) => b.opening)).toEqual([400, 350, 200]);
  });
  it('TC-US04-02 saving blocked when budgets exceed the capitation', () => {
    const r = L.saveBudgets(L.initialState(), { Maths: 500, Science: 400, History: 300 });
    expect(r.error).toContain('200');
    expect(r.excess).toBe(200);
    expect(r.state).toBeUndefined();
  });
  it('TC-US05-01 balance is budget minus approved orders', () => {
    const a = approvedOrder(L.initialState(), [{ description: 'Desk', quantity: 15, unitPrice: 10, code: '0140' }]);
    const b = approvedOrder(a.s, [{ description: 'Chair', quantity: 5, unitPrice: 10, code: '0140' }]);
    expect(L.balanceOf(b.s, 'Maths')).toBe(200);
  });
  it('TC-US05-02 balance equals the new budget right after saving', () => {
    const s = must(L.saveBudgets(L.initialState(), { Maths: 400, Science: 0, History: 0 }));
    expect(L.balanceOf(s, 'Maths')).toBe(400);
  });
});

describe('E2 Purchase Orders', () => {
  it('TC-US06-01 draft order gets a unique number and the correct total', () => {
    const a = L.createDraft(L.initialState(), { costCentre: 'Maths', creator: 'DH', items: order130 });
    const b = L.createDraft(a.state, { costCentre: 'Maths', creator: 'DH', items: order130 });
    expect(a.order.total).toBe(130);
    expect(a.order.no).not.toBe(b.order.no);
  });
  it('TC-US06-02 submission rejected when the product code is missing', () => {
    const r = L.submitNewOrder(L.initialState(), { costCentre: 'Maths', creator: 'DH', items: [{ description: 'Ruler', quantity: 20, unitPrice: 1 }] });
    expect(r.error).toContain('product code is required');
    expect(r.field).toBe('code');
  });
  it('TC-US06-03 "Unknown product code" for a code that is not in the list', () => {
    const r = L.createDraft(L.initialState(), { costCentre: 'Maths', creator: 'DH', items: [{ description: 'Ruler', quantity: 1, unitPrice: 1, code: '9999' }] });
    expect(r.error).toBe('Unknown product code');
  });
  it('TC-US07-01 County stores prices are filled in and read-only', () => {
    const lines = [L.storeLine('Pen', 10), L.storeLine('Ruler', 5)];
    expect(lines.map((l) => l.unitPrice)).toEqual([2, 3]);
    expect(lines.every((l) => l.fromStores)).toBe(true);
    expect(L.totalOf(lines)).toBe(35);
  });
  it('TC-US07-02 "Not available from County stores" and an outside supplier is offered', () => {
    expect(L.searchStores('Microscope')).toMatchObject({ message: 'Not available from County stores', offerOutside: true });
  });
  it('TC-US08-01 order within budget is marked and routed to the Head', () => {
    const s = must(L.submitNewOrder(L.initialState(), { costCentre: 'Maths', creator: 'DH', items: order130 }));
    expect(s.orders[0].check).toBe('Within budget');
    expect(L.awaitingApproval(s)).toHaveLength(1);
  });
  it('TC-US08-02 order over budget is not routed and the shortfall is shown', () => {
    const base = must(L.saveBudgets(L.initialState(), { Maths: 100, Science: 0, History: 0 }));
    const s = must(L.submitNewOrder(base, { costCentre: 'Maths', creator: 'DH', items: order130 }));
    expect(s.orders[0]).toMatchObject({ check: 'Over budget', shortfall: 30 });
    expect(L.awaitingApproval(s)).toHaveLength(0);
  });
  it('TC-US09-01 approval records the Head and the date', () => {
    const { s, no } = approvedOrder(L.initialState());
    expect(s.orders.find((o) => o.no === no)).toMatchObject({ status: 'Approved', approvedBy: 'Head A', approvedDate: '2027-01-10' });
  });
  it('TC-US09-02 rejection needs a reason and notifies the creator', () => {
    const s = must(L.submitNewOrder(L.initialState(), { costCentre: 'Maths', creator: 'DH', items: order130 }));
    const no = s.orders[0].no;
    expect(L.rejectOrder(s, no, '', 'Head A').error).toBeTruthy();
    const r = must(L.rejectOrder(s, no, 'Not a priority', 'Head A'));
    expect(r.orders[0].status).toBe('Rejected');
    expect(r.notices[0].to).toBe('DH');
  });
  it('TC-US10-01 order number and date are recorded and the balance is reduced', () => {
    const { s, no } = approvedOrder(L.initialState());
    expect(s.orders.find((o) => o.no === no).recordedDate).toBe('2027-01-10');
    expect(L.balanceOf(s, 'Maths')).toBe(270);
  });
  it('TC-US10-02 copies for supplier and CPS are Sent and the institution copy is Filed', () => {
    const { s } = approvedOrder(L.initialState());
    expect(s.copies[0]).toMatchObject({ supplier: 'Sent', cps: 'Sent', institution: 'Filed' });
  });
  it('TC-US11-01 cancelled order restores the balance', () => {
    const { s, no } = approvedOrder(L.initialState());
    const c = must(L.cancelOrder(s, no, 'Supplier unavailable', '2027-01-11'));
    expect(c.orders[0].status).toBe('Cancelled');
    expect(L.balanceOf(c, 'Maths')).toBe(400);
  });
  it('TC-US11-02 a CPS notification is recorded with the date', () => {
    const { s, no } = approvedOrder(L.initialState());
    const c = must(L.cancelOrder(s, no, 'Supplier unavailable', '2027-01-11'));
    expect(c.cpsNotices[0]).toMatchObject({ orderNo: no, date: '2027-01-11' });
  });
});

describe('E3 Goods, Invoices and Payment', () => {
  it('TC-US12-01 delivery is compared with the order (Match or Discrepancy)', () => {
    const { s, no } = approvedOrder(L.initialState());
    const ok = must(L.recordDelivery(s, no, [{ description: 'Lab stool', quantity: 5 }, { description: 'Pencils box', quantity: 10 }]));
    expect(ok.deliveries[0].result).toBe('Match');
    const bad = must(L.recordDelivery(s, no, [{ description: 'Lab stool', quantity: 5 }, { description: 'Pencils box', quantity: 8 }]));
    expect(bad.deliveries[0]).toMatchObject({ result: 'Discrepancy', issues: [{ description: 'Pencils box', ordered: 10, delivered: 8 }] });
  });
  it('TC-US12-02 order flagged "Delivery problem" with a contact-supplier action', () => {
    const { s, no } = approvedOrder(L.initialState());
    const bad = must(L.recordDelivery(s, no, [{ description: 'Lab stool', quantity: 5 }, { description: 'Pencils box', quantity: 8 }]));
    expect(bad.orders[0].deliveryProblem).toBe(true);
    expect(must(L.contactSupplier(bad, no)).contacts).toHaveLength(1);
  });
  it('TC-US13-01 three-way comparison of items and totals', () => {
    const { s, no } = deliveredOrder(L.initialState());
    const st = must(L.enterInvoice(s, { number: 'INV-2201', date: '2027-01-15', orderNo: no, items: order130 }));
    const m = L.matchInvoice(st, st.invoices[0]);
    expect(m.rows[0]).toMatchObject({ orderQty: 5, deliveredQty: 5, invoiceQty: 5 });
    expect(m).toMatchObject({ orderTotal: 130, invoiceTotal: 130, status: 'Match' });
  });
  it('TC-US13-02 Mismatch disables "Pass for payment" when totals differ', () => {
    const { s, no } = deliveredOrder(L.initialState());
    const items = [stool, { ...pencils, unitPrice: 5 }];
    const st = must(L.enterInvoice(s, { number: 'INV-2202', date: '2027-01-15', orderNo: no, items }));
    const m = L.matchInvoice(st, st.invoices[0]);
    expect(m).toMatchObject({ invoiceTotal: 150, status: 'Mismatch', canPass: false });
    expect(L.passForPayment(st, 'INV-2202', 'Head A').error).toContain('Mismatch');
  });
  it('TC-US13-03 passing a matched invoice records the Head and the date', () => {
    const { s, no } = deliveredOrder(L.initialState());
    const st = must(L.enterInvoice(s, { number: 'INV-2201', date: '2027-01-15', orderNo: no, items: order130 }));
    const p = must(L.passForPayment(st, 'INV-2201', 'Head A', '2027-01-16'));
    expect(p.invoices[0]).toMatchObject({ status: 'Passed for payment', passedBy: 'Head A', passedDate: '2027-01-16' });
  });
  it('TC-US14-01 invoice number, date and order numbers are stored', () => {
    const { s, no } = deliveredOrder(L.initialState());
    let st = must(L.enterInvoice(s, { number: 'INV-2201', date: '2027-01-15', orderNo: no, items: order130 }));
    st = must(L.passForPayment(st, 'INV-2201', 'Head A'));
    st = must(L.recordInvoice(st, 'INV-2201', { date: '2027-01-15', orderNos: ['PO-1001', 'PO-1002'] }));
    expect(st.invoices[0]).toMatchObject({ number: 'INV-2201', date: '2027-01-15', orderNos: ['PO-1001', 'PO-1002'], status: 'Recorded' });
  });
  it('TC-US14-02 forwarding sets "Sent to Accounts" with a timestamp', () => {
    const { s, no } = deliveredOrder(L.initialState());
    let st = must(L.enterInvoice(s, { number: 'INV-2201', date: '2027-01-15', orderNo: no, items: order130 }));
    st = must(L.passForPayment(st, 'INV-2201', 'Head A'));
    st = must(L.recordInvoice(st, 'INV-2201', { date: '2027-01-15', orderNos: [no] }));
    st = must(L.forwardInvoice(st, 'INV-2201', '2027-01-16T09:00:00.000Z'));
    expect(st.invoices[0]).toMatchObject({ status: 'Sent to Accounts', sentAt: '2027-01-16T09:00:00.000Z' });
  });
  const forwarded = () => {
    const { s, no } = deliveredOrder(L.initialState());
    let st = must(L.enterInvoice(s, { number: 'INV-2201', date: '2027-01-15', orderNo: no, items: order130 }));
    st = must(L.passForPayment(st, 'INV-2201', 'Head A'));
    st = must(L.recordInvoice(st, 'INV-2201', { date: '2027-01-15', orderNos: [no] }));
    return must(L.forwardInvoice(st, 'INV-2201'));
  };
  it('TC-US15-01 forwarded invoice appears in the payment queue with its details', () => {
    const q = L.paymentQueue(forwarded());
    expect(q[0]).toMatchObject({ institution: 'Test School', number: 'INV-2201', orderNos: ['PO-1001'], total: 130 });
  });
  it('TC-US15-02 paid invoice appears in that month\'s paid list', () => {
    const st = must(L.markPaid(forwarded(), 'INV-2201', '2027-01-31'));
    expect(L.paidList(st, '2027-01').map((i) => i.number)).toEqual(['INV-2201']);
  });
  const withRecords = () => ({
    ...L.initialState(),
    invoices: [
      { number: 'INV-2201', total: 130, status: 'Paid', orderNos: ['PO-1'], items: [] },
      { number: 'INV-2202', total: 80, status: 'Paid', orderNos: ['PO-2'], items: [] },
    ],
  });
  it('TC-US16-01 paid invoices are matched and unmatched ones are listed', () => {
    const r = L.reconcile(withRecords(), 'INV-2201,130\nINV-2202,80\nINV-2203,60');
    expect(r.matched.map((m) => m.number)).toEqual(['INV-2201', 'INV-2202']);
    expect(r.unmatched.map((m) => m.number)).toEqual(['INV-2203']);
  });
  it('TC-US16-02 each discrepancy shows the difference and a Raise with County Hall action', () => {
    const r = L.reconcile(withRecords(), 'INV-2202,90');
    expect(r.discrepancies[0]).toMatchObject({ number: 'INV-2202', difference: 10 });
    expect(must(L.raiseWithCountyHall(withRecords(), 'INV-2202')).raised).toHaveLength(1);
  });
});

describe('E4 Suppliers and Intelligence', () => {
  it('TC-US17-01 supplier, catalogue and offer are saved and searchable', () => {
    const empty = { ...L.initialState(), suppliers: [], offers: [] };
    const s = must(L.addSupplier(empty, {
      name: 'School Supplies Ltd', contact: 'orders@example.test', catalogue: 'Furniture 2027',
      offer: { title: 'Stools bulk deal', code: '0140', endDate: '2099-01-31' },
    }));
    const r = L.searchSuppliers(s, 'School Supplies');
    expect(r.suppliers).toHaveLength(1);
    expect(r.offers[0].title).toBe('Stools bulk deal');
  });
  it('TC-US17-02 an offer past its end date is Expired and not offered', () => {
    const r = L.offersForCode(L.initialState(), '0170', '2027-06-01');
    expect(r.expired.map((o) => o.title)).toEqual(['Old paper deal']);
    expect(r.active).toHaveLength(0);
  });
  it('TC-US18-01 active offers are listed for a product code', () => {
    expect(L.offersForCode(L.initialState(), '0140', '2027-06-01').active).toHaveLength(2);
  });
  it('TC-US18-02 "No special offers" when none are active', () => {
    expect(L.offersForCode(L.initialState(), '0170', '2027-06-01').message).toBe('No special offers');
  });
  it('TC-US19-01 only orders matching the description are returned, not other items with code 0140', () => {
    const r = L.searchPastOrders(L.initialState(), 'laboratory stool');
    expect(r.results.map((p) => p.id)).toEqual(['P-1', 'P-2']);
  });
  it('TC-US19-02 each result shows institution, supplier, date, quantity and unit price', () => {
    const p = L.searchPastOrders(L.initialState(), 'laboratory stool').results[0];
    for (const k of ['institution', 'supplier', 'date', 'quantity', 'unitPrice']) expect(p[k]).toBeDefined();
  });
  it('TC-US19-03 "No past orders found" when nothing matches', () => {
    expect(L.searchPastOrders(L.initialState(), 'microscope').message).toBe('No past orders found');
  });
  it('TC-US20-01 advice request is logged as Open and visible to the CPS', () => {
    const s = must(L.sendAdvice(L.initialState(), 'Department Head', 'laboratory stool'));
    expect(s.advice[0]).toMatchObject({ status: 'Open', description: 'laboratory stool' });
  });
  it('TC-US20-02 reply shows the institution and telephone number and the status is Answered', () => {
    let s = must(L.sendAdvice(L.initialState(), 'Department Head', 'laboratory stool'));
    s = must(L.replyAdvice(s, s.advice[0].id, 'P-1'));
    expect(s.advice[0]).toMatchObject({ status: 'Answered', reply: { institution: 'Test School 2', phone: '0123 456 002' } });
  });
});
