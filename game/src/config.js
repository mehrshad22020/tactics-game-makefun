// Emberfall Tactics — static data: map, terrain, classes, roster, palette.
// A floating island at dusk. Four sky-knights land on the west shore and must
// cross the sky-river by its two rope bridges to rout six ash goblins.

export const COLS = 10;
export const ROWS = 8;
export const TILE_W = 96;          // isometric diamond width
export const TILE_H = 48;          // isometric diamond height
export const ORIGIN_X = 462;       // screen position of tile (0,0) centre
export const ORIGIN_Y = 128;

// Terrain codes: . meadow  f pinewood (cover)  r ruins (cover)  c high crag
//                ~ sky-river (impassable)  = rope bridge  s shore sand
export const MAP = [
  's..f~~.f.c',
  's.f.~~r...',
  's...==..f.',
  '..fr~~.r..',
  '..f.~~..c.',
  's...==.f..',
  's.r.~~..r.',
  's..f~~c.f.',
];

export const TERRAIN = {
  '.': { name: 'Meadow',    cover: 0,  moveCost: 1,        top: '#7d9b4e', side: '#5d7439' },
  's': { name: 'Shore',     cover: 0,  moveCost: 1,        top: '#c9b078', side: '#a38a54' },
  'f': { name: 'Pinewood',  cover: 25, moveCost: 2,        top: '#4e7a45', side: '#3a5c33' },
  'r': { name: 'Ruins',     cover: 30, moveCost: 2,        top: '#9a8f7d', side: '#776d5c' },
  'c': { name: 'High crag', cover: 10, moveCost: 2,        top: '#8d8578', side: '#6b6459', rangeBonus: 1 },
  '~': { name: 'Sky-river', cover: 0,  moveCost: Infinity, top: '#3f7fbf', side: '#2c5f96' },
  '=': { name: 'Rope bridge', cover: 0, moveCost: 1,       top: '#a97c50', side: '#7d5a38' },
};

export const CLASSES = {
  knight:  { title: 'Sky-Knight',  hp: 34, atk: 11, def: 4, move: 4, range: [1, 1], speed: 6,
             ability: { name: 'Aegis Slam', cd: 3, desc: 'Heavy blow, +5 dmg, pushes foe back' } },
  archer:  { title: 'Wind Archer', hp: 24, atk: 10, def: 2, move: 5, range: [2, 3], speed: 9,
             ability: { name: 'Twin Volley', cd: 3, desc: 'Two arrows at 70% power' } },
  mage:    { title: 'Ember Mage',  hp: 22, atk: 13, def: 1, move: 4, range: [1, 2], speed: 7,
             ability: { name: 'Cinder Nova', cd: 4, desc: 'Blast: target + adjacent foes' } },
  cleric:  { title: 'Dawn Cleric', hp: 26, atk: 8,  def: 2, move: 4, range: [1, 2], speed: 8,
             ability: { name: 'Dawn Mend', cd: 2, desc: 'Heal an ally for 12 HP' } },
  brute:   { title: 'Ash Brute',   hp: 38, atk: 12, def: 3, move: 3, range: [1, 1], speed: 4,
             ability: { name: 'Crush', cd: 3, desc: '+5 dmg' } },
  skirm:   { title: 'Skirmisher',  hp: 24, atk: 10, def: 2, move: 6, range: [1, 1], speed: 10,
             ability: { name: 'Flurry', cd: 3, desc: 'Two strikes at 70%' } },
  hexer:   { title: 'Hexer',       hp: 21, atk: 12, def: 1, move: 4, range: [1, 2], speed: 7,
             ability: { name: 'Ash Hex', cd: 3, desc: 'Ignores cover' } },
  slinger: { title: 'Slinger',     hp: 22, atk: 9,  def: 1, move: 5, range: [2, 3], speed: 8,
             ability: { name: 'Lobbed Stone', cd: 2, desc: '+3 dmg, +1 range' } },
  shaman:  { title: 'Shaman',      hp: 23, atk: 9,  def: 2, move: 4, range: [1, 2], speed: 6,
             ability: { name: 'Mend Ally', cd: 2, desc: 'Heal an ally for 10 HP' } },
};

// x = column (west→east), y = row (north→south). Heroes west, goblins east.
export const ROSTER = [
  { id: 'h1', side: 'hero', cls: 'knight', name: 'Ser Brann', x: 1, y: 3 },
  { id: 'h2', side: 'hero', cls: 'archer', name: 'Lyra',      x: 0, y: 2 },
  { id: 'h3', side: 'hero', cls: 'mage',   name: 'Ondine',    x: 0, y: 5 },
  { id: 'h4', side: 'hero', cls: 'cleric', name: 'Pell',      x: 1, y: 4 },
  { id: 'e1', side: 'foe',  cls: 'brute',   name: 'Ghor',      x: 7, y: 2 },
  { id: 'e2', side: 'foe',  cls: 'brute',   name: 'Muzz',      x: 7, y: 5 },
  { id: 'e3', side: 'foe',  cls: 'skirm',   name: 'Vex',       x: 8, y: 3 },
  { id: 'e4', side: 'foe',  cls: 'hexer',   name: 'Sister Ash', x: 9, y: 1 },
  { id: 'e5', side: 'foe',  cls: 'slinger', name: 'Pip',       x: 8, y: 6 },
  { id: 'e6', side: 'foe',  cls: 'shaman',  name: 'Old Cinder', x: 9, y: 4 },
];

export const PALETTE = {
  skyTop: '#2b2350', skyMid: '#6b3a63', skyLow: '#d98a4b',
  panel: 'rgba(24,19,38,0.88)', panelEdge: '#c9a45c', ink: '#f3ead8', dim: '#b8ab90',
  hero: '#3f7fbf', heroLight: '#7db3e8', foe: '#c0453a', foeLight: '#e88a7d',
  moveFill: 'rgba(80,160,255,0.34)', moveEdge: 'rgba(150,205,255,0.9)',
  strikeFill: 'rgba(255,80,60,0.34)', strikeEdge: 'rgba(255,150,130,0.95)',
  healFill: 'rgba(90,220,150,0.32)', gold: '#f2c14e',
};
