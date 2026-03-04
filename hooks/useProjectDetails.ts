'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface ProjectDetails {
  title: string;
  problem: string;
  constraints: string;
  architecture: string;
  architectureBefore: string;
  architectureAfter: string;
  tradeoffs: string;
  tradeoffAxis: string;
  tradeoffLow: string;
  tradeoffHigh: string;
  implementation: string;
  results: string;
}

const PLACEHOLDER_DETAILS: Record<string, ProjectDetails> = {
  'p-crm': {
    title: 'RZ CRM System',
    problem:
      'A real-estate sales team was managing leads in spreadsheets across 5 people. Data was duplicated, deals were lost, and there was no visibility into the pipeline.',
    constraints:
      'Solo developer. 8-week timeline. Client needed a working MVP fast with no room for complex infrastructure. Budget was tight so free tiers were used where possible.',
    architecture:
      'Laravel 10 REST API backend with Sanctum auth. Next.js 14 frontend with App Router. PostgreSQL via Supabase. React Query for client-side data fetching. Deployed on Vercel and Supabase.',
    architectureBefore:
      'Initial concept was a monolithic CRUD dashboard with minimal domain boundaries and little workflow automation. It would ship fast but scale poorly for multi-user pipelines.',
    architectureAfter:
      'Final architecture separated lead lifecycle, assignment, and status transitions behind explicit API workflows. This improved maintainability and enabled better reporting and role-based operations.',
    tradeoffs:
      'Laravel was chosen over Node/Express for faster delivery. Supabase was chosen over raw Postgres for managed features and RLS. REST was chosen over GraphQL to keep scope controlled.',
    tradeoffAxis: 'Speed vs Scalability',
    tradeoffLow:
      'Biasing toward speed minimized upfront complexity and got the MVP shipped quickly, but it reduced long-term flexibility for reporting and role expansion.',
    tradeoffHigh:
      'Biasing toward scalability required more initial modeling and endpoint design, but it improved growth readiness, permission control, and workflow consistency.',
    implementation:
      "```php\n// LeadController.php - filtered, paginated lead index\npublic function index(Request $request)\n{\n    return LeadResource::collection(\n        Lead::with(['client', 'assignedTo'])\n            ->when($request->status, fn($q) => $q->where('status', $request->status))\n            ->latest()\n            ->paginate(20)\n    );\n}\n```",
    results:
      'MVP delivered in 6 weeks. Team of 5 adopted it immediately. Lead response time dropped by around 40 percent and the client expanded usage to more team members.',
  },
  'p-portfolio': {
    title: 'Portfolio v2',
    problem:
      'Many developer portfolios feel identical. The goal was to present work as a connected system map instead of another section-based landing page.',
    constraints:
      'No design team, no paid tooling, and solo maintenance. It needed to load fast and stay understandable for iterative updates.',
    architecture:
      'Next.js 14 App Router with React Flow for the graph scene and Framer Motion for transitions. Supabase powers messaging and future dynamic graph data.',
    architectureBefore:
      'Before direction was a traditional stacked portfolio: hero, cards, and static sections with limited interaction depth.',
    architectureAfter:
      'After direction became a graph-first system with interactive focus states, inline expansion, and node-linked narrative data.',
    tradeoffs:
      'React Flow was chosen over lower-level D3 to reduce implementation overhead. CSS Modules were used for tighter control over custom visual language.',
    tradeoffAxis: 'Visual Novelty vs Maintenance Simplicity',
    tradeoffLow:
      'Favoring simplicity keeps implementation predictable and easier to maintain, but can reduce memorability and differentiation.',
    tradeoffHigh:
      'Favoring novelty increases interaction complexity and implementation cost, but creates stronger recall and storytelling impact.',
    implementation:
      "```tsx\n// SystemMap.tsx - graph data fallback strategy\nconst { data } = await supabase.from('graph_nodes').select('*');\nif (data?.length) {\n  setNodes(mapToFlowNodes(data));\n} else {\n  setNodes(STATIC_NODES);\n}\n```",
    results:
      'A distinctive portfolio experience built in two weeks, focused on relationships and engineering narrative instead of static cards.',
  },
  'p-ojt': {
    title: 'OJT Journal System',
    problem:
      'OJT supervisors were tracking trainee logs on paper. Submission, review, and grading workflows were manual and slow.',
    constraints:
      'Academic timeline with a small team of three. Needed to stay usable on mobile while delivering all core workflows within one semester.',
    architecture:
      'Laravel backend with API routes, Vue 3 + Vite frontend, MySQL, and JWT authentication for SPA-friendly session handling.',
    architectureBefore:
      'Initial model was direct form submission with limited reviewer workflow and minimal traceability between trainee and supervisor actions.',
    architectureAfter:
      'Final model introduced role-aware endpoints, attachment-ready log submission, and clearer review states that reduced admin bottlenecks.',
    tradeoffs:
      'Vue was chosen for team familiarity. JWT was preferred over server sessions for SPA architecture. MySQL matched available hosting support.',
    tradeoffAxis: 'Team Familiarity vs Long-term Standardization',
    tradeoffLow:
      'Prioritizing familiarity improved delivery speed and team confidence but limited alignment with future stack standards.',
    tradeoffHigh:
      'Prioritizing standardization would have improved long-term consistency but increased onboarding overhead during the semester timeline.',
    implementation:
      "```js\n// Daily log submission with file attachment support\nconst submitLog = async (log) => {\n  const form = new FormData();\n  form.append('content', log.content);\n  form.append('date', log.date);\n  if (log.file) form.append('attachment', log.file);\n  return api.post('/logs', form);\n};\n```",
    results:
      'Deployed as a working system used by multiple departments. Submission-to-approval cycle dropped from multi-day paper flow to same-day review.',
  },
};

