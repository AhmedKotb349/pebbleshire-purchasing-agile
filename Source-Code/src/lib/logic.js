export const PRODUCT_CODES = {
  '0140': 'Seating and laboratory furniture',
  '0170': 'Filing, racking and shelving',
  '0185': 'Stationery',
};
export const STORES_CODE = '0185';
export const STORES_PRICES = [
  { description: 'Pen', unitPrice: 2 },
  { description: 'Pencil', unitPrice: 1 },
  { description: 'Ruler', unitPrice: 3 },
];
export const COST_CENTRES = ['Maths', 'Science', 'History'];
export const ROLES = [
  'Head of Institution',
  'Department Head',
  'Purchasing Administrator',
  'Accounts Clerk',
  'CPS Advisor',
];
export const INSTITUTION = 'Test School';

const fail = (error, extra = {}) => ({ error, ...extra });
const ok = (state, extra = {}) => ({ state, ...extra });
const isoDate = (d = new Date()) => d.toISOString().slice(0, 10);

export const round2 = (n) => Math.round(n * 100) / 100;
export const fmt = (n) => (Number.isInteger(n) ? String(n) : round2(n).toFixed(2));
export const totalOf = (items) =>
  round2(items.reduce((t, i) => t + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0));

export function initialState() {
  return {
    capitation: { year: 2027, amount: 1000 },
    biddingOpen: true,
    bids: [],
    budgets: [
      { costCentre: 'Maths', amount: 400, opening: 400 },
      { costCentre: 'Science', amount: 350, opening: 350 },
      { costCentre: 'History', amount: 200, opening: 200 },
    ],
    orders: [],
    nextOrder: 1001,
    nextId: 1,
    copies: [],
    notices: [],
    cpsNotices: [],
    deliveries: [],
    contacts: [],
    invoices: [],
    raised: [],
    suppliers: [
      { name: 'School Supplies Ltd', contact: 'orders@example.test', catalogue: 'Furniture 2027' },
      { name: 'Paper Direct', contact: 'sales@example.test', catalogue: 'Office paper 2027' },
    ],
    offers: [
      { id: 'O-1', supplier: 'School Supplies Ltd', title: 'Stools bulk deal', code: '0140', endDate: '2030-12-31' },
      { id: 'O-2', supplier: 'School Supplies Ltd', title: 'Laboratory furniture discount', code: '0140', endDate: '2030-12-31' },
      { id: 'O-3', supplier: 'Paper Direct', title: 'Old paper deal', code: '0170', endDate: '2026-01-31' },
    ],
    institutions: [
      { name: 'Test School 2', phone: '0123 456 002' },
      { name: 'Test School 3', phone: '0123 456 003' },
    ],
    pastOrders: [
      { id: 'P-1', institution: 'Test School 2', supplier: 'School Supplies Ltd', date: '2026-03-12', description: 'Laboratory stool', code: '0140', quantity: 20, unitPrice: 18 },
      { id: 'P-2', institution: 'Test School 3', supplier: 'School Supplies Ltd', date: '2026-05-02', description: 'Laboratory stool', code: '0140', quantity: 10, unitPrice: 19.5 },
      { id: 'P-3', institution: 'Test School 2', supplier: 'School Supplies Ltd', date: '2026-04-20', description: 'Bench', code: '0140', quantity: 4, unitPrice: 60 },
    ],
    advice: [],
  };
}

/* ---------- E1: budget and capitation ---------- */

export function capitationView(s) {
  return s.capitation
    ? { amount: s.capitation.amount, year: s.capitation.year }
    : { message: 'No capitation recorded' };
}

export function recordCapitation(s, year, amount) {
  const a = Number(amount);
  if (!(a > 0)) return fail('Enter a capitation greater than zero');
  return ok({ ...s, capitation: { year: Number(year), amount: a } }, { message: 'Capitation recorded' });
}

export const removeCapitation = (s) => ok({ ...s, capitation: null, budgets: [] }, { message: 'Capitation removed' });

export function submitBid(s, department, items) {
  if (!s.biddingOpen) return fail('The bidding period is closed');
  const n = normaliseItems(items);
  if (n.error) return fail(n.error, n);
  const bid = { id: `B-${s.nextId}`, department, items: n.items, total: totalOf(n.items), status: 'Submitted' };
  return ok({ ...s, nextId: s.nextId + 1, bids: [...s.bids, bid] }, { message: `Bid ${bid.id} submitted`, bid });
}

export const setBidding = (s, open) => ok({ ...s, biddingOpen: open }, { message: open ? 'Bidding opened' : 'Bidding closed' });

