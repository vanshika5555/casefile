/**
 * The fixed art catalog. Portrait files live in client/public/portraits/<id>.webp,
 * rooms in client/public/rooms/<id>.webp. Set available:false for art not uploaded yet.
 */
export const PORTRAITS = [
  { id: 'f-young-1', gender: 'female', age: 25, look: 'sharp black bob, dark red lipstick, silk blouse, defiant', available: false },
  { id: 'f-young-2', gender: 'female', age: 28, look: 'South Asian, long braid, round glasses, grey cardigan, nervous', available: false },
  { id: 'f-young-3', gender: 'female', age: 30, look: 'curly hair, worn leather jacket, knowing smirk', available: false },
  { id: 'f-young-4', gender: 'female', age: 27, look: 'glamorous waves, red evening dress, theatrical', available: false },
  { id: 'f-mid-1', gender: 'female', age: 45, look: 'elegant updo, pearl necklace, black mourning dress, cold', available: true },
  { id: 'f-mid-2', gender: 'female', age: 50, look: 'grey-streaked bun, housekeeper uniform and apron, stern', available: true },
  { id: 'f-mid-3', gender: 'female', age: 40, look: 'East Asian, short neat hair, dark blazer, calculating', available: true },
  { id: 'f-mid-4', gender: 'female', age: 42, look: 'messy hair, paint-stained hands, haunted eyes, artist', available: true },
  { id: 'f-old-1', gender: 'female', age: 70, look: 'silver curls, heavy shawl, cane, unsettling smile', available: true },
  { id: 'f-old-2', gender: 'female', age: 65, look: 'Black woman, patterned headwrap, gold earrings, steady gaze', available: true },
  { id: 'm-young-1', gender: 'male', age: 25, look: 'messy hair, loosened tie, sweating, guilty', available: true },
  { id: 'm-young-2', gender: 'male', age: 30, look: 'South Asian, trimmed beard, waistcoat, polite but guarded', available: true },
  { id: 'm-young-3', gender: 'male', age: 28, look: 'buzz cut, scar through eyebrow, work jacket, hostile', available: true },
  { id: 'm-young-4', gender: 'male', age: 29, look: 'East Asian, black turtleneck, long fingers, dreamy but cold', available: true },
  { id: 'm-mid-1', gender: 'male', age: 45, look: 'slicked-back hair, pinstripe suit, cigar, arrogant', available: true },
  { id: 'm-mid-2', gender: 'male', age: 50, look: 'round glasses, tweed jacket, doctor\'s bag, composed', available: true },
  { id: 'm-mid-3', gender: 'male', age: 40, look: 'Black man, dark three-piece suit, briefcase, lawyer\'s poker face', available: true },
  { id: 'm-mid-4', gender: 'male', age: 48, look: 'trench coat, rain-soaked, tired red eyes, policeman', available: true },
  { id: 'm-old-1', gender: 'male', age: 70, look: 'white beard, velvet smoking jacket, stern and powerful', available: true },
  { id: 'm-old-2', gender: 'male', age: 65, look: 'butler\'s tailcoat, white gloves, expressionless', available: true },
];

export const ROOMS = [
  { id: 'study', name: 'The Study', look: 'Victorian study, desk, spilled brandy, dying fireplace' },
  { id: 'hallway', name: 'The Hallway', look: 'long dark hallway, family portraits, a door left ajar' },
  { id: 'kitchen', name: 'The Kitchen', look: 'old kitchen, knife rack, back door open to the rain' },
  { id: 'library', name: 'The Library', look: 'towering shelves, a ladder, one book pulled out, candle' },
  { id: 'garden', name: 'The Garden', look: 'overgrown garden, fog, broken greenhouse, lantern' },
  { id: 'cellar', name: 'The Cellar', look: 'stone wine cellar, cobwebs, drag marks on the floor' },
];

export const availablePortraits = () => PORTRAITS.filter((p) => p.available);
export const portraitById = (id) => PORTRAITS.find((p) => p.id === id);
export const ROOM_IDS = ROOMS.map((r) => r.id);

// variety seeds — one of each is picked per case so cases don't all feel the same
export const OCCASIONS = [
  'the reading of a will',
  'an engagement dinner',
  'a 70th birthday party',
  'a séance held at midnight',
  'a hunting weekend cut short by a storm',
  'the night of a charity auction',
  'a reunion of old business partners',
  'a family Christmas that nobody wanted',
  'the funeral wake of a different relative',
  'the launch party of a scandalous novel',
];
export const ERAS = ['1923', '1931', '1938', '1947', '1952', '1956'];
export const WEATHER = ['a violent thunderstorm', 'thick fog off the moor', 'heavy snow that cut the roads', 'endless cold rain', 'a still, airless heatwave night'];
