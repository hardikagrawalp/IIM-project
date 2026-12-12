import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAfterLessonDebrief,
  assignTaskToEmployee,
  beginLessonPractice,
  callAllHandsHuddle,
  coachEmployee,
  computeSprintAutopsy,
  createSimulationState,
  moveEmployeeToDesk,
  openLessonBriefing,
  placeDeskAtTile,
  reassignEmployeeManager,
  recordManagerSpanInspected,
  recordShadowOrgDiscovery,
  sendEmployeeToBreak,
  setSimulationSpeed,
  startNextDay,
  stepSimulation,
  toggleGangPlank,
  triggerEarlyLaunch,
} from './engine';
import {
  DAILY_DESK_UPKEEP,
  DAILY_STAFF_PAYROLL,
  DESK_COST,
  HUDDLE_COST,
} from './roster';

test('initial office has 12 independent employees, 16 desks, and live Unity of Command conflict on Rohan', () => {
  const sim = createSimulationState();
  assert.equal(sim.employees.length, 12);
  assert.equal(sim.desks.length, 16);
  const rohan = sim.employees.find((e) => e.id === 'rohan')!;
  assert.equal(rohan.dualCommandWarning, true);
  assert.ok(sim.challenges.some((c) => c.id === 'ch_dual_command' && !c.resolved));
});

test('real-time stepSimulation advances clock, moves employees autonomously, and completes assigned tasks', () => {
  const sim = createSimulationState();
  const startMinute = sim.minuteOfDay;
  const startReadiness = sim.metrics.launchReadiness;
  const startPositions = sim.employees.map((e) => `${e.x.toFixed(2)},${e.y.toFixed(2)}`);

  // Simulate 45 seconds of real-time at 2x speed (1800 ticks at 0.025s), advancing across end-of-day pause
  setSimulationSpeed(sim, 2);
  let anyoneMoved = false;
  for (let i = 0; i < 1800; i++) {
    stepSimulation(sim, 0.025);
    if (sim.pendingDailySummary) {
      startNextDay(sim);
    }
    if (!anyoneMoved && i % 40 === 0) {
      const curPositions = sim.employees.map((e) => `${e.x.toFixed(2)},${e.y.toFixed(2)}`);
      if (curPositions.some((p, idx) => p !== startPositions[idx])) {
        anyoneMoved = true;
      }
    }
  }

  assert.ok(sim.totalSimSeconds > 80);
  assert.ok(sim.day > 1 || sim.minuteOfDay > startMinute);
  assert.ok(sim.tasksCompleted >= 1, 'Expected at least 1 task completed during simulation');
  assert.ok(sim.metrics.launchReadiness > startReadiness);
  assert.ok(anyoneMoved, 'Expected employees to move around autonomously');
});

test('drag-and-drop moves or swaps employees between desks and resolves Unity of Command when aligned', () => {
  const sim = createSimulationState();
  const rohan = sim.employees.find((e) => e.id === 'rohan')!;
  assert.equal(rohan.department, 'engineering');
  assert.equal(rohan.dualCommandWarning, true);

  // Drag Rohan to empty desk in Product (Elena's department)
  const moved = moveEmployeeToDesk(sim, 'rohan', 'desk_p4');
  assert.equal(moved, true);
  assert.equal(rohan.department, 'product');
  assert.equal(rohan.deskId, 'desk_p4');

  // Reassign Rohan's manager to Vikram instead if moved back to Engineering
  moveEmployeeToDesk(sim, 'rohan', 'desk_e2');
  reassignEmployeeManager(sim, 'rohan', 'vikram');
  assert.equal(rohan.dualCommandWarning, false);
  assert.ok(sim.challenges.every((c) => c.id !== 'ch_dual_command' || c.resolved));
});

test('placing a desk deducts budget and adds a usable workstation', () => {
  const sim = createSimulationState();
  const initialBudget = sim.budget;
  const initialDeskCount = sim.desks.length;

  const newDesk = placeDeskAtTile(sim, 1, 3);
  assert.ok(newDesk, 'Expected valid engineering tile (1,3) to accept a desk');
  assert.equal(sim.desks.length, initialDeskCount + 1);
  assert.equal(sim.budget, initialBudget - DESK_COST);

  // Cannot place a second desk on the same occupied tile
  const duplicate = placeDeskAtTile(sim, 1, 3);
  assert.equal(duplicate, null);
});

test('Division of Work skill match accelerates task progress compared to mismatch', () => {
  const simA = createSimulationState();
  const simB = createSimulationState();
  const qaTaskA = simA.tasks.find((t) => t.requiredSkill === 'comms')!;
  const qaTaskB = simB.tasks.find((t) => t.requiredSkill === 'comms')!;

  // Sonia has comms skill; Devon does not
  assignTaskToEmployee(simA, qaTaskA.id, 'sonia');
  assignTaskToEmployee(simB, qaTaskB.id, 'dev');

  for (let i = 0; i < 200; i++) {
    stepSimulation(simA, 0.04);
    stepSimulation(simB, 0.04);
  }

  assert.ok(
    qaTaskA.progress > qaTaskB.progress,
    `Expected skill-matched Sonia (${qaTaskA.progress}) to outpace mismatched Devon (${qaTaskB.progress})`
  );
});