export function compareBids(s) {
  const totalBids = round2(s.bids.reduce((t, b) => t + b.total, 0));
  const capitation = s.capitation ? s.capitation.amount : 0;
  const over = totalBids > capitation;
  return { totalBids, capitation, difference: round2(capitation - totalBids), over, excess: over ? round2(totalBids - capitation) : 0 };
}

export function saveBudgets(s, amounts) {
  if (!s.capitation) return fail('No capitation recorded');
  const entries = COST_CENTRES.map((cc) => ({ costCentre: cc, amount: Number(amounts[cc] || 0) }));
  if (entries.some((e) => Number.isNaN(e.amount) || e.amount < 0)) return fail('Budgets must be zero or more');
  const total = round2(entries.reduce((t, e) => t + e.amount, 0));
  if (total > s.capitation.amount) {
    const excess = round2(total - s.capitation.amount);
    return fail(`Budgets exceed the capitation by ${fmt(excess)}`, { excess });
  }
  return ok({ ...s, budgets: entries.map((e) => ({ ...e, opening: e.amount })) }, { message: 'Budgets saved' });
}

export const budgetOf = (s, cc) => s.budgets.find((b) => b.costCentre === cc);
export const approvedSpend = (s, cc) =>
  round2(s.orders.filter((o) => o.costCentre === cc && o.status === 'Approved').reduce((t, o) => t + o.total, 0));
export const balanceOf = (s, cc) => {
  const b = budgetOf(s, cc);
  return b ? round2(b.amount - approvedSpend(s, cc)) : 0;
};

/* ---------- E2: purchase orders ---------- */

export function normaliseItems(items) {
  const out = [];
  for (const [i, it] of items.entries()) {
    const description = String(it.description || '').trim();
    const quantity = Number(it.quantity);
    const unitPrice = Number(it.unitPrice);
    if (!description) return { error: `Item ${i + 1}: description is required`, index: i, field: 'description' };
    if (!(quantity > 0)) return { error: `Item ${i + 1}: quantity must be greater than zero`, index: i, field: 'quantity' };
    if (!(unitPrice >= 0)) return { error: `Item ${i + 1}: unit price is required`, index: i, field: 'unitPrice' };
    out.push({ description, quantity, unitPrice, code: String(it.code || '').trim(), fromStores: !!it.fromStores });
  }
  if (!out.length) return { error: 'Add at least one item' };
  return { items: out };
}

export function checkCodes(items, requireCode) {
  for (const [i, it] of items.entries()) {
    if (!it.code) {
      if (requireCode) return { error: `Item ${i + 1}: product code is required`, index: i, field: 'code' };
    } else if (!PRODUCT_CODES[it.code]) {
      return { error: 'Unknown product code', index: i, field: 'code' };
    }
  }
  return null;
}

export function createDraft(s, { costCentre, creator, items }) {
  if (!budgetOf(s, costCentre)) return fail('No approved budget for this cost centre');
  const n = normaliseItems(items);
  if (n.error) return fail(n.error, n);
  const c = checkCodes(n.items, false);
  if (c) return fail(c.error, c);
  const order = {
    no: `PO-${s.nextOrder}`,
    costCentre,
    creator,
    items: n.items,
    total: totalOf(n.items),
    status: 'Draft',
    check: null,
    shortfall: 0,
  };
  return ok({ ...s, nextOrder: s.nextOrder + 1, orders: [...s.orders, order] }, { message: `Draft ${order.no} saved`, order });
}

export function submitOrder(s, no) {
  const o = s.orders.find((x) => x.no === no);
  if (!o) return fail('Order not found');
  if (o.status !== 'Draft') return fail('Only draft orders can be submitted');
  const c = checkCodes(o.items, true);
  if (c) return fail(c.error, c);
  const balance = balanceOf(s, o.costCentre);
  const within = balance >= o.total;
  const updated = {
    ...o,
    status: 'Submitted',
    check: within ? 'Within budget' : 'Over budget',
    shortfall: within ? 0 : round2(o.total - balance),
  };
  return ok(
    { ...s, orders: s.orders.map((x) => (x.no === no ? updated : x)) },
    {
      order: updated,
      level: within ? 'ok' : 'warn',
      message: within ? `${no} is within budget and routed to the Head` : `${no} is over budget: shortfall of ${fmt(updated.shortfall)}`,
    },
  );
}

