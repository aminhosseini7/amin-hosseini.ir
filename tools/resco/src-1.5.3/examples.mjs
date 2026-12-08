import { blankProject, normalizeProject } from './project.mjs';

const node = (id, name, kind, lat, lon) => ({ id, name, kind, lat, lon });
const product = (id, name, unit, massKg) => ({ id, name, unit, massKg });
const route = (id, from, to, product, capacity, rate = 0, extra = {}) => ({ id, from, to, product, capacity, costPerKm: rate, ...extra });
const supply = (id, node, product, limit, cost = 0, period = 'P1', extra = {}) => ({ id, node, product, limit, cost, period, ...extra });
const demand = (id, node, product, quantity, price = 0, period = 'P1', extra = {}) => ({ id, node, product, quantity, price, period, ...extra });
const tech = (id, node, name, capacity, cost, extra = {}) => ({ id, node, name, capacity, cost, ...extra });
const row = (technology, product, side, quantity) => ({ id: `${technology}_${side === 'Input' ? 'in' : 'out'}_${product}`, technology, product, side, quantity });
const recipe = (k, input, output, yieldValue = 1) => [row(k, input, 'Input', 1), row(k, output, 'Output', yieldValue)];
const scenario = (id, name, probability) => ({ id, name, probability });
const override = (id, scenario, table, record, field, value, period = null) => ({ id, scenario, table, record, field, value, period });

function make(name, description, changes) {
  const project = blankProject();
  return normalizeProject({
    ...project, ...changes,
    settings: { ...project.settings, name, description, currency: 'USD', costYear: 2025, datasetKind: 'Synthetic',
      source: 'RESCO Studio illustrative dataset. All network, financial and impact inputs are synthetic.',
      impactBoundary: 'Modeled procurement, dispatch, conversion, stock holding and disposal. Excludes embodied capital and downstream product use.',
      ...changes.settings },
  });
}

export function facilityBenchmark() {
  return make('Facility location benchmark', 'Compare two candidate plants against an analytical optimum of 260 currency units.', {
    settings: { currency: 'CU', functionalProduct: 'fuel' },
    products: [product('feed', 'Feedstock', 'unit'), product('fuel', 'Product', 'unit')],
    nodes: [node('S', 'Supplier', 'Supplier', 39.8, -99.6), node('A', 'Facility A', 'Process', 40.15, -98.8),
      node('B', 'Facility B', 'Process', 39.5, -98.8), node('M', 'Customer', 'Market', 39.8, -98)],
    facilities: [{ id: 'A', buildCost: 100 }, { id: 'B', buildCost: 60 }],
    technologies: [tech('TA', 'A', 'Process A', 100, 2), tech('TB', 'B', 'Process B', 100, 3)],
    recipes: [...recipe('TA', 'feed', 'fuel'), ...recipe('TB', 'feed', 'fuel')],
    supplies: [supply('S1', 'S', 'feed', 100)],
    demands: [demand('D1', 'M', 'fuel', 80)],
    routes: [route('SA', 'S', 'A', 'feed', 100), route('SB', 'S', 'B', 'feed', 100),
      route('AM', 'A', 'M', 'fuel', 100), route('BM', 'B', 'M', 'fuel', 100)],
  });
}

