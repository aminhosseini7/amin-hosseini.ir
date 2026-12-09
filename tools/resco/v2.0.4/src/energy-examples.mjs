import { CANBERRA_HOURLY } from './weather-canberra.mjs';

const base = (name, source, periods, buses) => ({
  format: 'resco-energy-1', currency: 'CU', classification: 'Synthetic', name, source, periods, buses,
});
const hour = (id, hours = 1) => ({ id, hours });

export function solarBatteryCase() {
  return { ...base('Solar and battery', 'Synthetic two-hour storage calculation, including round-trip losses.',
      [hour('Day'), hour('Night')], [{ id: 'Bus', electricity: [1, 1], landHa: 10 }]),
    generators: [{ id: 'Solar', bus: 'Bus', kind: 'solar', irradiance: [1000, 0], performanceRatio: 1, maxNew: 4, capex: 100, haPerMW: 2 }],
    stores: [{ id: 'Battery', bus: 'Bus', carrier: 'electricity', existing: 2, chargeRate: 2, dischargeRate: 2,
      etaIn: .9, etaOut: .9, initial: 0, terminal: 0 }],
  };
}

export function windLineCase() {
  return { ...base('Wind with a transmission link', 'Synthetic synchronized wind availability, fixed 10% transmission loss.',
      [hour('WindA', 2), hour('WindB')], [{ id: 'Coast' }, { id: 'Town', electricity: [0.9, 0.45] }]),
    generators: [{ id: 'Wind', kind: 'wind', bus: 'Coast', availability: [.5, .5], maxNew: 3, capex: 100 }],
    links: [{ id: 'Grid', from: 'Coast', to: 'Town', carrier: 'electricity', mode: 'Transmission', rate: 1, loss: .1 }],
  };
}

export function hydrogenCase() {
  return { ...base('Hydrogen production and delivery', 'Synthetic electrolyzer with 50 kWh/kg, 9 kg water/kg and loss on delivery.',
      [hour('Day'), hour('Night')], [{ id: 'Plant', waterKgHour: 90 }, { id: 'Demand', hydrogen: [0, 9] }]),
    generators: [{ id: 'PV', bus: 'Plant', kind: 'solar', availability: [1, 0], maxNew: 3, capex: 200 }],
    electrolyzers: [{ id: 'PEM', bus: 'Plant', kWhKg: 50, waterKgKg: 9, maxNew: 20, capex: 4 }],
    stores: [{ id: 'H2Tank', bus: 'Demand', carrier: 'hydrogen', existing: 9, chargeRate: 9, dischargeRate: 9, terminal: 0 }],
    links: [{ id: 'Pipe', from: 'Plant', to: 'Demand', carrier: 'hydrogen', mode: 'Pipeline screening', rate: 10, loss: .1, kWhPerUnit: 2 }],
  };
}

export function ammoniaCase() {
  return { ...base('Renewable ammonia network', 'Synthetic integrated solar, wind, electrolysis, nitrogen and ammonia delivery example.',
      [hour('Shift', 2)], [{ id: 'Synthesis', waterKgHour: 120, nitrogenKgHour: 60 }, { id: 'Port', ammonia: [100] }]),
    generators: [
      { id: 'PV', bus: 'Synthesis', kind: 'solar', availability: [.6], maxNew: 2, capex: 120 },
      { id: 'Wind', bus: 'Synthesis', kind: 'wind', availability: [.4], existing: .4, maxNew: 2, capex: 200 },
    ],
    electrolyzers: [{ id: 'PEM', bus: 'Synthesis', kWhKg: 50, maxNew: 30, capex: 3 }],
    synthesis: [{ id: 'Loop', bus: 'Synthesis', kWhKg: .8, maxNew: 90, capex: 5, nitrogenCost: .25 }],
    links: [{ id: 'Transfer', from: 'Synthesis', to: 'Port', carrier: 'ammonia', mode: 'Truck screening', rate: 60 }],
  };
}

export function canberraWeatherCase() {
  const periods = CANBERRA_HOURLY.map(([key]) => hour('T' + key));
  return {
    ...base('Canberra · 48 hours of public weather', 'NASA POWER UTC hourly reanalysis for 149.13°E, 35.28°S, 15–16 January 2024. All demand and engineering inputs are illustrative.',
      periods, [{ id: 'Canberra', electricity: periods.map(() => .15), landHa: 30 }]),
    classification: 'Public weather and illustrative system', currency: 'AUD',
    generators: [
      { id: 'PV', bus: 'Canberra', kind: 'solar', irradiance: CANBERRA_HOURLY.map(([, ghi]) => ghi), performanceRatio: .8,
        maxNew: 5, capex: 650000, haPerMW: 2 },
      { id: 'Wind', bus: 'Canberra', kind: 'wind', windSpeed: CANBERRA_HOURLY.map(([, , w]) => w * (80 / 10) ** .14),
        cutIn: 3, rated: 12, cutOut: 25, maxNew: 8, capex: 1200000 },
    ],
    stores: [{ id: 'Battery', bus: 'Canberra', carrier: 'electricity', maxNew: 12, capex: 240000, chargeRate: 2, dischargeRate: 2,
      etaIn: .94, etaOut: .94, lossPerHour: .0002, initial: 0, terminal: 0 }],
  };
}

export const ENERGY_CASES = [
  { id: 'solar-battery', label: 'Solar and battery', create: solarBatteryCase },
  { id: 'wind-line', label: 'Wind and transmission', create: windLineCase },
  { id: 'hydrogen', label: 'Hydrogen supply', create: hydrogenCase },
  { id: 'ammonia', label: 'Integrated ammonia', create: ammoniaCase },
  { id: 'canberra', label: 'Canberra public-weather study', create: canberraWeatherCase },
];