export function submitNewOrder(s, draft) {
  const n = normaliseItems(draft.items);
  if (n.error) return fail(n.error, n);
  const c = checkCodes(n.items, true);
  if (c) return fail(c.error, c);
  const created = createDraft(s, draft);
  if (created.error) return created;
  return submitOrder(created.state, created.order.no);
}

export function storeLine(description, quantity) {
  const hit = STORES_PRICES.find((p) => p.description.toLowerCase() === String(description).trim().toLowerCase());
  if (!hit) return null;
  return { description: hit.description, quantity: Number(quantity), unitPrice: hit.unitPrice, code: STORES_CODE, fromStores: true };
}

export function searchStores(term) {
  const t = String(term).trim().toLowerCase();
  const found = STORES_PRICES.filter((p) => t && p.description.toLowerCase().includes(t));
  if (!found.length) return { found: [], message: 'Not available from County stores', offerOutside: true };
  return { found, offerOutside: false };
}

export const awaitingApproval = (s) => s.orders.filter((o) => o.status === 'Submitted' && o.check === 'Within budget');

export function approveOrder(s, no, head, date = isoDate()) {
  const o = s.orders.find((x) => x.no === no);
  if (!o || o.status !== 'Submitted' || o.check !== 'Within budget') return fail('Only orders within budget can be approved');
  const updated = { ...o, status: 'Approved', approvedBy: head, approvedDate: date, recordedDate: date };
  return ok(
    {
      ...s,
      orders: s.orders.map((x) => (x.no === no ? updated : x)),
      copies: [...s.copies, { orderNo: no, supplier: 'Sent', cps: 'Sent', institution: 'Filed' }],
    },
    { order: updated, message: `${no} approved` },
  );
}

export function rejectOrder(s, no, reason, head) {
  if (!String(reason || '').trim()) return fail('A reason is required to reject an order');
  const o = s.orders.find((x) => x.no === no);
  if (!o || o.status !== 'Submitted') return fail('Order is not awaiting approval');
  const updated = { ...o, status: 'Rejected', rejectedBy: head, rejectReason: reason.trim() };
  return ok(
    {
      ...s,
      orders: s.orders.map((x) => (x.no === no ? updated : x)),
      notices: [...s.notices, { to: o.creator, orderNo: no, text: `Order ${no} was rejected: ${reason.trim()}` }],
    },
    { order: updated, message: `${no} rejected` },
  );
}

export function cancelOrder(s, no, reason, date = isoDate()) {
  const o = s.orders.find((x) => x.no === no);
  if (!o || o.status !== 'Approved') return fail('Only approved orders can be cancelled');
  if (s.invoices.some((i) => i.orderNos.includes(no))) return fail('This order has already been invoiced');
  if (!String(reason || '').trim()) return fail('A reason is required to cancel an order');
  const updated = { ...o, status: 'Cancelled', cancelReason: reason.trim(), cancelDate: date };
  return ok(
    {
      ...s,
      orders: s.orders.map((x) => (x.no === no ? updated : x)),
      cpsNotices: [...s.cpsNotices, { orderNo: no, date, reason: reason.trim() }],
    },
    { order: updated, message: `${no} cancelled` },
  );
}

/* ---------- E3: goods, invoices and payment ---------- */

export function compareDelivery(order, items) {
  const issues = [];
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  for (const it of order.items) {
    const got = items.find((d) => same(d.description, it.description));
    const delivered = got ? Number(got.quantity) : 0;
    if (delivered !== it.quantity) issues.push({ description: it.description, ordered: it.quantity, delivered });
  }
  for (const d of items) {
    if (!order.items.some((it) => same(it.description, d.description))) {
      issues.push({ description: d.description, ordered: 0, delivered: Number(d.quantity) });
    }
  }
  return { result: issues.length ? 'Discrepancy' : 'Match', issues };
}

export function recordDelivery(s, orderNo, items, date = isoDate()) {
  const o = s.orders.find((x) => x.no === orderNo);
  if (!o || o.status !== 'Approved') return fail('Choose an approved order');
  const clean = items.filter((i) => String(i.description || '').trim());
  if (!clean.length) return fail('Enter the delivered items');
  const cmp = compareDelivery(o, clean.map((i) => ({ description: String(i.description).trim(), quantity: Number(i.quantity) })));
  const delivery = { orderNo, items: clean, date, ...cmp };
  const updated = { ...o, deliveryProblem: cmp.result === 'Discrepancy' };
  return ok(
    {
      ...s,
      deliveries: [...s.deliveries.filter((d) => d.orderNo !== orderNo), delivery],
      orders: s.orders.map((x) => (x.no === orderNo ? updated : x)),
    },
    { delivery, level: cmp.result === 'Match' ? 'ok' : 'warn', message: `Delivery ${cmp.result.toLowerCase()}` },
  );
}

