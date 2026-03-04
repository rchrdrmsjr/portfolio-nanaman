'use client';

import { useTheme } from '@/hooks/useTheme';
import { PERSONA_LABELS, type Persona } from '@/lib/mapExperience';
import styles from './BottomDock.module.css';

export interface JourneyEntry {
  nodeId: string;
  label: string;
  visitedAt: number;
}

interface Props {
  onOpenPalette: () => void;
  onFocusCenter: () => void;
  onFocusNode: (id: string) => void;
  onStartStory: () => void;
  onStopStory: () => void;
  onStoryNext: () => void;
  isStoryActive: boolean;
  persona: Persona | null;
  recentJourney: JourneyEntry[];
}

export function BottomDock({
  onOpenPalette,
  onFocusCenter,
  onFocusNode,
  onStartStory,
  onStopStory,
  onStoryNext,
  isStoryActive,
  persona,
  recentJourney,
}: Props) {
  const { theme, toggle } = useTheme();

  return (
    <div className={styles.dock}>
      <button className={styles.brand} onClick={onFocusCenter} aria-label="Focus center node">
        <span className={styles.brandText}>RR</span>
        <span className={styles.brandDot}>.dev</span>
        <span className={styles.availableTag}>available</span>
      </button>

      <div className={styles.centerZone}>
        <div className={styles.hint}>
          <kbd className={styles.kbd}>?</kbd>
          <kbd className={styles.kbd}>K</kbd>
          <span className={styles.hintLabel}>command palette</span>
        </div>

        {persona && <span className={styles.personaBadge}>{PERSONA_LABELS[persona]}</span>}

        {recentJourney.length > 0 && (
          <div className={styles.journey}>
            {recentJourney.map((entry) => (
              <button
                key={`${entry.nodeId}-${entry.visitedAt}`}
                className={styles.journeyChip}
                onClick={() => onFocusNode(entry.nodeId)}
                title={`Jump to ${entry.label}`}
              >
                {entry.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={styles.controls}>
        <button
          className={styles.iconBtn}
          onClick={isStoryActive ? onStopStory : onStartStory}
          aria-label={isStoryActive ? 'Stop guided story' : 'Start guided story'}
          title={isStoryActive ? 'Stop guided story' : 'Start guided story'}
        >
          {isStoryActive ? <StopIcon /> : <PlayIcon />}
        </button>

        {isStoryActive && (
          <button className={styles.iconBtn} onClick={onStoryNext} aria-label="Next story step" title="Next story step">
            <NextIcon />
          </button>
        )}

        <button
          className={styles.iconBtn}
          onClick={onOpenPalette}
          aria-label="Open command palette"
          title="Open command palette (?K)"
        >
          <PaletteIcon />
        </button>

        <button
          className={styles.iconBtn}
          onClick={toggle}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </div>
  );
}

function PaletteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 4 15 12 5 20 5 4" />
      <line x1="19" y1="5" x2="19" y2="19" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
