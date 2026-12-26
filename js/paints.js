// The paints, which car can wear which, and what can be added to it. The first paint of a car is its own.
export const PAINTS = {
  morning: { name: 'Morning blue', hex: '#a9cdea' }, teal: { name: 'Lake teal', hex: '#1f8fa6' }, yellow: { name: 'Signal yellow', hex: '#f3c613' }, olive: { name: 'Olive', hex: '#5d6b3a' },
  cherry: { name: 'Cherry', hex: '#8e0f1c' }, pearl: { name: 'Pearl', hex: '#e6e4dc' }, furnace: { name: 'Furnace', hex: '#dc4a12' }, midnight: { name: 'Midnight', hex: '#16254f' },
  graphite: { name: 'Graphite', hex: '#3b3e44' }, pine: { name: 'Pine', hex: '#1c4030' }, sand: { name: 'Sand', hex: '#bfa98a' }, plum: { name: 'Plum', hex: '#4d1f42' }, cocoa: { name: 'Cocoa', hex: '#4a3226' },
};
export const WEARS = {
  city: ['morning', 'pearl', 'sand', 'teal', 'furnace'], road: ['teal', 'cherry', 'sand', 'midnight', 'pearl'], pick: ['yellow', 'olive', 'sand', 'teal', 'graphite'], wagon: ['olive', 'midnight', 'pine', 'cherry', 'graphite'],
  coupe: ['cherry', 'pine', 'midnight', 'plum', 'graphite'], sedan: ['pearl', 'sand', 'pine', 'plum', 'graphite'], sport: ['furnace', 'teal', 'midnight', 'cherry', 'graphite'], suv: ['midnight', 'pine', 'plum', 'cocoa', 'graphite'],
};
// Dollars for a paint that is not the car's own; a car's own paint is included.
export const COATS = { morning: 900, teal: 1200, yellow: 900, olive: 900, cherry: 1600, pearl: 1800, furnace: 1200, midnight: 1200, graphite: 900, pine: 1200, sand: 900, plum: 1600, cocoa: 1200 };
// Three things to add to each car. miles: how much further it goes before the engine starts.
const box = { name: 'Charger at home', note: 'Fitted by us, cable included', usd: 780 };
const far = (miles, usd) => ({ name: 'Long battery', note: `${miles} more miles without the engine`, usd, miles });
export const EXTRAS = {
  city: [far(35, 2900), { name: 'Winter pack', note: 'Heated seats, wheel and wipers', usd: 650 }, box],
  road: [far(28, 4200), { name: 'Neck warmers', note: 'Warm air from both headrests', usd: 1100 }, box],
  pick: [far(46, 4800), { name: 'Cabin outlets', note: 'Four household sockets, 7 kW', usd: 1450 }, box],
  wagon: [far(48, 3900), { name: 'Dog guard', note: 'Folds flat into the trunk floor', usd: 380 }, box],
  coupe: [far(38, 4100), { name: 'Concert sound', note: 'Nineteen speakers, none in sight', usd: 2600 }, box],
  sedan: [far(50, 3900), { name: 'Reclining back seats', note: 'With footrests and a blanket each', usd: 2900 }, box],
  sport: [far(24, 5600), { name: 'Track brakes', note: 'Ceramic discs front and rear', usd: 9800 }, box],
  suv: [far(52, 4300), { name: 'Fridge', note: 'Between the second row, 4 gallons', usd: 1150 }, box],
};
// The colour each car has in each photograph, at full light (made by tools/paint.py): h front, v side, r rear, t round, s tower.
export const BASE = {
  city: {h: [0.1845, 0.3095, 0.402], v: [0.1779, 0.2918, 0.3916], r: [0.1559, 0.2542, 0.3372], t: [0.1588, 0.2372, 0.3176], s: [0.1746, 0.2874, 0.3813]},
  road: {h: [0.0123, 0.1651, 0.2502], v: [0.0123, 0.162, 0.2384], r: [0.0024, 0.117, 0.1812], t: [0.0158, 0.1399, 0.2038], s: [0.0123, 0.159, 0.2346]},
  pick: {h: [0.6038, 0.3916, 0.004], v: [0.6445, 0.402, 0.0009], r: [0.6038, 0.3712, 0.0018], t: [0.5114, 0.327, 0.0013], s: [0.6308, 0.3968, 0.0009]},
  wagon: {h: [0.0595, 0.0685, 0.0356], v: [0.0513, 0.0578, 0.0273], r: [0.0319, 0.0319, 0.016], t: [0.0473, 0.0494, 0.0275], s: [0.0529, 0.0578, 0.0273]},
  coupe: {h: [0.0953, 0.0037, 0.0065], v: [0.1022, 0.0015, 0.0048], r: [0.0395, 0.0027, 0.004], t: [0.0838, 0.0036, 0.0081], s: [0.1022, 0.0015, 0.0048]},
  sedan: {h: [0.5395, 0.5395, 0.5089], v: [0.5089, 0.5089, 0.4793], r: [0.4072, 0.3968, 0.3712], t: [0.465, 0.4628, 0.4337], s: [0.5029, 0.5029, 0.4735]},
  sport: {h: [0.3712, 0.0356, 0.007], v: [0.3467, 0.0242, 0.0033], r: [0.2502, 0.0176, 0.003], t: [0.2487, 0.0205, 0.0034], s: [0.3419, 0.0232, 0.0033]},
  suv: {h: [0.0097, 0.0185, 0.0395], v: [0.0052, 0.011, 0.0273], r: [0.0052, 0.0097, 0.0212], t: [0.0064, 0.0123, 0.0318], s: [0.0056, 0.0116, 0.0284]},
};
