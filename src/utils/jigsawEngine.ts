import { GeneratedPiece, GeneratedPuzzleSet, GridSize, PieceEdges } from '../types/puzzle';

/** Deterministic PRNG (Mulberry32) so saved puzzles regenerate identical piece cuts */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Draws a single jigsaw edge from (x1, y1) to (x2, y2).
 * Uses strictly symmetric cubic Bezier control points around midpoint u=0.5
 * so two adjacent pieces traversing the edge in opposite directions with
 * opposite tab signs share the exact geometric curve with zero gaps.
 */
export function traceJigsawEdge(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tabSign: -1 | 0 | 1
) {
  if (tabSign === 0) {
    ctx.lineTo(x2, y2);
    return;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    ctx.lineTo(x2, y2);
    return;
  }

  const tx = dx / len;
  const ty = dy / len;
  // Clockwise outward normal in canvas (+x right, +y down)
  const nx = ty;
  const ny = -tx;

  const pt = (u: number, v: number): [number, number] => {
    const along = u * len;
    const perp = v * len * tabSign;
    return [x1 + tx * along + nx * perp, y1 + ty * along + ny * perp];
  };

  // Symmetric control points around u = 0.5
  const [c1x, c1y] = pt(0.20, 0.0);
  const [c2x, c2y] = pt(0.37, 0.01);
  const [p1x, p1y] = pt(0.39, -0.035);

  const [c3x, c3y] = pt(0.32, 0.14);
  const [c4x, c4y] = pt(0.38, 0.23);
  const [p2x, p2y] = pt(0.50, 0.23);

  const [c5x, c5y] = pt(0.62, 0.23);
  const [c6x, c6y] = pt(0.68, 0.14);
  const [p3x, p3y] = pt(0.61, -0.035);

  const [c7x, c7y] = pt(0.63, 0.01);
  const [c8x, c8y] = pt(0.80, 0.0);
  const [p4x, p4y] = pt(1.0, 0.0);

  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p1x, p1y);
  ctx.bezierCurveTo(c3x, c3y, c4x, c4y, p2x, p2y);
  ctx.bezierCurveTo(c5x, c5y, c6x, c6y, p3x, p3y);
  ctx.bezierCurveTo(c7x, c7y, c8x, c8y, p4x, p4y);
}

export function tracePieceContour(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  edges: PieceEdges
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  traceJigsawEdge(ctx, x, y, x + w, y, edges.top);
  traceJigsawEdge(ctx, x + w, y, x + w, y + h, edges.right);
  traceJigsawEdge(ctx, x + w, y + h, x, y + h, edges.bottom);
  traceJigsawEdge(ctx, x, y + h, x, y, edges.left);
  ctx.closePath();
}

export function buildEdgeGrid(gridSize: GridSize, seed: number): PieceEdges[][] {
  const rng = createSeededRng(seed);
  const hEdges: (-1 | 1)[][] = [];
  const vEdges: (-1 | 1)[][] = [];

  for (let r = 0; r < gridSize - 1; r++) {
    const row: (-1 | 1)[] = [];
    for (let c = 0; c < gridSize; c++) {
      row.push(rng() > 0.5 ? 1 : -1);
    }
    hEdges.push(row);
  }

  for (let r = 0; r < gridSize; r++) {
    const row: (-1 | 1)[] = [];
    for (let c = 0; c < gridSize - 1; c++) {
      row.push(rng() > 0.5 ? 1 : -1);
    }
    vEdges.push(row);
  }

  const grid: PieceEdges[][] = [];
  for (let r = 0; r < gridSize; r++) {
    const row: PieceEdges[] = [];
    for (let c = 0; c < gridSize; c++) {
      row.push({
        top: r === 0 ? 0 : ((-hEdges[r - 1][c]) as -1 | 1),
        right: c === gridSize - 1 ? 0 : vEdges[r][c],
        bottom: r === gridSize - 1 ? 0 : hEdges[r][c],
        left: c === 0 ? 0 : ((-vEdges[r][c - 1]) as -1 | 1),
      });
    }
    grid.push(row);
  }
  return grid;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load puzzle image.'));
    img.src = src;
  });
}

