import { canPlaceDeskAtTile } from './engine';
import {
  DEPARTMENTS,
  DESK_COST,
  getRoomAtTile,
  GRID_COLS,
  GRID_ROWS,
  isDepartmentRoom,
  LOUNGE_BOUNDS,
  MEETING_ROOM_BOUNDS,
} from './roster';
import { DepartmentId, Desk, Employee, SimulationState, ViewLens } from './types';

export interface IsoCamera {
  tileW: number;
  tileH: number;
  originX: number;
  originY: number;
  zoom: number;
  panX: number;
  panY: number;
}

export interface SpotlightTarget {
  gx: number;
  gy: number;
  label: string;
}

export interface CanvasInteractionState {
  selectedEmployeeId: string | null;
  hoveredEmployeeId: string | null;
  hoveredDeskId: string | null;
  hoveredTile: { gx: number; gy: number } | null;
  draggingEmployeeId: string | null;
  dragPointerScreen: { x: number; y: number } | null;
  holdingEmployeeId: string | null;
  holdProgress: number; // 0..1 radial ring progress for 250ms touch hold-to-drag
  buildDeskMode: boolean;
  lens: ViewLens;
  spotlight?: SpotlightTarget | null;
}

export function computeIsoCamera(
  width: number,
  height: number,
  zoom = 1,
  panX = 0,
  panY = 0
): IsoCamera {
  const spanCols = GRID_COLS + GRID_ROWS; // 28 half-widths total
  const isPortrait = width < height;
  const isoRatio = isPortrait ? 0.68 : 0.5;
  const widthFactor = isPortrait ? 0.99 : 0.9;
  const heightFactor = isPortrait ? 0.88 : 0.84;

  const baseTileW = Math.min(
    (width * widthFactor) / (spanCols * 0.5),
    (height * heightFactor) / (spanCols * 0.5 * isoRatio)
  );
  const clampedTileW = Math.max(24, Math.min(86, baseTileW)) * zoom;
  const tileH = clampedTileW * isoRatio;

  const cxGrid = (GRID_COLS - 1) / 2;
  const cyGrid = (GRID_ROWS - 1) / 2;
  const centerIsoX = (cxGrid - cyGrid) * (clampedTileW / 2);
  const centerIsoY = (cxGrid + cyGrid) * (tileH / 2);

  return {
    tileW: clampedTileW,
    tileH,
    originX: width / 2 - centerIsoX + panX,
    originY: height / 2 - centerIsoY + (isPortrait ? -10 : 12) + panY,
    zoom,
    panX,
    panY,
  };
}

export function gridToScreen(
  gx: number,
  gy: number,
  cam: IsoCamera
): { x: number; y: number } {
  return {
    x: (gx - gy) * (cam.tileW / 2) + cam.originX,
    y: (gx + gy) * (cam.tileH / 2) + cam.originY,
  };
}

export function screenToGrid(
  sx: number,
  sy: number,
  cam: IsoCamera
): { gx: number; gy: number } {
  const dx = sx - cam.originX;
  const dy = sy - cam.originY;
  const halfW = cam.tileW / 2;
  const halfH = cam.tileH / 2;
  return {
    gx: (dx / halfW + dy / halfH) / 2,
    gy: (dy / halfH - dx / halfW) / 2,
  };
}

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  extrudeY: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor?: string
): void {
  const hw = w / 2;
  const hh = h / 2;

  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy - extrudeY);
  ctx.lineTo(cx, cy + hh - extrudeY);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy - extrudeY);
  ctx.lineTo(cx, cy + hh - extrudeY);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx + hw, cy);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Top face
  drawIsoDiamond(ctx, cx, cy - extrudeY, w, h);
  ctx.fillStyle = topColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
}

