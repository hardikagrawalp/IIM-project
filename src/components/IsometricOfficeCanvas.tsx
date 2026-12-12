import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  CameraTransform,
  clampCameraTransform,
  dampCameraTransform,
  getFitEntireOfficeTransform,
  getResetWorkingCameraTransform,
  TOUCH_HOLD_CANCEL_PX,
  TOUCH_HOLD_DRAG_MS,
  zoomAroundPoint,
} from '../sim/camera';
import {
  canPlaceDeskAtTile,
  moveEmployeeToDesk,
  placeDeskAtTile,
  stepSimulation,
} from '../sim/engine';
import {
  CanvasInteractionState,
  computeIsoCamera,
  gridToScreen,
  hitTestDesk,
  hitTestEmployee,
  IsoCamera,
  renderIsometricOffice,
  screenToGrid,
  SpotlightTarget,
} from '../sim/isoRenderer';
import { SimulationState, ViewLens } from '../sim/types';
import { sound } from '../utils/sound';

export interface OfficeCameraHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fitOffice: () => void;
  resetCamera: () => void;
  focusGridPoint: (gx: number, gy: number, desiredZoom?: number) => void;
}

interface IsometricOfficeCanvasProps {
  simRef: React.MutableRefObject<SimulationState>;
  selectedEmployeeId: string | null;
  lens: ViewLens;
  buildDeskMode: boolean;
  paused: boolean;
  spotlight?: SpotlightTarget | null;
  onSelectEmployee: (id: string | null) => void;
  onEmployeeMoved: (employeeId: string) => void;
  onExitBuildMode: () => void;
  onHudSync: () => void;
}

interface ActivePointer {
  x: number;
  y: number;
  pointerType: string;
}

export const IsometricOfficeCanvas = forwardRef<
  OfficeCameraHandle,
  IsometricOfficeCanvasProps
