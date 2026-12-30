/* Line drawings: navy outlines with the color set slightly off to one side. */
const NAVY = '#0d1b3e';
const BOTTLES = {
  bordeaux: [["M28 10Q28 8 30 8L40 8Q42 8 42 10L42 54Q42 58 44.9 60.7L49.5 65Q57 72 57 86L57 190Q57 194 53 194L17 194Q13 194 13 190L13 86Q13 72 20.5 65L25.1 60.7Q28 58 28 54Z","1"],["M28 10Q28 8 30 8L40 8Q42 8 42 10L42 42L28 42Z","#808aa2"],["M28 14L42 14","f"],["M13 102L57 102L57 160L13 160Z","#ffffff"],["M22.7 113.6L47.3 113.6","l"],["M27.1 122.9L42.9 122.9","f"],["M35 131L40 138L35 144.9L30 138Z","#c28a7d"],["M24 152.5L46 152.5","f"],["M19 80L19 98","l"]],
  burgundy: [["M28 10Q28 8 30 8L40 8Q42 8 42 10L42.5 30Q43 52 52.4 71.9L52.6 72.1Q62 92 62 114L62 190Q62 194 58 194L12 194Q8 194 8 190L8 114Q8 92 17.4 72.1L17.6 71.9Q27 52 27.5 30Z","1"],["M28 10Q28 8 30 8L40 8Q42 8 42 10L42 38L28 38Z","#808aa2"],["M28 14L42 14","f"],["M8 118L62 118L62 166L8 166Z","#ffffff"],["M19.9 127.6L50.1 127.6","l"],["M25.3 135.3L44.7 135.3","f"],["M35 142L40 147.8L35 153.5L30 147.8Z","#c28a7d"],["M21.5 159.8L48.5 159.8","f"],["M16 100L14 113","l"]],
  champagne: [["M28.9 18Q29 16 31 16L39 16Q41 16 41.1 18L42 38Q43 58 51.9 75.9L52.1 76.1Q61 94 61 114L61 190Q61 194 57 194L13 194Q9 194 9 190L9 114Q9 94 17.9 76.1L18.1 75.9Q27 58 28 38Z","1"],["M27.5 13Q28 8 33 8L37 8Q42 8 42.5 13L43 18L42.6 58L47 74L35 68L23 74L27.4 58L27 18Z","#e5cea0"],["M27 18L43 18","f"],["M27 24L43 24","f"],["M9 116L61 116L61 160L9 160Z","#ffffff"],["M20.4 124.8L49.6 124.8","l"],["M25.6 131.8L44.4 131.8","f"],["M35 138L40 143.3L35 148.6L30 143.3Z","#c28a7d"],["M22 154.3L48 154.3","f"],["M17 100L15 111","l"]],
  riesling: [["M28.9 8Q29 6 31 6L39 6Q41 6 41.1 8L42 31Q43 56 48.5 78L48.5 78Q54 100 54 125L54 190Q54 194 50 194L20 194Q16 194 16 190L16 125Q16 100 21.5 78L21.5 78Q27 56 28 31Z","1"],["M29 8Q29 6 31 6L39 6Q41 6 41 8L41 34L29 34Z","#b5bfb8"],["M29 12L41 12","f"],["M16 126L54 126L54 172L16 172Z","#ffffff"],["M24.4 135.2L45.6 135.2","l"],["M28.2 142.6L41.8 142.6","f"],["M35 149L40 154.5L35 160L30 154.5Z","#c28a7d"],["M25.5 166L44.5 166","f"],["M23 100L21 118","l"]],
  malt: [["M28 25Q28 22 31 22L39 22Q42 22 42 25L42 33Q42 36 39 36L31 36Q28 36 28 33Z","#c9a57a"],["M27 36Q27 34 29 34L41 34Q43 34 43 36L43 56Q43 66 50.1 73.1L52 75Q61 84 61 102L61 189Q61 194 56 194L14 194Q9 194 9 189L9 102Q9 84 18 75L19.9 73.1Q27 66 27 56Z","#e6edf2"],["M35 72Q39 72 43.5 76L48 80Q57 88 57 102L57 187Q57 190 54 190L16 190Q13 190 13 187L13 102Q13 88 22 80L26.5 76Q31 72 35 72Z","4"],["M27 34L43 34L43 54L27 54Z","#808aa2"],["M27 40L43 40","f"],["M9 116L61 116L61 166L9 166Z","#ffffff"],["M20.4 126L49.6 126","l"],["M25.6 134L44.4 134","f"],["M35 141L40 147L35 153L30 147Z","#c28a7d"],["M22 159.5L48 159.5","f"],["M17 94L15 110","l"]],
  bourbon: [["M26 46Q26 44 28 44L42 44Q44 44 44 46L44 54Q44 56 42 56L28 56Q26 56 26 54Z","#c9a57a"],["M27 54L43 54L43 70Q43 74 46.7 75.5L57.4 79.8Q63 82 63 88L63 191Q63 194 60 194L10 194Q7 194 7 191L7 88Q7 82 12.6 79.8L23.3 75.5Q27 74 27 70Z","#e6edf2"],["M40 80Q43 80 45.8 81.1L55.3 84.6Q59 86 59 90L59 188Q59 190 57 190L13 190Q11 190 11 188L11 90Q11 86 14.7 84.6L24.2 81.1Q27 80 30 80Z","4"],["M27 54L43 54L43 70Q43 72 41.5 72L41.5 72Q40 72 39.7 70L39.3 68Q39 66 37 66L37 66Q35 66 34.8 68L34.2 74Q34 76 32.5 76L32.5 76Q31 76 30.8 74L30.2 66Q30 64 28.5 64L28.5 64Q27 64 27 62Z","#c28a7d"],["M13 106L57 106L57 170L13 170Z","#ffffff"],["M22.7 118.8L47.3 118.8","l"],["M27.1 129L42.9 129","f"],["M35 138L40 145.7L35 153.4L30 145.7Z","#c28a7d"],["M24 161.7L46 161.7","f"],["M7 100L63 100","f"],["M7 177L63 177","f"]],
  tallmalt: [["M28 11Q28 8 31 8L39 8Q42 8 42 11L42 17Q42 20 39 20L31 20Q28 20 28 17Z","#c9a57a"],["M28 20Q28 18 30 18L40 18Q42 18 42 20L42 52Q42 60 47.4 65.9L48.5 67Q55 74 55 86L55 189Q55 194 50 194L20 194Q15 194 15 189L15 86Q15 74 21.5 67L22.6 65.9Q28 60 28 52Z","#e6edf2"],["M35 66Q38 66 41.1 68.6L44.5 71.5Q51 77 51 86L51 187Q51 190 48 190L22 190Q19 190 19 187L19 86Q19 77 25.5 71.5L28.9 68.6Q32 66 35 66Z","4"],["M28 18L42 18L42 34L28 34Z","#9f938a"],["M28 40L42 40","f"],["M15 104L55 104L55 166L15 166Z","#ffffff"],["M23.8 116.4L46.2 116.4","l"],["M27.8 126.3L42.2 126.3","f"],["M35 135L40 142.4L35 149.9L30 142.4Z","#c28a7d"],["M25 157.9L45 157.9","f"],["M21 84L21 98","l"]],
  squat: [["M27 71Q27 68 30 68L40 68Q43 68 43 71L43 77Q43 80 40 80L30 80Q27 80 27 77Z","#c9a57a"],["M28 80Q28 78 30 78L40 78Q42 78 42 80L42 88Q42 96 48.7 100.4L54 104Q66 112 66 132L66 186Q66 194 58 194L12 194Q4 194 4 186L4 132Q4 112 16 104L21.3 100.4Q28 96 28 88Z","#e6edf2"],["M35 102Q39 102 43.3 104.6L50.5 109Q62 116 62 132L62 185Q62 190 57 190L13 190Q8 190 8 185L8 132Q8 116 19.5 109L26.7 104.6Q31 102 35 102Z","4"],["M28 78L42 78L42 88L28 88Z","#909a8c"],["M4 132L66 132L66 176L4 176Z","#ffffff"],["M17.6 140.8L52.4 140.8","l"],["M23.8 147.8L46.2 147.8","f"],["M35 154L40 159.3L35 164.6L30 159.3Z","#c28a7d"],["M19.5 170.3L50.5 170.3","f"],["M12 118L10 126","l"]],
  flask: [["M28 37Q28 34 31 34L39 34Q42 34 42 37L42 43Q42 46 39 46L31 46Q28 46 28 43Z","#c9a57a"],["M28 46Q28 44 30 44L40 44Q42 44 42 46L42 58Q42 70 46.8 81L53 95Q64 120 63 157L62.4 178Q62 194 46 194L24 194Q8 194 7.6 178L7 157Q6 120 17 95L23.2 81Q28 70 28 58Z","#e6edf2"],["M35 78Q39 78 42.3 85.3L49 100Q59 122 58.5 156L58.2 178Q58 190 46 190L24 190Q12 190 11.8 178L11.5 156Q11 122 21 100L27.7 85.3Q31 78 35 78Z","4"],["M28 44L42 44L42 56L28 56Z","#bba98e"],["M24 118.6Q35 110 46 118.6L47 119.4Q58 128 56.6 141.9L55.4 154.1Q54 168 40 168L30 168Q16 168 14.6 154.1L13.4 141.9Q12 128 23 119.4Z","#ffffff"],["M25 132L45 132","l"],["M28 140L42 140","f"],["M35 146L40 152L35 158L30 152Z","#c28a7d"]]
};
const SHAPES = [['bordeaux', 'Bordeaux'], ['burgundy', 'Burgundy'], ['champagne', 'Sparkling'], ['riesling', 'Tall'], ['malt', 'Round'], ['bourbon', 'Square'], ['tallmalt', 'Slim'], ['squat', 'Squat'], ['flask', 'Flask']];
const COLORS = [['Deep red', '#a07882'], ['Plum', '#937f92'], ['Ruby', '#b48c96'], ['Rosé', '#efbeb9'], ['Gold', '#dfd4a4'], ['Olive', '#cdcf9d'], ['Green', '#86958f'], ['Amber', '#dbb488'], ['Copper', '#c08862']];
const seen = {};
const uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
function bottle(shape, color) {
  const key = shape + color; if (seen[key]) return seen[key];
  const parts = BOTTLES[shape] || BOTTLES.bordeaux;
  const line = parts.map(([d, c]) => `<path d="${d}" fill="${c === 'l' || c === 'f' ? 'none' : '#fff'}" stroke="${c === 'f' ? '#6d7588' : NAVY}" stroke-width="${c === 'f' ? .75 : 1.27}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  const fill = parts.filter(([, c]) => c !== 'l' && c !== 'f').map(([d, c]) => `<path d="${d}" fill="${c === '1' || c === '4' ? color : c === '2' || c === '3' ? '#fff' : c}"/>`).join('');
  return seen[key] = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 0 68 201" width="136" height="402">${line}<g transform="translate(2 1.5)" style="mix-blend-mode:multiply">${fill}</g></svg>`);
}

