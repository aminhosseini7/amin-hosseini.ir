export function netPresentValue(cash, discountRate) {
  return cash.reduce((sum, v, year) => sum + v / (1 + discountRate) ** year, 0);
}

function internalRate(cash) {
  const signs = cash.filter((v) => v !== 0).map(Math.sign);
  if (signs[0] !== -1 || signs.filter((s, i) => i > 0 && s !== signs[i - 1]).length !== 1) return null;
  let low = -0.9999;
  let high = 1;
  while (high < 1024 && netPresentValue(cash, high) > 0) high *= 2;
  if (!(netPresentValue(cash, low) >= 0 && netPresentValue(cash, high) <= 0)) return null;
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    if (netPresentValue(cash, middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function payback(cash) {
  let cumulative = cash[0];
  if (cumulative >= 0) return 0;
  for (let y = 1; y < cash.length; y++) {
    const roundoff = 32 * Number.EPSILON * Math.max(1, Math.abs(cumulative), Math.abs(cash[y]));
    if (cash[y] > 0 && cumulative + cash[y] >= -roundoff) return y - 1 + Math.min(1, -cumulative / cash[y]);
    cumulative += cash[y];
  }
  return null;
}

export function evaluateEconomics(project) {
  const settings = project.settings;
  const rows = [...project.cashFlows].sort((a, b) => a.year - b.year);
  if (rows.length < 2 || rows.some((r, i) => r.year !== i)) throw new Error('Enter each cash-flow year from year 0 to the final year, with no gaps or duplicates.');
  if (settings.discountRate === null || settings.costYear === null) throw new Error('Set a discount rate and price base year in Project settings.');
  const operating = (r) => (r.opex ?? 0) + (r.fixedOpex ?? 0) + (r.variableOpex ?? 0);
  const working = (r) => (r.workingCapital ?? 0) - (r.workingCapitalRecovery ?? 0);
  if (rows.some((r) => r.opex > 0 && (r.fixedOpex > 0 || r.variableOpex > 0))) {
    throw new Error('Use total OPEX or fixed and variable OPEX on each row.');
  }
  if (rows.every((r) => r.capex === 0 && operating(r) === 0 && r.revenue === 0 && r.tax === 0 && r.salvage === 0 && working(r) === 0)) {
    throw new Error('Enter measured or explicitly assumed cash-flow values.');
  }
  const unit = project.products.find((p) => p.id === settings.financeProduct)?.unit ?? null;
  if (settings.financeMetric === 'LCOE' && !['kWh', 'MWh'].includes(unit)) throw new Error('LCOE requires a financial output product with unit kWh or MWh.');
  if (settings.financeMetric === 'LCOH' && unit !== 'kg') throw new Error('LCOH requires a hydrogen output product declared in kg.');
  if (settings.financeMetric === 'LCOA' && !['kg', 't'].includes(unit)) throw new Error('LCOA requires an ammonia output product declared in kg or t.');
  if (settings.financeMetric === 'MFSP' && !unit) throw new Error('MFSP requires a financial output product with a declared selling unit.');
  const discount = settings.discountRate;
  const tally = (key) => rows.reduce((a, r) => a + r[key], 0);
  const costs = rows.map((r) => r.capex + operating(r) + r.tax - r.salvage + working(r));
  const values = rows.map((r, i) => r.revenue - costs[i]);
  const discounted = values.map((v, y) => v / (1 + discount) ** y);
  const discountedOutput = netPresentValue(rows.map((r) => r.output), discount);
  const netCost = netPresentValue(costs, discount);
  const breakeven = unit && discountedOutput > 0 ? netCost / discountedOutput : null;
  let cumulative = 0;
  const financeRate = settings.financeRate ?? discount;
  const reinvestmentRate = settings.reinvestmentRate ?? discount;
  const negative = values.map((v) => Math.max(0, -v));
  const positive = values.map((v) => Math.max(0, v));
  const pvOutlay = netPresentValue(negative, discount);
  const financed = netPresentValue(negative, financeRate);
  const future = positive.reduce((total, v, y) => total + v * (1 + reinvestmentRate) ** (rows.length - 1 - y), 0);
  const output = tally('output');
  const irr = internalRate(values);
  return {
    capex: tally('capex'), opex: rows.reduce((sum, r) => sum + operating(r), 0), revenue: tally('revenue'),
    fixedOpex: tally('fixedOpex'), variableOpex: tally('variableOpex'), workingCapitalNet: rows.reduce((sum, r) => sum + working(r), 0),
    npv: netPresentValue(values, discount), irr, payback: payback(values),
    irrStatus: irr === null ? 'No unique conventional IRR verified' : 'Conventional IRR',
    mirr: financed > 0 && future > 0 ? (future / financed) ** (1 / (rows.length - 1)) - 1 : null,
    financeRate, reinvestmentRate,
    profitabilityIndex: pvOutlay > 0 ? netPresentValue(positive, discount) / pvOutlay : null,
    unitCost: unit && output > 0 ? costs.reduce((sum, v) => sum + v, 0) / output : null,
    discountedPayback: payback(discounted), discountedOutput, breakeven,
    levelized: settings.financeMetric === 'None' ? null : breakeven,
    metric: settings.financeMetric, unit, currency: settings.currency,
    rows: rows.map((r, i) => {
      cumulative += discounted[i];
      return { ...r, opex: operating(r), net: values[i], discounted: discounted[i], cumulative };
    }),
    sensitivity: [...new Set([-0.05, -0.025, 0, 0.025, 0.05].map((d) => Math.max(0, discount + d)))].map((rate) => ({ rate, npv: netPresentValue(values, rate) })),
  };
}
