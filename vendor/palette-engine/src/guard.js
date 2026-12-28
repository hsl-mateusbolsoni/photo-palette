// What the engine says when it is given something it can't use. Not part of the public API.

// A value as short text for an error message, however long or strange it is.
export function show(v) {
  let s;
  try { s = String(v); } catch { s = typeof v; }
  return s.length > 40 ? `${s.slice(0, 40)}…` : s;
}

// Throws unless v is a real number (not NaN, not infinite, not text).
export function needNumber(name, v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a number, got ${show(v)}`);
  return v;
}

// Throws unless v is a list of three, such as [L, C, h].
export function needTriple(name, v) {
  if (!Array.isArray(v) || v.length !== 3 || typeof v[0] !== 'number' || typeof v[1] !== 'number' || typeof v[2] !== 'number') throw new TypeError(`${name} must be a list of three numbers, got ${show(v)}`);
  return v;
}

export function needWhole(name, v, min = 1) {
  if (!Number.isInteger(v) || v < min) throw new RangeError(`${name} must be a whole number, ${min} or more, got ${show(v)}`);
  return v;
}
