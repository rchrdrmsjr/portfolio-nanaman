'use client';

import { motion } from 'framer-motion';
import type { Persona } from '@/lib/mapExperience';
import { PERSONA_LABELS } from '@/lib/mapExperience';
import styles from './AudienceChoice.module.css';

interface Props {
  onSelect: (persona: Persona) => void;
}

const PERSONA_DESCRIPTIONS: Record<Persona, string> = {
  recruiter: 'See impact highlights, delivery outcomes, and role fit quickly.',
  engineer: 'Prioritize architecture, implementation details, and tradeoffs.',
  client: 'Focus on business value, clarity, and real-world project outcomes.',
};

export function AudienceChoice({ onSelect }: Props) {
  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className={styles.panel}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <p className={styles.kicker}>choose your path</p>
        <h2 className={styles.title}>How would you like to explore the map?</h2>
        <p className={styles.subtitle}>This changes the tour flow and what gets emphasized first.</p>

        <div className={styles.options}>
          {(Object.keys(PERSONA_LABELS) as Persona[]).map((persona) => (
            <button
              key={persona}
              className={styles.option}
              onClick={() => onSelect(persona)}
              type="button"
            >
              <span className={styles.optionTitle}>{PERSONA_LABELS[persona]}</span>
              <span className={styles.optionText}>{PERSONA_DESCRIPTIONS[persona]}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
