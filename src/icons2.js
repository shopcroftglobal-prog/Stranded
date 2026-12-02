// Pixel icons (16 x 16) for the things added in Versions 34 and up.
// R(colour, x, y, w, h) paints one rectangle.
export function moreIcons(id, R) {
  switch (id) {
    case 'crate':
      R('#5a3418', 1, 3, 14, 12); R('#8a5428', 2, 4, 12, 10); R('#a86a34', 2, 4, 12, 2);
      R('#ffc23a', 7, 3, 2, 12); R('#ffc23a', 1, 8, 14, 2); R('#fff0a0', 7, 8, 2, 2);
      R('#3a200c', 1, 14, 14, 1); R('#ffe080', 3, 5, 1, 1); R('#ffe080', 12, 11, 1, 1);
      return true;
    case 'coin':
      R('#8a5a10', 3, 2, 10, 12); R('#8a5a10', 2, 3, 12, 10); R('#ffc23a', 3, 3, 10, 10); R('#ffe080', 4, 3, 7, 2);
      R('#c88a1a', 7, 5, 2, 6); R('#c88a1a', 6, 5, 4, 1); R('#c88a1a', 6, 10, 4, 1);
      return true;
    case 'egg': case 'egg_mars': case 'egg_moon': case 'egg_europa': case 'egg_proxima': case 'egg_trappist1e': case 'egg_lhs1140b': case 'egg_glass': case 'egg_tide': case 'egg_ring': {
      const c = { egg_mars: ['#c46a3a', '#ffb070'], egg_moon: ['#8a8a92', '#d8d8e0'], egg_europa: ['#6aa0c0', '#d0f0ff'], egg_proxima: ['#8a2a2a', '#ff8a5a'], egg_trappist1e: ['#2a7a6a', '#8affd0'], egg_lhs1140b: ['#6a6660', '#c8c0b0'], egg_glass: ['#6a70c8', '#d8d0ff'], egg_tide: ['#2a8ab0', '#e0f8ff'], egg_ring: ['#b88a28', '#ffe8a0'] }[id] || ['#c46a3a', '#ffb070'];
      R(c[0], 5, 2, 6, 1); R(c[0], 4, 3, 8, 2); R(c[0], 3, 5, 10, 8); R(c[0], 4, 13, 8, 1); R(c[0], 5, 14, 6, 1);
      R(c[1], 5, 4, 2, 3); R(c[1], 9, 8, 2, 2); R(c[1], 5, 10, 1, 1); R('#1a0806', 7, 6, 1, 1); R('#1a0806', 8, 7, 1, 2); R('#1a0806', 9, 9, 1, 1);
      return true; }
    case 'saddle':
      R('#5a3418', 2, 6, 12, 5); R('#8a5428', 3, 5, 10, 4); R('#a86a34', 4, 5, 8, 1); R('#3a200c', 1, 10, 3, 4); R('#3a200c', 12, 10, 3, 4);
      R('#c8c0b0', 2, 13, 2, 1); R('#c8c0b0', 12, 13, 2, 1); R('#ffc23a', 7, 6, 2, 2);
      return true;
    case 'lock':
      R('#8a8e96', 5, 2, 6, 1); R('#8a8e96', 4, 3, 2, 4); R('#8a8e96', 10, 3, 2, 4);
      R('#c88a1a', 3, 7, 10, 8); R('#ffc23a', 3, 7, 10, 2); R('#5a3a10', 7, 10, 2, 3); R('#5a3a10', 6, 10, 4, 1);
      return true;
    case 'treat':
      R('#8a5428', 4, 4, 8, 9); R('#c88a4a', 5, 5, 6, 7); R('#ff7a9a', 6, 6, 1, 1); R('#7affa0', 9, 7, 1, 1); R('#ffd060', 7, 9, 1, 1); R('#5a3418', 4, 12, 8, 1);
      return true;
    case 'stationkit':
      R('#5c6068', 1, 6, 14, 4); R('#a7abb0', 6, 2, 4, 12); R('#c9cdd2', 6, 2, 4, 1); R('#3a6ad0', 1, 6, 4, 4); R('#3a6ad0', 11, 6, 4, 4);
      R('#7ad8ff', 2, 7, 2, 2); R('#7ad8ff', 12, 7, 2, 2); R('#ffd060', 7, 7, 2, 2);
      return true;
    case 'oldkey':
      R('#c88a1a', 2, 5, 5, 5); R('#5a3a10', 3, 6, 3, 3); R('#c88a1a', 7, 7, 8, 2); R('#c88a1a', 12, 9, 2, 3); R('#c88a1a', 9, 9, 2, 2); R('#ffe080', 2, 5, 5, 1);
      return true;
    case 'camera':
      R('#2c2f36', 1, 4, 14, 10); R('#454a54', 1, 4, 14, 2); R('#5c6068', 5, 2, 5, 2); R('#0b0b0d', 5, 6, 6, 6); R('#3a6ad0', 6, 7, 4, 4); R('#9ad8f0', 7, 8, 1, 1); R('#ff5a3a', 12, 5, 2, 1);
      return true;
    case 'trophy2':
      R('#ffc23a', 4, 2, 8, 6); R('#ffe080', 5, 2, 2, 5); R('#ffc23a', 2, 3, 2, 3); R('#ffc23a', 12, 3, 2, 3); R('#c88a1a', 7, 8, 2, 3); R('#8a5a10', 4, 11, 8, 3);
      return true;
    case 'flare':
      R('#c43a2a', 6, 4, 4, 10); R('#ff6a3a', 6, 4, 4, 2); R('#ffd060', 7, 1, 2, 3); R('#fff0a0', 7, 2, 1, 1); R('#5a1a10', 6, 13, 4, 1);
      return true;
  }
  return false;
}
