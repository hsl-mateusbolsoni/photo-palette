// A generated test image, so tests never need a personal photo.
// Bands of sky blue, sand, deep green and a small red accent, with seeded noise.

export const WIDTH = 120;
export const HEIGHT = 80;

export function fixturePixels() {
  let seed = 7;
  const noise = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed / 0x7fffffff - 0.5) * 24;
  };
  const px = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      let c;
      if (x > 100 && y > 60) c = [210, 30, 40]; // small red accent
      else if (y < 30) c = [90, 145, 220]; // sky
      else if (y < 55) c = [60, 90, 40]; // foliage
      else c = [235, 210, 170]; // sand
      const i = (y * WIDTH + x) * 4;
      px[i] = c[0] + noise();
      px[i + 1] = c[1] + noise();
      px[i + 2] = c[2] + noise();
      px[i + 3] = 255;
    }
  }
  return px;
}

// The same pixels as a 24-bit BMP file, which every browser can decode.
export function fixtureBmp() {
  const px = fixturePixels();
  const row = Math.ceil((WIDTH * 3) / 4) * 4;
  const size = 54 + row * HEIGHT;
  const b = Buffer.alloc(size);
  b.write('BM', 0);
  b.writeUInt32LE(size, 2);
  b.writeUInt32LE(54, 10);
  b.writeUInt32LE(40, 14);
  b.writeInt32LE(WIDTH, 18);
  b.writeInt32LE(-HEIGHT, 22); // negative height: rows top to bottom
  b.writeUInt16LE(1, 26);
  b.writeUInt16LE(24, 28);
  b.writeUInt32LE(row * HEIGHT, 34);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const i = (y * WIDTH + x) * 4, o = 54 + y * row + x * 3;
      b[o] = px[i + 2]; b[o + 1] = px[i + 1]; b[o + 2] = px[i];
    }
  }
  return b;
}