function biomass() {
  return make('Agricultural biomass network', 'Design a regional residue collection and pellet supply chain with two candidate conversion sites.', {
    settings: { functionalProduct: 'pellet', discountRate: 0.1, financeProduct: 'pellet', financeMetric: 'MFSP' },
    products: [product('straw', 'Dry crop residue', 't dry', 1000), product('pellet', 'Biomass pellets', 't', 1000)],
    nodes: [node('North', 'North farms', 'Supplier', 41.3, -100.9), node('South', 'South farms', 'Supplier', 38.9, -101),
      node('Hub', 'Collection hub', 'Collection', 40.05, -98.7), node('East', 'East pellet plant', 'Process', 40.9, -96.5),
      node('West', 'South pellet plant', 'Process', 39.1, -96.6), node('Buyer', 'Regional market', 'Market', 40.04, -94.35)],
    facilities: [{ id: 'East', buildCost: 8700, fixedCost: 450 }, { id: 'West', buildCost: 7300, fixedCost: 700 }],
    technologies: [tech('PressE', 'East', 'High-efficiency pelletization', 460, 17, {
      activityUnit: 't residue input', emissions: 27, energy: 95, renewable: 40, water: 0.04,
    }), tech('PressW', 'West', 'Standard pelletization', 390, 14, {
      activityUnit: 't residue input', emissions: 40, energy: 125, renewable: 30, water: 0.05,
    })],
    recipes: [...recipe('PressE', 'straw', 'pellet', 0.88), ...recipe('PressW', 'straw', 'pellet', 0.79)],
    supplies: [supply('SN', 'North', 'straw', 315, 24, 'P1', { emissions: 8, energy: 16 }),
      supply('SS', 'South', 'straw', 310, 27, 'P1', { emissions: 7, energy: 15 })],
    demands: [demand('Pellets', 'Buyer', 'pellet', 300, 155, 'P1', { penalty: 200 })],
    routes: [
      route('NH', 'North', 'Hub', 'straw', 315, 0.07, { emissionsPerKm: 0.06, energyPerKm: 0.2 }),
      route('SH', 'South', 'Hub', 'straw', 310, 0.08, { emissionsPerKm: 0.06, energyPerKm: 0.2 }),
      route('HE', 'Hub', 'East', 'straw', 470, 0.06, { emissionsPerKm: 0.05, energyPerKm: 0.18 }),
      route('HW', 'Hub', 'West', 'straw', 420, 0.066, { emissionsPerKm: 0.05, energyPerKm: 0.18 }),
      route('EB', 'East', 'Buyer', 'pellet', 430, 0.06, { emissionsPerKm: 0.05, energyPerKm: 0.18 }),
      route('WB', 'West', 'Buyer', 'pellet', 365, 0.065, { emissionsPerKm: 0.05, energyPerKm: 0.18 }),
    ],
    scenarios: [scenario('Good', 'Typical harvest', 0.7), scenario('Dry', 'Dry harvest', 0.3)],
    overrides: [override('DryNorth', 'Dry', 'supplies', 'SN', 'limit', 150), override('DrySouth', 'Dry', 'supplies', 'SS', 'cost', 41)],
    cashFlows: [
      { year: 0, capex: 52000 }, { year: 1, opex: 31000, revenue: 46500, output: 300 },
      { year: 2, opex: 32500, revenue: 48000, output: 310 }, { year: 3, opex: 33000, revenue: 49000, output: 320 },
      { year: 4, opex: 33500, revenue: 50000, output: 320, salvage: 8000 },
    ],
  });
}

function ethanol() {
  return make('Bioethanol and coproduct', 'Convert dry biomass into bioethanol and a recoverable solid coproduct using illustrative yields.', {
    settings: { functionalProduct: 'ethanol' },
    products: [product('corn', 'Biomass feed', 't dry', 1000), product('ethanol', 'Ethanol', 'L', 0.79), product('solid', 'Solid coproduct', 't', 1000)],
    nodes: [node('Farm', 'Feed collection', 'Supplier', 41.4, -98.7), node('Ref', 'Biorefinery', 'Process', 41.05, -97.77),
      node('Blend', 'Blending terminal', 'Terminal', 40.72, -96.72), node('Barn', 'Coproduct customer', 'Market', 41.45, -97.1)],
    facilities: [{ id: 'Ref', existing: true, fixedCost: 1000 }],
    technologies: [tech('Ferment', 'Ref', 'Fermentation and separation', 500, 55, { activityUnit: 't biomass input', energy: 710, emissions: 160, renewable: 200, water: 2 })],
    recipes: [...recipe('Ferment', 'corn', 'ethanol', 350), row('Ferment', 'solid', 'Output', 0.4)],
    supplies: [supply('Corn', 'Farm', 'corn', 500, 80)],
    demands: [demand('Fuel', 'Blend', 'ethanol', 105000, 0.65), demand('Feed', 'Barn', 'solid', 118, 48)],
    disposals: [supply('Waste', 'Ref', 'solid', 25, 15)],
    routes: [route('Feedstock', 'Farm', 'Ref', 'corn', 500, 0.08), route('Ethanol', 'Ref', 'Blend', 'ethanol', 160000, 0.00009),
      route('Coproduct', 'Ref', 'Barn', 'solid', 200, 0.06)],
  });
}