/**
 * Generates an exact cropped & resized master image DataURL from crop controls.
 * Keeps output sharp (up to 960px) while remaining lightweight for storage.
 */
export async function renderCroppedMasterImage(
  imageSrc: string,
  crop: {
    zoom: number;
    offsetX: number; // -1..1 normalized pan
    offsetY: number; // -1..1 normalized pan
    aspect: '1:1' | '4:3' | '3:4';
    rotation: 0 | 90 | 180 | 270;
  },
  maxDim = 900
): Promise<string> {
  const img = await loadImageElement(imageSrc);

  // First apply rotation onto an intermediate canvas
  const rotated = document.createElement('canvas');
  const swap = crop.rotation === 90 || crop.rotation === 270;
  rotated.width = swap ? img.naturalHeight : img.naturalWidth;
  rotated.height = swap ? img.naturalWidth : img.naturalHeight;
  const rCtx = rotated.getContext('2d');
  if (!rCtx) throw new Error('Canvas 2D unavailable');

  rCtx.save();
  rCtx.translate(rotated.width / 2, rotated.height / 2);
  rCtx.rotate((crop.rotation * Math.PI) / 180);
  rCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  rCtx.restore();

  const aspectRatio = crop.aspect === '1:1' ? 1 : crop.aspect === '4:3' ? 4 / 3 : 3 / 4;
  const outW = aspectRatio >= 1 ? maxDim : Math.round(maxDim * aspectRatio);
  const outH = aspectRatio >= 1 ? Math.round(maxDim / aspectRatio) : maxDim;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Compute cover scale so the rotated image fills the target frame at zoom=1
  const baseScale = Math.max(outW / rotated.width, outH / rotated.height);
  const scale = baseScale * crop.zoom;

  const drawW = rotated.width * scale;
  const drawH = rotated.height * scale;
  const maxPanX = Math.max(0, (drawW - outW) / 2);
  const maxPanY = Math.max(0, (drawH - outH) / 2);

  const dx = (outW - drawW) / 2 + crop.offsetX * maxPanX;
  const dy = (outH - drawH) / 2 + crop.offsetY * maxPanY;

  ctx.fillStyle = '#1b0a06';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(rotated, dx, dy, drawW, drawH);

  return outCanvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Slices a master image into interlocking die-cut jigsaw pieces asynchronously
 * in small batches so the UI thread stays responsive even at 8x8 (64 pieces).
 */
export async function generateJigsawPuzzle(
  masterImageSrc: string,
  gridSize: GridSize,
  seed: number,
  onProgress?: (pct: number) => void
): Promise<GeneratedPuzzleSet> {
  const img = await loadImageElement(masterImageSrc);

  // Choose crisp working dimensions cleanly divisible by gridSize
  const maxSide = gridSize >= 8 ? 800 : 760;
  const ratio = img.naturalWidth / img.naturalHeight || 1;
  const rawW = ratio >= 1 ? maxSide : Math.round(maxSide * ratio);
  const rawH = ratio >= 1 ? Math.round(maxSide / ratio) : maxSide;

  const cellWidth = Math.max(40, Math.round(rawW / gridSize));
  const cellHeight = Math.max(40, Math.round(rawH / gridSize));
  const boardWidth = cellWidth * gridSize;
  const boardHeight = cellHeight * gridSize;

  // Draw normalized master canvas
  const masterCanvas = document.createElement('canvas');
  masterCanvas.width = boardWidth;
  masterCanvas.height = boardHeight;
  const masterCtx = masterCanvas.getContext('2d');
  if (!masterCtx) throw new Error('Canvas 2D context unavailable');

  masterCtx.imageSmoothingEnabled = true;
  masterCtx.imageSmoothingQuality = 'high';
  masterCtx.drawImage(img, 0, 0, boardWidth, boardHeight);

  const masterImageUrl = masterCanvas.toDataURL('image/jpeg', 0.92);
  const pad = Math.ceil(Math.max(cellWidth, cellHeight) * 0.28);
  const canvasWidth = cellWidth + pad * 2;
  const canvasHeight = cellHeight + pad * 2;

  const edgeGrid = buildEdgeGrid(gridSize, seed);
  const pieces: GeneratedPiece[] = [];
  const total = gridSize * gridSize;

  const pieceCanvas = document.createElement('canvas');
  pieceCanvas.width = canvasWidth;
  pieceCanvas.height = canvasHeight;
  const pCtx = pieceCanvas.getContext('2d');
  if (!pCtx) throw new Error('Piece canvas unavailable');

  let done = 0;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const edges = edgeGrid[r][c];
      pCtx.clearRect(0, 0, canvasWidth, canvasHeight);

      pCtx.save();
      tracePieceContour(pCtx, pad, pad, cellWidth, cellHeight, edges);
      pCtx.clip();

      // Exact 1:1 copy of the source region (including surrounding tab area)
      const sx = c * cellWidth - pad;
      const sy = r * cellHeight - pad;
      // Compute intersection with masterCanvas to avoid negative source bounds in Safari/older engines
      const srcX = Math.max(0, sx);
      const srcY = Math.max(0, sy);
      const srcRight = Math.min(boardWidth, sx + canvasWidth);
      const srcBottom = Math.min(boardHeight, sy + canvasHeight);
      const copyW = srcRight - srcX;
      const copyH = srcBottom - srcY;
      const destX = srcX - sx;
      const destY = srcY - sy;

      if (copyW > 0 && copyH > 0) {
        pCtx.drawImage(masterCanvas, srcX, srcY, copyW, copyH, destX, destY, copyW, copyH);
      }

      // Subtle inner wood-cut bevel: top-left highlight & bottom-right shadow
      pCtx.lineWidth = 3;
      pCtx.strokeStyle = 'rgba(255, 240, 210, 0.28)';
      pCtx.save();
      pCtx.translate(1.2, 1.2);
      tracePieceContour(pCtx, pad, pad, cellWidth, cellHeight, edges);
      pCtx.stroke();
      pCtx.restore();

      pCtx.lineWidth = 3;
      pCtx.strokeStyle = 'rgba(18, 6, 3, 0.42)';
      pCtx.save();
      pCtx.translate(-1.2, -1.2);
      tracePieceContour(pCtx, pad, pad, cellWidth, cellHeight, edges);
      pCtx.stroke();
      pCtx.restore();

      pCtx.restore();

      // Crisp exterior die-cut edge outline
      pCtx.save();
      tracePieceContour(pCtx, pad, pad, cellWidth, cellHeight, edges);
      pCtx.lineWidth = 1.25;
      pCtx.strokeStyle = 'rgba(24, 10, 6, 0.65)';
      pCtx.stroke();
      pCtx.restore();

      const imageDataUrl = pieceCanvas.toDataURL('image/png');
      const index = r * gridSize + c;
      pieces.push({
        id: `p-${r}-${c}`,
        index,
        row: r,
        col: c,
        edges,
        imageDataUrl,
        cellWidth,
        cellHeight,
        pad,
        canvasWidth,
        canvasHeight,
      });

      done += 1;
      if (onProgress) {
        onProgress(Math.round((done / total) * 100));
      }

      // Yield every 4 pieces so animations & loading spinner stay silky smooth
      if (done % 4 === 0) {
        await new Promise((res) => setTimeout(res, 0));
      }
    }
  }

  return {
    masterImageUrl,
    boardWidth,
    boardHeight,
    cellWidth,
    cellHeight,
    pad,
    gridSize,
    pieces,
  };
}
