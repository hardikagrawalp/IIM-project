import {
  COACHING_COST,
  createInitialDesks,
  createInitialEmployees,
  createInitialGangPlanks,
  createInitialRelationships,
  createInitialTasks,
  DAILY_DESK_UPKEEP,
  DAILY_STAFF_PAYROLL,
  DEPARTMENTS,
  DESK_COST,
  GANGPLANK_COST,
  getRoomAtTile,
  GRID_COLS,
  GRID_ROWS,
  HUDDLE_COST,
  isDepartmentRoom,
  LOUNGE_BOUNDS,
  MEETING_ROOM_BOUNDS,
  MISSED_TASK_PENALTY,
  TASK_POOL,
} from './roster';
import { MANAGEMENT_CONCEPTS } from './concepts';
import {
  CompanyMetrics,
  ConceptId,
  DailySummaryReport,
  DepartmentId,
  Desk,
  Employee,
  GangPlankBridge,
  LiveChallenge,
  OfficeTask,
  Relationship,
  SimSpeed,
  SimulationState,
  SprintAutopsyReport,
  ViewLens,
} from './types';

export const SIM_STORAGE_KEY = 'shadow_office_iso_sim_v1';

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

// Deterministic Linear Congruential Generator so simulation replays predictably
function nextRand(state: SimulationState): number {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

export function getRelationship(
  relationships: Relationship[],
  idA: string,
  idB: string
): Relationship | undefined {
  return relationships.find(
    (r) => (r.a === idA && r.b === idB) || (r.a === idB && r.b === idA)
  );
}

export function upsertRelationship(
  relationships: Relationship[],
  idA: string,
  idB: string,
  trustDelta: number,
  frictionDelta: number,
  simTime: number
): void {
  if (idA === idB) return;
  let rel = getRelationship(relationships, idA, idB);
  if (!rel) {
    rel = {
      id: `rel_${idA}_${idB}`,
      a: idA,
      b: idB,
      trust: 45,
      friction: 15,
      interactions: 0,
      lastInteractionTime: simTime,
    };
    relationships.push(rel);
  }
  rel.trust = clamp(rel.trust + trustDelta);
  rel.friction = clamp(rel.friction + frictionDelta);
  rel.interactions += 1;
  rel.lastInteractionTime = simTime;
}

export function hasActiveGangPlank(
  gangPlanks: GangPlankBridge[],
  deptA: DepartmentId,
  deptB: DepartmentId
): boolean {
  if (deptA === deptB) return true;
  return gangPlanks.some(
    (g) =>
      g.active &&
      ((g.deptA === deptA && g.deptB === deptB) ||
        (g.deptA === deptB && g.deptB === deptA))
  );
}

function addFloatingEffect(
  state: SimulationState,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  state.effects.push({
    id: `fx_${Math.floor(state.totalSimSeconds * 100)}_${state.effects.length}`,
    x,
    y,
    text,
    color,
    age: 0,
    duration: 2.2,
  });
  if (state.effects.length > 28) {
    state.effects.shift();
  }
}

function logTheory(
  state: SimulationState,
  id: string,
  concept: string,
  summary: string,
  positive: boolean
): void {
  if (state.theoryLog.some((t) => t.id === id)) return;
  state.theoryLog.unshift({
    id,
    concept,
    summary,
    day: state.day,
    positive,
  });
  if (state.theoryLog.length > 18) {
    state.theoryLog.pop();
  }
}

export function getActiveLessonDefinition(state: SimulationState) {
  if (
    state.activeConceptIndex < 0 ||
    state.activeConceptIndex >= MANAGEMENT_CONCEPTS.length
  ) {
    return null;
  }
  return MANAGEMENT_CONCEPTS[state.activeConceptIndex];
}

/**
 * Strictly 1-by-1, player-only concept completion guard.
 * Background automation ('auto') and out-of-order actions NEVER skip or credit concepts.
 */
function completeActiveLesson(
  state: SimulationState,
  conceptId: ConceptId,
  source: 'player' | 'auto',
  opts: {
    headline: string;
    whatHappened: string;
  }
): boolean {
  if (source !== 'player') return false;
  if (state.lessonStage !== 'practicing') return false;
  const activeLesson = getActiveLessonDefinition(state);
  if (!activeLesson || activeLesson.id !== conceptId) return false;

  if (!state.conceptsDiscovered.includes(conceptId)) {
    state.conceptsDiscovered.push(conceptId);
  }
  if (!state.conceptsMastered.includes(conceptId)) {
    state.conceptsMastered.push(conceptId);
  }
  if (!state.dayConceptsMastered.includes(conceptId)) {
    state.dayConceptsMastered.push(conceptId);
  }

  state.lessonStage = 'debrief';
  state.lessonDebrief = {
    conceptId,
    lessonNumber: activeLesson.lessonNumber,
    headline: opts.headline,
    whatHappened: opts.whatHappened,
    takeaway: activeLesson.realWorldTakeaway,
  };
  state.latestInsight = null;
  return true;
}

export function openLessonBriefing(state: SimulationState): boolean {
  const activeLesson = getActiveLessonDefinition(state);
  if (!activeLesson) return false;
  state.lessonGuideHidden = false;
  state.lessonDebrief = null;
  state.lessonStage = 'briefing';
  if (!state.conceptsDiscovered.includes(activeLesson.id)) {
    state.conceptsDiscovered.push(activeLesson.id);
  }
  return true;
}

export function beginLessonPractice(state: SimulationState): void {
  if (state.lessonStage === 'briefing') {
    state.lessonStage = 'practicing';
  }
}

export function advanceAfterLessonDebrief(
  state: SimulationState,
  openNextBriefing = true
): void {
  if (state.lessonStage !== 'debrief') return;
  state.lessonDebrief = null;
  state.activeConceptIndex += 1;

  if (state.activeConceptIndex >= MANAGEMENT_CONCEPTS.length) {
    state.lessonStage = 'completed_all';
    return;
  }

  const nextLesson = MANAGEMENT_CONCEPTS[state.activeConceptIndex];
  if (nextLesson && !state.conceptsDiscovered.includes(nextLesson.id)) {
    state.conceptsDiscovered.push(nextLesson.id);
  }
  state.lessonStage = openNextBriefing ? 'briefing' : 'practicing';
}

export function setLessonGuideHidden(state: SimulationState, hidden: boolean): void {
  state.lessonGuideHidden = hidden;
  if (hidden && state.lessonStage === 'briefing') {
    state.lessonStage = 'practicing';
  }
}

export function restartConceptLessons(state: SimulationState): void {
  state.activeConceptIndex = 0;
  state.lessonStage = 'briefing';
  state.lessonDebrief = null;
  state.lessonGuideHidden = false;
  state.conceptsMastered = [];
  state.conceptsDiscovered = [MANAGEMENT_CONCEPTS[0].id];
  state.latestInsight = null;
}

export function recordShadowOrgDiscovery(
  state: SimulationState,
  inspectedHub = false,
  employeeId?: string
): boolean {
  if (!inspectedHub) return false;
  const hub =
    (employeeId ? state.employees.find((e) => e.id === employeeId) : undefined) ??
    state.employees.find((e) => e.id === 'tariq');
  if (hub) {
    addFloatingEffect(state, hub.x, hub.y, 'Informal Leader Mapped!', '#D4A359');
    logTheory(
      state,
      `shadow_hub_${hub.id}`,
      'Formal vs. Informal Organisation',
      `You confirmed ${hub.name} (${Math.round(hub.informalInfluence)} Influence vs. ${hub.formalAuthority} Authority) as a key informal hub on the floor.`,
      true
    );
  }
  return completeActiveLesson(state, 'formal_vs_informal', 'player', {
    headline: 'Formal vs. Informal Org Mastered',
    whatHappened: hub
      ? `You identified ${hub.name} (${Math.round(hub.informalInfluence)} Shadow Influence vs. ${hub.formalAuthority} Formal Authority) as an informal connector whose trust network shapes the office.`
      : 'You uncovered the hidden Shadow Organisation—spotting how informal hubs like Tariq (94 Influence) and Sonia (84 Influence) connect the office far beyond their official titles.',
  });
}

export function recordManagerSpanInspected(
  state: SimulationState,
  managerId: string
): boolean {
  const mgr = state.employees.find((e) => e.id === managerId && e.isManager);
  if (!mgr) return false;
  const directReports = state.employees.filter((e) => e.managerId === mgr.id);
  const statusText =
    directReports.length <= 4
      ? `a healthy Span of Control (${directReports.length}/4 direct reports), letting them delegate routine work without overload.`
      : `an overloaded Span of Control (${directReports.length} direct reports — over the 4-person limit), which spikes supervision stress.`;
  addFloatingEffect(
    state,
    mgr.x,
    mgr.y,
    `Span Reviewed (${directReports.length}/4)`,
    directReports.length <= 4 ? '#34D399' : '#F59E0B'
  );
  logTheory(
    state,
    `span_review_${mgr.id}`,
    'Delegation & Span of Control',
    `You reviewed ${mgr.name}’s span of control (${directReports.length}/4 direct reports) and confirmed delegation capacity.`,
    directReports.length <= 4
  );
  return completeActiveLesson(state, 'delegation_span', 'player', {
    headline: 'Delegation & Span of Control Reviewed',
    whatHappened: `You reviewed and approved ${mgr.name}’s team structure—they oversee ${statusText}`,
  });
}

export function dismissLatestInsight(state: SimulationState): void {
  state.latestInsight = null;
}

function ensureChallenge(
  state: SimulationState,
  challenge: Omit<LiveChallenge, 'createdAtDay' | 'resolved'>
): void {
  const existing = state.challenges.find(
    (c) => c.id === challenge.id && !c.resolved
  );
  if (existing) return;
  state.challenges.unshift({
    ...challenge,
    createdAtDay: state.day,
    resolved: false,
  });
}

function resolveChallenge(state: SimulationState, id: string): void {
  const ch = state.challenges.find((c) => c.id === id && !c.resolved);
  if (ch) {
    ch.resolved = true;
  }
}

export function recomputeDualCommandFlags(state: SimulationState): void {
  const byId = new Map(state.employees.map((e) => [e.id, e]));
  let anyConflict = false;

  for (const emp of state.employees) {
    let conflict = false;
    if (emp.managerId) {
      const mgr = byId.get(emp.managerId);
      // Cross-department reporting without a Gang Plank causes Unity of Command clash with floor head
      if (
        mgr &&
        mgr.department !== emp.department &&
        !hasActiveGangPlank(state.gangPlanks, mgr.department, emp.department)
      ) {
        conflict = true;
      }
    }
    // Check if employee's active task belongs to a different department without Gang Plank
    if (emp.activeTaskId) {
      const task = state.tasks.find((t) => t.id === emp.activeTaskId);
      if (
        task &&
        task.department !== emp.department &&
        !hasActiveGangPlank(state.gangPlanks, task.department, emp.department)
      ) {
        conflict = true;
        task.crossDeptBlocked = true;
      } else if (task) {
        task.crossDeptBlocked = false;
      }
    }
    emp.dualCommandWarning = conflict;
    if (conflict) anyConflict = true;
  }

  if (anyConflict) {
    const affected = state.employees
      .filter((e) => e.dualCommandWarning)
      .map((e) => e.id);
    ensureChallenge(state, {
      id: 'ch_dual_command',
      kind: 'dual_command',
      title: 'Unity of Command Clash',
      description:
        'An employee is receiving conflicting oversight across two departments, causing stress and rework.',
      theoryConcept: 'Fayol: Unity of Command',
      affectedEmployeeIds: affected,
      severity: 'high',
      resolutionHint:
        'Click the flagged employee and align their Formal Manager to their department, drag them to their manager’s wing, or open a Gang Plank.',
    });
  } else {
    resolveChallenge(state, 'ch_dual_command');
  }
}

export function recomputeCompanyMetrics(state: SimulationState): CompanyMetrics {
  const emps = state.employees;
  const avgProd = emps.reduce((s, e) => s + e.productivity, 0) / emps.length;
  const avgMorale = emps.reduce((s, e) => s + e.morale, 0) / emps.length;
  const avgTrust =
    state.relationships.length > 0
      ? state.relationships.reduce((s, r) => s + r.trust, 0) / state.relationships.length
      : 55;
  const avgFriction =
    state.relationships.length > 0
      ? state.relationships.reduce((s, r) => s + r.friction, 0) / state.relationships.length
      : 20;

  const activeRumours = emps.filter((e) => e.hasRumour).length;
  const activeGangPlanks = state.gangPlanks.filter((g) => g.active).length;
  const dualConflicts = emps.filter((e) => e.dualCommandWarning).length;

  const communication = clamp(
    52 +
      (avgTrust - 50) * 0.55 +
      activeGangPlanks * 7 -
      activeRumours * 4.5 -
      dualConflicts * 6
  );

  const trust = clamp(avgTrust - avgFriction * 0.22 + (avgMorale - 55) * 0.25);

  const metrics: CompanyMetrics = {
    productivity: Math.round(clamp(avgProd)),
    trust: Math.round(trust),
    communication: Math.round(communication),
    morale: Math.round(clamp(avgMorale)),
    launchReadiness: Math.round(clamp(state.metrics.launchReadiness)),
  };

  state.metrics = metrics;
  return metrics;
}

export function createSimulationState(): SimulationState {
  const desks = createInitialDesks();
  const employees = createInitialEmployees(desks);
  const relationships = createInitialRelationships();
  const tasks = createInitialTasks();
  const gangPlanks = createInitialGangPlanks();

  // Pre-assign 3 tasks so the office is visibly active on frame 1!
  tasks[0].assignedToId = 'rohan';
  tasks[0].status = 'in_progress';
  employees.find((e) => e.id === 'rohan')!.activeTaskId = tasks[0].id;

  tasks[1].assignedToId = 'maya';
  tasks[1].status = 'in_progress';
  employees.find((e) => e.id === 'maya')!.activeTaskId = tasks[1].id;

  tasks[2].assignedToId = 'priya';
  tasks[2].status = 'in_progress';
  employees.find((e) => e.id === 'priya')!.activeTaskId = tasks[2].id;

  const state: SimulationState = {
    day: 1,
    maxDays: 5,
    minuteOfDay: 540, // 09:00 AM
    totalSimSeconds: 0,
    speed: 1,
    budget: 3600,
    metrics: {
      productivity: 68,
      trust: 58,
      communication: 54,
      morale: 64,
      launchReadiness: 18,
    },
    desks,
    employees,
    relationships,
    tasks,
    challenges: [],
    gangPlanks,
    effects: [],
    theoryLog: [
      {
        id: 'theory_init',
        concept: 'Formal vs. Informal Organisation',
        summary:
          'Toggle the Formal and Shadow overlays to see how Tariq (94 Influence) and Sonia (84 Influence) shape communication far beyond their formal titles.',
        day: 1,
        positive: true,
      },
    ],
    conceptsDiscovered: ['unity_of_command'],
    conceptsMastered: [],
    latestInsight: null,
    activeConceptIndex: 0,
    lessonStage: 'practicing',
    lessonDebrief: null,
    lessonGuideHidden: false,
    nextTaskSpawnTimer: 16,
    tasksCompleted: 0,
    tasksMissed: 0,
    rumoursCleared: 0,
    huddleCooldown: 0,
    sprintEnded: false,
    dayStartLaunch: 18,
    dayStartMorale: 65,
    dayStartTrust: 62,
    dayRevenue: 0,
    dayActionSpend: 0,
    dayTasksCompleted: 0,
    dayTasksMissed: 0,
    dayConceptsMastered: [],
    autoDelegationsToday: {},
    pendingDailySummary: null,
    rngSeed: 133742,
  };

  recomputeDualCommandFlags(state);
  recomputeCompanyMetrics(state);
  state.dayStartLaunch = state.metrics.launchReadiness;
  state.dayStartMorale = state.metrics.morale;
  state.dayStartTrust = state.metrics.trust;
  return state;
}

export function formatSimClock(day: number, minuteOfDay: number): string {
  const totalMins = Math.floor(minuteOfDay);
  const hrs24 = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const suffix = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `Day ${day} · ${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function setSimulationSpeed(state: SimulationState, speed: SimSpeed): void {
  state.speed = speed;
}

export function moveEmployeeToDesk(
  state: SimulationState,
  employeeId: string,
  targetDeskId: string
): boolean {
  const emp = state.employees.find((e) => e.id === employeeId);
  const targetDesk = state.desks.find((d) => d.id === targetDeskId);
  if (!emp || !targetDesk) return false;
  if (emp.deskId === targetDeskId) return false;

  const oldDesk = state.desks.find((d) => d.id === emp.deskId);
  const previousOccupantId = targetDesk.occupantId;

  if (previousOccupantId && oldDesk) {
    // Swap two employees cleanly
    const other = state.employees.find((e) => e.id === previousOccupantId);
    if (other) {
      other.deskId = oldDesk.id;
      other.department = oldDesk.department;
      other.x = oldDesk.gx;
      other.y = oldDesk.gy;
      other.targetX = oldDesk.gx;
      other.targetY = oldDesk.gy;
      other.activity = 'working';
      oldDesk.occupantId = other.id;
    }
  } else if (oldDesk) {
    oldDesk.occupantId = null;
  }

  targetDesk.occupantId = emp.id;
  emp.deskId = targetDesk.id;
  const changedDept = emp.department !== targetDesk.department;
  emp.department = targetDesk.department;
  emp.x = targetDesk.gx;
  emp.y = targetDesk.gy;
  emp.targetX = targetDesk.gx;
  emp.targetY = targetDesk.gy;
  emp.activity = 'working';
  emp.activityTimer = 7;

  // Check if moving aligned them with their formal manager!
  if (changedDept && emp.managerId) {
    const mgr = state.employees.find((m) => m.id === emp.managerId);
    if (mgr && mgr.department === emp.department) {
      emp.stress = clamp(emp.stress - 14);
      emp.morale = clamp(emp.morale + 10);
      addFloatingEffect(state, emp.x, emp.y, 'Unity of Command Restored!', '#34D399');
      logTheory(
        state,
        `unity_fixed_${emp.id}`,
        'Unity of Command (Fayol)',
        `Relocating ${emp.name} into ${DEPARTMENTS[emp.department].shortName} aligned their physical team with their formal manager.`,
        true
      );
      completeActiveLesson(state, 'unity_of_command', 'player', {
        headline: 'Unity of Command Restored!',
        whatHappened: `Relocating ${emp.name} into ${DEPARTMENTS[emp.department].shortName} aligned their workspace with their direct manager (${mgr.name}), dropping stress immediately.`,
      });
    }
  }

  // Proximity bonus: build immediate rapport with nearby deskmates
  for (const peer of state.employees) {
    if (peer.id === emp.id) continue;
    const dist = Math.hypot(peer.x - emp.x, peer.y - emp.y);
    if (dist <= 2.6) {
      upsertRelationship(state.relationships, emp.id, peer.id, 5, -3, state.totalSimSeconds);
    }
  }

  addFloatingEffect(
    state,
    emp.x,
    emp.y,
    `Moved to ${DEPARTMENTS[emp.department].shortName}`,
    '#93C5FD'
  );
  recomputeDualCommandFlags(state);
  recomputeCompanyMetrics(state);
  return true;
}

export function canPlaceDeskAtTile(state: SimulationState, gx: number, gy: number): boolean {
  if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return false;
  const room = getRoomAtTile(gx, gy);
  if (!isDepartmentRoom(room)) return false;
  // Keep outer aisle / wall clearance tidy and disallow overlapping existing desks
  const occupied = state.desks.some((d) => d.gx === gx && d.gy === gy);
  if (occupied) return false;
  // Leave bottom border corridor y=5 and y=11 open for walking paths
  if (gy === 5 || gy === 11 || gx === 6 || gx === 11) return false;
  return true;
}

export function placeDeskAtTile(state: SimulationState, gx: number, gy: number): Desk | null {
  if (state.budget < DESK_COST) return null;
  if (!canPlaceDeskAtTile(state, gx, gy)) return null;
  const room = getRoomAtTile(gx, gy);
  if (!isDepartmentRoom(room)) return null;

  state.budget -= DESK_COST;
  state.dayActionSpend += DESK_COST;
  const newDesk: Desk = {
    id: `desk_custom_${state.desks.length + 1}`,
    gx,
    gy,
    department: room,
    occupantId: null,
    level: 1,
  };
  state.desks.push(newDesk);
  addFloatingEffect(state, gx, gy, `-$${DESK_COST} New Desk`, '#D4A359');
  logTheory(
    state,
    'theory_workspace_design',
    'Order & Physical Layout (Fayol)',
    `Expanding ${DEPARTMENTS[room].shortName} with dedicated workstations reduces congestion and enables team co-location.`,
    true
  );
  completeActiveLesson(state, 'motivation_layout', 'player', {
    headline: 'Order & Workspace Design Applied',
    whatHappened: `Adding a dedicated workstation in ${DEPARTMENTS[room].shortName} improves floor order and lets you seat collaborators closer together.`,
  });
  return newDesk;
}

export function assignTaskToEmployee(
  state: SimulationState,
  taskId: string,
  employeeId: string,
  source: 'player' | 'auto' = 'player'
): boolean {
  const task = state.tasks.find((t) => t.id === taskId);
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!task || !emp || task.status === 'completed' || task.status === 'missed') {
    return false;
  }

  // Unassign previous owner if any
  if (task.assignedToId && task.assignedToId !== employeeId) {
    const prev = state.employees.find((e) => e.id === task.assignedToId);
    if (prev && prev.activeTaskId === task.id) {
      prev.activeTaskId = null;
      prev.workload = clamp(prev.workload - 24);
    }
  }

  // If employee already had a task, return old task to queue
  if (emp.activeTaskId && emp.activeTaskId !== task.id) {
    const oldTask = state.tasks.find((t) => t.id === emp.activeTaskId);
    if (oldTask && oldTask.status === 'in_progress') {
      oldTask.assignedToId = null;
      oldTask.status = 'queued';
    }
  }

  task.assignedToId = emp.id;
  task.status = 'in_progress';
  emp.activeTaskId = task.id;
  emp.workload = clamp(emp.workload + 22);

  // Send employee back to desk to work on it
  const desk = state.desks.find((d) => d.id === emp.deskId);
  if (desk) {
    emp.targetX = desk.gx;
    emp.targetY = desk.gy;
    emp.activity = Math.hypot(emp.x - desk.gx, emp.y - desk.gy) > 0.35 ? 'walking' : 'working';
  }

  // Division of Work feedback
  const skillMatch = emp.skills.includes(task.requiredSkill);
  if (skillMatch) {
    addFloatingEffect(state, emp.x, emp.y, 'Skill Match! +45% Speed', '#34D399');
    logTheory(
      state,
      'theory_division_of_work',
      'Division of Work (Fayol)',
      `Assigning "${task.title}" to ${emp.name} leverages specialized skill alignment for faster, lower-stress delivery.`,
      true
    );
    completeActiveLesson(state, 'division_of_work', source, {
      headline: 'Division of Work: +45% Speed!',
      whatHappened: `You matched "${task.title}" to specialist ${emp.name}, boosting delivery speed by +45% with less stress.`,
    });
  } else {
    emp.stress = clamp(emp.stress + 8);
    addFloatingEffect(state, emp.x, emp.y, 'Skill Mismatch (Slower)', '#F59E0B');
    logTheory(
      state,
      'theory_skill_mismatch',
      'Division of Work Violation',
      `${emp.name} lacks the core skill for "${task.title}", slowing output and adding stress.`,
      false
    );
  }

  recomputeDualCommandFlags(state);
  recomputeCompanyMetrics(state);
  return true;
}

export function reassignEmployeeManager(
  state: SimulationState,
  employeeId: string,
  newManagerId: string | null
): boolean {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return false;
  if (newManagerId === employeeId) return false;
  if (newManagerId !== null && !state.employees.some((e) => e.id === newManagerId)) {
    return false;
  }

  const prevManagerId = emp.managerId;
  emp.managerId = newManagerId;

  // Check Span of Control for the new manager
  if (newManagerId) {
    const directReports = state.employees.filter((e) => e.managerId === newManagerId);
    const mgr = state.employees.find((e) => e.id === newManagerId)!;
    if (directReports.length > 4) {
      mgr.stress = clamp(mgr.stress + 12);
      addFloatingEffect(state, mgr.x, mgr.y, 'Span of Control Overloaded!', '#F87171');
      logTheory(
        state,
        'theory_span_overload',
        'Span of Control & Delegation',
        `${mgr.name} now oversees ${directReports.length} direct reports—excessive span of control slows supervision.`,
        false
      );
      completeActiveLesson(state, 'delegation_span', 'player', {
        headline: 'Span of Control Limit Experienced',
        whatHappened: `${mgr.name} now oversees ${directReports.length} direct reports (above the healthy 4-person span), causing supervision stress to spike.`,
      });
    } else if (mgr.department === emp.department) {
      emp.stress = clamp(emp.stress - 14);
      emp.morale = clamp(emp.morale + 10);
      upsertRelationship(state.relationships, emp.id, mgr.id, 10, -14, state.totalSimSeconds);
      addFloatingEffect(state, emp.x, emp.y, 'Clear Chain of Command!', '#34D399');
      if (prevManagerId && prevManagerId !== newManagerId) {
        logTheory(
          state,
          `unity_reassigned_${emp.id}`,
          'Unity of Command (Fayol)',
          `Reassigning ${emp.name} to ${mgr.name} eliminated conflicting cross-department directives.`,
          true
        );
        completeActiveLesson(state, 'unity_of_command', 'player', {
          headline: 'Unity of Command Restored!',
          whatHappened: `${emp.name} now reports solely to ${mgr.name} in ${DEPARTMENTS[mgr.department].shortName}, ending conflicting cross-department orders and cutting stress.`,
        });
      }
      completeActiveLesson(state, 'delegation_span', 'player', {
        headline: 'Span of Control Balanced',
        whatHappened: `${mgr.name} now manages ${directReports.length}/4 direct reports—a healthy span of control that enables clean delegation.`,
      });
    }
  }

  recomputeDualCommandFlags(state);
  recomputeCompanyMetrics(state);
  return true;
}

export function toggleGangPlank(state: SimulationState, bridgeId: string): boolean {
  const bridge = state.gangPlanks.find((g) => g.id === bridgeId);
  if (!bridge) return false;

  if (!bridge.active) {
    if (state.budget < GANGPLANK_COST) return false;
    state.budget -= GANGPLANK_COST;
    state.dayActionSpend += GANGPLANK_COST;
    bridge.active = true;

    // Boost trust between specialists across both bridged departments
    const groupA = state.employees.filter((e) => e.department === bridge.deptA);
    const groupB = state.employees.filter((e) => e.department === bridge.deptB);
    for (const a of groupA) {
      for (const b of groupB) {
        upsertRelationship(state.relationships, a.id, b.id, 8, -8, state.totalSimSeconds);
      }
    }

    logTheory(
      state,
      `gangplank_${bridge.id}`,
      'Scalar Chain & Fayol’s Gang Plank',
      `Opening a horizontal Gang Plank between ${DEPARTMENTS[bridge.deptA].shortName} and ${DEPARTMENTS[bridge.deptB].shortName} bypassed vertical bottlenecks.`,
      true
    );
    completeActiveLesson(state, 'scalar_chain_gang_plank', 'player', {
      headline: 'Fayol’s Gang Plank Activated!',
      whatHappened: `You linked ${DEPARTMENTS[bridge.deptA].shortName} and ${DEPARTMENTS[bridge.deptB].shortName} horizontally, letting peers coordinate directly without slow top-down approvals.`,
    });
    resolveChallenge(state, 'ch_dept_silo');
  } else {
    bridge.active = false;
  }

  recomputeDualCommandFlags(state);
  recomputeCompanyMetrics(state);
  return true;
}

export function sendEmployeeToBreak(state: SimulationState, employeeId: string): boolean {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return false;
  emp.activity = 'break';
  emp.targetX = LOUNGE_BOUNDS.x0 + 1 + (nextRand(state) * 2);
  emp.targetY = LOUNGE_BOUNDS.y0 + 1 + (nextRand(state) * 3);
  emp.activityTimer = 9;
  emp.bubbleText = 'Coffee break';
  emp.bubbleTone = 'positive';
  emp.bubbleTimer = 4;
  addFloatingEffect(state, emp.x, emp.y, 'Heading to Coffee Lounge', '#34D399');
  completeActiveLesson(state, 'motivation_layout', 'player', {
    headline: 'Motivation & Recovery Break',
    whatHappened: `Sending ${emp.name} to the Coffee Lounge recharges energy, lowers stress, and sparks positive informal trust.`,
  });
  return true;
}

export function coachEmployee(state: SimulationState, employeeId: string): boolean {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp || state.budget < COACHING_COST) return false;
  state.budget -= COACHING_COST;
  state.dayActionSpend += COACHING_COST;
  emp.stress = clamp(emp.stress - 22);
  emp.morale = clamp(emp.morale + 16);
  emp.hasRumour = false;
  emp.bubbleText = 'Felt heard!';
  emp.bubbleTone = 'positive';
  emp.bubbleTimer = 4;

  // Also ease friction with their manager or rivals
  for (const rel of state.relationships) {
    if (rel.a === emp.id || rel.b === emp.id) {
      rel.trust = clamp(rel.trust + 8);
      rel.friction = clamp(rel.friction - 12);
    }
  }

  addFloatingEffect(state, emp.x, emp.y, `-$${COACHING_COST} 1-on-1 Coaching`, '#34D399');
  logTheory(
    state,
    `coaching_${emp.id}`,
    'Employee Motivation & Equity',
    `Personal coaching lowered ${emp.name}’s stress and strengthened trust across their informal links.`,
    true
  );
  completeActiveLesson(state, 'motivation_layout', 'player', {
    headline: 'Employee Motivation & Equity',
    whatHappened: `Your 1-on-1 coaching lowered ${emp.name}’s stress by 22% and eased interpersonal friction across their relationships.`,
  });

  // Resolve burnout if no one is critically stressed anymore
  if (!state.employees.some((e) => e.stress >= 78)) {
    resolveChallenge(state, 'ch_burnout');
  }
  recomputeCompanyMetrics(state);
  return true;
}

export function callAllHandsHuddle(state: SimulationState): boolean {
  if (state.budget < HUDDLE_COST || state.huddleCooldown > 0) return false;
  state.budget -= HUDDLE_COST;
  state.dayActionSpend += HUDDLE_COST;
  state.huddleCooldown = 25;

  let cleared = 0;
  state.employees.forEach((emp, idx) => {
    if (emp.hasRumour) {
      emp.hasRumour = false;
      cleared += 1;
    }
    emp.morale = clamp(emp.morale + 10);
    emp.stress = clamp(emp.stress - 10);
    emp.activity = 'meeting';
    emp.activityTimer = 7.5;
    // Arrange around glass meeting room table
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    emp.targetX = MEETING_ROOM_BOUNDS.x0 + 0.7 + col * 1.1;
    emp.targetY = MEETING_ROOM_BOUNDS.y0 + 0.8 + row * 1.1;
    emp.bubbleText = 'Aligned!';
    emp.bubbleTone = 'positive';
    emp.bubbleTimer = 4.5;
  });

  // Improve cross-team trust across the office
  for (const rel of state.relationships) {
    rel.trust = clamp(rel.trust + 5);
    rel.friction = clamp(rel.friction - 7);
  }

  state.rumoursCleared += cleared;
  resolveChallenge(state, 'ch_rumour');
  resolveChallenge(state, 'ch_leadership_dispute');

  addFloatingEffect(
    state,
    MEETING_ROOM_BOUNDS.x0 + 1.5,
    MEETING_ROOM_BOUNDS.y0 + 2,
    cleared > 0
      ? `All-Hands Cleared ${cleared} Rumours!`
      : 'Esprit de Corps Boost!',
    '#D4A359'
  );
  logTheory(
    state,
    'theory_huddle_grapevine',
    'Esprit de Corps & Grapevine Management',
    'Open transparent town-hall communication starves grapevine rumours of ambiguity and unites departments.',
    true
  );
  completeActiveLesson(state, 'grapevine_esprit', 'player', {
    headline:
      cleared > 0
        ? 'Esprit de Corps: Rumours Cleared!'
        : 'Esprit de Corps Strengthened!',
    whatHappened:
      cleared > 0
        ? `Your transparent All-Hands Huddle cleared ${cleared} active rumour carrier(s), raised office morale, and lifted cross-wing trust.`
        : 'Gathering everyone in the Glass Boardroom replaced ambiguity with shared direction and lifted office-wide morale and trust.',
  });

  recomputeCompanyMetrics(state);
  return true;
}

function spawnNextTask(
  state: SimulationState,
  opts?: { forcePriority?: 'routine' | 'priority'; titleOverride?: string; dueToday?: boolean }
): OfficeTask | null {
  const activeCount = state.tasks.filter(
    (t) => t.status === 'queued' || t.status === 'in_progress'
  ).length;
  if (activeCount >= 6 && !opts?.forcePriority) return null;

  const idx = state.tasks.length % TASK_POOL.length;
  const bp = TASK_POOL[idx];
  const priority = opts?.forcePriority ?? bp.priority;
  const task: OfficeTask = {
    id: `task_${state.day}_${state.tasks.length + 1}`,
    title: opts?.titleOverride ?? bp.title,
    department: bp.department,
    requiredSkill: bp.requiredSkill,
    priority,
    difficulty: bp.difficulty,
    progress: 0,
    rewardBudget: bp.rewardBudget,
    launchValue: bp.launchValue,
    assignedToId: null,
    dueDay: opts?.dueToday ? state.day : Math.min(state.maxDays, state.day + 1),
    status: 'queued',
    crossDeptBlocked: false,
  };
  state.tasks.push(task);

  // Delegation mechanic: Department managers with manageable Span of Control (<=4)
  // auto-delegate ONLY routine tasks (max 1 per manager per day), keeping Priority
  // Launch Deliverables squarely in the player's hands so the game never runs on autopilot!
  if (priority === 'routine') {
    const manager = state.employees.find(
      (e) => e.isManager && e.department === task.department && e.stress < 68
    );
    if (manager && (state.autoDelegationsToday[manager.id] ?? 0) < 1) {
      const reports = state.employees.filter((e) => e.managerId === manager.id);
      if (reports.length <= 4) {
        const idleSpecialist = reports.find(
          (r) => !r.activeTaskId && r.skills.includes(task.requiredSkill) && r.stress < 68
        );
        if (idleSpecialist) {
          state.autoDelegationsToday[manager.id] =
            (state.autoDelegationsToday[manager.id] ?? 0) + 1;
          // Automatic routine delegation NEVER credits player concept mastery!
          assignTaskToEmployee(state, task.id, idleSpecialist.id, 'auto');
          addFloatingEffect(
            state,
            manager.x,
            manager.y,
            `Delegated routine task to ${idleSpecialist.name.split(' ')[0]}`,
            '#93C5FD'
          );
          logTheory(
            state,
            'theory_delegation',
            'Delegation & Decentralization',
            `${manager.name} delegated a routine ${DEPARTMENTS[task.department].shortName} task to ${idleSpecialist.name}, freeing you for priority launch decisions.`,
            true
          );
        }
      }
    }
  }
  return task;
}

function evaluateEmergentChallenges(state: SimulationState): void {
  // 1. Overwork / Burnout emergence (gentle ramp: only after someone genuinely hits high stress)
  const burntOut = state.employees.filter((e) => e.stress >= 76);
  if (burntOut.length > 0) {
    ensureChallenge(state, {
      id: 'ch_burnout',
      kind: 'burnout_risk',
      title: `Overload Alert: ${burntOut[0].name.split(' ')[0]}`,
      description: `${burntOut[0].name} is severely stressed (${Math.round(burntOut[0].stress)}%), dragging down productivity and risking errors.`,
      theoryConcept: 'Employee Motivation & Workload Balance',
      affectedEmployeeIds: burntOut.map((e) => e.id),
      severity: 'high',
      resolutionHint:
        'Tap the stressed employee to send them to the Coffee Lounge or run 1-on-1 Coaching ($250).',
    });
  } else {
    resolveChallenge(state, 'ch_burnout');
  }

  // 2. Paced Grapevine Rumour emergence: starts on Day 3+ (never spams Day 1/2 new players!)
  const rumourHolders = state.employees.filter((e) => e.hasRumour);
  if (
    rumourHolders.length === 0 &&
    state.day >= 3 &&
    state.rumoursCleared < 2 &&
    (state.metrics.morale < 72 || state.employees.some((e) => e.stress > 62))
  ) {
    const spark =
      state.employees.find((e) => e.trait === 'gossip') ??
      state.employees.find((e) => e.stress > 60);
    if (spark && nextRand(state) < 0.009) {
      spark.hasRumour = true;
      spark.bubbleText = 'Layoff rumour?!';
      spark.bubbleTone = 'rumour';
      spark.bubbleTimer = 5;
      addFloatingEffect(state, spark.x, spark.y, 'Grapevine Rumour Sparked!', '#F59E0B');
    }
  }

  if (rumourHolders.length >= 1) {
    ensureChallenge(state, {
      id: 'ch_rumour',
      kind: 'rumour_outbreak',
      title: `Grapevine Rumour (${rumourHolders.length} staff)`,
      description:
        'An unverified layoff rumour is spreading along informal social links, hurting morale and focus.',
      theoryConcept: 'Grapevine Communication (Cluster Chain)',
      affectedEmployeeIds: rumourHolders.map((e) => e.id),
      severity: rumourHolders.length >= 3 ? 'high' : 'medium',
      resolutionHint:
        'Call an All-Hands Huddle ($400) in Meetings to share clear facts, or coach affected informal hubs.',
    });
  } else {
    resolveChallenge(state, 'ch_rumour');
  }

  // 3. Cross-department Silo / Scalar Chain bottleneck (Day 2+ or immediately when blocked)
  const blockedTasks = state.tasks.filter((t) => t.crossDeptBlocked && t.status === 'in_progress');
  if (blockedTasks.length > 0) {
    ensureChallenge(state, {
      id: 'ch_dept_silo',
      kind: 'dept_silo',
      title: 'Scalar Chain Silo Delay',
      description:
        'Cross-department work is crawling through rigid vertical approvals.',
      theoryConcept: 'Scalar Chain & Gang Plank',
      affectedEmployeeIds: blockedTasks
        .map((t) => t.assignedToId)
        .filter((x): x is string => Boolean(x)),
      severity: 'medium',
      resolutionHint:
        'Open a Gang Plank Bridge ($300) between the two departments in Teams & Links.',
    });
  } else {
    resolveChallenge(state, 'ch_dept_silo');
  }

  // 4. Executive Leadership Dispute (Vikram vs Elena friction — paced to Day 4+)
  const execRel = getRelationship(state.relationships, 'vikram', 'elena');
  if (execRel && execRel.friction >= 72 && state.day >= 4) {
    ensureChallenge(state, {
      id: 'ch_leadership_dispute',
      kind: 'leadership_dispute',
      title: 'Executive Turf Friction',
      description:
        'High friction between Vikram (Engineering) and Elena (Product) is slowing cross-wing collaboration.',
      theoryConcept: 'Subordination of Individual Interest & Coordination',
      affectedEmployeeIds: ['vikram', 'elena'],
      severity: 'medium',
      resolutionHint:
        'Coach Vikram or Elena, open an Engineering–Product Gang Plank, or call an All-Hands Huddle.',
    });
  } else {
    resolveChallenge(state, 'ch_leadership_dispute');
  }
  // 5. Cash Flow Crunch (when operating reserves dip dangerously low after payroll)
  if (state.budget < 600) {
    ensureChallenge(state, {
      id: 'ch_budget_crunch',
      kind: 'budget_crunch',
      title: 'Cash Flow Crunch',
      description: `Operating reserves fell to $${state.budget.toLocaleString()}. Daily payroll & upkeep need steady deliverable revenue.`,
      theoryConcept: 'Resource Planning & Financial Discipline',
      affectedEmployeeIds: [],
      severity: state.budget < 0 ? 'high' : 'medium',
      resolutionHint:
        'Assign Priority deliverables to skill-matched specialists in Tasks to generate fast cash before 6:00 PM payroll.',
    });
  } else {
    resolveChallenge(state, 'ch_budget_crunch');
  }
}

function getTomorrowPreview(nextDay: number): { title: string; brief: string } {
  switch (nextDay) {
    case 2:
      return {
        title: 'Day 2: Cross-Wing Bottleneck & Scalar Chain',
        brief:
          'Priority integration work needs Engineering & Ops moving together. Open a Gang Plank bridge ($300) if cross-wing tasks slow down.',
      };
    case 3:
      return {
        title: 'Day 3: Grapevine Rumours & Client Demo Rush',
        brief:
          'Mid-sprint pressure fuels hallway speculation. Watch Sonia and Tariq on the Shadow Org overlay and keep cash ready for an All-Hands Huddle.',
      };
    case 4:
      return {
        title: 'Day 4: Scope Creep & Burnout Watch',
        brief:
          'Executive pressure ramps up workload across Engineering and Product. Balance specialist assignments with Coffee Breaks or 1-on-1 Coaching.',
      };
    default:
      return {
        title: 'Day 5: Zero-Hour Launch Cutover',
        brief:
          'Final day before Project Helios goes live at 6:00 PM. Clear all Priority deliverables, protect team morale, and finish above 75% Launch Readiness!',
      };
  }
}

export function startNextDay(state: SimulationState): boolean {
  if (!state.pendingDailySummary || state.sprintEnded) return false;

  state.pendingDailySummary = null;
  state.day += 1;
  state.minuteOfDay = 540;

  // Reset daily ledger trackers
  state.dayStartLaunch = state.metrics.launchReadiness;
  state.dayStartMorale = state.metrics.morale;
  state.dayStartTrust = state.metrics.trust;
  state.dayRevenue = 0;
  state.dayActionSpend = 0;
  state.dayTasksCompleted = 0;
  state.dayTasksMissed = 0;
  state.dayConceptsMastered = [];
  state.autoDelegationsToday = {};

  // Overnight recovery and return to desks
  for (const emp of state.employees) {
    emp.energy = clamp(emp.energy + 26);
    emp.stress = clamp(emp.stress - 9);
    const desk = state.desks.find((d) => d.id === emp.deskId);
    if (desk) {
      emp.targetX = desk.gx;
      emp.targetY = desk.gy;
      emp.activity = 'working';
      emp.activityTimer = 10 + nextRand(state) * 8;
    }
  }

  // Day-specific escalating operational twists so every day feels active and distinct
  if (state.day === 2) {
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Cross-Wing Security Signoff',
    });
    spawnNextTask(state, { forcePriority: 'routine' });
  } else if (state.day === 3) {
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Executive Client Demo Build',
    });
    // Spark mid-sprint rumour if trust or cash reserves aren't ironclad
    const sonia = state.employees.find((e) => e.id === 'sonia');
    if (sonia && (state.metrics.trust < 80 || state.budget < 1200)) {
      sonia.hasRumour = true;
      sonia.bubbleText = 'Heard budget cuts?';
      sonia.bubbleTone = 'rumour';
      sonia.bubbleTimer = 5;
    }
  } else if (state.day === 4) {
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Urgent Scope Creep Patch',
    });
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Keynote Telemetry Failover',
    });
    // Add executive crunch stress on two frontline specialists
    for (const id of ['dev', 'maya']) {
      const emp = state.employees.find((e) => e.id === id);
      if (emp) {
        emp.stress = clamp(emp.stress + 22);
        emp.bubbleText = 'Crunch time!';
        emp.bubbleTone = 'warning';
        emp.bubbleTimer = 4;
      }
    }
  } else if (state.day === 5) {
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Zero-Hour Helios Cutover',
      dueToday: true,
    });
    spawnNextTask(state, {
      forcePriority: 'priority',
      titleOverride: 'Live Partner Launch Go-No-Go',
      dueToday: true,
    });
  }

  addFloatingEffect(state, 7, 5, `Day ${state.day} Begins`, '#D4A359');
  evaluateEmergentChallenges(state);
  recomputeCompanyMetrics(state);
  return true;
}

export function triggerEarlyLaunch(state: SimulationState): boolean {
  if (state.sprintEnded || state.metrics.launchReadiness < 100) return false;
  state.pendingDailySummary = null;
  state.sprintEnded = true;
  state.speed = 0;
  recomputeCompanyMetrics(state);
  return true;
}

export function stepSimulation(state: SimulationState, rawDtSeconds: number): void {
  if (
    state.sprintEnded ||
    state.speed === 0 ||
    state.pendingDailySummary ||
    state.lessonStage === 'briefing' ||
    state.lessonStage === 'debrief'
  ) {
    return;
  }

  // Clamped dt so tab switches never skip days, while keeping 1x/2x/3x real-time pacing accurate on slower devices
  const dt = Math.min(rawDtSeconds, 0.2) * state.speed;
  state.totalSimSeconds += dt;
  if (state.huddleCooldown > 0) {
    state.huddleCooldown = Math.max(0, state.huddleCooldown - dt);
  }

  // Clock progression: 1 real second at 1x = 9 simulated minutes (60s per brisk workday)
  state.minuteOfDay += dt * 9;
  if (state.minuteOfDay >= 1080) {
    state.minuteOfDay = 1080;

    // 1. Check overdue tasks & assess SLA penalties
    let missedFinesToday = 0;
    for (const task of state.tasks) {
      if (
        (task.status === 'queued' || task.status === 'in_progress') &&
        task.dueDay <= state.day
      ) {
        task.status = 'missed';
        state.tasksMissed += 1;
        state.dayTasksMissed += 1;
        missedFinesToday += MISSED_TASK_PENALTY;
        state.budget -= MISSED_TASK_PENALTY;
        state.metrics.launchReadiness = clamp(state.metrics.launchReadiness - 5);
        if (task.assignedToId) {
          const owner = state.employees.find((e) => e.id === task.assignedToId);
          if (owner && owner.activeTaskId === task.id) {
            owner.activeTaskId = null;
            owner.morale = clamp(owner.morale - 8);
          }
        }
      }
    }

    // 2. Deduct daily staff payroll & desk upkeep so budget stays a genuine strategic constraint
    const payrollExpense = DAILY_STAFF_PAYROLL;
    const deskUpkeepExpense = state.desks.length * DAILY_DESK_UPKEEP;
    state.budget -= payrollExpense + deskUpkeepExpense;

    // Cash crunch morale sting if ending day in the red
    if (state.budget < 0) {
      for (const emp of state.employees) {
        emp.morale = clamp(emp.morale - 5);
        emp.stress = clamp(emp.stress + 5);
      }
    }

    recomputeCompanyMetrics(state);

    if (state.day >= state.maxDays) {
      state.sprintEnded = true;
      state.speed = 0;
      return;
    }

    // 3. Build End-of-Day Executive Summary and PAUSE until player clicks "Start Day X"
    const sortedProd = [...state.employees].sort((a, b) => b.productivity - a.productivity);
    const highestStress = [...state.employees].sort((a, b) => b.stress - a.stress)[0];
    const nextDay = state.day + 1;
    const preview = getTomorrowPreview(nextDay);
    const netCashFlow =
      state.dayRevenue -
      payrollExpense -
      deskUpkeepExpense -
      missedFinesToday -
      state.dayActionSpend;

    state.pendingDailySummary = {
      dayCompleted: state.day,
      nextDay,
      revenueEarned: state.dayRevenue,
      payrollExpense,
      deskUpkeepExpense,
      missedTaskFines: missedFinesToday,
      actionSpending: state.dayActionSpend,
      netCashFlow,
      endingBudget: state.budget,
      tasksCompletedToday: state.dayTasksCompleted,
      tasksMissedToday: state.dayTasksMissed,
      launchDelta: state.metrics.launchReadiness - state.dayStartLaunch,
      endingLaunch: state.metrics.launchReadiness,
      moraleDelta: state.metrics.morale - state.dayStartMorale,
      trustDelta: state.metrics.trust - state.dayStartTrust,
      conceptsMasteredToday: [...state.dayConceptsMastered],
      topPerformerName: sortedProd[0]?.name ?? 'Tariq Al-Mansoor',
      atRiskEmployeeName:
        highestStress && highestStress.stress >= 62 ? highestStress.name : null,
      tomorrowTitle: preview.title,
      tomorrowBrief: preview.brief,
      cashCrunchWarning: state.budget < 600,
    };
    return;
  }

  // Periodic task spawning (brisk enough to keep Priority inbox lively)
  state.nextTaskSpawnTimer -= dt;
  if (state.nextTaskSpawnTimer <= 0) {
    spawnNextTask(state);
    state.nextTaskSpawnTimer = 15;
  }

  // Update floating effects
  for (let i = state.effects.length - 1; i >= 0; i--) {
    state.effects[i].age += dt;
    if (state.effects[i].age >= state.effects[i].duration) {
      state.effects.splice(i, 1);
    }
  }

  // Update each of the 12 independent employees
  for (const emp of state.employees) {
    if (emp.bubbleTimer > 0) {
      emp.bubbleTimer = Math.max(0, emp.bubbleTimer - dt);
      if (emp.bubbleTimer === 0) emp.bubbleText = null;
    }

    // 1. Spatial movement along isometric grid
    const dx = emp.targetX - emp.x;
    const dy = emp.targetY - emp.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.08) {
      const moveSpeed = emp.stress > 75 ? 1.55 : 2.35;
      const step = Math.min(dist, moveSpeed * dt);
      emp.x += (dx / dist) * step;
      emp.y += (dy / dist) * step;
      emp.walkPhase += step * 5.2;
      emp.facing = dx >= 0 ? (dy >= 0 ? 'se' : 'ne') : dy >= 0 ? 'sw' : 'nw';
    } else {
      emp.x = emp.targetX;
      emp.y = emp.targetY;
      if (emp.activity === 'walking') {
        emp.activity = 'working';
      }
    }

    // 2. Activity & autonomous decision timer
    emp.activityTimer -= dt;
    const myDesk = state.desks.find((d) => d.id === emp.deskId);

    if (emp.activity === 'break') {
      emp.stress = clamp(emp.stress - dt * 5.5);
      emp.energy = clamp(emp.energy + dt * 6.5);
      emp.morale = clamp(emp.morale + dt * 3.2);
      // Lounge social interactions build cross-department informal trust!
      for (const other of state.employees) {
        if (other.id !== emp.id && other.activity === 'break' && Math.hypot(other.x - emp.x, other.y - emp.y) < 2.2) {
          if (nextRand(state) < dt * 0.45) {
            upsertRelationship(state.relationships, emp.id, other.id, 3, -2, state.totalSimSeconds);
            if (emp.hasRumour && !other.hasRumour) {
              other.hasRumour = true;
              other.bubbleText = 'Did you hear...?';
              other.bubbleTone = 'rumour';
              other.bubbleTimer = 4;
            }
          }
        }
      }
      if (emp.activityTimer <= 0 && myDesk) {
        emp.activity = 'walking';
        emp.targetX = myDesk.gx;
        emp.targetY = myDesk.gy;
        emp.activityTimer = 10 + nextRand(state) * 6;
      }
    } else if (emp.activity === 'meeting') {
      emp.morale = clamp(emp.morale + dt * 1.5);
      if (emp.activityTimer <= 0 && myDesk) {
        emp.activity = 'walking';
        emp.targetX = myDesk.gx;
        emp.targetY = myDesk.gy;
        emp.activityTimer = 9 + nextRand(state) * 6;
      }
    } else if (emp.activity === 'collaborating' || emp.activity === 'grapevine') {
      if (emp.activityTimer <= 0 && myDesk) {
        // Resolve interaction outcome with partner
        const partner = state.employees.find((p) => p.id === emp.chatPartnerId);
        if (partner) {
          const isRumourSpread = emp.hasRumour || partner.hasRumour;
          if (isRumourSpread) {
            emp.hasRumour = true;
            partner.hasRumour = true;
            partner.morale = clamp(partner.morale - 6);
            partner.bubbleText = 'Layoff rumour?!';
            partner.bubbleTone = 'rumour';
            partner.bubbleTimer = 4.5;
            upsertRelationship(state.relationships, emp.id, partner.id, 2, 1, state.totalSimSeconds);
          } else {
            upsertRelationship(state.relationships, emp.id, partner.id, 4, -3, state.totalSimSeconds);
            emp.morale = clamp(emp.morale + 3);
            partner.morale = clamp(partner.morale + 3);
            // Boost informal influence slightly for frequent connectors
            emp.informalInfluence = clamp(emp.informalInfluence + 0.6);
            if (emp.activeTaskId) {
              const t = state.tasks.find((tk) => tk.id === emp.activeTaskId);
              if (t && t.status === 'in_progress') {
                t.progress = Math.min(t.difficulty, t.progress + 8);
              }
            }
          }
        }
        emp.chatPartnerId = null;
        emp.activity = 'walking';
        emp.targetX = myDesk.gx;
        emp.targetY = myDesk.gy;
        emp.activityTimer = 9 + nextRand(state) * 7;
      }
    } else {
      // WORKING OR STRESSED AT DESK
      const workingOnTask = emp.activeTaskId
        ? state.tasks.find((t) => t.id === emp.activeTaskId && t.status === 'in_progress')
        : undefined;

      // Workload & stress calculation
      const targetWorkload = workingOnTask ? 72 + (emp.dualCommandWarning ? 20 : 0) : 34;
      emp.workload = clamp(emp.workload + (targetWorkload - emp.workload) * dt * 0.4);

      if (emp.dualCommandWarning) {
        emp.stress = clamp(emp.stress + dt * 2.1);
        emp.morale = clamp(emp.morale - dt * 1.4);
      } else if (workingOnTask) {
        emp.stress = clamp(emp.stress + dt * 0.75);
        emp.energy = clamp(emp.energy - dt * 0.65);
      } else {
        emp.stress = clamp(emp.stress - dt * 0.6);
      }

      if (emp.hasRumour) {
        emp.morale = clamp(emp.morale - dt * 0.9);
      }

      // Compute individual productivity from morale, stress, energy, and Unity of Command
      const stressPenalty = emp.stress > 65 ? (emp.stress - 65) * 0.95 : 0;
      const dualPenalty = emp.dualCommandWarning ? 18 : 0;
      const rumourPenalty = emp.hasRumour ? 10 : 0;
      emp.productivity = clamp(
        48 + emp.morale * 0.35 + emp.energy * 0.22 - stressPenalty - dualPenalty - rumourPenalty
      );

      if (emp.stress >= 78) {
        emp.activity = 'stressed';
      } else if (dist <= 0.1) {
        emp.activity = 'working';
      }

      // Advance assigned task if sitting at desk
      if (workingOnTask && dist <= 0.25) {
        const skillMultiplier = emp.skills.includes(workingOnTask.requiredSkill) ? 1.45 : 0.72;
        const gangPlankMult = workingOnTask.crossDeptBlocked ? 0.55 : 1.0;

        // Informal network collaboration bonus: nearby trusted peers speed up problem solving!
        let peerBonus = 1.0;
        for (const peer of state.employees) {
          if (peer.id === emp.id) continue;
          if (Math.hypot(peer.x - emp.x, peer.y - emp.y) <= 2.6) {
            const rel = getRelationship(state.relationships, emp.id, peer.id);
            if (rel && rel.trust >= 65) {
              peerBonus += 0.08;
            }
          }
        }

        const workRate =
          (emp.productivity / 100) * 6.8 * skillMultiplier * gangPlankMult * Math.min(1.24, peerBonus);
        workingOnTask.progress += workRate * dt;

        if (workingOnTask.progress >= workingOnTask.difficulty) {
          workingOnTask.progress = workingOnTask.difficulty;
          workingOnTask.status = 'completed';
          emp.activeTaskId = null;
          emp.morale = clamp(emp.morale + 7);
          emp.informalInfluence = clamp(emp.informalInfluence + 2);
          state.budget += workingOnTask.rewardBudget;
          state.dayRevenue += workingOnTask.rewardBudget;
          state.metrics.launchReadiness = clamp(
            state.metrics.launchReadiness + workingOnTask.launchValue
          );
          state.tasksCompleted += 1;
          state.dayTasksCompleted += 1;
          addFloatingEffect(
            state,
            emp.x,
            emp.y,
            `+$${workingOnTask.rewardBudget} · +${workingOnTask.launchValue}% Launch`,
            '#34D399'
          );
          emp.bubbleText = 'Shipped!';
          emp.bubbleTone = 'positive';
          emp.bubbleTimer = 3.5;
        }
      }

      // Autonomous decision when activity timer expires: calm desk-focused rhythm (~78% working)
      // Whispering ONLY happens during an actual active Grapevine Rumour (never randomly!)
      if (emp.activityTimer <= 0) {
        const roll = nextRand(state);
        if (emp.energy < 42 || emp.stress > 74 || roll < 0.11) {
          // Deliberate coffee break
          emp.activity = 'break';
          emp.targetX = LOUNGE_BOUNDS.x0 + 0.8 + nextRand(state) * 2.4;
          emp.targetY = LOUNGE_BOUNDS.y0 + 0.8 + nextRand(state) * 3.6;
          emp.activityTimer = 7 + nextRand(state) * 4;
          emp.bubbleText = emp.stress > 74 ? 'Need air...' : 'Coffee run';
          emp.bubbleTone = emp.stress > 74 ? 'warning' : 'neutral';
          emp.bubbleTimer = 3;
        } else if (emp.hasRumour && roll < 0.42) {
          // Active rumour carrier spreads grapevine deliberately along social links
          const candidates = state.employees.filter(
            (p) => p.id !== emp.id && p.activity === 'working' && !p.hasRumour
          );
          if (candidates.length > 0) {
            const picked =
              candidates[Math.floor(nextRand(state) * candidates.length)];
            emp.chatPartnerId = picked.id;
            emp.targetX = Math.max(0.5, picked.x + (picked.x > 6 ? -0.8 : 0.8));
            emp.targetY = Math.min(GRID_ROWS - 1.2, picked.y + 0.5);
            emp.activity = 'grapevine';
            emp.activityTimer = 5.5 + nextRand(state) * 2.5;
            emp.bubbleText = 'Whispering rumour...';
            emp.bubbleTone = 'rumour';
            emp.bubbleTimer = 3.5;
          } else {
            emp.activityTimer = 14 + nextRand(state) * 8;
          }
        } else if (roll < 0.25 || (emp.trait === 'hub' && roll < 0.34)) {
          // Occasional productive peer collaboration (NO whispering!)
          const candidates = state.employees.filter(
            (p) => p.id !== emp.id && p.activity === 'working'
          );
          if (candidates.length > 0) {
            const picked =
              candidates[Math.floor(nextRand(state) * candidates.length)];
            emp.chatPartnerId = picked.id;
            emp.targetX = Math.max(0.5, picked.x + (picked.x > 6 ? -0.8 : 0.8));
            emp.targetY = Math.min(GRID_ROWS - 1.2, picked.y + 0.5);
            emp.activity = 'collaborating';
            emp.activityTimer = 5 + nextRand(state) * 2.5;
            emp.bubbleText = `Syncing with ${picked.name.split(' ')[0]}`;
            emp.bubbleTone = 'neutral';
            emp.bubbleTimer = 3;
          } else {
            emp.activityTimer = 15 + nextRand(state) * 8;
          }
        } else {
          // Stay productively focused at desk!
          emp.activityTimer = 16 + nextRand(state) * 12;
        }
      }
    }
  }

  evaluateEmergentChallenges(state);
  recomputeCompanyMetrics(state);
}

export function computeSprintAutopsy(state: SimulationState): SprintAutopsyReport {
  const { launchReadiness, trust, morale, communication } = state.metrics;
  const sortedByInf = [...state.employees].sort(
    (a, b) => b.informalInfluence - a.informalInfluence
  );
  const sortedByAuth = [...state.employees].sort(
    (a, b) => b.formalAuthority - a.formalAuthority
  );

  const activeGPs = state.gangPlanks.filter((g) => g.active).length;
  const unresolvedConflicts = state.employees.filter((e) => e.dualCommandWarning).length;

  let verdict: SprintAutopsyReport['verdict'] = 'Orderly Delay';
  let title = 'The Bureaucratic Stalemate';
  let summary =
    'Formal structure held, yet unfinished sprint deliverables delayed Project Helios past its Day 5 window.';

  if (launchReadiness >= 75 && trust >= 60 && morale >= 60) {
    verdict = 'Launch Triumph';
    title = 'The Dual-Network Architect';
    summary =
      'Project Helios launched cleanly on Day 5. By balancing clear reporting lines, Division of Work, Gang Planks, and informal trust, your office thrived under pressure.';
  } else if (launchReadiness >= 65) {
    verdict = 'Fragile Launch';
    title = 'The High-Friction Launch';
    summary =
      'Project Helios shipped near target, but unresolved stress, friction, or rumours left hidden cracks across the informal organisation.';
  } else if (morale < 48 || trust < 48) {
    verdict = 'Operational Collapse';
    title = 'The Shadow Collapse';
    summary =
      'Burnout, dual-command conflicts, and unchecked grapevine rumours paralyzed the floor before Helios could launch.';
  }

  let styleTitle = 'Balanced Systems Leader';
  let styleDescription =
    'You combined spatial team design, task specialization, and transparent communication to align both networks.';
  if (activeGPs >= 2 && state.rumoursCleared > 0) {
    styleTitle = 'Dual-Network Bridge Builder';
    styleDescription =
      'You actively linked departments via Fayol’s Gang Planks and neutralized grapevine distortion through transparent All-Hands huddles.';
  } else if (unresolvedConflicts > 0) {
    styleTitle = 'Overstretched Operator';
    styleDescription =
      'Lingering Unity of Command conflicts drained employee focus; clearer delegation and manager alignment would unlock major speed.';
  }

  const highlights = [
    {
      principle: 'Formal Authority vs. Informal Influence',
      takeaway: `${sortedByAuth[0].name} held top formal rank (${sortedByAuth[0].formalAuthority}), while ${sortedByInf[0].name} held the highest informal influence (${Math.round(sortedByInf[0].informalInfluence)}).`,
    },
    {
      principle: 'Division of Work & Delivery',
      takeaway: `Your team completed ${state.tasksCompleted} sprint deliverables (${state.tasksMissed} missed) reaching ${launchReadiness}% launch readiness.`,
    },
    {
      principle: 'Scalar Chain & Gang Plank',
      takeaway:
        activeGPs > 0
          ? `You activated ${activeGPs} horizontal Gang Plank bridge(s), accelerating cross-department coordination.`
          : 'No horizontal Gang Planks were opened—cross-wing work relied strictly on slow vertical chains.',
    },
    {
      principle: 'Grapevine & Esprit de Corps',
      takeaway:
        state.rumoursCleared > 0
          ? `Transparent huddles cleared ${state.rumoursCleared} active rumour carrier(s) and preserved ${morale}% morale.`
          : `Final office morale finished at ${morale}% with ${communication}% cross-network communication clarity.`,
    },
  ];

  return {
    verdict,
    title,
    summary,
    styleTitle,
    styleDescription,
    topInformalLeader: {
      name: sortedByInf[0].name,
      influence: Math.round(sortedByInf[0].informalInfluence),
      formalAuthority: sortedByInf[0].formalAuthority,
    },
    topFormalLeader: {
      name: sortedByAuth[0].name,
      formalAuthority: sortedByAuth[0].formalAuthority,
      influence: Math.round(sortedByAuth[0].informalInfluence),
    },
    highlights,
  };
}
