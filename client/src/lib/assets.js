export const portraitUrl = (id) => (id ? `/portraits/${id}.webp` : null);
/** painted faces a player can wear (keep in step with server/src/data/catalog.js) */
export const AVATAR_PORTRAITS = ['f-mid-1', 'f-mid-2', 'f-mid-3', 'f-mid-4', 'f-old-1', 'f-old-2', 'm-young-1', 'm-young-2', 'm-young-3', 'm-young-4', 'm-mid-1', 'm-mid-2', 'm-mid-3', 'm-mid-4', 'm-old-1', 'm-old-2'];
export const roomUrl = (id) => `/rooms/${id}.webp`;

export const ROOM_NAMES = {
  study: 'The Study',
  hallway: 'The Hallway',
  kitchen: 'The Kitchen',
  library: 'The Library',
  garden: 'The Garden',
  cellar: 'The Cellar',
};