export function contactSupplier(s, orderNo, date = isoDate()) {
  const o = s.orders.find((x) => x.no === orderNo);
  if (!o || !o.deliveryProblem) return fail('There is no delivery problem on this order');
  return ok({ ...s, contacts: [...s.contacts, { orderNo, date }] }, { message: `Supplier contacted about ${orderNo}` });
}

export function enterInvoice(s, { number, date, orderNo, items }) {
  const num = String(number || '').trim();
  if (!num) return fail('Invoice number is required');
  if (s.invoices.some((i) => i.number === num)) return fail('This invoice number already exists');
  const o = s.orders.find((x) => x.no === orderNo);
  if (!o || o.status !== 'Approved') return fail('Choose an approved order');
  if (!s.deliveries.some((d) => d.orderNo === orderNo)) return fail('Record the delivery before entering the invoice');
  const n = normaliseItems(items);
  if (n.error) return fail(n.error, n);
  const inv = { number: num, date: date || isoDate(), orderNos: [orderNo], items: n.items, total: totalOf(n.items), status: 'Entered' };
  return ok({ ...s, invoices: [...s.invoices, inv] }, { message: `Invoice ${num} entered`, invoice: inv });
}

export function matchInvoice(s, invoice) {
  const order = s.orders.find((o) => o.no === invoice.orderNos[0]);
  const delivery = s.deliveries.find((d) => d.orderNo === invoice.orderNos[0]);
  const rows = order.items.map((it) => {
    const dl = delivery && delivery.items.find((d) => d.description.toLowerCase() === it.description.toLowerCase());
    const iv = invoice.items.find((d) => d.description.toLowerCase() === it.description.toLowerCase());
    return {
      description: it.description,
      orderQty: it.quantity,
      orderPrice: it.unitPrice,
      deliveredQty: dl ? Number(dl.quantity) : 0,
      invoiceQty: iv ? iv.quantity : 0,
      invoicePrice: iv ? iv.unitPrice : 0,
    };
  });
  const deliveryResult = delivery ? delivery.result : 'No delivery recorded';
  const matches = invoice.total === order.total && deliveryResult === 'Match';
  return {
    rows,
    orderTotal: order.total,
    invoiceTotal: invoice.total,
    deliveryResult,
    status: matches ? 'Match' : 'Mismatch',
    canPass: matches && invoice.status === 'Entered',
  };
}

export function passForPayment(s, number, head, date = isoDate()) {
  const inv = s.invoices.find((i) => i.number === number);
  if (!inv) return fail('Invoice not found');
  if (!matchInvoice(s, inv).canPass) return fail('Mismatch: this invoice cannot be passed for payment');
  const updated = { ...inv, status: 'Passed for payment', passedBy: head, passedDate: date };
  return ok({ ...s, invoices: s.invoices.map((i) => (i.number === number ? updated : i)) }, { invoice: updated, message: `Invoice ${number} passed for payment` });
}

export function recordInvoice(s, number, { date, orderNos }) {
  const inv = s.invoices.find((i) => i.number === number);
  if (!inv || inv.status !== 'Passed for payment') return fail('Only invoices passed for payment can be recorded');
  const list = orderNos.map((x) => x.trim()).filter(Boolean);
  if (!list.length) return fail('Enter at least one order number');
  const updated = { ...inv, date: date || inv.date, orderNos: list, status: 'Recorded' };
  return ok({ ...s, invoices: s.invoices.map((i) => (i.number === number ? updated : i)) }, { invoice: updated, message: `Invoice ${number} recorded` });
}

export function forwardInvoice(s, number, now = new Date().toISOString()) {
  const inv = s.invoices.find((i) => i.number === number);
  if (!inv || inv.status !== 'Recorded') return fail('Record the invoice before forwarding it');
  const updated = { ...inv, status: 'Sent to Accounts', sentAt: now };
  return ok({ ...s, invoices: s.invoices.map((i) => (i.number === number ? updated : i)) }, { invoice: updated, message: `Invoice ${number} sent to Accounts` });
}

export const paymentQueue = (s) => s.invoices.filter((i) => i.status === 'Sent to Accounts').map((i) => ({ ...i, institution: INSTITUTION }));