test('All-Hands Huddle clears grapevine rumours, Gang Plank unlocks cross-dept work, and coaching cuts stress', () => {
  const sim = createSimulationState();
  const sonia = sim.employees.find((e) => e.id === 'sonia')!;
  const rohan = sim.employees.find((e) => e.id === 'rohan')!;
  sonia.hasRumour = true;
  rohan.hasRumour = true;
  rohan.stress = 84;

  const budgetBefore = sim.budget;
  const called = callAllHandsHuddle(sim);
  assert.equal(called, true);
  assert.equal(sim.budget, budgetBefore - HUDDLE_COST);
  assert.equal(sonia.hasRumour, false);
  assert.equal(rohan.hasRumour, false);
  assert.equal(sim.rumoursCleared, 2);

  // Coaching reduces stress
  const stressBefore = rohan.stress;
  assert.equal(coachEmployee(sim, 'rohan'), true);
  assert.ok(rohan.stress < stressBefore);

  // Break sends employee to coffee lounge
  assert.equal(sendEmployeeToBreak(sim, 'rohan'), true);
  assert.equal(rohan.activity, 'break');

  // Gang Plank activates bridge
  assert.equal(toggleGangPlank(sim, 'gp_eng_prod'), true);
  assert.equal(sim.gangPlanks.find((g) => g.id === 'gp_eng_prod')!.active, true);

  // Autopsy report builds cleanly
  const report = computeSprintAutopsy(sim);
  assert.equal(report.topInformalLeader.name, 'Tariq Al-Mansoor');
  assert.equal(report.topFormalLeader.name, 'Vikram Mehta');
});

test('calm work rhythm prevents random whispering or rumour outbreaks on Day 1 and Day 2', () => {
  const sim = createSimulationState();
  setSimulationSpeed(sim, 1);

  // Run 60 seconds of Day 1 simulation
  for (let i = 0; i < 1200; i++) {
    stepSimulation(sim, 0.05);
    for (const emp of sim.employees) {
      assert.notEqual(
        emp.activity,
        'grapevine',
        `Unexpected grapevine whispering on Day ${sim.day} without an active rumour`
      );
      assert.equal(emp.hasRumour, false, 'Rumours should stay paced until Day 3+');
    }
  }
});

test('background auto-delegation and out-of-order Huddle never jump concept mastery', () => {
  const sim = createSimulationState();
  assert.equal(sim.activeConceptIndex, 0);
  assert.equal(sim.conceptsMastered.length, 0);

  // Calling All-Hands Huddle while on Lesson 1 helps the office, but must NOT skip Lesson 1 or jump to 4/7!
  assert.equal(callAllHandsHuddle(sim), true);
  assert.equal(sim.conceptsMastered.length, 0);
  assert.equal(sim.lessonStage, 'practicing');
  assert.equal(sim.lessonDebrief, null);

  // Running a full workday with background auto-delegation must NEVER auto-credit any concept!
  setSimulationSpeed(sim, 2);
  for (let i = 0; i < 900; i++) {
    stepSimulation(sim, 0.05);
  }
  assert.equal(
    sim.conceptsMastered.length,
    0,
    'Background manager delegation and emergent ticks must never increment player concept mastery'
  );
  assert.equal(sim.lessonDebrief, null);
});

test('strict 1-by-1 guided lessons pause clock on Briefing/Debrief and progress 1 through 7 in order', () => {
  const sim = createSimulationState();
  openLessonBriefing(sim);
  assert.equal(sim.lessonStage, 'briefing');

  // Clock must stay paused while reading Briefing Card
  const minBefore = sim.minuteOfDay;
  stepSimulation(sim, 0.1);
  assert.equal(sim.minuteOfDay, minBefore);

  // Lesson 1: Unity of Command
  beginLessonPractice(sim);
  assert.equal(sim.lessonStage, 'practicing');
  reassignEmployeeManager(sim, 'rohan', 'vikram');
  assert.deepEqual(sim.conceptsMastered, ['unity_of_command']);
  assert.equal(sim.lessonStage, 'debrief');
  assert.equal(sim.lessonDebrief?.lessonNumber, 1);

  // Clock must stay paused while reading Debrief Card
  stepSimulation(sim, 0.1);
  assert.equal(sim.minuteOfDay, minBefore);

  // Advance to Lesson 2: Division of Work
  advanceAfterLessonDebrief(sim, true);
  assert.equal(sim.activeConceptIndex, 1);
  assert.equal(sim.lessonStage, 'briefing');
  beginLessonPractice(sim);
  const commsTask = sim.tasks.find((t) => t.requiredSkill === 'comms')!;
  assignTaskToEmployee(sim, commsTask.id, 'sonia', 'player');
  assert.equal(sim.conceptsMastered.length, 2);
  assert.equal(sim.lessonDebrief?.conceptId, 'division_of_work');

  // Advance to Lesson 3: Formal vs. Informal Org
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.activeConceptIndex, 2);
  assert.equal(sim.lessonStage, 'practicing');
  recordShadowOrgDiscovery(sim, true);
  assert.equal(sim.conceptsMastered.length, 3);
  assert.equal(sim.lessonDebrief?.conceptId, 'formal_vs_informal');

  // Advance to Lesson 4: Scalar Chain & Gang Plank
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.activeConceptIndex, 3);
  toggleGangPlank(sim, 'gp_eng_prod');
  assert.equal(sim.conceptsMastered.length, 4);
  assert.equal(sim.lessonDebrief?.conceptId, 'scalar_chain_gang_plank');

  // Advance to Lesson 5: Grapevine & Esprit de Corps
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.activeConceptIndex, 4);
  callAllHandsHuddle(sim);
  assert.equal(sim.conceptsMastered.length, 5);
  assert.equal(sim.lessonDebrief?.conceptId, 'grapevine_esprit');

  // Advance to Lesson 6: Delegation & Span of Control
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.activeConceptIndex, 5);
  assert.equal(recordManagerSpanInspected(sim, 'priya'), true);
  assert.equal(sim.conceptsMastered.length, 6);
  assert.equal(sim.lessonDebrief?.conceptId, 'delegation_span');

  // Advance to Lesson 7: Motivation, Equity & Order
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.activeConceptIndex, 6);
  sendEmployeeToBreak(sim, 'rohan');
  assert.equal(sim.conceptsMastered.length, 7);
  assert.equal(sim.lessonDebrief?.conceptId, 'motivation_layout');

  // Completing Lesson 7 transitions cleanly to completed_all
  advanceAfterLessonDebrief(sim, false);
  assert.equal(sim.lessonStage, 'completed_all');
  assert.equal(sim.lessonDebrief, null);
});

