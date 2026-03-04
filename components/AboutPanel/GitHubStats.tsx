'use client';

import { useEffect, useState } from 'react';
import styles from './AboutPanel.module.css';

interface GitHubData {
  public_repos: number;
  followers: number;
  name: string;
  contributions?: number;
}

interface Props {
  username: string;
}

export function GitHubStats({ username }: Props) {
  const [data, setData] = useState<GitHubData | null>(null);
  const [year] = useState(new Date().getFullYear());

  useEffect(() => {
    fetch(`https://api.github.com/users/${username}`)
      .then(r => r.json())
      .then((d: GitHubData) => setData(d))
      .catch(() => setData(null));
  }, [username]);

  return (
    <div className={styles.ghStats}>
      <div className={styles.ghHeader}>
        <span className={styles.ghLabel}>/ github stats</span>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.ghLink}
        >
          @{username} ↗
        </a>
      </div>
      <div className={styles.ghGrid}>
        <div className={styles.ghStat}>
          <span className={styles.ghValue}>{data?.public_repos ?? '—'}</span>
          <span className={styles.ghStatLabel}>Public Repos</span>
        </div>
        <div className={styles.ghStat}>
          <span className={styles.ghValue}>{data?.followers ?? '—'}</span>
          <span className={styles.ghStatLabel}>Followers</span>
        </div>
        <div className={styles.ghStat}>
          <span className={styles.ghValue}>{year}</span>
          <span className={styles.ghStatLabel}>Active Since</span>
        </div>
        <div className={styles.ghStat}>
          <span className={`${styles.ghValue} ${styles.ghGreen}`}>●</span>
          <span className={styles.ghStatLabel}>Building</span>
        </div>
      </div>
    </div>
  );
}
