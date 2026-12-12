import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Crosshair,
  GitBranch,
  HelpCircle,
  Maximize2,
  Minus,
  Network,
  Plus,
  X,
} from 'lucide-react';
import { LiveChallenge, ViewLens } from '../sim/types';

interface MapOverlayControlsProps {
  lens: ViewLens;
  buildDeskMode: boolean;
  tutorialActive: boolean;
  insightActive: boolean;
  conceptsMasteredCount: number;
  conceptsTotalCount: number;
  topChallenge: LiveChallenge | null;
  challengeCount: number;
  onSetLens: (lens: ViewLens) => void;
  onOpenConceptsGuide: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitOffice: () => void;
  onResetCamera: () => void;
  onFocusChallenge: (challenge: LiveChallenge) => void;
}

export const MapOverlayControls: React.FC<MapOverlayControlsProps> = ({
  lens,
  buildDeskMode,
  tutorialActive,
  insightActive,
  conceptsMasteredCount,
  conceptsTotalCount,
  topChallenge,
  challengeCount,
  onSetLens,
  onOpenConceptsGuide,
  onZoomIn,
  onZoomOut,
  onFitOffice,
  onResetCamera,
  onFocusChallenge,
}) => {
  const [tooltipOpen, setTooltipOpen] = useState(false);

  // Keep top-left map tools cleanly below the single-row ActiveLessonStrip on mobile portrait
  const topOffsetClass = tutorialActive
    ? 'top-[58px] lg:top-3'
    : 'top-2.5 lg:top-3';
  void insightActive;

  return (
    <>
      {/* TOP-LEFT COMPACT LENS ICONS (MOBILE) + CONCEPTS TRACKER + SYMBOL TOOLTIP */}
      <div
        className={`absolute left-2.5 ${topOffsetClass} z-10 flex flex-col items-start gap-2 pointer-events-none transition-all`}
      >
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Mobile-only compact 3-icon Lens Switcher */}
          <div
            role="tablist"
            aria-label="Mobile office overlay lens"
            className="inline-flex lg:hidden items-center rounded-lg border border-[#24375A] bg-[#08101E]/95 p-0.5 shadow-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'office'}
              aria-label="Office Floor View"
              title="Office Floor"
              onClick={() => onSetLens('office')}
              className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                lens === 'office'
                  ? 'bg-[#1D3257] text-[#F8FAFC]'
                  : 'text-[#8FA2C2]'
              }`}
            >
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'formal'}
              aria-label="Formal Org Overlay"
              title="Formal Org"
              onClick={() => onSetLens('formal')}
              className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                lens === 'formal'
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#8FA2C2]'
              }`}
            >
              <GitBranch className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'shadow'}
              aria-label="Shadow Org Overlay"
              title="Shadow Org"
              onClick={() => onSetLens('shadow')}
              className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                lens === 'shadow'
                  ? 'bg-[#D4A359] text-[#070D19]'
                  : 'text-[#8FA2C2]'
              }`}
            >
              <Network className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Glanceable Management Concepts Mastery Button (X/7) */}
          <button
            type="button"
            onClick={() => {
              setTooltipOpen(false);
              onOpenConceptsGuide();
            }}
            aria-label="Open Management Concepts Guide"
            title="Management Principles Guide"
            data-testid="concepts-progress-btn"
            className="min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#D4A359]/50 bg-[#0D182E]/95 hover:bg-[#152544] text-[#F2D091] text-[11px] font-semibold shadow-lg transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#D4A359] shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {conceptsMasteredCount}/{conceptsTotalCount}
            </span>
            <span className="hidden lg:inline text-[#CBD5E1] font-sans font-medium">
              Concepts
            </span>
          </button>

          {/* Optional Symbol Tooltip Icon */}
          <button
            type="button"
            onClick={() => setTooltipOpen((o) => !o)}
            aria-expanded={tooltipOpen}
            aria-label="Toggle map symbols guide"
            title="Map Symbols & Controls"
            className={`min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border shadow-lg transition-colors cursor-pointer ${
              tooltipOpen
                ? 'border-[#D4A359] bg-[#162544] text-[#D4A359]'
                : 'border-[#24375A] bg-[#08101E]/95 text-[#CBD5E1] hover:text-[#F8FAFC]'
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Mobile compact Alert Jump Icon when emergent challenges exist */}
          {topChallenge && (
            <button
              type="button"
              onClick={() => onFocusChallenge(topChallenge)}
              aria-label={`Inspect workplace alert: ${topChallenge.title}`}
              title={topChallenge.title}
              className="lg:hidden min-h-[38px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#231910]/95 text-[#FBBF24] text-[11px] font-semibold shadow-lg cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">{challengeCount}</span>
            </button>
          )}
        </div>

        {/* Optional Compact Symbol Tooltip Popover */}
        {tooltipOpen && (
          <div
            role="region"
            aria-label="Map symbols guide"
            data-testid="map-legend-tooltip"
            className="pointer-events-auto w-[236px] rounded-xl border border-[#283E66] bg-[#0A1324]/96 p-3 shadow-2xl text-[11px] space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-[#1D2F4F] pb-1.5">
              <span className="font-semibold text-[#F8FAFC]">
                {lens === 'formal'
                  ? 'Formal Hierarchy Symbols'
                  : lens === 'shadow'
                    ? 'Shadow Network Symbols'
                    : 'Office Map Symbols'}
              </span>
              <button
                type="button"
                onClick={() => setTooltipOpen(false)}
                aria-label="Close symbols guide"
                className="p-1 text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {lens === 'formal' && (
              <ul className="space-y-1.5 text-[#CBD5E1]">
                <li className="flex items-center gap-2">
                  <span className="w-4 h-0.5 bg-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span>Direct manager reporting line</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[#F87171] shrink-0" aria-hidden="true" />
                  <span>Unity of Command conflict</span>
                </li>
              </ul>
            )}

            {lens === 'shadow' && (
              <ul className="space-y-1.5 text-[#CBD5E1]">
                <li className="flex items-center gap-2">
                  <span className="w-4 h-0.5 bg-[#D4A359] shrink-0" aria-hidden="true" />
                  <span>Informal trust &amp; collaboration</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>Grapevine rumour link</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-[#F87171] shrink-0" aria-hidden="true" />
                  <span>Hidden interpersonal friction</span>
                </li>
              </ul>
            )}

            {lens === 'office' && (
              <ul className="space-y-1.5 text-[#CBD5E1]">
                <li className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] shrink-0" aria-hidden="true" />
                  <span>Open desk slot</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F87171] shrink-0" aria-hidden="true" />
                  <span>High stress / burnout alert</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>Spreading grapevine rumour</span>
                </li>
              </ul>
            )}

            <div className="pt-1.5 border-t border-[#1D2F4F] text-[10px] text-[#9EB0CE] leading-snug">
              Tap staff to view name &amp; profile · Hold 0.25s &amp; drag to move · Pinch or drag to pan
            </div>
          </div>
        )}
      </div>

      {/* COMPACT BUILD-MODE INDICATOR (MOBILE) */}
      {buildDeskMode && (
        <div
          className={`pointer-events-none lg:hidden absolute left-1/2 -translate-x-1/2 ${
            tutorialActive ? 'top-[136px]' : 'top-14'
          } z-10 rounded-lg border border-[#34D399]/60 bg-[#07261E]/95 px-3 py-1.5 text-[11px] font-medium text-[#6EE7B7] shadow-lg whitespace-nowrap`}
        >
          Tap any green tile to place a new desk
        </div>
      )}

      {/* BOTTOM-RIGHT FLOATING CAMERA CONTROL PAD (ZOOM +, ZOOM -, FIT OFFICE, RESET CAMERA) */}
      <div
        role="group"
        aria-label="Camera controls"
        className="absolute right-2.5 bottom-3 z-10 flex flex-col gap-1.5"
      >
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom In"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#24375A] bg-[#08101E]/95 hover:bg-[#132340] active:bg-[#1A2E52] text-[#E6EDF7] shadow-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom Out"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#24375A] bg-[#08101E]/95 hover:bg-[#132340] active:bg-[#1A2E52] text-[#E6EDF7] shadow-lg transition-colors cursor-pointer"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onFitOffice}
          aria-label="Fit entire office"
          title="Fit Entire Office"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#24375A] bg-[#08101E]/95 hover:bg-[#132340] active:bg-[#1A2E52] text-[#93C5FD] shadow-lg transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          aria-label="Reset camera"
          title="Reset Working Camera"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#24375A] bg-[#08101E]/95 hover:bg-[#132340] active:bg-[#1A2E52] text-[#D4A359] shadow-lg transition-colors cursor-pointer"
        >
          <Crosshair className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </>
  );
};
