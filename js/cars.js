// The number on the car is the floor it lives on. Everything here is invented for the concept.
// long, high: metres, measured on the side photo; zero: seconds to 60 mph; dim: only for the round view.
// lamps: left and right headlight in the 1920 x 1080 front view [x0, y0, x1, y1]; cut: how bright a pixel must be to count as lamp.
export const CARS = [
  { id: 'city', dim: [3.9, 1.8, 1.62], long: 3.64, high: 1.60, zero: 8.5,  kind: 'City car',      paint: '#a9cdea', name: 'Morning blue',  seats: 4, ev: 88,  all: 460, price: 31900,
    cabin: 'Knitted wool, recycled felt, birch. The floor is flat from door to door.', line: 'Under twelve feet long. Fits where the others give up.', foot: 837, lamps: [[384, 536, 474, 728], [768, 536, 938, 768]], cut: .60 },
  { id: 'road', dim: [4.45, 1.92, 1.27], long: 4.53, high: 1.34, zero: 4.6,  kind: 'Roadster',      paint: '#1f8fa6', name: 'Lake teal',     seats: 2, ev: 74,  all: 540, price: 92000,
    cabin: 'Woven cognac leather and a dashboard cut from lake teal.', line: 'No roof, no back seat, no reason to hurry home.', foot: 843, lamps: [[290, 510, 404, 724], [748, 522, 908, 768]], cut: .58 },
  { id: 'pick', dim: [5.5, 2.08, 1.95], long: 5.48, high: 1.91, zero: 6.4,  kind: 'Pickup',        paint: '#f3c613', name: 'Signal yellow', seats: 5, ev: 118, all: 700, price: 71200,
    cabin: 'Waxed canvas you can hose down, and a steel rail to hold on to.', line: 'Tows the boat, then powers the cabin for two days.', foot: 853, lamps: [[308, 470, 404, 760], [686, 450, 834, 756]], cut: .60 },
  { id: 'wagon', dim: [4.95, 1.94, 1.5], long: 4.93, high: 1.54, zero: 6.0, kind: 'Station wagon', paint: '#5d6b3a', name: 'Olive',         seats: 5, ev: 124, all: 810, price: 64800,
    cabin: 'Oak, moss wool and a shelf where other cars put a gearbox.', line: 'A ladder, a dog and three kids. Doors still close.', foot: 839, lamps: [[280, 536, 354, 740], [672, 540, 808, 784]], cut: .56 },
  { id: 'coupe', dim: [4.75, 1.95, 1.38], long: 4.94, high: 1.46, zero: 4.4, kind: 'Coupe',         paint: '#8e0f1c', name: 'Cherry',        seats: 4, ev: 96,  all: 690, price: 88500,
    cabin: 'Oxblood leather, black lacquer, and nothing lit that does not have to be.', line: 'A long bonnet with a very short list of excuses.', foot: 837, lamps: [[292, 536, 404, 774], [706, 540, 854, 820]], cut: .56 },
  { id: 'sedan', dim: [5.0, 1.93, 1.46], long: 5.44, high: 1.61, zero: 5.6, kind: 'Sedan',         paint: '#e6e4dc', name: 'Pearl',         seats: 5, ev: 128, all: 820, price: 69900,
    cabin: 'Pale leather and one long slab of travertine.', line: 'The quietest room you can take to work.', foot: 845, lamps: [[250, 536, 364, 804], [718, 530, 884, 804]], cut: .84 },
  { id: 'sport', dim: [4.6, 1.98, 1.38], long: 4.70, high: 1.34, zero: 2.9, kind: 'Sports car',    paint: '#dc4a12', name: 'Furnace',       seats: 2, ev: 62,  all: 510, price: 142000,
    cabin: 'Suede, bare carbon and a strip of orange where your hands go.', line: 'Sixty in 2.9 seconds. The lift is the slow part.', foot: 841, lamps: [[256, 536, 390, 790], [696, 550, 880, 824]], cut: .62 },
  { id: 'suv', dim: [5.1, 2.0, 1.8], long: 4.74, high: 1.68, zero: 6.8,   kind: 'Family SUV',    paint: '#16254f', name: 'Midnight',      seats: 6, ev: 135, all: 780, price: 78400,
    cabin: 'Tan leather, open wood and one knob to drive it.', line: 'Six real seats. Nobody has to climb over anybody.', foot: 837, lamps: [[318, 474, 392, 720], [606, 474, 874, 754]], cut: .56 },
];
export const usd = (n) => '$' + n.toLocaleString('en-US');
