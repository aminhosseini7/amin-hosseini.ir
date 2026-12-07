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
  if (rows.every((r) => ['capex', 'opex', 'revenue', 'tax', 'salvage'].every((key) => r[key] === 0))) {
    throw new Error('Enter measured or explicitly assumed cash-flow values.');
  }
  const unit = project.products.find((p) => p.id === settings.financeProduct)?.unit ?? null;
  if (settings.financeMetric === 'LCOE' && !['kWh', 'MWh'].includes(unit)) throw new Error('LCOE requires a financial output product with unit kWh or MWh.');
  if (settings.financeMetric === 'LCOH' && unit !== 'kg') throw new Error('LCOH requires a hydrogen output product declared in kg.');
  if (settings.financeMetric === 'MFSP' && !unit) throw new Error('MFSP requires a financial output product with a declared selling unit.');
  const discount = settings.discountRate;
  const tally = (key) => rows.reduce((a, r) => a + r[key], 0);
  const values = rows.map((r) => r.revenue + r.salvage - r.capex - r.opex - r.tax);
  const discounted = values.map((v, y) => v / (1 + discount) ** y);
  const discountedOutput = netPresentValue(rows.map((r) => r.output), discount);
  const netCost = netPresentValue(rows.map((r) => r.capex + r.opex + r.tax - r.salvage), discount);
  const breakeven = unit && discountedOutput > 0 ? netCost / discountedOutput : null;
  let cumulative = 0;
  return {
    capex: tally('capex'), opex: tally('opex'), revenue: tally('revenue'),
    npv: netPresentValue(values, discount), irr: internalRate(values), payback: payback(values),
    discountedPayback: payback(discounted), discountedOutput, breakeven,
    levelized: settings.financeMetric === 'None' ? null : breakeven,
    metric: settings.financeMetric, unit, currency: settings.currency,
    rows: rows.map((r, i) => {
      cumulative += discounted[i];
      return { ...r, net: values[i], discounted: discounted[i], cumulative };
    }),
    sensitivity: [...new Set([-0.05, -0.025, 0, 0.025, 0.05].map((d) => Math.max(0, discount + d)))].map((rate) => ({ rate, npv: netPresentValue(values, rate) })),
  };
}
