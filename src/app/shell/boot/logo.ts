import Canvas from "drawille";

// Increased canvas logical resolution (2x bigger for buttery smooth rounding steps)
export const LOGO_CHAR_WIDTH = 50;
export const LOGO_CHAR_HEIGHT = 25;

const PIXEL_WIDTH = LOGO_CHAR_WIDTH * 2; // 100 pixels
const PIXEL_HEIGHT = LOGO_CHAR_HEIGHT * 4; // 100 pixels

const CENTER_X = PIXEL_WIDTH / 2;
const CENTER_Y = PIXEL_HEIGHT / 2;

type Point3D = { x: number; y: number; z: number };

const CUBE_VERTICES: Point3D[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const CUBE_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

/** High-fidelity line drawing with Subpixel Jittering & Interpolation */
function strokeLine(
  canvas: Canvas,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tick: number,
): void {
  // Generate a deterministic sub-pixel pseudo-random jitter based on the tick
  const jitterX = Math.sin(tick * 13.23) * 0.45;
  const jitterY = Math.cos(tick * 17.81) * 0.45;

  // Apply jitter and interpolate down to the integer pixel coordinates
  let ix0 = Math.round(x0 + jitterX);
  let iy0 = Math.round(y0 + jitterY);
  const ix1 = Math.round(x1 + jitterX);
  const iy1 = Math.round(y1 + jitterY);

  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    if (ix0 >= 0 && ix0 < PIXEL_WIDTH && iy0 >= 0 && iy0 < PIXEL_HEIGHT) {
      canvas.set(ix0, iy0);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/**
 * Generates a single frame of the 3D Playground cube.
 * Wraps the entire canvas chunk in one stable color token block rather than
 * splitting rows, completely avoiding broken terminal line gaps.
 */
export function renderLogoFrame(tick: number): string {
  const canvas = new Canvas(PIXEL_WIDTH, PIXEL_HEIGHT);

  // Altered rotation speeds and introduced phase-modulation offsets
  // This guarantees edges pass through horizontal rows immediately instead of resting on them
  const angleX = tick * 0.047 + 0.23;
  const angleY = tick * 0.061 + 0.41;
  const angleZ = tick * 0.039;

  const cx = Math.cos(angleX),
    sx = Math.sin(angleX);
  const cy = Math.cos(angleY),
    sy = Math.sin(angleY);
  const cz = Math.cos(angleZ),
    sz = Math.sin(angleZ);

  const projected2D: { x: number; y: number }[] = [];

  // Project 3D coordinate vectors down to the upscale canvas plane
  for (let i = 0; i < CUBE_VERTICES.length; i++) {
    const v = CUBE_VERTICES[i] as Point3D;

    // 3D Matrix Rotations
    const y1 = v.y * cx - v.z * sx;
    const z1 = v.y * sx + v.z * cx;

    const x2 = v.x * cy + z1 * sy;
    const z2 = -v.x * sy + z1 * cy;

    const x3 = x2 * cz - y1 * sz;
    const y3 = x2 * sz + y1 * cz;

    // Adjusted projection perspective ratio for clean aspect proportions
    const distance = 3.2;
    const z = z2 + distance;
    const fov = 34 + Math.sin(tick * 0.05) * 2.0;

    const projX = CENTER_X + (x3 / z) * fov;
    const projY = CENTER_Y + (y3 / z) * fov;

    projected2D.push({ x: projX, y: projY });
  }

  // Draw Wireframe Matrix
  for (let i = 0; i < CUBE_EDGES.length; i++) {
    const edge = CUBE_EDGES[i] as [number, number];
    const p1 = projected2D[edge[0]] as { x: number; y: number };
    const p2 = projected2D[edge[1]] as { x: number; y: number };

    strokeLine(canvas, p1.x, p1.y, p2.x, p2.y, tick);
  }

  // Draw Floating Processor Matrix Unit
  const coreX = CENTER_X + Math.sin(tick * 0.09) * 14;
  const coreY = CENTER_Y + Math.cos(tick * 0.11) * 14;
  strokeLine(canvas, coreX - 2, coreY, coreX + 2, coreY, tick);
  strokeLine(canvas, coreX, coreY - 2, coreX, coreY + 2, tick);

  // Get raw layout framework frame string
  const rawFrame = canvas.frame();

  // STABLE TOKEN COLORING: Wrap the entire block safely into a single 24-bit
  // Cyberpunk Jade/Mint color tone. No line chops, no background tearing blocks.
  const r = 40;
  const g = 215;
  const b = 160;

  return `\x1b[38;2;${r};${g};${b}m${rawFrame}\x1b[0m`;
}
