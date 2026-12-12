import { ConceptId, ViewLens } from './types';

export interface ConceptDefinition {
  id: ConceptId;
  lessonNumber: number;
  shortTitle: string;
  theorist: string;
  oneLiner: string;
  shortGoal: string;
  onYourFloor: string;
  whyItMatters: string;
  howToTry: string;
  realWorldTakeaway: string;
  focusEmployeeId?: string;
  spotlightLabel?: string;
  recommendedLens?: ViewLens;
  recommendedPanel?: 'tasks' | 'teams' | 'meetings';
}

export const MANAGEMENT_CONCEPTS: ConceptDefinition[] = [
  {
    id: 'unity_of_command',
    lessonNumber: 1,
    shortTitle: 'Unity of Command',
    theorist: 'Fayol’s Principle',
    oneLiner: 'Every employee should receive clear orders from only one direct manager.',
    shortGoal: 'Fix Rohan’s conflicting bosses',
    onYourFloor:
      'Rohan Kulkarni sits in Engineering under Vikram, yet formally reports to Elena in Product. Conflicting priorities are spiking his stress and cutting his output by 18%.',
    whyItMatters:
      'When two bosses give conflicting priorities—like Rohan sitting in Engineering while reporting to Product—stress spikes and productivity drops by 18%. Aligning desk and manager immediately restores focus.',
    howToTry: 'Tap Rohan (golden arrow), then tap “Fix Now: Report to Vikram” or drag him to an empty Product desk.',
    realWorldTakeaway:
      'Clear single-manager accountability eliminates contradictory priorities before burnout spreads.',
    focusEmployeeId: 'rohan',
    spotlightLabel: 'Tap Rohan',
    recommendedLens: 'formal',
  },
  {
    id: 'division_of_work',
    lessonNumber: 2,
    shortTitle: 'Division of Work',
    theorist: 'Fayol’s Principle',
    oneLiner: 'Assigning tasks to specialists boosts speed, quality, and confidence.',
    shortGoal: 'Assign a task to a Skill Match',
    onYourFloor:
      'Priority Project Helios deliverables are waiting in your Tasks inbox. Matching each task to someone with the right specialty speeds up delivery by +45% with far less stress.',
    whyItMatters:
      'Skill-matched employees complete deliverables 45% faster with less stress, whereas mismatched assignments crawl and drain morale across the sprint.',
    howToTry: 'Open Tasks & Org, pick any queued deliverable, and assign it to an employee marked with a Skill Match.',
    realWorldTakeaway:
      'Specialization lets teams ship faster and earn revenue ahead of daily payroll without burning people out.',
    recommendedPanel: 'tasks',
  },
  {
    id: 'formal_vs_informal',
    lessonNumber: 3,
    shortTitle: 'Formal vs. Informal Org',
    theorist: 'Shadow Organisation',
    oneLiner: 'Official job titles rarely match who people actually trust and listen to.',
    shortGoal: 'Confirm an Informal Leader in Shadow Org',
    onYourFloor:
      'Vikram holds the highest formal rank (92 Authority), yet veteran Tariq Al-Mansoor (94 Influence) and Sonia Reyes (84 Influence) quietly connect every department on the floor.',
    whyItMatters:
      'Executives like Vikram hold high formal authority (92), but veterans like Tariq (94 Influence) and Sonia (84 Influence) shape real communication and speed up coworkers seated nearby.',
    howToTry: 'Switch to Shadow Org, tap Tariq or Sonia to review their Influence vs. Authority, then click “Confirm Informal Leader” in their profile.',
    realWorldTakeaway:
      'Great leaders map both the official org chart and the hidden trust network before making changes.',
    focusEmployeeId: 'tariq',
    spotlightLabel: 'Tap Tariq',
    recommendedLens: 'shadow',
  },
  {
    id: 'scalar_chain_gang_plank',
    lessonNumber: 4,
    shortTitle: 'Scalar Chain & Gang Plank',
    theorist: 'Fayol’s Principle',
    oneLiner: 'Horizontal bridges between teams eliminate slow top-down approval delays.',
    shortGoal: 'Activate a Gang Plank Bridge ($300)',
    onYourFloor:
      'Strict department silos force cross-wing tasks to crawl up and down the formal chain of command. Fayol’s Gang Plank lets peers coordinate horizontally across wings.',
    whyItMatters:
      'Strict vertical hierarchies force cross-department work to wait on managers, cutting speed nearly in half. Fayol’s Gang Plank lets peers coordinate directly across wings.',
    howToTry: 'Open Teams & Links and click to activate any horizontal Gang Plank Bridge ($300) between two departments.',
    realWorldTakeaway:
      'Authorized peer-to-peer bridges preserve hierarchy while preventing bureaucratic bottlenecks during tight launches.',
    recommendedPanel: 'teams',
  },
  {
    id: 'grapevine_esprit',
    lessonNumber: 5,
    shortTitle: 'Grapevine & Esprit de Corps',
    theorist: 'Informal Communication',
    oneLiner: 'Silence fuels workplace rumours; transparent town-hall updates stop them.',
    shortGoal: 'Call an All-Hands Huddle ($400)',
    onYourFloor:
      'Under launch pressure, informal hubs relay rumours quickly across hallways. Gathering the whole team in the Glass Boardroom replaces ambiguity with shared facts and boosts Esprit de Corps.',
    whyItMatters:
      'When morale dips, informal connectors spread rumours rapidly along social ties. Calling an All-Hands Huddle replaces ambiguity with shared facts and lifts Esprit de Corps.',
    howToTry: 'Click All-Hands Huddle ($400) (or open Meetings on mobile) to align the whole company in the Boardroom.',
    realWorldTakeaway:
      'Transparent, timely communication starves the grapevine of speculation and strengthens team unity (Esprit de Corps).',
    focusEmployeeId: 'sonia',
    recommendedLens: 'office',
    recommendedPanel: 'meetings',
  },
  {
    id: 'delegation_span',
    lessonNumber: 6,
    shortTitle: 'Delegation & Span of Control',
    theorist: 'Fayol’s Principle',
    oneLiner: 'Unstressed managers with 4 or fewer reports delegate routine work cleanly.',
    shortGoal: 'Approve or adjust a manager’s Span of Control',
    onYourFloor:
      'Department managers like Priya, Vikram, Elena, and Omar supervise their teams. Keeping each manager at 4 or fewer direct reports lets them handle routine work without supervision overload.',
    whyItMatters:
      'A healthy span of control frees you from micromanaging routine tasks. Giving a manager more than 4 direct reports overloads supervision and spikes their stress.',
    howToTry: 'Tap Priya Nair (or any manager) to review their Direct Reports, then click “Approve Span & Delegation” or change a team member’s Formal Manager.',
    realWorldTakeaway:
      'Sustainable delegation requires realistic spans of control—overloading one manager turns decentralization into a bottleneck.',
    focusEmployeeId: 'priya',
    spotlightLabel: 'Tap Priya',
    recommendedLens: 'formal',
  },
  {
    id: 'motivation_layout',
    lessonNumber: 7,
    shortTitle: 'Motivation, Equity & Order',
    theorist: 'Fayol & Human Relations',
    oneLiner: 'Rest, 1-on-1 coaching, and smart seating protect morale and output.',
    shortGoal: 'Coach, give a Break, or Place a Desk',
    onYourFloor:
      'Continuous sprint pressure drains energy and morale. Sending tired staff to the Coffee Lounge, running 1-on-1 Coaching ($250), or expanding workspace order sustains high performance.',
    whyItMatters:
      'Overworked staff lose focus and spread tension. Sending stressed employees for coffee breaks, coaching them, or placing desks near trusted peers restores sustainable performance.',
    howToTry: 'Tap any employee to send them on a Coffee Break or run 1-on-1 Coaching ($250), or place a new desk with Build.',
    realWorldTakeaway:
      'High-performing teams combine clear structure with human care—protecting energy and psychological safety prevents late-sprint collapse.',
    recommendedLens: 'office',
  },
];

export const CONCEPT_BY_ID: Record<ConceptId, ConceptDefinition> =
  MANAGEMENT_CONCEPTS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ConceptId, ConceptDefinition>
  );
