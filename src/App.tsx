import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveLessonStrip } from './components/ActiveLessonStrip';
import { BottomActionDock, MobilePanelId } from './components/BottomActionDock';
import { ConceptLessonModal } from './components/ConceptLessonModal';
import { ConceptsGuideSheet } from './components/ConceptsGuideSheet';
import { DailySummaryModal } from './components/DailySummaryModal';
import { EmployeeInspector } from './components/EmployeeInspector';
import {
  IsometricOfficeCanvas,
  OfficeCameraHandle,
} from './components/IsometricOfficeCanvas';
import { MapOverlayControls } from './components/MapOverlayControls';
import { MeetingsSheet } from './components/MeetingsSheet';
import { DrawerTab, OperationsDrawer } from './components/OperationsDrawer';
import { PauseModal } from './components/PauseModal';
import { SimHudBar } from './components/SimHudBar';
import { SprintAutopsyModal } from './components/SprintAutopsyModal';
import { TitleScreen } from './components/TitleScreen';
import { ConceptDefinition, MANAGEMENT_CONCEPTS } from './sim/concepts';
import {
  advanceAfterLessonDebrief,
  assignTaskToEmployee,
  beginLessonPractice,
  callAllHandsHuddle,
  coachEmployee,
  createSimulationState,
  getActiveLessonDefinition,
  moveEmployeeToDesk,
  openLessonBriefing,
  reassignEmployeeManager,
  recordManagerSpanInspected,
  recordShadowOrgDiscovery,
  restartConceptLessons,
  sendEmployeeToBreak,
  setLessonGuideHidden,
  setSimulationSpeed,
  startNextDay,
  toggleGangPlank,
  triggerEarlyLaunch,
} from './sim/engine';
import { SpotlightTarget } from './sim/isoRenderer';
import { LiveChallenge, SimSpeed, SimulationState, ViewLens } from './sim/types';
import { sound } from './utils/sound';

