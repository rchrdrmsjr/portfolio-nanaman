import { memo } from 'react';
import { motion } from 'framer-motion';
import { getBezierPath, type EdgeProps } from '@xyflow/react';

interface AnimatedEdgeData {
  highlighted?: boolean;
}

export const AnimatedEdge = memo(({
  id,
  sourceX, sourceY,
  targetX, targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) => {
  const { highlighted = false } = (data as AnimatedEdgeData) ?? {};

  const [edgePath] = getBezierPath({
    sourceX, sourceY, targetX, targetY,
    sourcePosition, targetPosition,
    curvature: 0.34,
  });

  const gradId = `eg-${id}`;
  const drawTransition = {
    pathLength: { duration: 0.82, ease: [0.22, 1, 0.36, 1] as const },
    opacity: { duration: 0.22, ease: 'easeOut' as const },
  };

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse"
          x1={sourceX} y1={sourceY} x2={targetX} y2={targetY}
        >
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.15" />
          <stop offset="42%" stopColor="var(--accent-hover)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.2" />
          <animateTransform
            attributeName="gradientTransform"
            type="translate"
            from="-140 0"
            to="140 0"
            dur="2.4s"
            repeatCount="indefinite"
          />
        </linearGradient>
      </defs>

      <motion.path
        d={edgePath}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={8}
        strokeLinecap="round"
        style={{ filter: 'blur(5px)' }}
        initial={false}
        animate={{
          pathLength: highlighted ? 1 : 0,
          opacity: highlighted ? 0.58 : 0,
        }}
        transition={drawTransition}
      />

      <motion.path
        d={edgePath}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={2.5}
        strokeLinecap="round"
        initial={false}
        animate={{
          pathLength: highlighted ? 1 : 0,
          opacity: highlighted ? 1 : 0,
        }}
        transition={drawTransition}
      />

      {highlighted && (
        <circle r={2.3} fill="var(--accent-hover)" opacity={0.88}>
          <animateMotion dur="1.55s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
    </g>
  );
});

AnimatedEdge.displayName = 'AnimatedEdge';
