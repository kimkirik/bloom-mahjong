// The painted atlases are not evenly spaced grids and have extra white margins.
// Tightly crop each motif inside its real cell boundary so the artwork fills the tile cleanly.
const size = 1254;
const firstAtlas: readonly [number, number, number, number][] = [
  [24, 31, 296, 303], [338, 37, 610, 309], [650, 38, 920, 308], [958, 33, 1238, 312],
  [20, 328, 312, 619], [342, 343, 613, 614], [654, 340, 925, 611], [962, 349, 1226, 613],
  [12, 637, 309, 934], [330, 641, 616, 926], [651, 650, 928, 927], [952, 630, 1254, 935],
  [5, 942, 312, 1244], [325, 945, 610, 1230], [635, 944, 926, 1235], [960, 954, 1233, 1227],
];
const secondAtlas: readonly [number, number, number, number][] = [
  [24, 43, 292, 311], [327, 10, 633, 313], [643, 16, 940, 313], [943, 4, 1252, 313],
  [7, 322, 306, 620], [329, 316, 625, 620], [635, 327, 922, 615], [953, 324, 1247, 618],
  [10, 626, 317, 916], [328, 626, 619, 916], [627, 626, 934, 916], [937, 626, 1248, 916],
  [6, 918, 321, 1230], [324, 918, 626, 1225], [634, 918, 936, 1225], [949, 926, 1244, 1221],
];
export function tileArtStyle(type: number) {
  const n = type % 16;
  const [left, top, right, bottom] = type < 16 ? firstAtlas[n] : secondAtlas[n];
  const width = right - left, height = bottom - top;
  return {
    backgroundImage: `url(/tiles-${type < 16 ? 1 : 2}.png)`,
    backgroundSize: `${size / width * 100}% ${size / height * 100}%`,
    backgroundPosition: `${left / (size - width) * 100}% ${top / (size - height) * 100}%`,
  };
}
