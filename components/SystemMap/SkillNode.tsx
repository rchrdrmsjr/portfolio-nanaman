import { memo } from 'react';
import Image from 'next/image';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import styles from './SystemMap.module.css';

type FocusPhase = 'idle' | 'focusing' | 'expanded' | 'collapsing';

type SkillDetail = {
  summary: string;
  role: string;
};

export type SkillNodeData = {
  nodeId: string;
  label: string;
  iconUrl: string | null;
  color: string;
  skillDetail?: SkillDetail;
  connectedProjects?: string[];
  dimmed?: boolean;
  deEmphasized?: boolean;
  connectedToFocus?: boolean;
  isFocused?: boolean;
  isExpanded?: boolean;
  focusPhase?: FocusPhase;
  onFocus?: (id: string) => void;
  onCloseFocus?: () => void;
};

export const SkillNode = memo(({ data }: NodeProps) => {
  const {
    nodeId,
    label,
    iconUrl,
    color,
    skillDetail,
    connectedProjects,
    dimmed,
    deEmphasized,
    connectedToFocus,
    isFocused,
    isExpanded,
    focusPhase,
    onFocus,
    onCloseFocus,
  } = data as SkillNodeData;

  const isFocusPulse = Boolean(isFocused && focusPhase === 'focusing');
  const focusAnimation = isFocusPulse
    ? { scale: [1, 1.18, 1.05], rotate: [0, -3, 3, 0] }
    : { scale: isExpanded ? 1.04 : dimmed ? 0.95 : 1, rotate: 0 };

  const transition = isFocusPulse
    ? {
        scale: { duration: 0.48, times: [0, 0.58, 1], ease: 'easeInOut' },
        rotate: { duration: 0.48, times: [0, 0.33, 0.66, 1], ease: 'easeInOut' },
        opacity: { duration: 0.22, ease: 'easeOut' },
      }
    : { type: 'spring' as const, stiffness: 420, damping: 24 };

  const opacity = dimmed ? 0.22 : deEmphasized ? (connectedToFocus ? 0.5 : 0.15) : 1;
  const stopCanvasGesture = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <motion.div
      className={`${styles.skillNode} ${isExpanded ? styles.skillNodeExpanded : ''} ${
        isFocused ? styles.nodeFocused : ''
      } ${deEmphasized ? styles.nodeDeEmphasized : ''}`}
      style={{ '--node-accent': color } as React.CSSProperties}
      animate={{ ...focusAnimation, opacity }}
      whileHover={!isExpanded && !isFocused ? { scale: 1.1, y: -2 } : undefined}
      transition={transition}
      onClick={() => onFocus?.(nodeId)}
      role="button"
      tabIndex={0}
      aria-label={`Focus ${label}`}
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

      <div className={styles.skillNodeTop}>
        {iconUrl ? (
          <Image src={iconUrl} alt={label} width={18} height={18} className={styles.skillIcon} unoptimized />
        ) : (
          <span className={styles.skillIconFallback}>{label[0]}</span>
        )}
        <span className={styles.skillLabel}>{label}</span>
      </div>

      {isExpanded && (
        <div
          className={styles.skillExpanded}
          onPointerDownCapture={stopCanvasGesture}
          onWheel={stopCanvasGesture}
          onTouchStart={stopCanvasGesture}
          onTouchMove={stopCanvasGesture}
        >
          <div className={styles.expandedHeader}>
            <span className={styles.expandedLabel}>Skill Profile</span>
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

          <div className={styles.skillExpandedBody}>
            <p className={styles.skillRole}>{skillDetail?.role ?? 'Engineering capability'}</p>
            <p className={styles.skillSummary}>{skillDetail?.summary ?? 'Used in portfolio system architecture.'}</p>

            <div className={styles.skillProjectsWrap}>
              <p className={styles.skillProjectsLabel}>Connected projects</p>
              <div className={styles.skillProjects}>
                {(connectedProjects ?? []).map((project) => (
                  <span key={project} className={styles.skillProjectTag}>
                    {project}
                  </span>
                ))}
                {(connectedProjects ?? []).length === 0 && (
                  <span className={styles.skillProjectTagMuted}>No linked projects</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
});

SkillNode.displayName = 'SkillNode';
