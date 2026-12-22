export function forestFloor(x: number, z: number) {
  const edge = Math.max(Math.abs(x) - 7.9, Math.abs(z) - 10.1, 0);
  const rise = Math.min(edge / 6, 1);
  const undulation = 0.07 + 0.17 * Math.sin(x * 0.44 + z * 0.61) + 0.12 * Math.cos(x * 0.83 - z * 0.35);
  const hummocks = 0.05 * Math.sin(x * 1.65 + z * 1.16) * Math.cos(z * 1.13);
  const distance = Math.max(Math.abs(x), Math.abs(z));
  const ridge = Math.min(1, Math.max(0, (distance - 18) / 33));
  return (
    -0.145 +
    rise * (undulation + hummocks) +
    ridge * ridge * (6.6 + 1.65 * Math.cos(x * 0.16 + z * 0.22) + 1.1 * Math.sin(z * 0.31 - x * 0.26))
  );
}
