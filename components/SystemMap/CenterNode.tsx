import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import { GitHubStats } from '@/components/AboutPanel/GitHubStats';
import styles from './SystemMap.module.css';

type FocusPhase = 'idle' | 'focusing' | 'expanded' | 'collapsing';

export type CenterNodeData = {
  nodeId: string;
  name: string;
  role: string;
  available: boolean;
  aboutParagraphs?: string[];
  githubUsername?: string;
  dimmed?: boolean;
  deEmphasized?: boolean;
  connectedToFocus?: boolean;
  isFocused?: boolean;
  isExpanded?: boolean;
  focusPhase?: FocusPhase;
  onFocus?: (id: string) => void;
  onCloseFocus?: () => void;
  onOpenContact?: () => void;
};

export const CenterNode = memo(({ data }: NodeProps) => {
  const {
    nodeId,
    name,
    role,
    available,
    aboutParagraphs,
    githubUsername,
    dimmed,
    deEmphasized,
    connectedToFocus,
    isFocused,
    isExpanded,
    focusPhase,
    onFocus,
    onCloseFocus,
    onOpenContact,
  } = data as CenterNodeData;

  const isFocusPulse = Boolean(isFocused && focusPhase === 'focusing');
  const focusAnimation = isFocusPulse
    ? { scale: [1, 1.16, 1.05], rotate: [0, -2, 2, 0] }
    : { scale: isExpanded ? 1.03 : 1, rotate: 0 };

  const transition = isFocusPulse
    ? {
        scale: { duration: 0.5, times: [0, 0.6, 1], ease: 'easeInOut' },
        rotate: { duration: 0.5, times: [0, 0.33, 0.66, 1], ease: 'easeInOut' },
        opacity: { duration: 0.22, ease: 'easeOut' },
      }
    : { type: 'spring' as const, stiffness: 280, damping: 24 };

  const opacity = dimmed ? 0.35 : deEmphasized ? (connectedToFocus ? 0.5 : 0.22) : 1;
  const stopCanvasGesture = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <motion.div
      className={`${styles.centerNode} ${isExpanded ? styles.centerNodeExpanded : ''} ${
        isFocused ? styles.nodeFocused : ''
      } ${deEmphasized ? styles.nodeDeEmphasized : ''}`}
      animate={{ ...focusAnimation, opacity }}
      transition={transition}
      onClick={() => onFocus?.(nodeId)}
      role="button"
      tabIndex={0}
      aria-label="Focus center node"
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

      {!isExpanded && (
        <>
          <div className={styles.centerOuter} aria-hidden="true" />
          <div className={styles.centerRotate} aria-hidden="true" />
          <div className={styles.centerRing} aria-hidden="true" />
          <div className={styles.centerCore} aria-hidden="true" />

          <div className={styles.centerContent}>
            {available && <span className={styles.centerDot} title="Available for hire" />}
            <p className={styles.centerName}>{name}</p>
            <p className={styles.centerRole}>{role}</p>
          </div>
        </>
      )}

      {isExpanded && (
        <div
          className={styles.centerExpanded}
          onPointerDownCapture={stopCanvasGesture}
          onWheel={stopCanvasGesture}
          onTouchStart={stopCanvasGesture}
          onTouchMove={stopCanvasGesture}
        >
          <div className={styles.expandedHeader}>
            <span className={styles.expandedLabel}>Identity Node</span>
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

          <div className={styles.centerExpandedTop}>
            <div className={styles.centerExpandedAvatar} aria-hidden="true">
              RR
            </div>
            <div>
              <h3 className={styles.centerExpandedName}>{name}</h3>
              <p className={styles.centerExpandedRole}>{role}</p>
              {available && (
                <div className={styles.centerStatusRow}>
                  <span className={styles.centerDot} />
                  <span className={styles.centerStatusText}>Open to opportunities</span>
                </div>
              )}
            </div>
          </div>

          <div className={styles.centerExpandedBio}>
            {(aboutParagraphs ?? []).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          {githubUsername && <GitHubStats username={githubUsername} />}

          <button
            className={`btn-primary ${styles.centerContactBtn}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpenContact?.();
            }}
          >
            Send a Message
          </button>
        </div>
      )}
    </motion.div>
  );
});

CenterNode.displayName = 'CenterNode';