function isAutostartQuery(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function shouldSkipInitialLessonBriefing(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('skipTutorial') === '1';
}

function createBootstrappedSimulation(): SimulationState {
  const sim = createSimulationState();
  if (shouldSkipInitialLessonBriefing()) {
    setLessonGuideHidden(sim, true);
  } else {
    openLessonBriefing(sim);
  }
  return sim;
}

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024;
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>(() =>
    isAutostartQuery() ? 'playing' : 'title'
  );
  const simRef = useRef<SimulationState>(createBootstrappedSimulation());
  const cameraRef = useRef<OfficeCameraHandle | null>(null);
  const [, setHudTick] = useState(0);

  const [pausedModal, setPausedModal] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [conceptsGuideOpen, setConceptsGuideOpen] = useState(false);
  const [lens, setLens] = useState<ViewLens>('office');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  const [activeMobilePanel, setActiveMobilePanel] = useState<MobilePanelId>('none');
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('tasks');

  const [buildDeskMode, setBuildDeskMode] = useState(false);
  const [muted, setMuted] = useState(false);

  const syncHud = useCallback(() => {
    setHudTick((t) => (t + 1) % 100000);
  }, []);

  const sim = simRef.current;
  const activeLesson = getActiveLessonDefinition(sim);
  const lessonModalOpen =
    (sim.lessonStage === 'briefing' || sim.lessonStage === 'debrief') &&
    !sim.sprintEnded &&
    !pausedModal &&
    !reportOpen;

  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (sim.sprintEnded) {
      document.body.dataset.state = 'gameover';
    } else if (pausedModal) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, pausedModal, sim.sprintEnded]);

  useEffect(() => {
    if (screen !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (buildDeskMode) {
          setBuildDeskMode(false);
        } else if (conceptsGuideOpen) {
          setConceptsGuideOpen(false);
        } else if (reportOpen) {
          setReportOpen(false);
        } else if (simRef.current.lessonStage === 'briefing') {
          beginLessonPractice(simRef.current);
          syncHud();
        } else if (simRef.current.lessonStage === 'debrief') {
          advanceAfterLessonDebrief(simRef.current, false);
          syncHud();
        } else {
          setPausedModal((prev) => !prev);
        }
      } else if (e.key === ' ') {
        if (
          simRef.current.lessonStage === 'briefing' ||
          simRef.current.lessonStage === 'debrief'
        ) {
          return;
        }
        e.preventDefault();
        const cur = simRef.current.speed;
        setSimulationSpeed(simRef.current, cur === 0 ? 1 : 0);
        syncHud();
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted(sound.toggleMute());
      } else if (e.key === '1') {
        setLens('office');
      } else if (e.key === '2') {
        setLens('formal');
      } else if (e.key === '3') {
        setLens('shadow');
        syncHud();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, buildDeskMode, conceptsGuideOpen, reportOpen, syncHud]);

  const handleStartNew = useCallback(() => {
    sound.playChapterTransition();
    const fresh = createSimulationState();
    openLessonBriefing(fresh);
    simRef.current = fresh;
    setSelectedEmployeeId(null);
    setActiveMobilePanel('none');
    setDesktopDrawerOpen(false);
    setConceptsGuideOpen(false);
    setDrawerTab('tasks');
    setBuildDeskMode(false);
    setPausedModal(false);
    setReportOpen(false);
    setLens('office');
    setScreen('playing');
    cameraRef.current?.fitOffice();
    syncHud();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [syncHud]);

  const handleSetSpeed = useCallback(
    (speed: SimSpeed) => {
      sound.playClick();
      setSimulationSpeed(simRef.current, speed);
      syncHud();
    },
    [syncHud]
  );

  const handleStartNextDay = useCallback(() => {
    sound.playChapterTransition();
    if (startNextDay(simRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleLaunchEarly = useCallback(() => {
    sound.playChapterTransition();
    if (triggerEarlyLaunch(simRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleSetLens = useCallback(
    (nextLens: ViewLens) => {
      sound.playToggle(nextLens === 'shadow');
      setLens(nextLens);
      syncHud();
    },
    [syncHud]
  );

  const handleBeginLessonPractice = useCallback(() => {
    sound.playClick();
    const currentLesson = getActiveLessonDefinition(simRef.current);
    beginLessonPractice(simRef.current);
    if (currentLesson?.recommendedLens) {
      setLens(currentLesson.recommendedLens);
    }
    syncHud();
  }, [syncHud]);

  const handleHideLessonGuide = useCallback(() => {
    sound.playClick();
    setLessonGuideHidden(simRef.current, true);
    syncHud();
  }, [syncHud]);

  const handleOpenActiveLessonBriefing = useCallback(() => {
    sound.playClick();
    if (openLessonBriefing(simRef.current)) {
      setSelectedEmployeeId(null);
      setActiveMobilePanel('none');
      setConceptsGuideOpen(false);
      syncHud();
    }
  }, [syncHud]);

  const handleAdvanceLessonDebrief = useCallback(
    (openNextBriefing: boolean) => {
      sound.playClick();
      advanceAfterLessonDebrief(simRef.current, openNextBriefing);
      // Close inspector/panels when transitioning to the next focused Lesson Briefing Card
      if (openNextBriefing && simRef.current.lessonStage === 'briefing') {
        setSelectedEmployeeId(null);
        setActiveMobilePanel('none');
        setDesktopDrawerOpen(false);
      }
      syncHud();
    },
    [syncHud]
  );

  const handleRestartLessons = useCallback(() => {
    sound.playClick();
    restartConceptLessons(simRef.current);
    setSelectedEmployeeId(null);
    setActiveMobilePanel('none');
    setDesktopDrawerOpen(false);
    setConceptsGuideOpen(false);
    syncHud();
  }, [syncHud]);

  const handleSelectEmployee = useCallback(
    (id: string | null) => {
      setSelectedEmployeeId(id);
      if (id) {
        const emp = simRef.current.employees.find((e) => e.id === id);
        if (emp && isMobileViewport()) {
          setActiveMobilePanel('none');
          setConceptsGuideOpen(false);
          setBuildDeskMode(false);
          cameraRef.current?.focusGridPoint(emp.x, emp.y, 1.38);
        }
      }
      syncHud();
    },
    [syncHud]
  );

  const handleConfirmInformalLeader = useCallback(
    (employeeId: string) => {
      setLens('shadow');
      if (recordShadowOrgDiscovery(simRef.current, true, employeeId)) {
        sound.playIntelDiscovered();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleApproveManagerSpan = useCallback(
    (managerId: string) => {
      if (recordManagerSpanInspected(simRef.current, managerId)) {
        sound.playDecision();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleOpenMobilePanel = useCallback((panel: Exclude<MobilePanelId, 'none'>) => {
    sound.playClick();
    setBuildDeskMode(false);
    setConceptsGuideOpen(false);
    setActiveMobilePanel((cur) => {
      const next = cur === panel ? 'none' : panel;
      if (next !== 'none') {
        setSelectedEmployeeId(null);
        if (next === 'tasks') setDrawerTab('tasks');
        if (next === 'teams') setDrawerTab('org');
      }
      return next;
    });
  }, []);

  const handleOpenConceptsGuide = useCallback(() => {
    sound.playClick();
    setConceptsGuideOpen((prev) => {
      const next = !prev;
      if (next && isMobileViewport()) {
        setActiveMobilePanel('none');
        setSelectedEmployeeId(null);
        setBuildDeskMode(false);
      }
      return next;
    });
  }, []);

  const handleToggleBuildDesk = useCallback(() => {
    sound.playClick();
    setBuildDeskMode((prev) => {
      const next = !prev;
      if (next && isMobileViewport()) {
        setActiveMobilePanel('none');
        setSelectedEmployeeId(null);
        setConceptsGuideOpen(false);
      }
      return next;
    });
  }, []);

  const handleAssignTask = useCallback(
    (taskId: string, employeeId: string) => {
      if (assignTaskToEmployee(simRef.current, taskId, employeeId, 'player')) {
        sound.playDecision();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleReassignManager = useCallback(
    (employeeId: string, managerId: string | null) => {
      if (reassignEmployeeManager(simRef.current, employeeId, managerId)) {
        sound.playDecision();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleMoveToDesk = useCallback(
    (employeeId: string, deskId: string) => {
      if (moveEmployeeToDesk(simRef.current, employeeId, deskId)) {
        sound.playDecision();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleCanvasEmployeeMoved = useCallback(
    (_employeeId: string) => {
      syncHud();
    },
    [syncHud]
  );

  const handleSendToBreak = useCallback(
    (employeeId: string) => {
      if (sendEmployeeToBreak(simRef.current, employeeId)) {
        sound.playClick();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleCoach = useCallback(
    (employeeId: string) => {
      if (coachEmployee(simRef.current, employeeId)) {
        sound.playIntelDiscovered();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleToggleGangPlank = useCallback(
    (bridgeId: string) => {
      if (toggleGangPlank(simRef.current, bridgeId)) {
        sound.playDecision();
        syncHud();
      }
    },
    [syncHud]
  );

  const handleCallHuddle = useCallback(() => {
    if (callAllHandsHuddle(simRef.current)) {
      sound.playChapterTransition();
      syncHud();
    }
  }, [syncHud]);

  const handleFocusConcept = useCallback(
    (concept: ConceptDefinition) => {
      sound.playClick();
      if (concept.recommendedLens) {
        setLens(concept.recommendedLens);
      }
      if (concept.focusEmployeeId) {
        const emp = simRef.current.employees.find((e) => e.id === concept.focusEmployeeId);
        handleSelectEmployee(concept.focusEmployeeId);
        if (emp) {
          cameraRef.current?.focusGridPoint(emp.x, emp.y, isMobileViewport() ? 1.42 : 1.18);
        }
      } else if (concept.recommendedPanel) {
        if (isMobileViewport()) {
          setSelectedEmployeeId(null);
          if (concept.recommendedPanel === 'tasks') setDrawerTab('tasks');
          if (concept.recommendedPanel === 'teams') setDrawerTab('org');
          setActiveMobilePanel(concept.recommendedPanel);
        } else {
          if (concept.recommendedPanel === 'tasks') {
            setDrawerTab('tasks');
            setDesktopDrawerOpen(true);
          } else if (concept.recommendedPanel === 'teams') {
            setDrawerTab('org');
            setDesktopDrawerOpen(true);
          }
        }
      }
      syncHud();
    },
    [handleSelectEmployee, syncHud]
  );

  const handleFocusChallenge = useCallback(
    (ch: LiveChallenge) => {
      sound.playClick();
      if (ch.kind === 'dual_command') {
        setLens('formal');
      } else if (ch.kind === 'rumour_outbreak' || ch.kind === 'leadership_dispute') {
        setLens('shadow');
      }
      const targetId = ch.affectedEmployeeIds[0];
      if (targetId) {
        const emp = simRef.current.employees.find((e) => e.id === targetId);
        handleSelectEmployee(targetId);
        if (emp) {
          cameraRef.current?.focusGridPoint(emp.x, emp.y);
        }
      } else if (isMobileViewport()) {
        setDrawerTab('org');
        setActiveMobilePanel('teams');
        setSelectedEmployeeId(null);
      } else {
        setDrawerTab('org');
        setDesktopDrawerOpen(true);
      }
    },
    [handleSelectEmployee]
  );

  if (screen === 'title') {
    return <TitleScreen onStartGame={handleStartNew} />;
  }

  const selectedEmployee = selectedEmployeeId
    ? sim.employees.find((e) => e.id === selectedEmployeeId) ?? null
    : null;
  const activeChallenges = sim.challenges.filter((c) => !c.resolved);
  const topChallenge = activeChallenges[0] ?? null;

  const lessonStripVisible =
    sim.lessonStage === 'practicing' && !sim.lessonGuideHidden && Boolean(activeLesson);

  // Dynamic golden floor spotlight driven purely by the current 1-by-1 active lesson
  let spotlight: SpotlightTarget | null = null;
  if (
    lessonStripVisible &&
    activeLesson?.focusEmployeeId &&
    activeLesson.spotlightLabel
  ) {
    const targetEmp = sim.employees.find((e) => e.id === activeLesson.focusEmployeeId);
    if (targetEmp) {
      spotlight = {
        gx: targetEmp.x,
        gy: targetEmp.y,
        label: activeLesson.spotlightLabel,
      };
    }
  }

  const mobileOperationsOpen =
    activeMobilePanel === 'tasks' || activeMobilePanel === 'teams';
  const showOperationsDrawer = mobileOperationsOpen || desktopDrawerOpen;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-[#060B16] text-[#E6EDF7] flex flex-col select-none">
      {/* Top Perimeter HUD Strip */}
      <SimHudBar
        sim={sim}
        lens={lens}
        muted={muted}
        onSetSpeed={handleSetSpeed}
        onSetLens={handleSetLens}
        onToggleMute={() => setMuted(sound.toggleMute())}
        onOpenPause={() => setPausedModal(true)}
        onOpenReport={() => setReportOpen(true)}
        onLaunchEarly={handleLaunchEarly}
      />

      {/* Dominant Live Interactive Isometric 2D Office Floor */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <IsometricOfficeCanvas
          ref={cameraRef}
          simRef={simRef}
          selectedEmployeeId={selectedEmployeeId}
          lens={lens}
          buildDeskMode={buildDeskMode}
          paused={
            pausedModal ||
            reportOpen ||
            lessonModalOpen ||
            Boolean(sim.pendingDailySummary)
          }
          spotlight={spotlight}
          onSelectEmployee={handleSelectEmployee}
          onEmployeeMoved={handleCanvasEmployeeMoved}
          onExitBuildMode={() => setBuildDeskMode(false)}
          onHudSync={syncHud}
        />

        {/* Single Compact Active 1-by-1 Lesson Strip (only when practicing) */}
        <ActiveLessonStrip
          activeConcept={activeLesson}
          visible={lessonStripVisible}
          onReadLesson={handleOpenActiveLessonBriefing}
        />

        {/* Compact Floating Lens Icons, Concepts Progress Button (X/7), Symbol Tooltip & Camera Pad */}
        <MapOverlayControls
          lens={lens}
          buildDeskMode={buildDeskMode}
          tutorialActive={lessonStripVisible}
          insightActive={false}
          conceptsMasteredCount={sim.conceptsMastered.length}
          conceptsTotalCount={MANAGEMENT_CONCEPTS.length}
          topChallenge={topChallenge}
          challengeCount={activeChallenges.length}
          onSetLens={handleSetLens}
          onOpenConceptsGuide={handleOpenConceptsGuide}
          onZoomIn={() => {
            sound.playClick();
            cameraRef.current?.zoomIn();
          }}
          onZoomOut={() => {
            sound.playClick();
            cameraRef.current?.zoomOut();
          }}
          onFitOffice={() => {
            sound.playClick();
            cameraRef.current?.fitOffice();
          }}
          onResetCamera={() => {
            sound.playClick();
            cameraRef.current?.resetCamera();
          }}
          onFocusChallenge={handleFocusChallenge}
        />

        {/* Sequential 1-7 Management Concepts Guide Sheet */}
        {conceptsGuideOpen && (
          <ConceptsGuideSheet
            sim={sim}
            onClose={() => setConceptsGuideOpen(false)}
            onReadActiveLesson={handleOpenActiveLessonBriefing}
            onFocusConcept={handleFocusConcept}
            onRestartLessons={handleRestartLessons}
          />
        )}

        {/* Tasks & Teams Panel */}
        {showOperationsDrawer && (
          <div className={mobileOperationsOpen ? 'block' : 'hidden lg:block'}>
            <OperationsDrawer
              sim={sim}
              initialTab={drawerTab}
              onClose={() => {
                setActiveMobilePanel('none');
                setDesktopDrawerOpen(false);
              }}
              onAssignTask={handleAssignTask}
              onToggleGangPlank={handleToggleGangPlank}
              onSelectEmployee={(id) => {
                const emp = simRef.current.employees.find((e) => e.id === id);
                handleSelectEmployee(id);
                if (emp && isMobileViewport()) {
                  cameraRef.current?.focusGridPoint(emp.x, emp.y);
                }
              }}
            />
          </div>
        )}

        {/* Mobile Meetings & Sprint Pace Slide-Up Sheet */}
        {activeMobilePanel === 'meetings' && (
          <div className="lg:hidden">
            <MeetingsSheet
              sim={sim}
              muted={muted}
              onClose={() => setActiveMobilePanel('none')}
              onCallHuddle={handleCallHuddle}
              onSetSpeed={handleSetSpeed}
              onOpenReport={() => setReportOpen(true)}
              onToggleMute={() => setMuted(sound.toggleMute())}
              onFocusChallenge={handleFocusChallenge}
            />
          </div>
        )}

        {/* Employee Profile Inspector */}
        {selectedEmployee && !lessonModalOpen && (
          <EmployeeInspector
            sim={sim}
            employee={selectedEmployee}
            onClose={() => setSelectedEmployeeId(null)}
            onSelectEmployee={handleSelectEmployee}
            onProfileInspected={() => undefined}
            onAssignTask={handleAssignTask}
            onReassignManager={handleReassignManager}
            onMoveToDesk={handleMoveToDesk}
            onSendToBreak={handleSendToBreak}
            onCoach={handleCoach}
            onConfirmInformalLeader={handleConfirmInformalLeader}
            onApproveManagerSpan={handleApproveManagerSpan}
          />
        )}
      </main>

      {/* Bottom Perimeter Action Dock */}
      <BottomActionDock
        sim={sim}
        buildDeskMode={buildDeskMode}
        activeMobilePanel={activeMobilePanel}
        desktopDrawerOpen={desktopDrawerOpen}
        onToggleBuildDesk={handleToggleBuildDesk}
        onOpenMobilePanel={handleOpenMobilePanel}
        onToggleDesktopDrawer={() => {
          sound.playClick();
          setDesktopDrawerOpen((d) => !d);
        }}
        onCallHuddle={handleCallHuddle}
        onFocusChallenge={handleFocusChallenge}
      />

      {/* Focused Clock-Paused 1-by-1 Concept Lesson Modal (Briefing & Debrief) */}
      {lessonModalOpen && (
        <ConceptLessonModal
          lessonStage={sim.lessonStage}
          activeConcept={activeLesson}
          debrief={sim.lessonDebrief}
          onBeginPractice={handleBeginLessonPractice}
          onHideGuide={handleHideLessonGuide}
          onAdvanceDebrief={handleAdvanceLessonDebrief}
        />
      )}

      {/* Pause Modal */}
      {pausedModal && !sim.sprintEnded && (
        <PauseModal
          sim={sim}
          onResume={() => setPausedModal(false)}
          onReplayTutorial={() => {
            setPausedModal(false);
            handleRestartLessons();
          }}
          onRestart={handleStartNew}
          onReturnToTitle={() => {
            setPausedModal(false);
            setScreen('title');
          }}
        />
      )}

      {/* End-of-Day Executive Summary Popup (pauses at 6:00 PM before next day) */}
      {sim.pendingDailySummary && !sim.sprintEnded && !lessonModalOpen && (
        <DailySummaryModal
          summary={sim.pendingDailySummary}
          onStartNextDay={handleStartNextDay}
          onLaunchEarly={
            sim.pendingDailySummary.endingLaunch >= 100 ? handleLaunchEarly : undefined
          }
        />
      )}

      {/* End-of-Sprint or On-Demand Management Autopsy */}
      {(sim.sprintEnded || reportOpen) && (
        <SprintAutopsyModal
          sim={sim}
          isFinal={sim.sprintEnded}
          onClose={sim.sprintEnded ? undefined : () => setReportOpen(false)}
          onPlayAgain={handleStartNew}
        />
      )}
    </div>
  );
}