interface SupabaseCaseStudyRow {
  problem: string;
  constraints: string;
  architecture: string;
  tradeoffs: string;
  implementation: string;
  results: string;
  projects?: { title?: string }[] | null;
}

function mapSupabaseCaseStudy(projectId: string, cs: SupabaseCaseStudyRow): ProjectDetails {
  const fallback = PLACEHOLDER_DETAILS[projectId];

  return {
    title: cs.projects?.[0]?.title ?? fallback?.title ?? 'Project',
    problem: cs.problem,
    constraints: cs.constraints,
    architecture: cs.architecture,
    architectureBefore: fallback?.architectureBefore ?? cs.architecture,
    architectureAfter: fallback?.architectureAfter ?? cs.architecture,
    tradeoffs: cs.tradeoffs,
    tradeoffAxis: fallback?.tradeoffAxis ?? 'Delivery Speed vs System Depth',
    tradeoffLow: fallback?.tradeoffLow ?? cs.tradeoffs,
    tradeoffHigh: fallback?.tradeoffHigh ?? cs.tradeoffs,
    implementation: cs.implementation,
    results: cs.results,
  };
}

export function useProjectDetails(projectId: string, enabled = true) {
  const [data, setData] = useState<ProjectDetails | null>(null);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const { data: cs, error } = await supabase
          .from('case_studies')
          .select('problem,constraints,architecture,tradeoffs,implementation,results,projects(title)')
          .eq('project_id', projectId)
          .single();

        if (!active) return;

        if (!error && cs) {
          setData(mapSupabaseCaseStudy(projectId, cs as SupabaseCaseStudyRow));
          setLoading(false);
          return;
        }
      } catch {
        // fallback below
      }

      if (!active) return;
      setData(PLACEHOLDER_DETAILS[projectId] ?? null);
      setLoading(false);
    };

    load();

    return () => {
      active = false;
    };
  }, [enabled, projectId]);

  return {
    data,
    loading: enabled ? loading : false,
  };
}
