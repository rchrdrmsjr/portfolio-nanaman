'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import styles from './AboutPanel.module.css';
import { GitHubStats } from './GitHubStats';

interface Props {
  onClose: () => void;
  onContactOpen: () => void;
}

export function AboutPanel({ onClose, onContactOpen }: Props) {
  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.aside
        className={styles.panel}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className={styles.header}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ← Map
          </button>
        </div>

        <div className={styles.body}>
          {/* Identity */}
          <div className={styles.identity}>
            <div className={styles.avatar} aria-hidden="true">RR</div>
            <div>
              <h1 className={styles.name}>Richard M. Ramos Jr.</h1>
              <p className={styles.role}>Full Stack Developer &amp; Software Engineer</p>
              <div className={styles.statusRow}>
                <span className={styles.statusDot} />
                <span className={styles.statusText}>Open to opportunities</span>
              </div>
            </div>
          </div>

          {/* Bio */}
          <div className={styles.bio}>
            <p>
              I&apos;m a Full Stack Developer based in the <strong>Philippines</strong>, specializing in
              building <strong>clean, high-performance web applications</strong> — from <code>Laravel</code> APIs and
              relational databases to <code>Next.js</code> frontends and <code>Supabase</code> backends.
            </p>
            <p>
              My experience spans the full product lifecycle. I care about writing code that{' '}
              <em>makes a difference</em> — not just code that works.
            </p>
            <p>
              Outside work: software architecture, dev tools, and building personal projects that solve real problems.
            </p>
          </div>

          {/* GitHub Stats */}
          <GitHubStats username="richardramos-dev" />

          {/* Links */}
          <div className={styles.links}>
            <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className={styles.link}>
              <GithubIcon /> GitHub
            </a>
            <a href="https://linkedin.com/" target="_blank" rel="noopener noreferrer" className={styles.link}>
              <LinkedInIcon /> LinkedIn
            </a>
            <a href="mailto:richard@example.com" className={styles.link}>
              <EmailIcon /> richard@example.com
            </a>
            <a href="/cv-richard-ramos.pdf" download className={`${styles.link} ${styles.cvLink}`}>
              ↓ Download CV
            </a>
          </div>

          {/* CTA */}
          <button className={`btn-primary ${styles.contactBtn}`} onClick={onContactOpen}>
            Send a Message →
          </button>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}
