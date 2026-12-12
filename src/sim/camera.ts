export const MIN_CAMERA_ZOOM = 0.85;
export const MAX_CAMERA_ZOOM = 2.6;
export const TOUCH_HOLD_DRAG_MS = 250;
export const TOUCH_HOLD_CANCEL_PX = 12;

export interface CameraTransform {
  zoom: number;
  panX: number;
  panY: number;
}

export function clampCameraZoom(zoom: number): number {
  return Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
}

export function getPanLimits(
  viewportW: number,
  viewportH: number,
  zoom: number
): { maxX: number; maxY: number } {
  const z = clampCameraZoom(zoom);
  const extraX = Math.max(0, (z - 0.9) * viewportW * 0.58);
  const extraY = Math.max(0, (z - 0.9) * viewportH * 0.48);
  return {
    maxX: Math.round(140 + extraX),
    maxY: Math.round(120 + extraY),
  };
}

export function clampCameraTransform(
  transform: CameraTransform,
  viewportW: number,
  viewportH: number
): CameraTransform {
  const zoom = clampCameraZoom(transform.zoom);
  const { maxX, maxY } = getPanLimits(viewportW, viewportH, zoom);
  return {
    zoom,
    panX: Math.max(-maxX, Math.min(maxX, transform.panX)),
    panY: Math.max(-maxY, Math.min(maxY, transform.panY)),
  };
}

/**
 * Computes the new camera transform when zooming around a screen focal point
 * (e.g. two-finger pinch midpoint or mouse wheel cursor), keeping the world
 * point beneath that screen coordinate stationary.
 */
export function zoomAroundPoint(
  current: CameraTransform,
  nextZoomRaw: number,
  focalX: number,
  focalY: number,
  viewportW: number,
  viewportH: number
): CameraTransform {
  const nextZoom = clampCameraZoom(nextZoomRaw);
  const ratio = nextZoom / current.zoom;
  const cx = viewportW / 2;
  const cy = viewportH / 2;

  const dx = focalX - cx - current.panX;
  const dy = focalY - cy - current.panY;

  const nextPanX = focalX - cx - dx * ratio;
  const nextPanY = focalY - cy - dy * ratio;

  return clampCameraTransform(
    { zoom: nextZoom, panX: nextPanX, panY: nextPanY },
    viewportW,
    viewportH
  );
}

/**
 * Returns the camera transform that cleanly fits the entire 16x12 isometric
 * office floor inside the viewport.
 */
export function getFitEntireOfficeTransform(): CameraTransform {
  return { zoom: 1, panX: 0, panY: 0 };
}

/**
 * Returns the comfortable close-up working camera transform for Reset Camera.
 * On portrait phones, gently zooms into the central hub so rooms and staff are
 * large and easy to tap; on wider screens, centers cleanly at 1.08x.
 */
export function getResetWorkingCameraTransform(
  viewportW: number,
  viewportH: number
): CameraTransform {
  const isPortraitMobile = viewportW < 640 && viewportH > viewportW;
  return {
    zoom: isPortraitMobile ? 1.45 : 1.08,
    panX: 0,
    panY: 0,
  };
}

/**
 * Smoothly interpolates current camera toward target camera (exponential damping).
 */
export function dampCameraTransform(
  current: CameraTransform,
  target: CameraTransform,
  dtSeconds: number
): { next: CameraTransform; settled: boolean } {
  const alpha = 1 - Math.exp(-Math.min(0.1, Math.max(0.008, dtSeconds)) * 16);
  const zoom = current.zoom + (target.zoom - current.zoom) * alpha;
  const panX = current.panX + (target.panX - current.panX) * alpha;
  const panY = current.panY + (target.panY - current.panY) * alpha;

  const settled =
    Math.abs(target.zoom - zoom) < 0.002 &&
    Math.abs(target.panX - panX) < 0.4 &&
    Math.abs(target.panY - panY) < 0.4;

  if (settled) {
    return { next: { ...target }, settled: true };
  }
  return { next: { zoom, panX, panY }, settled: false };
}

// ---------------------------------------------------------------------------
// 4-Step Interactive Onboarding Tutorial State Machine
// ---------------------------------------------------------------------------

export type TutorialStepId =
  | 'tap_employee'
  | 'inspect_profile'
  | 'move_employee'
  | 'assign_task'
  | 'done';

export type TutorialEvent =
  | 'employee_tapped'
  | 'profile_inspected'
  | 'employee_moved'
  | 'task_assigned'
  | 'skip'
  | 'restart';

export interface TutorialStepMeta {
  id: Exclude<TutorialStepId, 'done'>;
  stepNumber: number;
  totalSteps: number;
  title: string;
  hint: string;
}

export const TUTORIAL_STORAGE_KEY = 'shadow_office_tutorial_done_v1';

export const TUTORIAL_STEPS: Record<Exclude<TutorialStepId, 'done'>, TutorialStepMeta> = {
  tap_employee: {
    id: 'tap_employee',
    stepNumber: 1,
    totalSteps: 4,
    title: 'Tap Rohan (Golden Arrow)',
    hint: 'Clock is paused while you learn. Tap the spotlighted engineer to see why he is stressed.',
  },
  inspect_profile: {
    id: 'inspect_profile',
    stepNumber: 2,
    totalSteps: 4,
    title: 'See His Dual-Boss Clash',
    hint: 'Rohan sits in Engineering but reports to Product (Unity of Command clash). Tap Got it next.',
  },
  move_employee: {
    id: 'move_employee',
    stepNumber: 3,
    totalSteps: 4,
    title: 'Move Rohan to Fix It',
    hint: 'Pick a Product desk in his profile (or hold him 0.25s & drag to the highlighted desk).',
  },
  assign_task: {
    id: 'assign_task',
    stepNumber: 4,
    totalSteps: 4,
    title: 'Assign a Skill-Matched Task',
    hint: 'Open Tasks below and assign a deliverable to a matching specialist for +45% speed.',
  },
};

export function advanceTutorialStep(
  current: TutorialStepId,
  event: TutorialEvent
): TutorialStepId {
  if (event === 'restart') return 'tap_employee';
  if (event === 'skip') return 'done';
  if (current === 'done') return 'done';

  if (current === 'tap_employee' && event === 'employee_tapped') {
    return 'inspect_profile';
  }
  if (current === 'inspect_profile' && event === 'profile_inspected') {
    return 'move_employee';
  }
  // Allow moving an employee directly from step 2 if the player jumps right in
  if (
    (current === 'inspect_profile' || current === 'move_employee') &&
    event === 'employee_moved'
  ) {
    return 'assign_task';
  }
  if (current === 'assign_task' && event === 'task_assigned') {
    return 'done';
  }
  return current;
}
