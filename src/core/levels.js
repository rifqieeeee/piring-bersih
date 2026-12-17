/*
 * effort = jarak gosokan (satuan dunia) untuk membersihkan satu noda.
 * stains = jumlah noda per jenis alat makan.
 */
export const LEVELS = [
  {
    dishes: ['plate', 'plate', 'plate'],
    stains: { plate: 3 },
    effort: 1.8,
  },
  {
    dishes: ['plate', 'bowl', 'spoon', 'plate', 'bowl'],
    stains: { plate: 5, bowl: 4, spoon: 3 },
    effort: 2.4,
  },
  {
    dishes: ['plate', 'bowl', 'glass', 'spoon', 'plate', 'bowl', 'glass'],
    stains: { plate: 7, bowl: 5, glass: 4, spoon: 3 },
    effort: 2.9,
  },
];
