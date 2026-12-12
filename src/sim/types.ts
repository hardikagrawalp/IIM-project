export type DepartmentId = 'engineering' | 'product' | 'operations' | 'customer';

export type RoomKind = DepartmentId | 'meeting' | 'lounge' | 'hallway';

export type ViewLens = 'office' | 'formal' | 'shadow';

export type SimSpeed = 0 | 1 | 2 | 3;

export type EmployeeActivity =
  | 'working'
  | 'walking'
  | 'collaborating'
  | 'grapevine'
  | 'meeting'
  | 'break'
  | 'stressed';

export type SkillTag =
  | 'systems'
  | 'frontend'
  | 'qa'
  | 'coordination'
  | 'comms'
  | 'analytics';

export interface GridPoint {
  x: number;
  y: number;
}

export interface Desk {
  id: string;
  gx: number;
  gy: number;
  department: DepartmentId;
  occupantId: string | null;
  level: number;
}

export interface Employee {
  id: string;
  name: string;
  initials: string;
  role: string;
  department: DepartmentId;
  isManager: boolean;
  managerId: string | null; // Formal manager (null = reports directly to Player / Operations Head)
  personality: string;
  trait: 'hub' | 'gossip' | 'perfectionist' | 'quiet_genius' | 'diplomat' | 'sprinter';
  skills: SkillTag[];
  primarySkill: SkillTag;
  formalAuthority: number; // 0-100
  informalInfluence: number; // 0-100 (evolves dynamically)
  morale: number; // 0-100
  stress: number; // 0-100
  energy: number; // 0-100
  workload: number; // 0-100
  productivity: number; // 0-100
  deskId: string;
  activeTaskId: string | null;
  // Spatial isometric grid coordinates (continuous floats for smooth movement)
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  walkPhase: number;
  facing: 'se' | 'sw' | 'ne' | 'nw';
  activity: EmployeeActivity;
  activityTimer: number;
  chatPartnerId: string | null;
  hasRumour: boolean;
  dualCommandWarning: boolean;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  bubbleText: string | null;
  bubbleTone: 'neutral' | 'positive' | 'warning' | 'rumour';
  bubbleTimer: number;
}

export interface Relationship {
  id: string;
  a: string;
  b: string;
  trust: number; // 0-100
  friction: number; // 0-100
  interactions: number;
  lastInteractionTime: number;
}

export interface OfficeTask {
  id: string;
  title: string;
  department: DepartmentId;
  requiredSkill: SkillTag;
  priority: 'routine' | 'priority';
  difficulty: number; // total work units needed (e.g. 100)
  progress: number; // 0..difficulty
  rewardBudget: number;
  launchValue: number; // contribution to Launch Readiness
  assignedToId: string | null;
  dueDay: number;
  status: 'queued' | 'in_progress' | 'completed' | 'missed';
  crossDeptBlocked: boolean;
}

export type ChallengeKind =
  | 'dual_command'
  | 'rumour_outbreak'
  | 'burnout_risk'
  | 'dept_silo'
  | 'deadline_pressure'
  | 'leadership_dispute'
  | 'budget_crunch';

export interface LiveChallenge {
  id: string;
  kind: ChallengeKind;
  title: string;
  description: string;
  theoryConcept: string;
  affectedEmployeeIds: string[];
  severity: 'medium' | 'high';
  createdAtDay: number;
  resolved: boolean;
  resolutionHint: string;
}

export interface GangPlankBridge {
  id: string;
  deptA: DepartmentId;
  deptB: DepartmentId;
  active: boolean;
}

export interface FloatingEffect {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  duration: number;
}

export type ConceptId =
  | 'unity_of_command'
  | 'division_of_work'
  | 'formal_vs_informal'
  | 'scalar_chain_gang_plank'
  | 'grapevine_esprit'
  | 'delegation_span'
  | 'motivation_layout';

export type LessonStage = 'briefing' | 'practicing' | 'debrief' | 'completed_all';

export interface LessonDebriefPayload {
  conceptId: ConceptId;
  lessonNumber: number;
  headline: string;
  whatHappened: string;
  takeaway: string;
}

export interface ConceptInsightToast {
  id: string;
  conceptId: ConceptId;
  headline: string;
  detail: string;
  tone: 'positive' | 'warning' | 'info';
  day: number;
  focusEmployeeId?: string;
  recommendedLens?: ViewLens;
}

export interface TheoryObservation {
  id: string;
  concept: string;
  summary: string;
  day: number;
  positive: boolean;
}

export interface CompanyMetrics {
  productivity: number;
  trust: number;
  communication: number;
  morale: number;
  launchReadiness: number;
}

export interface DailySummaryReport {
  dayCompleted: number;
  nextDay: number;
  revenueEarned: number;
  payrollExpense: number;
  deskUpkeepExpense: number;
  missedTaskFines: number;
  actionSpending: number;
  netCashFlow: number;
  endingBudget: number;
  tasksCompletedToday: number;
  tasksMissedToday: number;
  launchDelta: number;
  endingLaunch: number;
  moraleDelta: number;
  trustDelta: number;
  conceptsMasteredToday: ConceptId[];
  topPerformerName: string;
  atRiskEmployeeName: string | null;
  tomorrowTitle: string;
  tomorrowBrief: string;
  cashCrunchWarning: boolean;
}

export interface SimulationState {
  // Time: Day 1..5, minuteOfDay 540 (09:00) .. 1080 (18:00)
  day: number;
  maxDays: number;
  minuteOfDay: number;
  totalSimSeconds: number;
  speed: SimSpeed;
  budget: number;
  metrics: CompanyMetrics;
  desks: Desk[];
  employees: Employee[];
  relationships: Relationship[];
  tasks: OfficeTask[];
  challenges: LiveChallenge[];
  gangPlanks: GangPlankBridge[];
  effects: FloatingEffect[];
  theoryLog: TheoryObservation[];
  conceptsDiscovered: ConceptId[];
  conceptsMastered: ConceptId[];
  latestInsight: ConceptInsightToast | null;
  // Guided 1-by-1 Concept Learning Track (strictly sequential, player-only mastery)
  activeConceptIndex: number;
  lessonStage: LessonStage;
  lessonDebrief: LessonDebriefPayload | null;
  lessonGuideHidden: boolean;
  nextTaskSpawnTimer: number;
  tasksCompleted: number;
  tasksMissed: number;
  rumoursCleared: number;
  huddleCooldown: number;
  sprintEnded: boolean;
  // Daily P&L & Executive Summary state (pauses at 6:00 PM until player starts next day)
  dayStartLaunch: number;
  dayStartMorale: number;
  dayStartTrust: number;
  dayRevenue: number;
  dayActionSpend: number;
  dayTasksCompleted: number;
  dayTasksMissed: number;
  dayConceptsMastered: ConceptId[];
  autoDelegationsToday: Record<string, number>;
  pendingDailySummary: DailySummaryReport | null;
  // Deterministic PRNG state
  rngSeed: number;
}

export interface DepartmentMeta {
  id: DepartmentId;
  name: string;
  shortName: string;
  color: string;
  floorTint: string;
  borderTint: string;
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

export interface SprintAutopsyReport {
  verdict: 'Launch Triumph' | 'Fragile Launch' | 'Orderly Delay' | 'Operational Collapse';
  title: string;
  summary: string;
  styleTitle: string;
  styleDescription: string;
  topInformalLeader: { name: string; influence: number; formalAuthority: number };
  topFormalLeader: { name: string; formalAuthority: number; influence: number };
  highlights: Array<{ principle: string; takeaway: string }>;
}
