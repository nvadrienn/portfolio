import React from 'react';
import { label, rank, red, suit } from './klondike';

const svg = (body: string, w = 71, h = 96) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" shape-rendering="crispEdges">' +
      body +
      '</svg>',
  );
const marks = [
  'M0 -8C-2 -5 -8 -2 -8 2Q-8 8 -1 4L-4 8H4L1 4Q8 8 8 2C8 -2 2 -5 0 -8Z',
  'M0 8L-7 0C-11 -7 -3 -10 0 -5C3 -10 11 -7 7 0Z',
  'M-2 -1A4 4 0 1 1 2 -1A4 4 0 1 1 1 4L4 8H-4L-1 4A4 4 0 1 1 -2 -1',
  'M0 -8L7 0L0 8L-7 0Z',
];
function pip(id: number, x: number, y: number, scale = 1) {
  return (
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    scale +
    ')" d="' +
    marks[suit(id)] +
    '" fill="' +
    (red(id) ? 'red' : 'black') +
    '"/>'
  );
}
function face(id: number) {
  const n = rank(id),
    color = red(id) ? 'red' : 'black';
  const badge =
    '<text x="7" y="12" font-family="Arial" font-weight="bold" font-size="13" text-anchor="middle" fill="' +
    color +
    '" transform="' +
    (n === 10 ? 'translate(1 0) scale(.78 1)' : '') +
    '">' +
    label(id) +
    '</text>' +
    pip(id, 7, 19, 0.62);
  let body = badge + '<g transform="translate(71 96) rotate(180)">' + badge + '</g>';
  if (n > 10) {
    const jack = n === 11;
    const x = jack ? 50 : 21;
    const corner = '<rect x="' + (x - 7) + '" y="12" width="14" height="17" fill="white"/>' + pip(id, x, 20, 0.9);
    body += corner + '<g transform="translate(71 96) rotate(180)">' + corner + '</g>';
  } else if (n === 1) {
    body += pip(id, 35.5, 48, 2.3);
    if (id === 0)
      body +=
        '<g transform="translate(35.5 48) scale(1.68)" stroke="white" stroke-width=".7" fill="none"><path d="' +
        marks[0] +
        '"/></g>' +
        pip(0, 35.5, 48, 1).replace('black', 'white') +
        pip(0, 35.5, 48, 0.75);
  } else {
    const rows = n <= 3 ? [21, 75] : n <= 5 ? [21, 75] : n <= 8 ? [20, 48, 76] : [18, 38, 58, 78];
    for (const y of rows) for (const x of n <= 3 ? [35.5] : [21, 50]) body += pip(id, x, y, y > 48 ? -1 : 1);
    if ([3, 5, 9].includes(n)) body += pip(id, 35.5, 48);
    if ([7, 8, 10].includes(n)) body += pip(id, 35.5, n === 10 ? 28 : 34);
    if (n === 8 || n === 10) body += pip(id, 35.5, n === 10 ? 68 : 62, -1);
  }
  return svg(body);
}
const faces = Array.from({ length: 52 }, (_, i) => face(i));
export const backNames = [
  'Weave',
  'Lattice',
  'Lagoon',
  'Clownfish',
  'Forest',
  'Vines',
  'Robot',
  'Roses',
  'Mansion',
  'Midnight',
  'Beach',
  'Hand of cards',
];
function repeat(w: number, h: number, body: string) {
  return (
    '<defs><pattern id="tile" patternUnits="userSpaceOnUse" width="' +
    w +
    '" height="' +
    h +
    '">' +
    body +
    '</pattern></defs><rect width="100%" height="100%" fill="url(#tile)"/>'
  );
}
function fish(x: number, y: number, flip = false) {
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    (flip ? -1 : 1) +
    ' 1)" stroke="black" fill="#ed2600"><path d="M8 0L16 -7V7Z M-8 -4L0 -10L5 -5 M-8 4L0 10L5 5"/><ellipse rx="11" ry="6"/><path d="M-5 -5Q0 0 -5 6M4 -5Q8 0 4 5" fill="none" stroke="white" stroke-width="3"/><circle cx="-8" cy="-1" r="1"/></g>'
  );
}
function vine(bg: string, leaf: string, flower: string) {
  return repeat(
    22,
    29,
    '<rect width="22" height="29" fill="' +
      bg +
      '"/><path stroke="' +
      leaf +
      '" stroke-width="2" fill="none" d="M8 0C-11 9 29 18 8 29M10 13Q24 12 17 1Q9 6 10 13M12 21Q0 26 2 15Z"/><path fill="' +
      flower +
      '" d="M1 3L8 7L6 1L12 5L9 10L3 11Z"/><circle fill="yellow" cx="7" cy="7" r="1"/>',
  );
}
const backs = [
  repeat(
    6,
    6,
    '<rect width="6" height="6" fill="navy"/><path fill="red" d="M1 1H3V3H1Z"/><path stroke="cyan" d="M0 5L5 0"/><path stroke="white" d="M4 4H6"/>',
  ),
  repeat(
    10,
    10,
    '<rect width="10" height="10" fill="#000084"/><path fill="none" stroke="#ff0" d="M0 3H8V9M4 0V6H0"/><path stroke="#00c080" d="M1 9H5V7"/>',
  ),
  ...['#0ff', '#0000c8'].map(
    (bg) =>
      '<rect width="100%" height="100%" fill="' +
      bg +
      '"/><path fill="#0c0" stroke="black" d="M0 90V70L8 86L14 68L12 90M50 90L44 73L55 84L61 65V90"/>' +
      fish(22, 16) +
      fish(43, 43, true) +
      fish(27, 68),
  ),
  vine('black', '#00cd00', '#f00'),
  vine('#002bff', '#00ff29', '#00dfff'),
  '<g stroke="black" stroke-width="2" fill="red"><path d="M32 4V15M19 14H46V33H19Z M15 36H50V65H15Z M4 37H12V61H4Z M53 37H61V61H53Z M18 65H28V82H14V78H18ZM37 65H47V78H51V82H37Z"/><circle cx="32" cy="5" r="3"/><path fill="yellow" d="M22 18H29V24H22ZM36 18H43V24H36ZM20 42H45V55H20Z"/><path stroke="white" d="M26 29H39M21 59H44"/><path d="M24 51V46M29 51V46M34 51V46M39 51V46"/></g>',
  vine('#000', '#00632a', '#e00060'),
  '<path fill="#ffaf00" d="M0 90V45L15 23L24 40L45 12L65 36V90Z"/><path fill="#820000" stroke="#ff2010" d="M0 89V51L14 33L29 51V89ZM31 89V44H60V89ZM34 38L45 16L59 38Z"/>' +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<rect x="' +
        (5 + (i % 4) * 15) +
        '" y="' +
        (53 + Math.floor(i / 4) * 12) +
        '" width="6" height="7" fill="yellow"/>',
    ).join(''),
  '<circle fill="#ddd" cx="47" cy="18" r="10"/><path fill="#000" d="M0 90V50L12 24L15 42H22V26L29 8L37 26V47L65 65V90Z"/><path stroke="#bbb" fill="none" d="M49 29L36 48L45 47L27 69L36 64L30 85"/>',
  '<path fill="cyan" d="M0 0H65V42H0Z"/><circle cx="52" cy="13" r="9" fill="yellow"/><path fill="#fff465" d="M0 64L65 54V90H0Z"/><path stroke="#702200" stroke-width="4" d="M14 67Q24 46 15 22"/><path stroke="black" fill="#00be38" d="M15 23Q5 7 0 20L14 23Q1 20 1 38L15 24Q26 26 31 37Q31 20 17 22Q29 9 34 17Q23 1 15 23"/>',
  '<g transform="rotate(32 33 45)" stroke="black"><rect x="21" y="10" width="30" height="48" fill="white"/><path fill="red" d="M27 26L23 20L27 15L31 20Z"/><path fill="#ffbd71" d="M21 90L9 50Q7 39 14 37L23 46V27Q26 22 30 27V40L34 32L39 34L44 31L50 36L53 53L43 75L46 90Z"/></g>',
].map((body) => svg('<rect width="65" height="90" fill="blue"/>' + body, 65, 90));
export function Card({ id, back }: { id?: number; back: number }) {
  const royal = id !== undefined && rank(id) > 10 ? ['jack', 'queen', 'king'][rank(id) - 11] : null;
  return (
    <span className="solCard">
      {royal && <img className="solRoyal" src={'/' + royal + '.jpg'} alt="" />}
      <img
        className={id === undefined ? 'solPattern' : 'solFace'}
        src={id === undefined ? backs[back] : faces[id]}
        alt=""
        draggable={false}
      />
    </span>
  );
}