function drawPlant(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  cam: IsoCamera
): void {
  const p = gridToScreen(gx, gy, cam);
  const s = cam.tileW / 54;

  // Floor contact shadow
  ctx.fillStyle = 'rgba(4, 8, 17, 0.45)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2 * s, p.y + 3 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm terracotta planter pot
  drawIsoBox(
    ctx,
    p.x,
    p.y + 2 * s,
    12 * s,
    7.5 * s,
    9.5 * s,
    '#A35D3E',
    '#8A4B30',
    '#6B3923',
    '#C67B59'
  );
  // Dark potting soil
  drawIsoDiamond(ctx, p.x, p.y - 7.3 * s, 9.5 * s, 5.5 * s);
  ctx.fillStyle = '#2B1F19';
  ctx.fill();

  // Layered lush monstera / ficus foliage cluster
  const leaves: Array<[number, number, number, string]> = [
    [-5.5, -13, 5.2, '#065F46'],
    [5.5, -13, 5.2, '#047857'],
    [-2.5, -18, 5.8, '#059669'],
    [3.5, -17.5, 5.4, '#10B981'],
    [0, -21.5, 5.5, '#34D399'],
  ];
  for (const [ox, oy, r, col] of leaves) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x + ox * s, p.y + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle specular leaf highlight
  ctx.fillStyle = 'rgba(167, 243, 208, 0.45)';
  ctx.beginPath();
  ctx.arc(p.x - 1.5 * s, p.y - 23 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawServerRack(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  cam: IsoCamera
): void {
  const p = gridToScreen(gx, gy, cam);
  const s = cam.tileW / 54;

  // Shadow
  ctx.fillStyle = 'rgba(4, 8, 17, 0.45)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2 * s, p.y + 3 * s, 12 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tall dark steel server tower
  drawIsoBox(
    ctx,
    p.x,
    p.y + 2 * s,
    18 * s,
    11 * s,
    24 * s,
    '#273754',
    '#162238',
    '#0E1729',
    '#3B5480'
  );

  // Glowing LED drive bay indicators on right face
  const ledColors = ['#38BDF8', '#34D399', '#38BDF8', '#60A5FA', '#34D399'];
  for (let i = 0; i < 5; i++) {
    const ly = p.y - 19 * s + i * 3.8 * s;
    ctx.fillStyle = '#09101E';
    ctx.fillRect(p.x + 1.5 * s, ly, 6.5 * s, 1.8 * s);
    ctx.fillStyle = ledColors[i];
    ctx.fillRect(p.x + 2.2 * s, ly + 0.3 * s, 2.2 * s, 1.1 * s);
  }
}

function drawWallBoard(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cam: IsoCamera,
  kind: 'kanban' | 'wireframe' | 'screen'
): void {
  const p1 = gridToScreen(x1, y1, cam);
  const p2 = gridToScreen(x2, y2, cam);
  const s = cam.tileW / 54;
  const bottomLift = 11 * s;
  const boardH = 17 * s;

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y - bottomLift);
  ctx.lineTo(p2.x, p2.y - bottomLift);
  ctx.lineTo(p2.x, p2.y - bottomLift - boardH);
  ctx.lineTo(p1.x, p1.y - bottomLift - boardH);
  ctx.closePath();

  if (kind === 'screen') {
    ctx.fillStyle = '#0B172E';
    ctx.fill();
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Glowing presentation bar chart inside Boardroom screen
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2 - bottomLift - boardH * 0.45;
    const bars = [
      [-8, 5, '#38BDF8'],
      [-3, 8, '#34D399'],
      [2, 10, '#D4A359'],
      [7, 7, '#A78BFA'],
    ] as const;
    for (const [bx, bh, col] of bars) {
      ctx.fillStyle = col;
      ctx.fillRect(mx + bx * s, my + (5 - bh) * s, 3.2 * s, bh * s);
    }
  } else {
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Colorful sticky notes along the skewed board plane
    const noteColors =
      kind === 'kanban'
        ? ['#60A5FA', '#34D399', '#FBBF24', '#F87171', '#A78BFA', '#38BDF8']
        : ['#C084FC', '#F472B6', '#38BDF8', '#FBBF24', '#34D399', '#818CF8'];
    for (let i = 0; i < 6; i++) {
      const t = 0.16 + (i % 3) * 0.3;
      const rowOff = i < 3 ? 0.34 : 0.68;
      const nx = p1.x + (p2.x - p1.x) * t;
      const ny = p1.y + (p2.y - p1.y) * t - bottomLift - boardH * rowOff;
      ctx.fillStyle = noteColors[i];
      ctx.fillRect(nx - 2.2 * s, ny - 1.6 * s, 4.4 * s, 3.2 * s);
    }
  }
}

function drawDesk(
  ctx: CanvasRenderingContext2D,
  desk: Desk,
  cam: IsoCamera,
  isHighlighted: boolean,
  isDropTarget: boolean,
  hasActiveTask: boolean,
  taskProgressRatio: number,
  simTime: number
): void {
  const p = gridToScreen(desk.gx, desk.gy, cam);
  const s = cam.tileW / 54;
  const dept = DEPARTMENTS[desk.department];

  // Drop target glow halo when dragging an employee
  if (isDropTarget || isHighlighted) {
    drawIsoDiamond(ctx, p.x, p.y, cam.tileW * 0.96, cam.tileH * 0.96);
    ctx.fillStyle = isDropTarget
      ? 'rgba(212, 163, 89, 0.32)'
      : 'rgba(52, 211, 153, 0.18)';
    ctx.fill();
    ctx.strokeStyle = isDropTarget ? '#E2B66E' : '#34D399';
    ctx.lineWidth = isDropTarget ? 2.2 : 1.3;
    ctx.stroke();
  }

  // Soft ambient floor shadow beneath workstation
  ctx.fillStyle = 'rgba(4, 8, 18, 0.44)';
  drawIsoDiamond(ctx, p.x + 2 * s, p.y + 4 * s, cam.tileW * 0.78, cam.tileH * 0.78);
  ctx.fill();

  // Ergonomic swivel chair behind desk (pedestal + cushion + backrest)
  ctx.fillStyle = '#142038';
  ctx.beginPath();
  ctx.ellipse(p.x + 9 * s, p.y - 1.5 * s, 6.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24385D';
  ctx.beginPath();
  ctx.ellipse(p.x + 9 * s, p.y - 4.5 * s, 5.8 * s, 3.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chair curved backrest
  ctx.fillStyle = '#2D4570';
  ctx.beginPath();
  ctx.roundRect(p.x + 11 * s, p.y - 13 * s, 4.2 * s, 8.5 * s, 2 * s);
  ctx.fill();
  ctx.strokeStyle = '#4B699B';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Steel desk legs (subtle grounding depth)
  ctx.strokeStyle = '#1E2D49';
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  ctx.beginPath();
  ctx.moveTo(p.x - cam.tileW * 0.3, p.y + 2 * s);
  ctx.lineTo(p.x - cam.tileW * 0.3, p.y - 7 * s);
  ctx.moveTo(p.x, p.y + cam.tileH * 0.34);
  ctx.lineTo(p.x, p.y + cam.tileH * 0.34 - 8 * s);
  ctx.moveTo(p.x + cam.tileW * 0.3, p.y + 2 * s);
  ctx.lineTo(p.x + cam.tileW * 0.3, p.y - 7 * s);
  ctx.stroke();

  // Warm walnut & slate beveled executive desk top
  drawIsoBox(
    ctx,
    p.x,
    p.y + 1.5 * s,
    cam.tileW * 0.72,
    cam.tileH * 0.72,
    10.5 * s,
    '#4A3B31', // warm walnut top
    '#2B2528', // left charcoal frame
    '#1F1B20', // right dark frame
    '#725C4C'
  );

  // Dark felt desk mat on tabletop
  drawIsoDiamond(ctx, p.x + 2 * s, p.y - 9.2 * s, cam.tileW * 0.42, cam.tileH * 0.36);
  ctx.fillStyle = '#142036';
  ctx.fill();

  // Department subtle LED edge accent along front trim
  ctx.strokeStyle = dept.color;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = Math.max(1, 1.3 * s);
  ctx.beginPath();
  ctx.moveTo(p.x - cam.tileW * 0.34, p.y - 8.5 * s);
  ctx.lineTo(p.x, p.y + cam.tileH * 0.34 - 8.5 * s);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Dual monitors (primary + angled secondary display)
  const mx = p.x - 4.5 * s;
  const my = p.y - 16.5 * s;

  // Monitor stand
  ctx.fillStyle = '#64748B';
  ctx.fillRect(mx - 1 * s, my + 1 * s, 2.2 * s, 4.5 * s);

  // Primary screen bezel
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(mx - 7.5 * s, my - 7.5 * s, 13 * s, 8.8 * s);
  ctx.strokeStyle = '#536E9C';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(mx - 7.5 * s, my - 7.5 * s, 13 * s, 8.8 * s);

  // Active monitor screen content with gentle glow & tiny UI lines
  const screenCol = desk.occupantId
    ? hasActiveTask
      ? '#0EA5E9'
      : '#2563EB'
    : '#162238';
  ctx.fillStyle = screenCol;
  ctx.fillRect(mx - 6.3 * s, my - 6.3 * s, 10.6 * s, 6.4 * s);

  if (desk.occupantId) {
    // Tiny illuminated UI/code bars on monitor
    const pulse = hasActiveTask ? 0.7 + 0.3 * Math.sin(simTime * 4 + desk.gx) : 0.65;
    ctx.fillStyle = `rgba(224, 242, 254, ${pulse})`;
    ctx.fillRect(mx - 5.2 * s, my - 5.0 * s, 5.5 * s, 1.1 * s);
    ctx.fillStyle = hasActiveTask ? '#6EE7B7' : '#93C5FD';
    ctx.fillRect(mx - 5.2 * s, my - 3.1 * s, 8.0 * s, 1.1 * s);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.fillRect(mx - 5.2 * s, my - 1.3 * s, 4.2 * s, 1.0 * s);
  }

  // Warm miniature desk lamp on right corner of desk
  const lx = p.x + 8.5 * s;
  const ly = p.y - 12 * s;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = Math.max(0.8, 1.1 * s);
  ctx.beginPath();
  ctx.moveTo(lx, ly + 2 * s);
  ctx.lineTo(lx + 1.5 * s, ly - 5 * s);
  ctx.lineTo(lx - 1.5 * s, ly - 6.5 * s);
  ctx.stroke();
  // Lamp glow pool
  ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
  ctx.beginPath();
  ctx.ellipse(lx - 2 * s, ly + 1 * s, 5.5 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(lx - 1.8 * s, ly - 6.2 * s, 1.6 * s, 0, Math.PI * 2);
  ctx.fill();

  // Empty desk clean indicator (show text only when dragging or zoomed in)
  if (!desk.occupantId) {
    if (isHighlighted || isDropTarget || cam.tileW >= 36) {
      ctx.fillStyle = isDropTarget ? '#F8FAFC' : 'rgba(212, 163, 89, 0.9)';
      ctx.font = `600 ${Math.max(8, Math.round(8.5 * s))}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('OPEN', p.x, p.y + 11.5 * s);
    } else {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6 * s, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp task progress bar directly under desk when active
  if (hasActiveTask && taskProgressRatio > 0) {
    const bw = 28 * s;
    const bh = 3.8 * s;
    ctx.fillStyle = 'rgba(6, 11, 22, 0.92)';
    ctx.beginPath();
    ctx.roundRect(p.x - bw / 2, p.y + 8.5 * s, bw, bh, 2);
    ctx.fill();
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.roundRect(p.x - bw / 2, p.y + 8.5 * s, Math.max(2, bw * Math.min(1, taskProgressRatio)), bh, 2);
    ctx.fill();
  }
}

function getCharacterStyle(emp: Employee): {
  glasses: boolean;
  hairStyle: 'short' | 'bob' | 'bun' | 'wave';
  pantsColor: string;
} {
  const glasses = emp.id === 'vikram' || emp.id === 'meera' || emp.id === 'lucas';
  const hairStyle: 'short' | 'bob' | 'bun' | 'wave' =
    emp.id === 'elena' || emp.id === 'maya' || emp.id === 'sonia'
      ? 'bob'
      : emp.id === 'priya' || emp.id === 'meera' || emp.id === 'nina'
        ? 'bun'
        : emp.id === 'rohan' || emp.id === 'tariq'
          ? 'wave'
          : 'short';
  const pantsColor = emp.isManager ? '#0F172A' : '#1E293B';
  return { glasses, hairStyle, pantsColor };
}

function drawEmployeeCharacter(
  ctx: CanvasRenderingContext2D,
  emp: Employee,
  screenX: number,
  screenY: number,
  cam: IsoCamera,
  isSelected: boolean,
  isHovered: boolean,
  isDragging: boolean,
  holdProgress: number,
  showBubble: boolean,
  lens: ViewLens,
  simTime: number
): void {
  const s = Math.max(0.62, cam.tileW / 54);
  const style = getCharacterStyle(emp);
  const isWalking = emp.activity === 'walking' || Math.hypot(emp.targetX - emp.x, emp.targetY - emp.y) > 0.12;
  const walkBob = isWalking ? Math.abs(Math.sin(emp.walkPhase)) * 3.2 * s : 0;
  const legStride = isWalking ? Math.sin(emp.walkPhase) * 3 * s : 0;
  const liftY = isDragging ? 15 * s : 0;
  const bodyY = screenY - walkBob - liftY;

  // Ground shadow
  ctx.fillStyle = isDragging ? 'rgba(0,0,0,0.22)' : 'rgba(4, 8, 17, 0.5)';
  ctx.beginPath();
  ctx.ellipse(
    screenX,
    screenY + 2 * s,
    (isDragging ? 7.5 : 10.5) * s,
    (isDragging ? 4 : 5.5) * s,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Influence / Selection Ring
  if (isSelected || isHovered || lens === 'shadow' || lens === 'formal') {
    const ringRadius =
      lens === 'shadow'
        ? (11 + (emp.informalInfluence / 100) * 11) * s
        : lens === 'formal'
          ? (11 + (emp.formalAuthority / 100) * 10) * s
          : 15 * s;

    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 1 * s, ringRadius, ringRadius * 0.54, 0, 0, Math.PI * 2);
    if (isSelected) {
      ctx.fillStyle = 'rgba(212, 163, 89, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#E2B66E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (emp.dualCommandWarning && lens === 'formal') {
      ctx.strokeStyle = '#F87171';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (lens === 'shadow') {
      ctx.fillStyle =
        emp.informalInfluence >= 75
          ? 'rgba(212, 163, 89, 0.2)'
          : 'rgba(212, 163, 89, 0.06)';
      ctx.fill();
      ctx.strokeStyle =
        emp.informalInfluence >= 75
          ? 'rgba(212, 163, 89, 0.92)'
          : 'rgba(212, 163, 89, 0.42)';
      ctx.lineWidth = emp.informalInfluence >= 75 ? 1.7 : 1;
      ctx.stroke();
    } else if (lens === 'formal') {
      ctx.strokeStyle = emp.isManager
        ? 'rgba(96, 165, 250, 0.92)'
        : 'rgba(96, 165, 250, 0.4)';
      ctx.lineWidth = emp.isManager ? 1.7 : 1;
      ctx.stroke();
    } else if (isHovered) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // 250ms Touch Hold-to-Drag Golden Radial Progress Ring
  if (holdProgress > 0 && !isDragging) {
    const r = 20 * s;
    ctx.save();
    ctx.beginPath();
    ctx.arc(screenX, bodyY - 12 * s, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 163, 89, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      screenX,
      bodyY - 12 * s,
      r,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, holdProgress)
    );
    ctx.strokeStyle = '#F2D091';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Legs with subtle stride animation
  ctx.strokeStyle = style.pantsColor;
  ctx.lineWidth = Math.max(2.2, 3.2 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(screenX - 2.6 * s, bodyY - 6 * s);
  ctx.lineTo(screenX - 2.8 * s - legStride * 0.4, bodyY + 0.5 * s);
  ctx.moveTo(screenX + 2.6 * s, bodyY - 6 * s);
  ctx.lineTo(screenX + 2.8 * s + legStride * 0.4, bodyY + 0.5 * s);
  ctx.stroke();

  // Torso (layered jacket/shirt silhouette)
  ctx.fillStyle = emp.shirtColor;
  ctx.beginPath();
  ctx.roundRect(screenX - 6.8 * s, bodyY - 19 * s, 13.6 * s, 13.5 * s, 4.5 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(7, 13, 25, 0.75)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Subtle jacket lapel / V-neck collar detail
  if (emp.isManager) {
    // Crisp white inner shirt + executive blazer lapels
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(screenX - 2.3 * s, bodyY - 18.6 * s);
    ctx.lineTo(screenX + 2.3 * s, bodyY - 18.6 * s);
    ctx.lineTo(screenX, bodyY - 11.5 * s);
    ctx.closePath();
    ctx.fill();
    // Gold manager pin
    ctx.fillStyle = '#E2B66E';
    ctx.beginPath();
    ctx.arc(screenX + 3.4 * s, bodyY - 14.5 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle lanyard badge strap
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath();
    ctx.moveTo(screenX - 2 * s, bodyY - 18.5 * s);
    ctx.lineTo(screenX, bodyY - 13 * s);
    ctx.lineTo(screenX + 2 * s, bodyY - 18.5 * s);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(screenX - 1.3 * s, bodyY - 13 * s, 2.6 * s, 3 * s);
  }

  // Animated arms (typing rhythm at desk, coffee mug on break, or walking swing)
  const isTyping = emp.activity === 'working' && !isWalking;
  const typeOffset = isTyping ? Math.sin(simTime * 11 + emp.x * 3) * 1.1 * s : 0;

  ctx.strokeStyle = emp.shirtColor;
  ctx.lineWidth = Math.max(2, 2.6 * s);
  ctx.beginPath();
  ctx.moveTo(screenX - 6.6 * s, bodyY - 16 * s);
  ctx.lineTo(screenX - 8.2 * s, bodyY - 10 * s + typeOffset);
  ctx.moveTo(screenX + 6.6 * s, bodyY - 16 * s);
  ctx.lineTo(
    screenX + (emp.activity === 'break' ? 9.5 : 8.2) * s,
    bodyY - (emp.activity === 'break' ? 12 : 10) * s - typeOffset
  );
  ctx.stroke();

  // Tiny coffee mug + gentle steam wisp when on break in Coffee Lounge!
  if (emp.activity === 'break') {
    const mugX = screenX + 9.8 * s;
    const mugY = bodyY - 13 * s;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(mugX - 1.8 * s, mugY, 3.6 * s, 3.6 * s);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 0.8;
    const steamLift = (simTime * 4) % 3;
    ctx.beginPath();
    ctx.moveTo(mugX, mugY - 1 * s);
    ctx.lineTo(mugX + Math.sin(simTime * 5) * 1.2 * s, mugY - (4 + steamLift) * s);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = emp.skinColor;
  ctx.beginPath();
  ctx.arc(screenX, bodyY - 24 * s, 6.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(7, 13, 25, 0.55)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Distinct hairstyles
  ctx.fillStyle = emp.hairColor;
  if (style.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(screenX, bodyY - 26.2 * s, 6 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX + 3.5 * s, bodyY - 30.2 * s, 2.7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.arc(screenX, bodyY - 25.5 * s, 6.4 * s, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    ctx.fillRect(screenX - 6.3 * s, bodyY - 25 * s, 2.1 * s, 5.2 * s);
    ctx.fillRect(screenX + 4.2 * s, bodyY - 25 * s, 2.1 * s, 5.2 * s);
  } else if (style.hairStyle === 'wave') {
    ctx.beginPath();
    ctx.arc(screenX, bodyY - 26.2 * s, 6.3 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX - 2 * s, bodyY - 29.8 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(screenX, bodyY - 26.2 * s, 6.1 * s, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Subtle glasses on analytical staff
  if (style.glasses && cam.tileW >= 26) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.9 * s;
    ctx.strokeRect(screenX - 4.2 * s, bodyY - 24.8 * s, 3.3 * s, 2.2 * s);
    ctx.strokeRect(screenX + 0.9 * s, bodyY - 24.8 * s, 3.3 * s, 2.2 * s);
  }

  // Crisp non-overlapping status badges
  if (emp.dualCommandWarning) {
    const pulse = 1 + Math.sin(simTime * 6) * 0.14;
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(screenX + 8.5 * s, bodyY - 29 * s, 4.4 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#060B16';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(8, Math.round(8 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', screenX + 8.5 * s, bodyY - 26.2 * s);
  } else if (emp.hasRumour) {
    // Pulsing amber rumour icon ONLY when an actual Grapevine Rumour is active
    const pulse = 1 + Math.sin(simTime * 5) * 0.12;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(screenX + 8.5 * s, bodyY - 29 * s, 4.4 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070D19';
    ctx.font = `700 ${Math.max(8, Math.round(7.5 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('~', screenX + 8.5 * s, bodyY - 26.4 * s);
  } else if (emp.stress >= 72) {
    // Expressive cyan sweat drop when severely stressed
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(screenX + 8.5 * s, bodyY - 31 * s);
    ctx.quadraticCurveTo(screenX + 11 * s, bodyY - 26 * s, screenX + 8.5 * s, bodyY - 25.5 * s);
    ctx.quadraticCurveTo(screenX + 6 * s, bodyY - 26 * s, screenX + 8.5 * s, bodyY - 31 * s);
    ctx.fill();
  }

  // ON-DEMAND Nameplate: show employee names ONLY when selected, hovered, or being dragged
  if (isSelected || isHovered || isDragging) {
    const firstName = emp.name.split(' ')[0];
    const labelText = isSelected && emp.isManager ? `${firstName} · Mgr` : firstName;
    ctx.font = `600 ${Math.max(10, Math.round(10 * s))}px "Plus Jakarta Sans", sans-serif`;
    const textW = ctx.measureText(labelText).width;
    const padX = 6 * s;
    const tagH = Math.max(16, 15 * s);
    ctx.fillStyle =
      isSelected || isDragging ? 'rgba(212, 163, 89, 0.96)' : 'rgba(7, 13, 25, 0.92)';
    ctx.beginPath();
    ctx.roundRect(
      screenX - textW / 2 - padX,
      screenY + 5 * s,
      textW + padX * 2,
      tagH,
      4
    );
    ctx.fill();
    ctx.fillStyle = isSelected || isDragging ? '#070D19' : '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, screenX, screenY + 5 * s + tagH * 0.72);
  }

  // Selective Floating Speech Bubble: show text when selected/hovered or zoomed in cleanly
  if (
    showBubble &&
    emp.bubbleText &&
    !isDragging &&
    (isSelected || isHovered || cam.tileW >= 36)
  ) {
    ctx.font = `500 ${Math.max(9.5, Math.round(9.5 * s))}px "Plus Jakarta Sans", sans-serif`;
    const bw = ctx.measureText(emp.bubbleText).width + 13 * s;
    const bh = Math.max(17, 16 * s);
    const bx = screenX - bw / 2;
    const by = bodyY - 51 * s;
    ctx.fillStyle =
      emp.bubbleTone === 'rumour'
        ? 'rgba(120, 53, 15, 0.95)'
        : emp.bubbleTone === 'warning'
          ? 'rgba(127, 29, 29, 0.95)'
          : emp.bubbleTone === 'positive'
            ? 'rgba(6, 78, 59, 0.95)'
            : 'rgba(15, 27, 51, 0.95)';
    ctx.strokeStyle =
      emp.bubbleTone === 'rumour'
        ? '#F59E0B'
        : emp.bubbleTone === 'warning'
          ? '#F87171'
          : emp.bubbleTone === 'positive'
            ? '#34D399'
            : '#3B5683';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText(emp.bubbleText, screenX, by + bh * 0.7);
  }
}

function drawCurvedArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  lift: number,
  color: string,
  width: number,
  dashed?: number[],
  arrow?: boolean,
  casing = false
): void {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 - lift;
  ctx.save();
  if (casing) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.strokeStyle = 'rgba(6, 11, 22, 0.65)';
    ctx.lineWidth = width + 2.2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dashed) ctx.setLineDash(dashed);
  ctx.stroke();

  if (arrow) {
    const angle = Math.atan2(y2 - my, x2 - mx);
    const headLen = 8;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawSpotlightMarker(
  ctx: CanvasRenderingContext2D,
  target: SpotlightTarget,
  cam: IsoCamera,
  timeSec: number
): void {
  const p = gridToScreen(target.gx, target.gy, cam);
  const s = Math.max(0.66, cam.tileW / 54);
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
  const bob = Math.sin(timeSec * 5.2) * 5 * s;

  ctx.save();
  // Pulsing golden floor halo
  const rx = (18 + pulse * 8) * s;
  const ry = rx * 0.55;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(242, 208, 145, ${0.95 - pulse * 0.45})`;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1 * s, 14 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(212, 163, 89, 0.22)';
  ctx.fill();

  // Floating golden pointer arrow + crisp callout tag above target
  const tipY = p.y - 38 * s + bob;
  ctx.fillStyle = '#E2B66E';
  ctx.beginPath();
  ctx.moveTo(p.x, tipY);
  ctx.lineTo(p.x - 6 * s, tipY - 8 * s);
  ctx.lineTo(p.x + 6 * s, tipY - 8 * s);
  ctx.closePath();
  ctx.fill();

  ctx.font = `700 ${Math.max(10, Math.round(10.5 * s))}px "Plus Jakarta Sans", sans-serif`;
  const tw = ctx.measureText(target.label).width + 14;
  const th = 20;
  ctx.fillStyle = '#D4A359';
  ctx.beginPath();
  ctx.roundRect(p.x - tw / 2, tipY - 8 * s - th + 1, tw, th, 6);
  ctx.fill();
  ctx.fillStyle = '#070D19';
  ctx.textAlign = 'center';
  ctx.fillText(target.label, p.x, tipY - 8 * s - 5);
  ctx.restore();
}

interface StaticFloorCache {
  key: string;
  canvas: HTMLCanvasElement;
}

let staticFloorCache: StaticFloorCache | null = null;

function renderStaticFloorLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cam: IsoCamera
): void {
  // Rich warm-twilight architectural backdrop
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    30,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.8
  );
  bg.addColorStop(0, '#13203A');
  bg.addColorStop(0.55, '#0B1325');
  bg.addColorStop(1, '#050912');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const s = cam.tileW / 54;

  // 1. Elevated 3D Architectural Floor Slab Base with soft diorama drop shadow
  const topCorner = gridToScreen(-0.5, -0.5, cam);
  const rightCorner = gridToScreen(GRID_COLS - 0.5, -0.5, cam);
  const bottomCorner = gridToScreen(GRID_COLS - 0.5, GRID_ROWS - 0.5, cam);
  const leftCorner = gridToScreen(-0.5, GRID_ROWS - 0.5, cam);
  const slabThickness = 20 * s;

  // Soft diorama shadow beneath slab
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y + slabThickness + 8 * s);
  ctx.lineTo(rightCorner.x + 8 * s, rightCorner.y + slabThickness + 12 * s);
  ctx.lineTo(bottomCorner.x, bottomCorner.y + slabThickness + 16 * s);
  ctx.lineTo(leftCorner.x - 8 * s, leftCorner.y + slabThickness + 12 * s);
  ctx.closePath();
  ctx.fillStyle = 'rgba(2, 5, 11, 0.72)';
  ctx.fill();
  ctx.restore();

  // Left slab face (warm brushed concrete + gold trim line)
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y + slabThickness);
  ctx.lineTo(leftCorner.x, leftCorner.y + slabThickness);
  ctx.closePath();
  ctx.fillStyle = '#15223B';
  ctx.fill();
  ctx.strokeStyle = '#2B426E';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right slab face
  ctx.beginPath();
  ctx.moveTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y + slabThickness);
  ctx.lineTo(rightCorner.x, rightCorner.y + slabThickness);
  ctx.closePath();
  ctx.fillStyle = '#0D172B';
  ctx.fill();
  ctx.strokeStyle = '#253960';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 2. Render 16x12 Textured Architectural Floor Tiles per Department/Room
  for (let gx = 0; gx < GRID_COLS; gx++) {
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      const p = gridToScreen(gx, gy, cam);
      const room = getRoomAtTile(gx, gy);
      const checker = (gx + gy) % 2 === 0;
      let fill = '#162440';
      let stroke = '#22365E';

      if (room === 'engineering') {
        fill = checker ? '#192C4E' : '#152544';
        stroke = '#284577';
      } else if (room === 'product') {
        fill = checker ? '#23234B' : '#1D1D40';
        stroke = '#3C3976';
      } else if (room === 'operations') {
        fill = checker ? '#14313D' : '#112A35';
        stroke = '#215462';
      } else if (room === 'customer') {
        fill = checker ? '#2C2636' : '#241F2E';
        stroke = '#564331';
      } else if (room === 'meeting') {
        // Rich warm walnut hardwood planks
        fill = gx % 2 === 0 ? '#2E231D' : '#281E19';
        stroke = '#44332A';
      } else if (room === 'lounge') {
        // Warm oak studio planks
        fill = gy % 2 === 0 ? '#322921' : '#2C241D';
        stroke = '#4A3C2F';
      }

      drawIsoDiamond(ctx, p.x, p.y, cam.tileW, cam.tileH);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Subtle architectural hardwood grain / carpet weave line
      if (room === 'meeting' || room === 'lounge') {
        ctx.strokeStyle = 'rgba(212, 163, 89, 0.08)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x - cam.tileW * 0.22, p.y - cam.tileH * 0.12);
        ctx.lineTo(p.x + cam.tileW * 0.22, p.y + cam.tileH * 0.12);
        ctx.stroke();
      }
    }
  }

  // 3. Tall Back Architectural Walls with Floor-to-Ceiling Twilight Windows
  const wallH = 38 * s;

  // Top-right back wall (along gy = -0.5)
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
  ctx.lineTo(topCorner.x, topCorner.y - wallH);
  ctx.closePath();
  ctx.fillStyle = '#182744';
  ctx.fill();
  ctx.strokeStyle = '#3B5683';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Top-left back wall (along gx = -0.5)
  ctx.beginPath();
  ctx.moveTo(topCorner.x, topCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y);
  ctx.lineTo(leftCorner.x, leftCorner.y - wallH);
  ctx.lineTo(topCorner.x, topCorner.y - wallH);
  ctx.closePath();
  ctx.fillStyle = '#121E36';
  ctx.fill();
  ctx.strokeStyle = '#334C78';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Illuminated twilight architectural windows along the back-right wall
  const drawWindowBay = (x1: number, x2: number) => {
    const p1 = gridToScreen(x1, -0.5, cam);
    const p2 = gridToScreen(x2, -0.5, cam);
    const sill = 9 * s;
    const top = wallH - 5 * s;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - sill);
    ctx.lineTo(p2.x, p2.y - sill);
    ctx.lineTo(p2.x, p2.y - top);
    ctx.lineTo(p1.x, p1.y - top);
    ctx.closePath();
    const grad = ctx.createLinearGradient(p1.x, p1.y - top, p1.x, p1.y - sill);
    grad.addColorStop(0, '#1E3A6E');
    grad.addColorStop(0.65, '#335D9E');
    grad.addColorStop(1, '#5878A8');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#6B8BC0';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Diagonal glass reflection streak
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(p1.x + (p2.x - p1.x) * 0.25, p1.y + (p2.y - p1.y) * 0.25 - top + 3 * s);
    ctx.lineTo(p1.x + (p2.x - p1.x) * 0.55, p1.y + (p2.y - p1.y) * 0.55 - sill - 2 * s);
    ctx.stroke();

    // Soft ambient twilight light shaft spilled onto floor
    const f1 = gridToScreen(x1, 1.4, cam);
    const f2 = gridToScreen(x2, 1.4, cam);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(f2.x, f2.y);
    ctx.lineTo(f1.x, f1.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(147, 197, 253, 0.045)';
    ctx.fill();
  };

  drawWindowBay(0.4, 2.3);
  drawWindowBay(3.1, 5.0);
  drawWindowBay(7.2, 9.0);
  drawWindowBay(9.6, 11.1);
  drawWindowBay(12.2, 14.9);

  // Wall-mounted office boards (Engineering Kanban, Product Wireframes, Boardroom Screen)
  drawWallBoard(ctx, 2.4, -0.45, 4.3, -0.45, cam, 'kanban');
  drawWallBoard(ctx, 7.5, -0.45, 9.3, -0.45, cam, 'wireframe');
  drawWallBoard(ctx, 12.7, -0.45, 14.7, -0.45, cam, 'screen');

  // 3b. Interior Frosted Glass Partitions with Brushed Aluminum Frames & Open Doorways
  const drawGlassPartition = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    heightPx: number
  ) => {
    const p1 = gridToScreen(x1, y1, cam);
    const p2 = gridToScreen(x2, y2, cam);
    // Frosted glass panel
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y - heightPx);
    ctx.lineTo(p1.x, p1.y - heightPx);
    ctx.closePath();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.fill();

    // Baseboard trim
    ctx.strokeStyle = '#3B5480';
    ctx.lineWidth = Math.max(1.2, 1.8 * s);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Top aluminum rail + vertical posts
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - heightPx);
    ctx.lineTo(p2.x, p2.y - heightPx);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p1.x, p1.y - heightPx);
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y - heightPx);
    ctx.stroke();
  };

  const partH = 14 * s;
  // Vertical divider between Engineering/Product & Ops/Customer
  drawGlassPartition(6.0, -0.5, 6.0, 1.7, partH);
  drawGlassPartition(6.0, 4.1, 6.0, 7.6, partH);
  drawGlassPartition(6.0, 10.1, 6.0, 11.5, partH);
  // Taller glass wall framing Glass Boardroom & Coffee Lounge
  drawGlassPartition(11.5, -0.5, 11.5, 1.8, partH + 5 * s);
  drawGlassPartition(11.5, 4.2, 11.5, 7.8, partH + 5 * s);
  drawGlassPartition(11.5, 10.0, 11.5, 11.5, partH + 5 * s);
  // Horizontal wing divider (y = 5.5) with wide open corridors
  drawGlassPartition(-0.5, 5.5, 1.6, 5.5, partH);
  drawGlassPartition(4.0, 5.5, 7.4, 5.5, partH);
  drawGlassPartition(9.8, 5.5, 15.5, 5.5, partH);

  // 4. Engineering Server Racks along back-left corner
  drawServerRack(ctx, 0.25, 0.25, cam);
  drawServerRack(ctx, 0.25, 2.25, cam);

  // 5. Glass Boardroom: 6 Leather Swivel Chairs + Executive Walnut & Glass Table
  const boardPos = gridToScreen(
    MEETING_ROOM_BOUNDS.x0 + 1.65,
    MEETING_ROOM_BOUNDS.y0 + 2.3,
    cam
  );
  // Warm oval area rug under boardroom table
  drawIsoDiamond(ctx, boardPos.x, boardPos.y + 2 * s, cam.tileW * 2.8, cam.tileH * 2.8);
  ctx.fillStyle = 'rgba(212, 163, 89, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 163, 89, 0.22)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const boardChairOffsets: Array<[number, number]> = [
    [-1.05, -0.45],
    [-1.05, 0.45],
    [1.05, -0.45],
    [1.05, 0.45],
    [0, -1.05],
    [0, 1.05],
  ];
  for (const [ox, oy] of boardChairOffsets) {
    const cp = gridToScreen(
      MEETING_ROOM_BOUNDS.x0 + 1.65 + ox,
      MEETING_ROOM_BOUNDS.y0 + 2.3 + oy,
      cam
    );
    ctx.fillStyle = 'rgba(4, 8, 17, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + 2 * s, 6.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#253759';
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y - 1.5 * s, 5.8 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4B6799';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Boardroom walnut table with sleek dark glass inlay + golden speakerphone hub
  drawIsoBox(
    ctx,
    boardPos.x,
    boardPos.y + 4 * s,
    cam.tileW * 1.85,
    cam.tileH * 1.85,
    11.5 * s,
    '#5C3D28',
    '#3E281A',
    '#2C1C12',
    '#8A6245'
  );
  drawIsoDiamond(ctx, boardPos.x, boardPos.y - 7.5 * s, cam.tileW * 1.15, cam.tileH * 1.15);
  ctx.fillStyle = 'rgba(15, 28, 52, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#E2B66E';
  ctx.beginPath();
  ctx.arc(boardPos.x, boardPos.y - 7.5 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();

  // 6. Coffee Lounge: Woven Rug, Cozy Sofa with Pillows, Coffee Table & Espresso Café Bar
  const rugCenter = gridToScreen(
    LOUNGE_BOUNDS.x0 + 1.55,
    LOUNGE_BOUNDS.y0 + 3.05,
    cam
  );
  drawIsoDiamond(ctx, rugCenter.x, rugCenter.y, cam.tileW * 2.35, cam.tileH * 2.35);
  ctx.fillStyle = 'rgba(194, 120, 62, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 163, 89, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  drawIsoDiamond(ctx, rugCenter.x, rugCenter.y, cam.tileW * 1.9, cam.tileH * 1.9);
  ctx.strokeStyle = 'rgba(212, 163, 89, 0.22)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Plush Lounge Sofa + warm accent throw pillows
  const sofaPos = gridToScreen(
    LOUNGE_BOUNDS.x0 + 0.85,
    LOUNGE_BOUNDS.y0 + 3.35,
    cam
  );
  drawIsoBox(
    ctx,
    sofaPos.x,
    sofaPos.y + 3 * s,
    cam.tileW * 1.25,
    cam.tileH * 0.68,
    9.5 * s,
    '#3B5984',
    '#273D5E',
    '#1B2C45',
    '#6083B5'
  );
  // Sofa backrest
  drawIsoBox(
    ctx,
    sofaPos.x - 5 * s,
    sofaPos.y - 3 * s,
    cam.tileW * 1.1,
    cam.tileH * 0.26,
    13 * s,
    '#4A6B9B',
    '#2F486E',
    '#213452',
    '#7498CA'
  );
  // Gold accent cushion
  ctx.fillStyle = '#D4A359';
  ctx.beginPath();
  ctx.roundRect(sofaPos.x - 3 * s, sofaPos.y - 11.5 * s, 5.5 * s, 4.5 * s, 2 * s);
  ctx.fill();

  // Low oak coffee table beside sofa with two tiny coffee cups
  const coffeeTbl = gridToScreen(
    LOUNGE_BOUNDS.x0 + 1.85,
    LOUNGE_BOUNDS.y0 + 3.45,
    cam
  );
  drawIsoBox(
    ctx,
    coffeeTbl.x,
    coffeeTbl.y + 2 * s,
    cam.tileW * 0.68,
    cam.tileH * 0.62,
    6 * s,
    '#6B4C35',
    '#4E3524',
    '#382518',
    '#946D4E'
  );
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(coffeeTbl.x - 2.5 * s, coffeeTbl.y - 4.5 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.arc(coffeeTbl.x + 3 * s, coffeeTbl.y - 3.5 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();

  // Espresso Bar Counter + Steel Espresso Machine + Pastry Dome
  const espressoPos = gridToScreen(
    LOUNGE_BOUNDS.x0 + 2.45,
    LOUNGE_BOUNDS.y0 + 1.1,
    cam
  );
  drawIsoBox(
    ctx,
    espressoPos.x,
    espressoPos.y + 3 * s,
    cam.tileW * 1.38,
    cam.tileH * 0.85,
    13.5 * s,
    '#D6CFC7', // light marble bar top!
    '#4A382B',
    '#33261D',
    '#8A715D'
  );
  // Brushed-steel espresso machine
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(espressoPos.x - 7 * s, espressoPos.y - 22 * s, 11 * s, 9 * s);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(espressoPos.x - 5.5 * s, espressoPos.y - 19 * s, 8 * s, 4.5 * s);
  ctx.fillStyle = '#D4A359';
  ctx.fillRect(espressoPos.x - 3 * s, espressoPos.y - 17.5 * s, 3 * s, 2 * s);
  // Glass pastry dome
  ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.beginPath();
  ctx.arc(espressoPos.x + 7 * s, espressoPos.y - 14.5 * s, 3.8 * s, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Lush potted plants in clean corners
  drawPlant(ctx, 5.4, 0.25, cam);
  drawPlant(ctx, 11.1, 0.25, cam);
  drawPlant(ctx, 15.15, 0.3, cam);
  drawPlant(ctx, 5.4, 11.1, cam);
  drawPlant(ctx, 15.15, 10.95, cam);
  drawPlant(ctx, 0.3, 11.0, cam);

  // 7. Crisp Room Labels anchored cleanly along each room's front corridor
  const roomLabels: Array<{
    gx: number;
    gy: number;
    label: string;
    shortLabel: string;
    color: string;
  }> = [
    { gx: 2.8, gy: 5.2, label: 'ENGINEERING WING', shortLabel: 'ENG', color: '#60A5FA' },
    { gx: 8.8, gy: 5.2, label: 'PRODUCT & DESIGN', shortLabel: 'PRODUCT', color: '#C084FC' },
    { gx: 2.8, gy: 11.25, label: 'OPERATIONS & QA', shortLabel: 'OPS & QA', color: '#34D399' },
    { gx: 8.8, gy: 11.25, label: 'CUSTOMER COMMS', shortLabel: 'COMMS', color: '#FBBF24' },
    { gx: 13.8, gy: 5.05, label: 'GLASS BOARDROOM', shortLabel: 'BOARDROOM', color: '#E2E8F0' },
    { gx: 13.8, gy: 11.25, label: 'COFFEE LOUNGE', shortLabel: 'LOUNGE', color: '#E2B66E' },
  ];
  const compactLabels = cam.tileW < 34;
  ctx.font = `600 ${Math.max(8, Math.round(8.5 * Math.max(0.82, s)))}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  for (const rl of roomLabels) {
    const lp = gridToScreen(rl.gx, rl.gy, cam);
    const txt = compactLabels ? rl.shortLabel : rl.label;
    const tw = ctx.measureText(txt).width + 10;
    const th = 14;
    ctx.fillStyle = 'rgba(7, 13, 25, 0.84)';
    ctx.beginPath();
    ctx.roundRect(lp.x - tw / 2, lp.y - th + 3, tw, th, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 86, 131, 0.38)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.fillStyle = rl.color;
    ctx.fillText(txt, lp.x, lp.y);
  }
}

export function renderIsometricOffice(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: SimulationState,
  cam: IsoCamera,
  ui: CanvasInteractionState
): void {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const cacheKey = `v2|${Math.round(width)}|${Math.round(height)}|${dpr}|${cam.tileW.toFixed(2)}|${cam.tileH.toFixed(2)}|${cam.originX.toFixed(1)}|${cam.originY.toFixed(1)}`;
  if (!staticFloorCache || staticFloorCache.key !== cacheKey) {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(width * dpr));
    off.height = Math.max(1, Math.round(height * dpr));
    const offCtx = off.getContext('2d');
    if (offCtx) {
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderStaticFloorLayer(offCtx, width, height, cam);
      staticFloorCache = { key: cacheKey, canvas: off };
    }
  }

  if (staticFloorCache) {
    ctx.drawImage(staticFloorCache.canvas, 0, 0, width, height);
  } else {
    renderStaticFloorLayer(ctx, width, height, cam);
  }

  const s = Math.max(0.62, cam.tileW / 54);

  // Dynamic Build-Desk Mode valid tile highlights
  if (ui.buildDeskMode) {
    for (let gx = 0; gx < GRID_COLS; gx++) {
      for (let gy = 0; gy < GRID_ROWS; gy++) {
        if (!canPlaceDeskAtTile(state, gx, gy)) continue;
        const p = gridToScreen(gx, gy, cam);
        const isHov =
          ui.hoveredTile && ui.hoveredTile.gx === gx && ui.hoveredTile.gy === gy;
        drawIsoDiamond(ctx, p.x, p.y, cam.tileW * 0.88, cam.tileH * 0.88);
        ctx.fillStyle = isHov
          ? 'rgba(52, 211, 153, 0.38)'
          : 'rgba(212, 163, 89, 0.18)';
        ctx.fill();
        ctx.strokeStyle = isHov ? '#34D399' : 'rgba(212, 163, 89, 0.6)';
        ctx.lineWidth = isHov ? 1.8 : 0.9;
        ctx.stroke();
      }
    }
  }

  // Active Gang Plank Bridges glowing cleanly between departments
  const deptCenters: Record<DepartmentId, { x: number; y: number }> = {
    engineering: gridToScreen(3, 2.5, cam),
    product: gridToScreen(9, 2.5, cam),
    operations: gridToScreen(3, 8.5, cam),
    customer: gridToScreen(9, 8.5, cam),
  };
  for (const gp of state.gangPlanks) {
    if (!gp.active) continue;
    const a = deptCenters[gp.deptA];
    const b = deptCenters[gp.deptB];
    drawCurvedArc(ctx, a.x, a.y, b.x, b.y, 18 * s, 'rgba(52, 211, 153, 0.65)', 2.6, [6, 4]);
  }

  // Pick at most ONE ambient urgent speech bubble (in addition to selected employee)
  let ambientBubbleId: string | null = null;
  for (const e of state.employees) {
    if (!e.bubbleText) continue;
    if (e.id === ui.selectedEmployeeId) continue;
    if (e.bubbleTone === 'warning' || e.bubbleTone === 'rumour') {
      ambientBubbleId = e.id;
      break;
    }
  }

  // Depth-Sorted Renderables (Desks + Employees)
  type DrawItem =
    | { kind: 'desk'; depth: number; desk: Desk }
    | { kind: 'emp'; depth: number; emp: Employee };

  const items: DrawItem[] = [];
  for (const desk of state.desks) {
    items.push({ kind: 'desk', depth: desk.gx + desk.gy - 0.15, desk });
  }
  for (const emp of state.employees) {
    if (ui.draggingEmployeeId === emp.id) continue;
    items.push({ kind: 'emp', depth: emp.x + emp.y + 0.15, emp });
  }
  items.sort((a, b) => a.depth - b.depth);

  for (const item of items) {
    if (item.kind === 'desk') {
      const occ = item.desk.occupantId
        ? state.employees.find((e) => e.id === item.desk.occupantId)
        : undefined;
      const task = occ?.activeTaskId
        ? state.tasks.find((t) => t.id === occ.activeTaskId && t.status === 'in_progress')
        : undefined;
      const isDrop =
        Boolean(ui.draggingEmployeeId) && ui.hoveredDeskId === item.desk.id;
      const isHighlight =
        Boolean(ui.draggingEmployeeId) && !item.desk.occupantId;
      drawDesk(
        ctx,
        item.desk,
        cam,
        isHighlight,
        isDrop,
        Boolean(task),
        task ? task.progress / task.difficulty : 0,
        state.totalSimSeconds
      );
    } else {
      const pos = gridToScreen(item.emp.x, item.emp.y, cam);
      const isSelected = ui.selectedEmployeeId === item.emp.id;
      const coveredBySpotlight = Boolean(
        ui.spotlight &&
          Math.hypot(item.emp.x - ui.spotlight.gx, item.emp.y - ui.spotlight.gy) < 0.8
      );
      const showBubble = !coveredBySpotlight && (isSelected || item.emp.id === ambientBubbleId);
      drawEmployeeCharacter(
        ctx,
        item.emp,
        pos.x,
        pos.y,
        cam,
        isSelected,
        ui.hoveredEmployeeId === item.emp.id,
        false,
        ui.holdingEmployeeId === item.emp.id ? ui.holdProgress : 0,
        showBubble,
        ui.lens,
        state.totalSimSeconds
      );
    }
  }

  // Build-Desk Blueprint Ghost Preview
  if (
    ui.buildDeskMode &&
    ui.hoveredTile &&
    canPlaceDeskAtTile(state, ui.hoveredTile.gx, ui.hoveredTile.gy)
  ) {
    const hp = gridToScreen(ui.hoveredTile.gx, ui.hoveredTile.gy, cam);
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawIsoBox(
      ctx,
      hp.x,
      hp.y + 3 * s,
      cam.tileW * 0.72,
      cam.tileH * 0.72,
      11 * s,
      '#34D399',
      '#10B981',
      '#059669',
      '#A7F3D0'
    );
    ctx.globalAlpha = 1;
    ctx.font = `600 ${Math.max(10, Math.round(10 * s))}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = '#A7F3D0';
    ctx.textAlign = 'center';
    ctx.fillText(`Place Desk ($${DESK_COST})`, hp.x, hp.y - 22 * s);
    ctx.restore();
  }

  // LIVE ORGANISATION NETWORK OVERLAYS (Elevated + Focus-Dimmed)
  if (ui.lens === 'formal') {
    const byId = new Map(state.employees.map((e) => [e.id, e]));
    const edges = state.employees
      .filter((e) => e.managerId && byId.has(e.managerId))
      .map((emp) => {
        const mgr = byId.get(emp.managerId!)!;
        const focused =
          !ui.selectedEmployeeId ||
          ui.selectedEmployeeId === emp.id ||
          ui.selectedEmployeeId === mgr.id;
        return { emp, mgr, focused };
      })
      .sort((a, b) => Number(a.focused) - Number(b.focused));

    for (const { emp, mgr, focused } of edges) {
      const pMgr = gridToScreen(mgr.x, mgr.y, cam);
      const pEmp = gridToScreen(emp.x, emp.y, cam);
      const color = emp.dualCommandWarning
        ? focused
          ? 'rgba(248, 113, 113, 0.96)'
          : 'rgba(248, 113, 113, 0.2)'
        : focused
          ? 'rgba(96, 165, 250, 0.88)'
          : 'rgba(96, 165, 250, 0.14)';

      drawCurvedArc(
        ctx,
        pMgr.x,
        pMgr.y - 24 * s,
        pEmp.x,
        pEmp.y - 24 * s,
        (emp.dualCommandWarning ? 44 : 34) * s,
        color,
        focused ? 2.2 : 1.0,
        emp.dualCommandWarning ? [5, 4] : undefined,
        focused,
        focused && Boolean(ui.selectedEmployeeId)
      );
    }
  } else if (ui.lens === 'shadow') {
    const byId = new Map(state.employees.map((e) => [e.id, e]));
    const rels = state.relationships
      .filter((r) => (r.trust >= 60 || r.friction >= 52) && byId.has(r.a) && byId.has(r.b))
      .map((rel) => {
        const focused =
          !ui.selectedEmployeeId ||
          ui.selectedEmployeeId === rel.a ||
          ui.selectedEmployeeId === rel.b;
        return { rel, ea: byId.get(rel.a)!, eb: byId.get(rel.b)!, focused };
      })
      .sort((a, b) => Number(a.focused) - Number(b.focused));

    for (const { rel, ea, eb, focused } of rels) {
      const pa = gridToScreen(ea.x, ea.y, cam);
      const pb = gridToScreen(eb.x, eb.y, cam);
      const isConflict = rel.friction >= 55;
      const isRumourLink = (ea.hasRumour || eb.hasRumour) && !isConflict;

      const color = isConflict
        ? focused
          ? 'rgba(248, 113, 113, 0.94)'
          : 'rgba(248, 113, 113, 0.14)'
        : isRumourLink
          ? focused
            ? 'rgba(245, 158, 11, 0.95)'
            : 'rgba(245, 158, 11, 0.2)'
          : focused
            ? 'rgba(212, 163, 89, 0.85)'
            : 'rgba(212, 163, 89, 0.12)';

      const lineW = focused ? Math.max(1.6, (rel.trust / 100) * 3.0) : 0.9;

      drawCurvedArc(
        ctx,
        pa.x,
        pa.y - 22 * s,
        pb.x,
        pb.y - 22 * s,
        (isConflict ? 44 : 32) * s,
        color,
        lineW,
        isConflict ? [4, 4] : isRumourLink ? [7, 4] : undefined,
        false,
        focused && Boolean(ui.selectedEmployeeId)
      );
    }
  }

  // Interactive Tutorial Spotlight Ring + Floating Arrow
  if (ui.spotlight && !ui.draggingEmployeeId) {
    drawSpotlightMarker(ctx, ui.spotlight, cam, performance.now() / 1000);
  }

  // Currently Dragged Employee floating smoothly under pointer
  if (ui.draggingEmployeeId && ui.dragPointerScreen) {
    const dragged = state.employees.find((e) => e.id === ui.draggingEmployeeId);
    if (dragged) {
      drawEmployeeCharacter(
        ctx,
        dragged,
        ui.dragPointerScreen.x,
        ui.dragPointerScreen.y,
        cam,
        true,
        false,
        true,
        0,
        false,
        ui.lens,
        state.totalSimSeconds
      );
    }
  }

  // Floating Live Feedback Effects
  ctx.font = `600 ${Math.max(10, Math.round(10.5 * s))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  for (const fx of state.effects) {
    const fp = gridToScreen(fx.x, fx.y, cam);
    const t = fx.age / fx.duration;
    const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
    const rise = t * 34 * s;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(7, 13, 25, 0.9)';
    const tw = ctx.measureText(fx.text).width + 12;
    ctx.beginPath();
    ctx.roundRect(fp.x - tw / 2, fp.y - 44 * s - rise - 11, tw, 17, 4);
    ctx.fill();
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, fp.x, fp.y - 44 * s - rise + 1);
    ctx.restore();
  }
}

export function hitTestEmployee(
  sx: number,
  sy: number,
  state: SimulationState,
  cam: IsoCamera,
  isTouch = false
): Employee | null {
  const s = Math.max(0.62, cam.tileW / 54);
  const hitRadius = isTouch ? Math.max(26, 26 * s) : Math.max(20, 22 * s);
  const sorted = [...state.employees].sort((a, b) => b.x + b.y - (a.x + a.y));
  for (const emp of sorted) {
    const p = gridToScreen(emp.x, emp.y, cam);
    const dx = sx - p.x;
    const dy = sy - (p.y - 12 * s);
    if (Math.hypot(dx, dy) <= hitRadius) {
      return emp;
    }
  }
  return null;
}

export function hitTestDesk(
  sx: number,
  sy: number,
  state: SimulationState,
  cam: IsoCamera,
  isTouch = false
): Desk | null {
  const s = Math.max(0.62, cam.tileW / 54);
  let best: Desk | null = null;
  let bestDist = isTouch ? Math.max(32, 32 * s) : Math.max(26, 28 * s);
  for (const desk of state.desks) {
    const p = gridToScreen(desk.gx, desk.gy, cam);
    const d = Math.hypot(sx - p.x, sy - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = desk;
    }
  }
  return best;
}