function saf() {
  return make('SAF teaching pathway', 'Screen a used-oil and hydrogen logistics pathway with explicit material inputs. Coefficients are illustrative and provide no fuel certification.', {
    settings: { functionalProduct: 'saf' },
    products: [product('oil', 'Used cooking oil', 't', 1000), product('h2', 'Purchased hydrogen', 'kg', 1), product('saf', 'SAF blendstock', 't', 1000)],
    nodes: [node('WasteOil', 'Urban collection', 'Collection', 41.3, -96.1), node('H2port', 'Hydrogen supplier', 'Supplier', 39.5, -97),
      node('Refinery', 'Hydroprocessing site', 'Process', 40.4, -96), node('Airport', 'Airport terminal', 'Terminal', 40.85, -94.6)],
    facilities: [{ id: 'Refinery', buildCost: 50000, fixedCost: 2500 }],
    technologies: [tech('HEFA', 'Refinery', 'Illustrative hydroprocessing', 1000, 130, {
      activityUnit: 't oil input', optional: true, installCost: 20000, energy: 520, emissions: 85, renewable: 190, water: 0.6,
    })],
    recipes: [...recipe('HEFA', 'oil', 'saf', 0.65), row('HEFA', 'h2', 'Input', 22)],
    supplies: [supply('Oil', 'WasteOil', 'oil', 1000, 430), supply('Hydrogen', 'H2port', 'h2', 30000, 4.5)],
    demands: [demand('Jet', 'Airport', 'saf', 420, 1500)],
    routes: [route('OilLane', 'WasteOil', 'Refinery', 'oil', 1000, 0.09), route('H2Lane', 'H2port', 'Refinery', 'h2', 30000, 0.0008),
      route('FuelLane', 'Refinery', 'Airport', 'saf', 660, 0.1, { loss: 0.01 })],
  });
}

function tradeoffs() {
  const p = facilityBenchmark();
  p.settings.name = 'Cost–GHG trade-offs';
  p.settings.description = 'Compare higher variable cost and lower GHG across two facility choices.';
  p.technologies[0].emissions = 6;
  p.technologies[1].emissions = 1;
  return p;
}

function investment() {
  return make('Multi-period investment', 'Open one plant and add capacity in the second period. Capital budgets restrict investment timing.', {
    settings: { currency: 'CU', functionalProduct: 'fuel', budget: 105 },
    periods: [{ id: 'P1', name: 'Year 1', budget: 60 }, { id: 'P2', name: 'Year 2', budget: 45 }],
    products: [product('feed', 'Biomass', 't', 1000), product('fuel', 'Fuel', 't', 1000)],
    nodes: [node('S', 'Residue supply', 'Supplier', 38.9, -99.5), node('A', 'Plant site', 'Process', 39.3, -98.2), node('M', 'Fuel customer', 'Market', 39.6, -96.8)],
    facilities: [{ id: 'A', buildCost: 60 }],
    technologies: [tech('K', 'A', 'Base line plus modules', 30, 1, { expansionSize: 40, maxExpansion: 1, expansionCost: 45 })],
    recipes: recipe('K', 'feed', 'fuel'),
    supplies: [supply('S1', 'S', 'feed', 100), supply('S2', 'S', 'feed', 100, 0, 'P2')],
    demands: [demand('D1', 'M', 'fuel', 30), demand('D2', 'M', 'fuel', 70, 0, 'P2')],
    routes: [route('SA', 'S', 'A', 'feed', 100), route('AM', 'A', 'M', 'fuel', 100)],
  });
}

function disruption() {
  const p = facilityBenchmark();
  p.settings.name = 'Facility disruption';
  p.settings.description = 'Evaluate an outage at a candidate facility with independent or shared investment decisions.';
  p.scenarios = [scenario('Normal', 'Normal operations', 0.65), scenario('Outage', 'Facility A offline', 0.35)];
  p.overrides = [override('PlantAOut', 'Outage', 'facilities', 'A', 'availability', 0)];
  return normalizeProject(p);
}

function uncertainty() {
  const p = facilityBenchmark();
  p.settings.name = 'Demand under uncertainty';
  p.settings.description = 'Solve shared investment under low and high demand. Compare stochastic, robust and perfect-information costs.';
  p.scenarios = [scenario('Low', 'Low demand', 0.5), scenario('High', 'High demand', 0.5)];
  p.overrides = [override('LowDemand', 'Low', 'demands', 'D1', 'quantity', 20)];
  return normalizeProject(p);
}

export const EXAMPLES = [
  { id: 'biomass', name: 'Agricultural biomass', type: 'Biomass · collection and pelletization', create: biomass },
  { id: 'benchmark', name: 'Facility location', type: 'Benchmark · expected cost 260 CU', create: facilityBenchmark },
  { id: 'ethanol', name: 'Bioethanol', type: 'Conversion · coproduct balance', create: ethanol },
  { id: 'saf', name: 'Sustainable aviation fuel', type: 'Fuel · optional technology installation', create: saf },
  { id: 'pareto', name: 'Cost–GHG trade-offs', type: 'Multi-objective · facility alternatives', create: tradeoffs },
  { id: 'investment', name: 'Multi-period investment', type: 'Planning · timed capacity expansion', create: investment },
  { id: 'disruption', name: 'Facility disruption', type: 'Scenario · process and flow interruption', create: disruption },
  { id: 'uncertainty', name: 'Demand under uncertainty', type: 'Uncertainty · shared investment', create: uncertainty },
];
