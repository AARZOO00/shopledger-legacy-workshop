const { test } = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const reports = require('../lib/reports');

function riceOrder(overrides = {}) {
  const items = [{ id: 7, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 100, qty: 2 }];
  const checkout = pricing.computeTotals(items, overrides.coupon || '');
  return {
    id: 1001,
    date: '2026-11-28',
    customer: 'In-memory customer',
    items,
    coupon: overrides.coupon || '',
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    total: checkout.total
  };
}

test('invoice matches checkout GST breakdown and billed total', () => {
  const order = riceOrder();
  const invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.equal(invoiceFigures.tax, order.tax);
  assert.equal(invoiceFigures.cgst + invoiceFigures.sgst, order.tax);
  assert.equal(invoiceFigures.total, order.total);
  assert.equal(invoiceFigures.rows[0].gstPercent, 5);
  assert.equal(invoiceFigures.rows[0].lineTax, 10);
});

test('checkout coupon discount, invoice discount, tax and total match', () => {
  const order = riceOrder({ coupon: 'WELCOME' });
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { subtotal: order.subtotal, discount: order.discount, tax: order.tax, total: order.total },
    { subtotal: 200, discount: 10, tax: 9.5, total: 199.5 }
  );
  assert.deepEqual(
    { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, total: figures.total },
    { subtotal: 200, discount: 10, tax: 9.5, total: 199.5 }
  );
});

test('invoice preserves recorded amounts when a historical coupon has since expired', () => {
  const items = [{ id: 8, name: 'Rice', sku: 'RICE-2', hsn: '1006', price: 1000, qty: 1 }];
  const order = {
    id: 1002,
    items,
    coupon: 'DIWALI20',
    subtotal: 1000,
    discount: 250,
    tax: 37.5,
    total: 787.5
  };
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
    { discount: 250, tax: 37.5, cgst: 18.75, sgst: 18.75, total: 787.5 }
  );
  assert.equal(figures.rows[0].lineTax, 37.5);
});

test('GST reconciliation matches checkout figures for the in-memory order', () => {
  const order = riceOrder();
  const result = reports.getGstReconciliation({ orders: [order] });

  assert.equal(result.totalChecked, 1);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
  assert.deepEqual(result.rows[0], {
    orderId: 1001,
    date: '2026-11-28',
    customer: 'In-memory customer',
    coupon: '',
    ledgerSubtotal: 200,
    ledgerDiscount: 0,
    ledgerTax: 10,
    ledgerTotal: 210,
    invoiceDiscount: 0,
    invoiceTax: 10,
    invoiceTotal: 210,
    delta: 0,
    matched: true
  });
});

test('rendered invoice uses checkout totals and has no reconciliation warning when figures match', () => {
  const html = invoice.render(riceOrder());

  assert.match(html, /GST %<\/th>/);
  assert.match(html, /5%<\/td>/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹210\.00<\/td>/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
