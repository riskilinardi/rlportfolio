/*
 * Where things are in the sky over Singapore. Directions are unit vectors and
 * matrices are 3x3, row by row.
 */

const LATITUDE = 1.35;
const LONGITUDE = 103.82;
export const RAD = Math.PI / 180;

export type Vec3 = [number, number, number];
export type Mat3 = number[];

/** Local sidereal time at Singapore in degrees, for a Unix time in milliseconds. */
export function localSiderealTime(ms: number) {
  const days = ms / 86_400_000 + 2_440_587.5 - 2_451_545;
  const degrees = 280.46061837 + 360.98564736629 * days + LONGITUDE;
  return ((degrees % 360) + 360) % 360;
}

/** From equatorial (J2000) directions to east, north and up at Singapore. */
export function horizonMatrix(lst: number): Mat3 {
  const t = lst * RAD;
  const phi = LATITUDE * RAD;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  return [
    -s, c, 0,
    -sp * c, -sp * s, cp,
    cp * c, cp * s, sp,
  ];
}

/**
 * From east, north and up to a viewer's right, up and forward, looking
 * towards azimuth `az` (degrees from north, through east) at altitude `alt`.
 */
export function cameraMatrix(az: number, alt: number): Mat3 {
  const sa = Math.sin(az * RAD);
  const ca = Math.cos(az * RAD);
  const sl = Math.sin(alt * RAD);
  const cl = Math.cos(alt * RAD);
  return [
    ca, -sa, 0,
    -sa * sl, -ca * sl, cl,
    sa * cl, ca * cl, sl,
  ];
}

export function multiply(a: Mat3, b: Mat3): Mat3 {
  const out: Mat3 = new Array(9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    }
  }
  return out;
}

/** Right ascension and declination, in degrees, as a direction. */
export function equatorial(ra: number, dec: number): Vec3 {
  const cd = Math.cos(dec * RAD);
  return [cd * Math.cos(ra * RAD), cd * Math.sin(ra * RAD), Math.sin(dec * RAD)];
}

/** Galactic longitude and latitude, in degrees, as an equatorial (J2000) direction. */
export function galactic(l: number, b: number): Vec3 {
  const cb = Math.cos(b * RAD);
  const x = cb * Math.cos(l * RAD);
  const y = cb * Math.sin(l * RAD);
  const z = Math.sin(b * RAD);
  // The transpose of the standard equatorial-to-galactic rotation.
  return [
    -0.0548755604 * x + 0.4941094279 * y - 0.867666149 * z,
    -0.8734370902 * x - 0.44482963 * y - 0.1980763734 * z,
    -0.4838350155 * x + 0.7469822445 * y + 0.4559837762 * z,
  ];
}

/** A small seeded random number generator (mulberry32), so the sky is the same on every visit. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