test('6:00 PM pauses with End-of-Day Executive Summary, deducts payroll & upkeep, and waits for startNextDay', () => {
  const sim = createSimulationState();
  const startingBudget = sim.budget;
  setSimulationSpeed(sim, 2);

  // Run enough ticks to cross 6:00 PM on Day 1
  for (let i = 0; i < 1000; i++) {
    stepSimulation(sim, 0.05);
  }

  // Must remain paused on Day 1 at 18:00 with pendingDailySummary populated!
  assert.equal(sim.day, 1);
  assert.equal(sim.minuteOfDay, 1080);
  assert.ok(sim.pendingDailySummary, 'Expected End-of-Day summary popup at 6:00 PM');
  assert.equal(sim.pendingDailySummary.dayCompleted, 1);
  assert.equal(sim.pendingDailySummary.nextDay, 2);
  assert.equal(sim.pendingDailySummary.payrollExpense, DAILY_STAFF_PAYROLL);
  assert.equal(
    sim.pendingDailySummary.deskUpkeepExpense,
    sim.desks.length * DAILY_DESK_UPKEEP
  );

  // Additional stepSimulation calls must NOT auto-advance day while summary is open
  const budgetWhilePaused = sim.budget;
  stepSimulation(sim, 0.05);
  assert.equal(sim.day, 1);
  assert.equal(sim.budget, budgetWhilePaused);

  // Operating burn keeps budget tight compared to idle starting cash + modest routine revenue
  assert.ok(
    sim.budget < startingBudget + 600,
    `Expected daily payroll & desk upkeep to prevent runaway idle cash (got $${sim.budget})`
  );

  // Clicking Start Day 2 cleanly advances clock to Day 2 09:00 AM and spawns Day 2 priority work
  assert.equal(startNextDay(sim), true);
  assert.equal(sim.pendingDailySummary, null);
  assert.equal(sim.day, 2);
  assert.equal(sim.minuteOfDay, 540);
  assert.ok(
    sim.tasks.some((t) => t.title === 'Cross-Wing Security Signoff' && t.priority === 'priority'),
    'Expected Day 2 signature Priority deliverable to arrive'
  );
});

test('Priority deliverables wait in queue for player assignment and Launch Early finishes at 100%', () => {
  const sim = createSimulationState();
  const priorityBefore = sim.tasks.filter((t) => t.priority === 'priority' && t.status === 'queued');
  assert.ok(priorityBefore.length >= 1, 'Expected at least 1 priority launch deliverable in starting queue');
  const initialPriorityIds = new Set(priorityBefore.map((t) => t.id));

  // Run half of Day 1 without player intervention
  setSimulationSpeed(sim, 1);
  for (let i = 0; i < 600; i++) {
    stepSimulation(sim, 0.05);
  }

  // Initial queued priority deliverables must still be queued (not auto-assigned on autopilot!)
  for (const pid of initialPriorityIds) {
    const task = sim.tasks.find((t) => t.id === pid)!;
    assert.equal(
      task.status,
      'queued',
      `Priority deliverable "${task.title}" should wait for player instead of auto-assigning`
    );
    assert.equal(task.assignedToId, null);
  }

  // Early launch only unlocks at 100% readiness
  assert.equal(triggerEarlyLaunch(sim), false);
  sim.metrics.launchReadiness = 100;
  assert.equal(triggerEarlyLaunch(sim), true);
  assert.equal(sim.sprintEnded, true);
});
