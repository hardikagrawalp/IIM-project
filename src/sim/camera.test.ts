import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTutorialStep,
  clampCameraTransform,
  clampCameraZoom,
  dampCameraTransform,
  getFitEntireOfficeTransform,
  getResetWorkingCameraTransform,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
  zoomAroundPoint,
} from './camera';

test('camera zoom clamps cleanly to valid min/max bounds', () => {
  assert.equal(clampCameraZoom(0.2), MIN_CAMERA_ZOOM);
  assert.equal(clampCameraZoom(5.0), MAX_CAMERA_ZOOM);
  assert.equal(clampCameraZoom(1.6), 1.6);
});

test('zoomAroundPoint keeps the focal point anchored while zooming in', () => {
  const start = { zoom: 1, panX: 0, panY: 0 };
  // Focal point to the right of center (x = 300 on 390px wide screen -> dx = +105)
  const zoomed = zoomAroundPoint(start, 2, 300, 400, 390, 720);
  assert.equal(zoomed.zoom, 2);
  // Pan should shift left (negative panX) so the world point stays under x=300
  assert.ok(zoomed.panX < 0, `Expected negative panX, got ${zoomed.panX}`);
});

test('pan bounds expand smoothly as zoom increases and clamp extreme drags', () => {
  const clampedAt1x = clampCameraTransform({ zoom: 1, panX: 9999, panY: -9999 }, 390, 720);
  const clampedAt2x = clampCameraTransform({ zoom: 2, panX: 9999, panY: -9999 }, 390, 720);
  assert.ok(clampedAt2x.panX > clampedAt1x.panX);
  assert.ok(Math.abs(clampedAt2x.panY) > Math.abs(clampedAt1x.panY));
});

test('fit and reset camera transforms return distinct predictable framing on portrait phones', () => {
  const fit = getFitEntireOfficeTransform();
  assert.deepEqual(fit, { zoom: 1, panX: 0, panY: 0 });

  const resetPortrait = getResetWorkingCameraTransform(390, 844);
  assert.ok(resetPortrait.zoom > 1.2, 'Portrait reset camera should zoom in closer than fit');
  assert.equal(resetPortrait.panX, 0);
  assert.equal(resetPortrait.panY, 0);

  const damped = dampCameraTransform(fit, resetPortrait, 0.032);
  assert.ok(damped.next.zoom > fit.zoom && damped.next.zoom <= resetPortrait.zoom);
});

test('4-step interactive tutorial progresses cleanly and supports skip and restart', () => {
  let step = advanceTutorialStep('tap_employee', 'employee_tapped');
  assert.equal(step, 'inspect_profile');

  step = advanceTutorialStep(step, 'profile_inspected');
  assert.equal(step, 'move_employee');

  step = advanceTutorialStep(step, 'employee_moved');
  assert.equal(step, 'assign_task');

  step = advanceTutorialStep(step, 'task_assigned');
  assert.equal(step, 'done');

  // Skipping from step 1 finishes immediately
  assert.equal(advanceTutorialStep('tap_employee', 'skip'), 'done');
  // Restart resets cleanly to step 1
  assert.equal(advanceTutorialStep('done', 'restart'), 'tap_employee');
});
