import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { useProjectDetails } from '@/hooks/useProjectDetails';
import type { ArchitectureView } from '@/lib/mapExperience';
import styles from './SystemMap.module.css';

type FocusPhase = 'idle' | 'focusing' | 'expanded' | 'collapsing';

export type ProjectNodeData = {
  title: string;
  description: string;
  tags: string[];
  color: string;
  index: number;
  nodeId: string;
  persona?: string;
  architectureView?: ArchitectureView;
  onArchitectureChange?: (view: ArchitectureView) => void;
  tradeoffValue?: number;
  onTradeoffChange?: (value: number) => void;
  dimmed?: boolean;
  deEmphasized?: boolean;
  connectedToFocus?: boolean;
  isFocused?: boolean;
  isExpanded?: boolean;
  focusPhase?: FocusPhase;
  onFocus?: (id: string) => void;
  onCloseFocus?: () => void;
};

const TEXT_SECTIONS: Array<
  keyof Pick<
    NonNullable<ReturnType<typeof useProjectDetails>['data']>,
    'problem' | 'constraints' | 'implementation' | 'results'
  >
> = ['problem', 'constraints', 'implementation', 'results'];

function getTradeoffNarrative(low: string, high: string, value: number): string {
  if (value <= 33) {
    return `Leaning low (${Math.round(value)}): ${low}`;
  }
  if (value >= 67) {
    return `Leaning high (${Math.round(value)}): ${high}`;
  }
  return `Balanced (${Math.round(value)}): ${low} ${high}`;
}

export const ProjectNode = memo(({ data }: NodeProps) => {
  const {
    title,
    description,
    tags,
    color,
    index,
    nodeId,
    persona,
    architectureView = 'after',
    onArchitectureChange,
    tradeoffValue = 50,
    onTradeoffChange,
    dimmed,
    deEmphasized,
    connectedToFocus,
    isFocused,
    isExpanded,
    focusPhase,
    onFocus,
    onCloseFocus,
  } = data as ProjectNodeData;

  const { data: details, loading } = useProjectDetails(nodeId, Boolean(isExpanded));

  const isFocusPulse = Boolean(isFocused && focusPhase === 'focusing');
  const focusAnimation = isFocusPulse
    ? { scale: [1, 1.08, 1.03], rotate: [0, -1.5, 1.5, 0] }
    : { scale: isExpanded ? 1.02 : dimmed ? 0.95 : 1, rotate: 0 };

  const transition = isFocusPulse
    ? {
        scale: { duration: 0.46, times: [0, 0.6, 1], ease: 'easeInOut' },
        rotate: { duration: 0.46, times: [0, 0.33, 0.66, 1], ease: 'easeInOut' },
        opacity: { duration: 0.22, ease: 'easeOut' },
      }
    : { type: 'spring' as const, stiffness: 320, damping: 24 };

  const opacity = dimmed ? 0.3 : deEmphasized ? (connectedToFocus ? 0.52 : 0.18) : 1;
  const stopCanvasGesture = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const architectureNarrative =
    architectureView === 'before' ? details?.architectureBefore ?? details?.architecture : details?.architectureAfter ?? details?.architecture;

  const tradeoffNarrative = details
    ? getTradeoffNarrative(details.tradeoffLow, details.tradeoffHigh, tradeoffValue)
    : '';

  return (
    <motion.div
      className={`${styles.projectNode} ${isExpanded ? styles.projectNodeExpanded : ''} ${
        isFocused ? styles.nodeFocused : ''
      } ${deEmphasized ? styles.nodeDeEmphasized : ''}`}
      style={{ '--node-accent': color } as React.CSSProperties}
      animate={{ ...focusAnimation, opacity }}
      whileHover={!isExpanded && !isFocused ? { scale: 1.05, y: -4 } : undefined}
      transition={transition}
      onClick={() => onFocus?.(nodeId)}
      role="button"
      tabIndex={0}
      aria-label={`Focus ${title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFocus?.(nodeId);
        }
        if (e.key === 'Escape' && isExpanded) {
          e.preventDefault();
          onCloseFocus?.();
        }
      }}
    >
      <Handle type="source" position={Position.Top} style={{ opacity: 0, pointerEvents: 'none' }} />
      <Handle type="target" position={Position.Bottom} style={{ opacity: 0, pointerEvents: 'none' }} />

      <div className={styles.projectAccent} aria-hidden="true" />
      <div className={styles.projectContent}>
        <span className={styles.projectIndex}>0{index}</span>
        <h3 className={styles.projectTitle}>{title}</h3>
        <p className={styles.projectDesc}>{description}</p>
        <div className={styles.projectTags}>
          {tags.slice(0, 3).map((tag) => (
            <span key={tag} className={styles.projectTag}>
              {tag}
            </span>
          ))}
        </div>

        {!isExpanded && <span className={styles.projectHint}>click to focus and expand</span>}

        {isExpanded && (
          <div
            className={styles.projectExpanded}
            onPointerDownCapture={stopCanvasGesture}
            onWheel={stopCanvasGesture}
            onTouchStart={stopCanvasGesture}
            onTouchMove={stopCanvasGesture}
          >
            <div className={styles.expandedHeader}>
              <span className={styles.expandedLabel}>Project Deep Dive / {persona ?? 'visitor'}</span>
              <button
                className={styles.focusCloseBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseFocus?.();
                }}
                aria-label="Back to map"
              >
                Back to map
              </button>
            </div>

            <div className={styles.projectExpandedBody} onWheel={stopCanvasGesture} onTouchMove={stopCanvasGesture}>
              {loading && <p className={styles.expandedLoading}>Loading project details...</p>}

              {!loading && details && (
                <>
                  <section className={styles.expandedSection}>
                    <h4 className={styles.expandedSectionTitle}>architecture ({architectureView})</h4>
                    <div className={styles.archToggleRow}>
                      <button
                        className={`${styles.archToggleBtn} ${architectureView === 'before' ? styles.archToggleActive : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onArchitectureChange?.('before');
                        }}
                      >
                        Before
                      </button>
                      <button
                        className={`${styles.archToggleBtn} ${architectureView === 'after' ? styles.archToggleActive : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onArchitectureChange?.('after');
                        }}
                      >
                        After
                      </button>
                    </div>
                    <div className={styles.expandedMarkdown}>
                      <ReactMarkdown>{architectureNarrative ?? details.architecture}</ReactMarkdown>
                    </div>
                  </section>

                  <section className={styles.expandedSection}>
                    <h4 className={styles.expandedSectionTitle}>tradeoff slider / {details.tradeoffAxis}</h4>
                    <div className={styles.tradeoffRow}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={tradeoffValue}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onTradeoffChange?.(Number(e.target.value))}
                        className={styles.tradeoffSlider}
                      />
                      <span className={styles.tradeoffValue}>{Math.round(tradeoffValue)}</span>
                    </div>
                    <p className={styles.tradeoffText}>{tradeoffNarrative}</p>
                  </section>

                  {TEXT_SECTIONS.map((section) => (
                    <section key={section} className={styles.expandedSection}>
                      <h4 className={styles.expandedSectionTitle}>{section}</h4>
                      <div className={styles.expandedMarkdown}>
                        <ReactMarkdown>{details[section]}</ReactMarkdown>
                      </div>
                    </section>
                  ))}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
});

ProjectNode.displayName = 'ProjectNode';
