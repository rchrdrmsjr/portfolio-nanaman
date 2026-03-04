'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { supabase, type CaseStudy as CaseStudyType } from '@/lib/supabase';
import styles from './CaseStudy.module.css';

const PLACEHOLDER_CASES: Record<string, Omit<CaseStudyType,'id'|'project_id'|'created_at'>> = {
  'p-crm': {
    problem:
      'A real-estate sales team was managing leads in spreadsheets across 5 people. Data was duplicated, deals were lost, and there was no visibility into the pipeline.',
    constraints:
      'Solo developer. 8-week timeline. Client needed a working MVP fast — no time for complex infrastructure. Budget was tight so we used free tiers where possible.',
    architecture:
      'Laravel 10 REST API backend with Sanctum auth. Next.js 14 frontend with App Router. PostgreSQL via Supabase for the database. React Query for client-side data fetching. All deployed on Vercel + Supabase free tier.',
    tradeoffs:
      'Chose Laravel over Node/Express because I can move faster in it and the client needed rapid iteration. Chose Supabase over raw Postgres for built-in auth helpers and row-level security. Chose REST over GraphQL — overkill for this data shape.',
    implementation:
      '```php\n// LeadController.php — filtered, paginated lead index\npublic function index(Request $request)\n{\n    return LeadResource::collection(\n        Lead::with([\'client\', \'assignedTo\'])\n            ->when($request->status, fn($q) => $q->where(\'status\', $request->status))\n            ->latest()\n            ->paginate(20)\n    );\n}\n```',
    results:
      'MVP delivered in 6 weeks. Team of 5 adopted it immediately. Lead response time dropped by 40%. Client has since added 2 more team members to the system.',
  },
  'p-portfolio': {
    problem:
      'Every developer portfolio looks the same — terminal hero, indigo gradient, scroll-reveal cards. I needed something that felt like *my* thinking, not a template.',
    constraints:
      'No design team. No budget for paid tools. Must be maintainable solo. Must load fast. Must work without JavaScript for the basic content.',
    architecture:
      'Next.js 14 App Router. React Flow for the interactive node graph. Framer Motion for panel transitions. Supabase for contact form + future dynamic graph data. CSS Modules for zero runtime CSS.',
    tradeoffs:
      'Chose React Flow over D3.js — D3 is lower level and would cost 2x the time for the same result. Chose CSS Modules + vanilla CSS over Tailwind — more control, no class soup, easier to reason about custom design tokens.',
    implementation:
      '```tsx\n// SystemMap.tsx — graph loads from Supabase, falls back to static\nconst { data } = await supabase.from(\'graph_nodes\').select(\'*\');\nif (data?.length) {\n  setNodes(mapToFlowNodes(data));\n} else {\n  setNodes(STATIC_NODES); // always works offline\n}\n```',
    results:
      'The portfolio itself IS the proof. Immediately distinct from 99% of dev portfolios. Built in 2 weeks solo.',
  },
  'p-ojt': {
    problem:
      'OJT supervisors were tracking trainee daily logs on paper forms. Submission, review, and grading was manual and slow.',
    constraints:
      'Academic project. Small team (3 developers). 16-week semester deadline. Must be usable on mobile.',
    architecture:
      'Laravel backend with API routes. Vue 3 + Vite frontend (SPA). MySQL database. JWT authentication. Tailwind CSS for UI.',
    tradeoffs:
      'Chose Vue over React — team was more familiar with Vue. Chose JWT over sessions for the SPA architecture. Chose MySQL over PostgreSQL — hosting environment had better MySQL support.',
    implementation:
      '```js\n// Daily log submission with file attachment support\nconst submitLog = async (log) => {\n  const form = new FormData();\n  form.append(\'content\', log.content);\n  form.append(\'date\', log.date);\n  if (log.file) form.append(\'attachment\', log.file);\n  return api.post(\'/logs\', form);\n};\n```',
    results:
      'Deployed as a working system used by 3 departments. Submission-to-approval cycle dropped from 5 days (paper) to same-day.',
  },
};

interface Props {
  projectId: string;
  onClose: () => void;
}

const SECTIONS = [
  { key: 'problem',        label: '01 / Problem'        },
  { key: 'constraints',    label: '02 / Constraints'    },
  { key: 'architecture',   label: '03 / Architecture'   },
  { key: 'tradeoffs',      label: '04 / Tradeoffs'      },
  { key: 'implementation', label: '05 / Implementation' },
  { key: 'results',        label: '06 / Results'        },
];

export function CaseStudy({ projectId, onClose }: Props) {
  const [data, setData] = useState<typeof PLACEHOLDER_CASES[string] | null>(null);
  const [title, setTitle] = useState('');
  const [activeSection, setActiveSection] = useState('problem');

  useEffect(() => {
    // Try Supabase, fall back to placeholder
    const load = async () => {
      try {
        const { data: cs } = await supabase
          .from('case_studies')
          .select('*, projects(title)')
          .eq('project_id', projectId)
          .single();
        if (cs) {
          setData(cs);
          setTitle((cs as { projects?: { title: string } }).projects?.title ?? '');
          return;
        }
      } catch { /* continue */ }
      setData(PLACEHOLDER_CASES[projectId] ?? null);
      const titleMap: Record<string, string> = {
        'p-crm':       'RZ CRM System',
        'p-portfolio': 'Portfolio v2',
        'p-ojt':       'OJT Journal System',
      };
      setTitle(titleMap[projectId] ?? 'Project');
    };
    load();
  }, [projectId]);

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
        {/* Header */}
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={onClose} aria-label="Back to map">
            ← Map
          </button>
          <div className={styles.headerTitle}>
            <span className={styles.headerLabel}>Case Study</span>
            <h1 className={styles.title}>{title}</h1>
          </div>
        </div>

        {/* Nav tabs */}
        <nav className={styles.nav} aria-label="Case study sections">
          {SECTIONS.map(s => (
            <button
              key={s.key}
              className={`${styles.navBtn} ${activeSection === s.key ? styles.navActive : ''}`}
              onClick={() => setActiveSection(s.key)}
            >
              {s.label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className={styles.body}>
          {data ? (
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={styles.section}
            >
              <h2 className={styles.sectionTitle}>
                {SECTIONS.find(s => s.key === activeSection)?.label}
              </h2>
              <div className={styles.markdown}>
                <ReactMarkdown>
                  {data[activeSection as keyof typeof data] as string}
                </ReactMarkdown>
              </div>
            </motion.div>
          ) : (
            <div className={styles.loading}>
              <span className={styles.spinner} /> Loading case study...
            </div>
          )}
        </div>
      </motion.aside>
    </motion.div>
  );
}