export function markPaid(s, number, date) {
  const inv = s.invoices.find((i) => i.number === number);
  if (!inv || inv.status !== 'Sent to Accounts') return fail('Invoice is not in the payment queue');
  if (!date) return fail('Enter the payment date');
  const updated = { ...inv, status: 'Paid', paidDate: date };
  return ok({ ...s, invoices: s.invoices.map((i) => (i.number === number ? updated : i)) }, { invoice: updated, message: `Invoice ${number} marked as paid` });
}

export const paidList = (s, month) => s.invoices.filter((i) => i.status === 'Paid' && String(i.paidDate).startsWith(month));

export function reconcile(s, reportText) {
  const records = s.invoices.filter((i) => ['Recorded', 'Sent to Accounts', 'Paid'].includes(i.status));
  const matched = [];
  const unmatched = [];
  const discrepancies = [];
  for (const line of String(reportText).split('\n')) {
    const m = line.match(/^\s*([\w-]+)\s*[,;\t ]\s*([\d.]+)\s*$/);
    if (!m) continue;
    const amount = Number(m[2]);
    const rec = records.find((r) => r.number === m[1]);
    if (!rec) unmatched.push({ number: m[1], amount });
    else if (rec.total !== amount) discrepancies.push({ number: m[1], reported: amount, recorded: rec.total, difference: round2(amount - rec.total) });
    else matched.push({ number: m[1], amount });
  }
  return { matched, unmatched, discrepancies };
}

export function raiseWithCountyHall(s, number) {
  return ok({ ...s, raised: [...s.raised, { number }] }, { message: `${number} raised with County Hall` });
}

/* ---------- E4: suppliers and purchasing intelligence ---------- */

export function addSupplier(s, { name, contact, catalogue, offer }) {
  if (!String(name || '').trim()) return fail('Supplier name is required');
  if (!String(contact || '').trim()) return fail('Contact is required');
  let offers = s.offers;
  if (offer && offer.title) {
    if (!PRODUCT_CODES[offer.code]) return fail('Unknown product code');
    if (!offer.endDate) return fail('An offer needs an end date');
    offers = [...offers, { id: `O-${s.nextId}`, supplier: name.trim(), title: offer.title.trim(), code: offer.code, endDate: offer.endDate }];
  }
  return ok(
    { ...s, nextId: s.nextId + 1, offers, suppliers: [...s.suppliers, { name: name.trim(), contact: contact.trim(), catalogue: String(catalogue || '').trim() }] },
    { message: `Supplier ${name.trim()} saved` },
  );
}

export function searchSuppliers(s, term) {
  const t = String(term).trim().toLowerCase();
  if (!t) return { suppliers: s.suppliers, offers: s.offers };
  const suppliers = s.suppliers.filter((x) => `${x.name} ${x.catalogue}`.toLowerCase().includes(t));
  const offers = s.offers.filter((o) => `${o.title} ${o.supplier}`.toLowerCase().includes(t) || suppliers.some((x) => x.name === o.supplier));
  return { suppliers, offers };
}

export const offerStatus = (offer, today = isoDate()) => (offer.endDate < today ? 'Expired' : 'Active');

export function offersForCode(s, code, today = isoDate()) {
  const all = s.offers.filter((o) => o.code === code);
  const active = all.filter((o) => offerStatus(o, today) === 'Active');
  const expired = all.filter((o) => offerStatus(o, today) === 'Expired');
  return { active, expired, message: active.length ? null : 'No special offers' };
}

export function searchPastOrders(s, term) {
  const words = String(term).toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return { results: [], message: 'Enter a description to search' };
  const results = s.pastOrders.filter((p) => words.every((w) => p.description.toLowerCase().includes(w)));
  return { results, message: results.length ? null : 'No past orders found' };
}

export function sendAdvice(s, creator, description) {
  if (!String(description || '').trim()) return fail('Describe the product you need advice on');
  const req = { id: `A-${s.nextId}`, creator, description: description.trim(), status: 'Open', reply: null };
  return ok({ ...s, nextId: s.nextId + 1, advice: [...s.advice, req] }, { message: `Request ${req.id} sent to the CPS`, request: req });
}

export function replyAdvice(s, id, pastOrderId) {
  const req = s.advice.find((a) => a.id === id);
  const past = s.pastOrders.find((p) => p.id === pastOrderId);
  if (!req || !past) return fail('Choose a request and a past order');
  const inst = s.institutions.find((i) => i.name === past.institution);
  const reply = { institution: past.institution, phone: inst ? inst.phone : 'not on record', order: past.id };
  return ok({ ...s, advice: s.advice.map((a) => (a.id === id ? { ...a, status: 'Answered', reply } : a)) }, { message: `Request ${id} answered` });
}
