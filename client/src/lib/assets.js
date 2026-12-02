export const portraitUrl = (id) => (id ? `/portraits/${id}.webp` : null);
export const roomUrl = (id) => `/rooms/${id}.webp`;

export const ROOM_NAMES = {
  study: 'The Study',
  hallway: 'The Hallway',
  kitchen: 'The Kitchen',
  library: 'The Library',
  garden: 'The Garden',
  cellar: 'The Cellar',
};