/* Tasting notes: name, group, then shapes in a 32 by 32 box. A color fills the shape; no color is a plain line. */
const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const e = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const RD = '#e39aa0', PU = '#b9a0c9', DK = '#8f86b0', YE = '#f3dc85', OR = '#f1b987', GR = '#a9c9a0', BR = '#c9a27e', DB = '#a98468', GY = '#c6ccd6', CR = '#f1e3c0', PK = '#f2bfc8';
const cluster = [[16, 12], [11, 15], [21, 15], [16, 18], [12, 21], [20, 21], [16, 25]], cap = 'M10 9C12 6 14 7 16 9C18 7 20 6 22 9L16 11Z';
const TAGS = {
  cherry: ['Cherry', 'Fruit', [o(10, 22, 5.5), RD], [o(22, 21, 5.5), RD], ['M10 16.5C11 11 14 7 20 4C20 9 21 12 22 15.5'], ['M20 4C24 3 27 5 28 8C24 9 21 7 20 4Z', GR]],
  strawberry: ['Strawberry', 'Fruit', ['M16 29C9 25 6 18 8 13C9 10 13 9 16 11C19 9 23 10 24 13C26 18 23 25 16 29Z', RD], [cap, GR], ['M16 9V4M12 17v1.5M20 17v1.5M16 21v1.5M16 15v1.5']],
  raspberry: ['Raspberry', 'Fruit', ...cluster.map(([x, y]) => [o(x, y, 3.6), PK]), ['M11 8C13 5 15 6 16 8C17 6 19 5 21 8L16 10Z', GR], ['M16 7V3']],
  blackberry: ['Blackberry', 'Fruit', ...cluster.map(([x, y]) => [o(x, y, 3.6), DK]), ['M11 8C13 5 15 6 16 8C17 6 19 5 21 8L16 10Z', GR], ['M16 7V3']],
  blackcurrant: ['Blackcurrant', 'Fruit', ['M16 3V20M16 9L10 12M16 11L22 14'], [o(9, 16, 4), DK], [o(23, 18, 4), DK], [o(12, 24, 4), DK], [o(19.5, 26, 4), DK]],
  plum: ['Plum', 'Fruit', ['M16 9C24 7 28 13 26 20C24 27 19 29 15 28C8 27 5 21 6 15C7 10 12 8 16 9Z', PU], ['M16 9C13 14 13 20 16 25M16 9V4'], ['M16 6C19 2 23 2 25 4C23 8 19 8 16 6Z', GR]],
  fig: ['Fig', 'Fruit', ['M17 4C17 10 27 14 26 21C25 27 20 29 16 29C12 29 7 27 6 21C5 14 15 10 15 4Z', PU], ['M12 15C10 18 10 22 12 25M20 15C22 18 22 22 20 25M16 13V26']],
  raisin: ['Dried fruit', 'Fruit', [e(11, 12, 6, 4.5), DB], [e(21, 17, 6, 4.5), DB], [e(12, 23, 6, 4.5), DB], ['M7.5 12C9 10.5 10 13 12 11.5M18 17C19.5 15.5 21 18 23.5 16.5M9 23C10.5 21.5 12 24 14.5 22.5']],
  apple: ['Apple', 'Fruit', ['M16 11C20 8 27 9 27 17C27 24 22 29 19 28C17 27 15 27 13 28C10 29 5 24 5 17C5 9 12 8 16 11Z', RD], ['M16 11C16 8 16 6 14 4'], ['M17 7C19 3 23 3 25 4C24 8 20 9 17 7Z', GR]],
  pear: ['Pear', 'Fruit', ['M16 7C20 7 20 12 21 15C22 18 25 19 25 23C25 27 21 29 16 29C11 29 7 27 7 23C7 19 10 18 11 15C12 12 12 7 16 7Z', '#d9dc94'], ['M16 7C16 5 17 4 18 3'], ['M18 6C21 3 24 4 26 6C23 8 20 8 18 6Z', GR]],
  peach: ['Peach', 'Fruit', ['M16 9C23 5 28 11 27 18C26 25 20 28 16 28C12 28 6 25 5 18C4 11 9 5 16 9Z', OR], ['M16 9C20 14 20 21 16 28'], ['M16 9C16 5 20 3 24 4C23 8 20 9 16 9Z', GR]],
  apricot: ['Apricot', 'Fruit', [o(16, 18, 10), '#f6cb7d'], [e(16, 18, 4, 5.5), DB], ['M16 8V4']],
  lemon: ['Lemon', 'Fruit', ['M4 18C5 16 6 16 7 14C10 8 20 7 25 13C26 14 28 14 28 16C27 18 26 18 25 20C22 26 12 27 7 21C6 20 4 20 4 18Z', YE], ['M11 14C13 12 16 11 19 12']],
  grapefruit: ['Grapefruit', 'Fruit', [o(16, 16, 12), OR], [o(16, 16, 9), PK], ['M16 7V25M7 16H25M9.6 9.6L22.4 22.4M22.4 9.6L9.6 22.4']],
  orange: ['Orange', 'Fruit', [o(15, 18, 10.5), OR], ['M15 7.5C15 5 17 3 20 3'], ['M17 7C19 3 23 3 26 5C24 9 20 9 17 7Z', GR], ['M10 15v.5M12 21v.5M18 23v.5M20 17v.5M15 13v.5']],
  coconut: ['Coconut', 'Fruit', ['M3 15C3 24 9 29 16 29C23 29 29 24 29 15Z', DB], [e(16, 15, 13, 5), BR], [e(16, 15, 9.5, 3), '#ffffff'], ['M9 23l2-1M15 25h2M21 23l2-1']],
  pineapple: ['Tropical', 'Fruit', ['M9 20C9 14 12 12 16 12C20 12 23 14 23 20C23 26 20 29 16 29C12 29 9 26 9 20Z', YE], ['M10 17L20 28M12 13L23 23M22 17L12 28M20 13L9 23'], ['M16 12C12 10 10 7 9 4C12 5 14 6 15 8C15 5 16 3 17 2C18 5 18 6 18 8C20 6 22 5 24 5C22 9 20 11 16 12Z', GR]],
  melon: ['Melon', 'Fruit', ['M3 12C5 23 12 28 19 27C25 26 28 21 29 15C20 20 11 18 3 12Z', OR], ['M3 12L6 10C13 16 21 17 28 12L29 15M12 21v1M17 22.5v1M22 21v1']],
  tomato: ['Tomato', 'Fruit', ['M16 10C24 8 28 13 27 19C26 25 21 28 16 28C11 28 6 25 5 19C4 13 8 8 16 10Z', RD], ['M9 10L13 9L14 5L17 9L22 8L19 12L20 15L16 13L12 15L13 12Z', GR]],
  rose: ['Rose', 'Flower and herb', [o(16, 11, 8), PK], ['M16 11C14 9 17 7 18 10C19 13 14 15 12 12C11 8 15 4 20 7M9 14C12 18 19 18 23 13M16 19V30'], ['M16 27C19 22 23 22 25 23C24 27 20 28 16 27Z', GR]],
  violet: ['Violet', 'Flower and herb', [e(11, 9, 4.5, 5), PU], [e(21, 9, 4.5, 5), PU], [e(8.5, 16, 4.5, 4), PU], [e(23.5, 16, 4.5, 4), PU], ['M16 14C20 15 21 20 16 23C11 20 12 15 16 14Z', PU], [o(16, 14, 2), YE], ['M16 23V30']],
  blossom: ['Blossom', 'Flower and herb', [e(16, 8, 4, 5), CR], [e(24, 14, 5, 4), CR], [e(21, 23, 4.5, 4.5), CR], [e(11, 23, 4.5, 4.5), CR], [e(8, 14, 5, 4), CR], [o(16, 16, 3.5), YE]],
  grass: ['Cut grass', 'Flower and herb', ['M8 28C9 20 7 14 4 9C10 13 12 20 12 28Z', GR], ['M14 28C14 18 15 10 18 3C20 12 19 20 18 28Z', GR], ['M20 28C20 21 23 15 28 12C26 18 25 23 24 28Z', GR], ['M3 28H29']],
  herbs: ['Herbs', 'Flower and herb', ['M16 30V7'], ['M16 9C13 7 13 4 16 2C19 4 19 7 16 9Z', GR], ['M16 16C11 16 8 13 7 9C12 9 15 12 16 16Z', GR], ['M16 16C21 16 24 13 25 9C20 9 17 12 16 16Z', GR], ['M16 24C11 24 8 21 7 17C12 17 15 20 16 24Z', GR], ['M16 24C21 24 24 21 25 17C20 17 17 20 16 24Z', GR]],
  mint: ['Mint', 'Flower and herb', ['M16 28C6 24 5 12 9 4C17 7 22 17 16 28Z', GR], ['M16 28C27 26 30 17 27 9C20 11 15 18 16 28Z', GR], ['M16 28C14 19 12 12 9 4M16 28C19 20 22 14 27 9M12 13L8 13M13 18L8.5 19M21 17L25.5 17']],
  pepper: ['Pepper', 'Spice and oak', [o(10, 11, 4.5), DB], [o(21, 9, 4), DB], [o(22, 20, 4.5), DB], [o(12, 23, 4), DB], ['M8 10L11 13M20 8L22 10.5M20 19L24 21.5M11 21.5L13 24']],
  spice: ['Spice', 'Spice and oak', ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2, p = (r, t) => `${(16 + r * Math.cos(a + t)).toFixed(1)} ${(16 + r * Math.sin(a + t)).toFixed(1)}`; return [`M${p(3, 0)}L${p(9, -.38)}L${p(13.5, 0)}L${p(9, .38)}Z`, BR]; }), [o(16, 16, 3), DB]],
  vanilla: ['Vanilla', 'Spice and oak', ['M7 29C9 20 14 11 25 4L27 6C18 13 12 21 10 30Z', DB], [e(9, 9, 3, 4.5), CR], [e(15, 7, 3.5, 3), CR], [e(14, 13, 3.5, 3), CR], [o(11.5, 10, 1.8), YE]],
  grain: ['Grain', 'Spice and oak', ['M16 31V10'], [e(16, 6, 2.6, 4), YE], ['M16 15C11 15 9 12 9 8C13 8 16 11 16 15Z', YE], ['M16 15C21 15 23 12 23 8C19 8 16 11 16 15Z', YE], ['M16 22C11 22 9 19 9 15C13 15 16 18 16 22Z', YE], ['M16 22C21 22 23 19 23 15C19 15 16 18 16 22Z', YE]],
  oak: ['Oak', 'Spice and oak', ['M9 4H23C27 11 27 21 23 28H9C5 21 5 11 9 4Z', BR], ['M7 10H25M7 22H25M13 4C11 11 11 21 13 28M19 4C21 11 21 21 19 28']],
  toast: ['Toast', 'Spice and oak', ['M7 13C3 12 4 5 10 5H22C28 5 29 12 25 13V27H7Z', '#e6c190'], ['M10 13.5C8 12 8 8.5 11 8.5H21C24 8.5 24 12 22 13.5V24H10Z']],
  butter: ['Butter', 'Spice and oak', ['M4 15L9 10H28L23 15Z', YE], ['M4 15H23V24H4Z', YE], ['M23 15L28 10V19L23 24ZM9 15V24']],
  caramel: ['Caramel', 'Spice and oak', ['M9 11H23V21H9Z', OR], ['M9 13L3 9V23L9 19Z', CR], ['M23 13L29 9V23L23 19Z', CR], ['M13 11L11 21M18 11L16 21M22.5 12L21 21']],
  honey: ['Honey', 'Spice and oak', ['M9 5L15 5L18 10L15 15H9L6 10Z', YE], ['M20 10.5L26 10.5L29 15.5L26 20.5H20L17 15.5Z', YE], ['M9 16L15 16L18 21L15 26H9L6 21Z', YE]],
  chocolate: ['Chocolate', 'Spice and oak', ['M7 4H25V28H7Z', DB], ['M7 12H25M7 20H25M16 4V28']],
  coffee: ['Coffee', 'Spice and oak', [e(12, 12, 7, 8.5), DB], ['M13 4C9 8 15 14 11 20'], [e(21, 22, 6.5, 7), DB], ['M22 15.5C18 19 24 24 20 28.5']],
  nuts: ['Nuts', 'Spice and oak', ['M7 13C7 24 13 28 16 30C19 28 25 24 25 13Z', BR], ['M5 13C5 7 10 5 16 5C22 5 27 7 27 13Z', DB], ['M16 5V2M10 9L12 11M15 8L17 10M20 8.5L22 10.5']],
  leather: ['Leather', 'Earth and savory', ['M8 4C11 7 21 7 24 4L28 9C24 12 25 18 28 23L23 28C20 25 12 25 9 28L4 23C7 18 8 12 4 9Z', BR], ['M10 9C13 11 19 11 22 9M10 23C13 21 19 21 22 23']],
  tobacco: ['Tobacco', 'Earth and savory', ['M16 30C5 23 6 10 16 2C26 10 27 23 16 30Z', '#c8b07a'], ['M16 4V30M16 11L11 8.5M16 11L21 8.5M16 17L9 14M16 17L23 14M16 23L9.5 20M16 23L22.5 20']],
  smoke: ['Smoke', 'Earth and savory', ['M16 29C9 29 6 24 8 18C9 21 11 21 11 18C11 12 15 10 15 3C21 7 25 14 25 20C25 26 21 29 16 29Z', OR], ['M16 29C12 28 12 23 16 19C20 23 20 28 16 29Z', RD]],
  earth: ['Earth', 'Earth and savory', ['M3 20C8 14 13 18 17 14C21 11 26 13 29 19V28H3Z', BR], ['M8 22v1M14 24v1M20 21v1M25 24v1M11 19v1M17 19v1']],
  mushroom: ['Mushroom', 'Earth and savory', ['M12 17C13 21 12 25 10 28H22C20 25 19 21 20 17Z', CR], ['M4 17C4 9 10 5 16 5C22 5 28 9 28 17Z', BR], [e(12, 11, 2, 1.5), CR], [e(20, 12, 2, 1.5), CR]],
  olive: ['Olive', 'Earth and savory', [e(14, 19, 8.5, 9), '#b7bf80'], [o(12, 16, 2.2), RD], ['M17 11C18 8 20 6 23 5'], ['M23 5C26 5 29 8 29 12C25 12 23 9 23 5Z', GR]],
  stone: ['Wet stone', 'Earth and savory', ['M3 25C2 19 6 14 12 14C18 14 21 19 20 25Z', GY], ['M17 16C19 13 22 12 25 14C29 16 30 21 29 25H20', GY], ['M12 10C10 7 12 5 12 3C14 5 15 8 12 10Z', '#b5d0e4'], ['M2 25H30']],
  salt: ['Sea salt', 'Earth and savory', ['M10 11H22L25 28H7Z', '#dfe9f1'], ['M10 11C10 6 12 4 16 4C20 4 22 6 22 11Z', GY], ['M14 7.5v.5M18 7.5v.5M16 6v.5M9 17H23']],
  petrol: ['Petrol', 'Earth and savory', ['M16 3C21 10 25 15 25 20C25 26 21 29 16 29C11 29 7 26 7 20C7 15 11 10 16 3Z', '#bccbd9'], ['M11 20C11 23 13 25 15 25']],
};
const TAG_GROUPS = ['Fruit', 'Flower and herb', 'Spice and oak', 'Earth and savory'];
function icon(tag) {
  if (seen[tag]) return seen[tag];
  const parts = (TAGS[tag] || TAGS.stone).slice(2);
  return seen[tag] = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34" width="102" height="102">${parts.map(([d, c]) => `<path d="${d}" fill="${c ? '#fff' : 'none'}" stroke="${NAVY}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}<g transform="translate(.85 .7)" style="mix-blend-mode:multiply">${parts.filter(p => p[1]).map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('')}</g></svg>`);
}

/* Stars, filled to the half */
function stars(n) {
  const key = 'stars' + n; if (seen[key]) return seen[key];
  const one = 'M12 2.6L14.9 8.9L21.8 9.7L16.7 14.4L18.1 21.2L12 17.8L5.9 21.2L7.3 14.4L2.2 9.7L9.1 8.9Z', row = f => [0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 24} 0)" d="${one}" ${f}/>`).join('');
  return seen[key] = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 121 24" width="484" height="96"><clipPath id="c"><rect width="${n * 24}" height="24"/></clipPath>${row(`fill="#fff" stroke="${NAVY}" stroke-width="1.3" stroke-linejoin="round"`)}<g clip-path="url(#c)"><g transform="translate(.45 .35)" style="mix-blend-mode:multiply">${row('fill="#f0c25f"')}</g></g></svg>`);
}
