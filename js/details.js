// made by tools/close.py: where each close photograph lies on the big one [x, y, w, h], the paint in it, and the words
export const RECTS = {"city":[[571.7,513.9,456.1,256.7],[292.2,612.5,438.5,246.8],[660.0,286.6,395.6,222.6],[703.6,295.0,384.1,216.1]],"road":[[513.7,484.4,550.7,309.9],[190.4,592.2,503.1,283.1],[519.6,484.1,456.1,256.7],[694.4,275.3,495.2,278.7]],"pick":[[423.3,442.2,533.8,300.4],[80.5,596.6,515.1,289.9],[563.5,454.2,371.4,209.0],[683.1,425.4,303.5,170.8]],"wagon":[[422.4,502.8,515.2,289.9],[118.4,588.2,486.6,273.8],[519.6,468.3,452.2,254.5],[687.2,316.3,439.0,247.0]],"coupe":[[448.4,530.6,514.4,289.5],[107.4,563.9,553.5,311.5],[471.2,505.7,525.7,295.8],[359.9,501.4,424.4,238.8]],"sedan":[[470.0,515.6,514.6,289.6],[93.1,597.6,474.4,267.0],[521.8,484.8,371.3,209.0],[422.0,548.0,229.1,128.9]],"sport":[[461.0,529.7,549.7,309.4],[200.9,586.2,499.2,280.9],[491.9,489.4,517.2,291.1],[931.6,544.1,425.0,239.2]],"suv":[[408.5,461.1,509.6,286.8],[132.3,599.1,470.6,264.8],[452.8,427.5,409.1,230.3],[642.0,281.0,401.1,225.7]]};
export const BASES = {"city":[[0.0782,0.1746,0.2582],[0.0976,0.1946,0.2831],[0.2051,0.3467,0.4793],[0.1746,0.3231,0.4793]],"road":[[0.0009,0.0529,0.0762],[0.0012,0.0497,0.0742],[0.0006,0.0467,0.0704],[0.003,0.0931,0.1356]],"pick":[[0.3663,0.1746,0.0006],[0.4179,0.2086,0.0006],[0.4233,0.1981,0.0006],[0.4452,0.2159,0.0006]],"wagon":[[0.0545,0.0545,0.0232],[0.0561,0.0545,0.0242],[0.0452,0.0409,0.0152],[0.0976,0.0844,0.0284]],"coupe":[[0.0595,0.0018,0.0056],[0.0497,0.0009,0.004],[0.0452,0.0003,0.0015],[0.0513,0.0006,0.0024]],"sedan":[[0.2122,0.2086,0.1981],[0.3231,0.3185,0.314],[0.305,0.2747,0.2542],[0.2918,0.2664,0.2384]],"sport":[[0.1095,0.0091,0.0003],[0.1221,0.0075,0.0003],[0.0887,0.004,0.0],[0.0782,0.0044,0.0]],"suv":[[0.006,0.0152,0.0331],[0.006,0.0194,0.0409],[0.0044,0.016,0.0467],[0.0037,0.0176,0.0595]]};
export const PARTS = {
  city: [
    {"name":"Headlight","line":"Upright ribs of clear glass, lit from the edge. You see the road, the oncoming driver sees a lamp.","view":"h","at":[853,652],"focus":0.622,"glow":[0.432,0.102,0.812,0.93]},
    {"name":"Wheel","line":"Closed blades keep the air calm and the car quiet at the pace a city really moves.","view":"v","at":[594,748],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"It sits up beside the glass, level with the eyes of whoever is behind you.","view":"r","at":[884,415],"focus":0.627,"glow":[0.529,0.167,0.724,0.861]},
    {"name":"Side lantern","line":"Ribbed glass and a warm lamp behind it. You find your car without pressing a button.","view":"r","at":[1032,385],"focus":0.804,"glow":[0.682,0.12,0.927,0.793]},
  ],
  road: [
    {"name":"Headlight","line":"The ribs bend over the edge of the wing, so the light has a corner too.","view":"h","at":[828,645],"focus":0.58,"glow":[0.433,0.093,0.726,0.902]},
    {"name":"Wheel","line":"Bright faces, dark cuts. The open side is there to feed the brakes.","view":"v","at":[534,748],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"A few lines standing up and one lying down. That is the whole signature.","view":"r","at":[781,623],"focus":0.639,"glow":[0.45,0.237,0.828,0.809]},
    {"name":"Headrest","line":"Cognac leather let into the bodywork, with a thin metal edge where the two meet.","view":"r","at":[960,400],"focus":0.66,"glow":null},
  ],
  pick: [
    {"name":"Headlight","line":"Set high and recessed, out of the way of branches, gravel and other people’s bumpers.","view":"h","at":[760,603],"focus":0.664,"glow":[0.505,0.015,0.823,0.978]},
    {"name":"Wheel","line":"Blocky rubber, plain spokes, and room between them to hose out the mud.","view":"v","at":[431,742],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"Wrapped round the corner, so it is seen from the side when you back out.","view":"r","at":[807,564],"focus":0.673,"glow":[0.55,0.176,0.797,0.87]},
    {"name":"Door handle","line":"Flush with the door until you walk up to it. Then it comes out to meet you, gloves or no gloves.","view":"v","at":[898,513],"focus":0.62,"glow":null},
  ],
  wagon: [
    {"name":"Headlight","line":"Three lamps behind clear ribs, and one bright line down the outer edge.","view":"h","at":[740,662],"focus":0.639,"glow":[0.497,0.124,0.781,0.935]},
    {"name":"Wheel","line":"Five bright blades, brushed on the face, with dark ones closing the gaps between them.","view":"v","at":[462,740],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"Three lines in a deep red case. Plain, and hard to miss.","view":"r","at":[804,600],"focus":0.629,"glow":[0.573,0.204,0.686,0.852]},
    {"name":"Side lantern","line":"The back window glows when the car wakes. The dog likes it as well.","view":"r","at":[986,425],"focus":0.63,"glow":[0.417,0.237,0.844,0.646]},
  ],
  coupe: [
    {"name":"Headlight","line":"A single bend from the bonnet to the ground, drawn in clear glass.","view":"h","at":[780,680],"focus":0.648,"glow":[0.524,0.074,0.772,0.931]},
    {"name":"Wheel","line":"Five blades that lean into the turn, even when the car is standing still.","view":"v","at":[482,727],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"Fine lines fall from the shoulder and turn under the car. The bar on top is the brake.","view":"r","at":[782,661],"focus":0.622,"glow":[0.443,0.139,0.8,0.933]},
    {"name":"Fender blade","line":"One strip of brushed metal, let into the wing. It starts where the door line does.","view":"v","at":[655,617],"focus":0.72,"glow":null},
  ],
  sedan: [
    {"name":"Headlight","line":"Glass ribs that lean back with the bonnet. They warm up before they brighten.","view":"h","at":[801,667],"focus":0.637,"glow":[0.466,0.05,0.808,0.941]},
    {"name":"Wheel","line":"Soft-edged blades with narrow slots, shaped to keep the cabin silent.","view":"v","at":[402,729],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"A tall leaf of red glass on a very calm piece of metal.","view":"r","at":[760,592],"focus":0.664,"glow":[0.51,0.074,0.819,0.922]},
    {"name":"Fender blade","line":"Polished along the top, brushed underneath. The only jewellery on the car.","view":"v","at":[574,608],"focus":0.7,"glow":null},
  ],
  sport: [
    {"name":"Headlight","line":"The glass is cut like a blade, with the lines running down inside it.","view":"h","at":[788,687],"focus":0.607,"glow":[0.438,0.05,0.776,0.924]},
    {"name":"Wheel","line":"Five open spokes and nothing hidden. You can watch the brakes work.","view":"v","at":[543,731],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"The lines come over the shoulder, cross the bar and dive under the tail.","view":"r","at":[813,638],"focus":0.629,"glow":[0.487,0.019,0.771,0.959]},
    {"name":"Side intake","line":"It feeds the engine behind you. The amber slats glow while it is drinking.","view":"r","at":[1209,649],"focus":0.621,"glow":[0.521,0.133,0.721,0.824]},
  ],
  suv: [
    {"name":"Headlight","line":"A tall lamp and a row of small ones, so the car is easy to read from the side.","view":"h","at":[740,614],"focus":0.637,"glow":[0.39,0.08,0.883,0.98]},
    {"name":"Wheel","line":"Wide brushed faces on a tyre with some air in it. Kerbs are not an event.","view":"v","at":[466,733],"focus":0.68,"glow":null},
    {"name":"Rear light","line":"Fine vertical lines under one long bar, up where the traffic can see it.","view":"r","at":[730,549],"focus":0.719,"glow":[0.568,0.252,0.87,0.809]},
    {"name":"Side lantern","line":"A reading light for the third row, and a porch light for everybody else.","view":"r","at":[922,389],"focus":0.664,"glow":[0.444,0.206,0.885,0.726]},
  ],
};
