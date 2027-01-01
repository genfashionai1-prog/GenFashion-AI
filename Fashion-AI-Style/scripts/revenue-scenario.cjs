// Usage: node scripts/revenue-scenario.cjs [orders] [average order USD] [commission %] [variable cost per order USD] [fixed cost USD]
const args = process.argv.slice(2);
const defaults = [100, 40, 8, 2, 100];
const [orders, average, percent, variable, fixed] = defaults.map((d, i) => args[i] === undefined ? d : Number(args[i]));
if (args.length > 5 || ![orders, average, percent, variable, fixed].every(n => Number.isFinite(n) && n >= 0) ||
    !Number.isInteger(orders) || percent > 100) {
  console.error("Use nonnegative numbers, an integer order count and commission up to 100%.");
  process.exit(1);
}
const perOrder = average * percent / 100 - variable;
const gross = orders * average * percent / 100;
const contribution = orders * perOrder;
console.log(JSON.stringify({
  completedOrders: orders, grossMerchandiseValue: +(orders * average).toFixed(2),
  commissionRevenue: +gross.toFixed(2), contribution: +contribution.toFixed(2),
  afterFixedCosts: +(contribution - fixed).toFixed(2),
  breakEvenOrders: perOrder > 0 ? Math.ceil(fixed / perOrder) : null,
  currency: "USD", note: "Illustrative assumptions only. Include payment, support and expected returns in variable costs."
}, null, 2));