>(function IsometricOfficeCanvas(
  {
    simRef,
    selectedEmployeeId,
    lens,
    buildDeskMode,
    paused,
    spotlight,
    onSelectEmployee,
    onEmployeeMoved,
    onExitBuildMode,
    onHudSync,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    selectedEmployeeId,
    lens,
    buildDeskMode,
    paused,
    spotlight,
    onSelectEmployee,
    onEmployeeMoved,
    onExitBuildMode,
    onHudSync,
  });
  propsRef.current = {
    selectedEmployeeId,
    lens,
    buildDeskMode,
    paused,
    spotlight,
    onSelectEmployee,
    onEmployeeMoved,
    onExitBuildMode,
    onHudSync,
  };

  const sizeRef = useRef({ w: 390, h: 640 });
  // Start fitted cleanly to the entire office floor first
  const camTransformRef = useRef<CameraTransform>(getFitEntireOfficeTransform());
  const camTargetRef = useRef<CameraTransform>(getFitEntireOfficeTransform());
  const cameraRef = useRef<IsoCamera>(computeIsoCamera(390, 640, 1, 0, 0));

  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const pinchStateRef = useRef<{
    initialDist: number;
    initialMidX: number;
    initialMidY: number;
    startTransform: CameraTransform;
  } | null>(null);

  const interactionRef = useRef<{
    hoveredEmployeeId: string | null;
    hoveredDeskId: string | null;
    hoveredTile: { gx: number; gy: number } | null;
    draggingEmployeeId: string | null;
    dragStartScreen: { x: number; y: number } | null;
    dragPointerScreen: { x: number; y: number } | null;
    holdingEmployeeId: string | null;
    holdStartedAt: number;
    holdPointerId: number | null;
    holdPointerType: string;
    holdMoved: boolean;
    panning: boolean;
    panPointerId: number | null;
    panStart: { x: number; y: number; origPanX: number; origPanY: number } | null;
    buildTapStart: { x: number; y: number } | null;
  }>({
    hoveredEmployeeId: null,
    hoveredDeskId: null,
    hoveredTile: null,
    draggingEmployeeId: null,
    dragStartScreen: null,
    dragPointerScreen: null,
    holdingEmployeeId: null,
    holdStartedAt: 0,
    holdPointerId: null,
    holdPointerType: 'touch',
    holdMoved: false,
    panning: false,
    panPointerId: null,
    panStart: null,
    buildTapStart: null,
  });

  // Expose smooth camera controls to HUD & floating camera buttons
  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => {
        const { w, h } = sizeRef.current;
        const cur = camTargetRef.current;
        camTargetRef.current = clampCameraTransform(
          { ...cur, zoom: cur.zoom * 1.28 },
          w,
          h
        );
      },
      zoomOut: () => {
        const { w, h } = sizeRef.current;
        const cur = camTargetRef.current;
        camTargetRef.current = clampCameraTransform(
          { ...cur, zoom: cur.zoom / 1.28 },
          w,
          h
        );
      },
      fitOffice: () => {
        camTargetRef.current = getFitEntireOfficeTransform();
      },
      resetCamera: () => {
        const { w, h } = sizeRef.current;
        camTargetRef.current = getResetWorkingCameraTransform(w, h);
      },
      focusGridPoint: (gx: number, gy: number, desiredZoom?: number) => {
        const { w, h } = sizeRef.current;
        const isPortraitMobile = w < 640 && h > w;
        const nextZoom =
          desiredZoom ?? Math.max(camTargetRef.current.zoom, isPortraitMobile ? 1.38 : 1.15);
        const zeroCam = computeIsoCamera(w, h, nextZoom, 0, 0);
        const pt = gridToScreen(gx, gy, zeroCam);
        const targetPanX = w / 2 - pt.x;
        // Frame in upper viewing band on portrait phones so the bottom profile sheet never obscures the selected employee
        const targetCenterY = isPortraitMobile ? h * 0.30 : h * 0.48;
        const targetPanY = targetCenterY - pt.y;
        camTargetRef.current = clampCameraTransform(
          { zoom: nextZoom, panX: targetPanX, panY: targetPanY },
          w,
          h
        );
      },
    }),
    []
  );

  // Mount Canvas + ResizeObserver + smooth animation loop ONCE
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudTimer = 0;
    let lastStaticKey = '';

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(280, rect.width);
      const cssH = Math.max(240, rect.height);
      sizeRef.current = { w: cssW, h: cssH };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        lastStaticKey = '';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      camTransformRef.current = clampCameraTransform(camTransformRef.current, cssW, cssH);
      camTargetRef.current = clampCameraTransform(camTargetRef.current, cssW, cssH);
    };
    syncSize();

    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const frame = (now: number) => {
      if (disposed) return;
      const rawDt = Math.min(0.2, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const p = propsRef.current;
      const sim = simRef.current;
      const inter = interactionRef.current;
      const { w: cssW, h: cssH } = sizeRef.current;

      // Check 250ms touch hold-to-drag activation live inside the frame loop
      let holdProgress = 0;
      if (inter.holdingEmployeeId && !inter.draggingEmployeeId && !inter.panning) {
        const elapsed = now - inter.holdStartedAt;
        holdProgress = Math.min(1, elapsed / TOUCH_HOLD_DRAG_MS);
        if (elapsed >= TOUCH_HOLD_DRAG_MS) {
          inter.draggingEmployeeId = inter.holdingEmployeeId;
          inter.holdingEmployeeId = null;
          holdProgress = 0;
          sound.playClick();
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
              navigator.vibrate(16);
            } catch {
              // Ignore vibration restrictions
            }
          }
        }
      }

      const lessonModalPaused =
        sim.lessonStage === 'briefing' || sim.lessonStage === 'debrief';
      const modalFrozen =
        lessonModalPaused || Boolean(sim.pendingDailySummary) || p.paused;

      // Smoothly damp camera transform toward target (instant when actively pinching/panning)
      const isDirectGesture = Boolean(pinchStateRef.current) || inter.panning;
      let cameraMoving = false;
      if (isDirectGesture || modalFrozen) {
        camTransformRef.current = { ...camTargetRef.current };
      } else {
        const damped = dampCameraTransform(camTransformRef.current, camTargetRef.current, rawDt);
        camTransformRef.current = damped.next;
        cameraMoving = !damped.settled;
      }

      const isAdvancing =
        !modalFrozen && !sim.sprintEnded && sim.speed > 0;
      if (isAdvancing) {
        stepSimulation(sim, rawDt);
        hudTimer += rawDt;
        if (
          hudTimer >= 0.25 ||
          sim.pendingDailySummary ||
          sim.sprintEnded ||
          sim.lessonStage === 'debrief'
        ) {
          hudTimer = 0;
          p.onHudSync();
        }
      }

      cameraRef.current = computeIsoCamera(
        cssW,
        cssH,
        camTransformRef.current.zoom,
        camTransformRef.current.panX,
        camTransformRef.current.panY
      );

      const uiState: CanvasInteractionState = {
        selectedEmployeeId: p.selectedEmployeeId,
        hoveredEmployeeId: inter.hoveredEmployeeId,
        hoveredDeskId: inter.hoveredDeskId,
        hoveredTile: inter.hoveredTile,
        draggingEmployeeId: inter.draggingEmployeeId,
        dragPointerScreen: inter.dragPointerScreen,
        holdingEmployeeId: inter.holdingEmployeeId,
        holdProgress,
        buildDeskMode: p.buildDeskMode,
        lens: p.lens,
        spotlight: p.spotlight ?? null,
      };

      const staticKey = `${cssW}|${cssH}|${camTransformRef.current.zoom.toFixed(3)}|${camTransformRef.current.panX.toFixed(1)}|${camTransformRef.current.panY.toFixed(1)}|${p.lens}|${p.selectedEmployeeId}|${p.buildDeskMode}|${p.spotlight ? `${p.spotlight.gx.toFixed(1)},${p.spotlight.gy.toFixed(1)},${p.spotlight.label}` : ''}|${inter.hoveredEmployeeId}|${inter.hoveredDeskId}|${inter.draggingEmployeeId}|${inter.holdingEmployeeId}|${holdProgress.toFixed(2)}|${inter.dragPointerScreen?.x ?? ''},${inter.dragPointerScreen?.y ?? ''}|${inter.hoveredTile?.gx ?? ''},${inter.hoveredTile?.gy ?? ''}|${sim.desks.length}|${sim.budget}|${sim.totalSimSeconds.toFixed(2)}|${sim.gangPlanks.map((g) => (g.active ? 1 : 0)).join('')}|${sim.employees.map((e) => `${e.managerId ?? ''}:${e.deskId}:${e.dualCommandWarning ? 1 : 0}:${e.hasRumour ? 1 : 0}`).join(',')}`;

      const needsActiveFramerate =
        !modalFrozen &&
        (isAdvancing || cameraMoving || Boolean(inter.holdingEmployeeId) || Boolean(inter.draggingEmployeeId) || isDirectGesture);

      if (needsActiveFramerate || (!modalFrozen && Boolean(p.spotlight)) || staticKey !== lastStaticKey) {
        lastStaticKey = staticKey;
        renderIsometricOffice(ctx, cssW, cssH, sim, cameraRef.current, uiState);
      }

      timerId = window.setTimeout(() => {
        if (!disposed) {
          rafId = requestAnimationFrame(frame);
        }
      }, needsActiveFramerate ? 24 : modalFrozen ? 140 : 85);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
    };
  }, [simRef]);

  // Native non-passive wheel zoom anchored to cursor for desktop & trackpads
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const fx = e.clientX - rect.left;
      const fy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      const { w, h } = sizeRef.current;
      camTargetRef.current = zoomAroundPoint(
        camTargetRef.current,
        camTargetRef.current.zoom * factor,
        fx,
        fy,
        w,
        h
      );
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const resetHoldState = () => {
    const inter = interactionRef.current;
    inter.holdingEmployeeId = null;
    inter.holdStartedAt = 0;
    inter.holdPointerId = null;
    inter.holdMoved = false;
  };

  const startTwoFingerPinch = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return;
    const [p1, p2] = pts;
    const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;

    // Cancel any single-finger drag/hold/pan cleanly
    const inter = interactionRef.current;
    resetHoldState();
    inter.draggingEmployeeId = null;
    inter.dragStartScreen = null;
    inter.dragPointerScreen = null;
    inter.panning = false;
    inter.panStart = null;
    inter.buildTapStart = null;

    pinchStateRef.current = {
      initialDist: dist,
      initialMidX: midX,
      initialMidY: midY,
      startTransform: { ...camTransformRef.current },
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    const sim = simRef.current;
    const cam = cameraRef.current;
    const p = propsRef.current;
    const inter = interactionRef.current;
    const isTouch = e.pointerType !== 'mouse';

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture edge cases
    }

    pointersRef.current.set(e.pointerId, { x, y, pointerType: e.pointerType });

    // Two-finger pinch-to-zoom & two-finger pan immediately takes priority
    if (pointersRef.current.size >= 2) {
      startTwoFingerPinch();
      return;
    }

    // Build Desk Mode: allow single-finger pan if dragged, or build on tap
    if (p.buildDeskMode) {
      inter.buildTapStart = { x, y };
      inter.panning = true;
      inter.panPointerId = e.pointerId;
      inter.panStart = {
        x,
        y,
        origPanX: camTransformRef.current.panX,
        origPanY: camTransformRef.current.panY,
      };
      return;
    }

    // Check if pointer pressed an employee
    const emp = hitTestEmployee(x, y, sim, cam, isTouch);
    if (emp) {
      inter.dragStartScreen = { x, y };
      inter.dragPointerScreen = { x, y };
      inter.hoveredEmployeeId = emp.id;

      if (isTouch) {
        // Touch: start 250ms hold timer; moving > 12px cancels hold and pans camera; quick tap selects!
        inter.holdingEmployeeId = emp.id;
        inter.holdStartedAt = performance.now();
        inter.holdPointerId = e.pointerId;
        inter.holdPointerType = e.pointerType;
        inter.holdMoved = false;
      } else {
        // Mouse: select immediately and allow instant drag > 8px
        sound.playClick();
        p.onSelectEmployee(emp.id);
      }
      return;
    }

    // Empty floor: start smooth single-finger camera pan
    inter.panning = true;
    inter.panPointerId = e.pointerId;
    inter.panStart = {
      x,
      y,
      origPanX: camTransformRef.current.panX,
      origPanY: camTransformRef.current.panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    const sim = simRef.current;
    const cam = cameraRef.current;
    const inter = interactionRef.current;
    const isTouch = e.pointerType !== 'mouse';

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x, y, pointerType: e.pointerType });
    }

    // Active 2-finger pinch-zoom + 2-finger simultaneous pan
    if (pointersRef.current.size >= 2 && pinchStateRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const [p1, p2] = pts;
      const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      const { initialDist, initialMidX, initialMidY, startTransform } =
        pinchStateRef.current;
      const { w, h } = sizeRef.current;

      // Apply simultaneous pan shift + midpoint-anchored zoom from pinch start
      const pannedStart: CameraTransform = {
        zoom: startTransform.zoom,
        panX: startTransform.panX + (midX - initialMidX),
        panY: startTransform.panY + (midY - initialMidY),
      };
      const scaleFactor = dist / initialDist;
      const nextTransform = zoomAroundPoint(
        pannedStart,
        startTransform.zoom * scaleFactor,
        midX,
        midY,
        w,
        h
      );
      camTransformRef.current = nextTransform;
      camTargetRef.current = nextTransform;
      return;
    }

    // Single-finger camera panning
    if (inter.panning && inter.panStart && inter.panPointerId === e.pointerId) {
      const { w, h } = sizeRef.current;
      const next = clampCameraTransform(
        {
          zoom: camTransformRef.current.zoom,
          panX: inter.panStart.origPanX + (x - inter.panStart.x),
          panY: inter.panStart.origPanY + (y - inter.panStart.y),
        },
        w,
        h
      );
      camTransformRef.current = next;
      camTargetRef.current = next;
      return;
    }

    // Touch hold-to-drag check: if finger moves > 12px before 250ms, seamlessly switch to camera panning!
    if (
      inter.holdingEmployeeId &&
      inter.holdPointerId === e.pointerId &&
      inter.dragStartScreen &&
      !inter.draggingEmployeeId
    ) {
      const moved = Math.hypot(
        x - inter.dragStartScreen.x,
        y - inter.dragStartScreen.y
      );
      inter.dragPointerScreen = { x, y };
      if (moved > TOUCH_HOLD_CANCEL_PX) {
        const startX = inter.dragStartScreen.x;
        const startY = inter.dragStartScreen.y;
        resetHoldState();
        inter.dragStartScreen = null;
        inter.dragPointerScreen = null;
        inter.hoveredEmployeeId = null;
        inter.panning = true;
        inter.panPointerId = e.pointerId;
        inter.panStart = {
          x: startX,
          y: startY,
          origPanX: camTransformRef.current.panX,
          origPanY: camTransformRef.current.panY,
        };
      }
      return;
    }

    // Desktop mouse instant drag activation (> 8px)
    if (!isTouch && inter.dragStartScreen && inter.hoveredEmployeeId && !inter.draggingEmployeeId) {
      const moved = Math.hypot(
        x - inter.dragStartScreen.x,
        y - inter.dragStartScreen.y
      );
      if (moved > 8) {
        inter.draggingEmployeeId = inter.hoveredEmployeeId;
      }
    }

    // Actively dragging an employee (touch after 250ms hold OR desktop mouse drag)
    if (inter.draggingEmployeeId) {
      inter.dragPointerScreen = { x, y };
      const desk = hitTestDesk(x, y, sim, cam, isTouch);
      inter.hoveredDeskId = desk ? desk.id : null;
      return;
    }

    // Passive desktop mouse hover hit-testing
    if (!isTouch) {
      const emp = hitTestEmployee(x, y, sim, cam, false);
      inter.hoveredEmployeeId = emp ? emp.id : null;
      const g = screenToGrid(x, y, cam);
      inter.hoveredTile = { gx: Math.round(g.gx), gy: Math.round(g.gy) };
      const desk = hitTestDesk(x, y, sim, cam, false);
      inter.hoveredDeskId = desk ? desk.id : null;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    const sim = simRef.current;
    const cam = cameraRef.current;
    const inter = interactionRef.current;
    const p = propsRef.current;
    const isTouch = e.pointerType !== 'mouse';

    pointersRef.current.delete(e.pointerId);

    // Exiting pinch cleanly when dropping below 2 fingers
    if (pinchStateRef.current) {
      if (pointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }
      return;
    }

    // Build-desk tap check (place desk only if finger didn't pan)
    if (p.buildDeskMode && inter.buildTapStart) {
      const moved = Math.hypot(x - inter.buildTapStart.x, y - inter.buildTapStart.y);
      inter.buildTapStart = null;
      inter.panning = false;
      inter.panPointerId = null;
      inter.panStart = null;
      if (moved < 10) {
        const g = screenToGrid(x, y, cam);
        const gx = Math.round(g.gx);
        const gy = Math.round(g.gy);
        if (canPlaceDeskAtTile(sim, gx, gy)) {
          const placed = placeDeskAtTile(sim, gx, gy);
          if (placed) {
            sound.playDecision();
            p.onExitBuildMode();
            p.onHudSync();
          }
        }
      }
      return;
    }

    // Quick touch tap on employee (< 250ms before hold activated) -> Select employee & open profile!
    if (inter.holdingEmployeeId && inter.holdPointerId === e.pointerId) {
      const tappedId = inter.holdingEmployeeId;
      resetHoldState();
      inter.dragStartScreen = null;
      inter.dragPointerScreen = null;
      sound.playClick();
      p.onSelectEmployee(tappedId);
      return;
    }

    // Completing drag-and-drop relocation onto a target desk
    if (inter.draggingEmployeeId) {
      const draggedId = inter.draggingEmployeeId;
      const targetDesk = hitTestDesk(x, y, sim, cam, isTouch);
      if (targetDesk) {
        const moved = moveEmployeeToDesk(sim, draggedId, targetDesk.id);
        if (moved) {
          sound.playDecision();
          p.onEmployeeMoved(draggedId);
          p.onHudSync();
        }
      }
    } else if (inter.panning && inter.panStart && inter.panPointerId === e.pointerId) {
      const moved = Math.hypot(x - inter.panStart.x, y - inter.panStart.y);
      if (moved < 7) {
        p.onSelectEmployee(null);
      }
    }

    resetHoldState();
    inter.draggingEmployeeId = null;
    inter.dragStartScreen = null;
    inter.dragPointerScreen = null;
    inter.hoveredDeskId = null;
    inter.hoveredEmployeeId = isTouch ? null : inter.hoveredEmployeeId;
    inter.panning = false;
    inter.panPointerId = null;
    inter.panStart = null;
  };

  return (
    <div
      ref={containerRef}
      data-testid="isometric-office-stage"
      className="relative w-full h-full overflow-hidden select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`block w-full h-full touch-none ${
          buildDeskMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label="Interactive Isometric 2D Office Floor Simulation"
      />
    </div>
  );
});
