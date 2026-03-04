export type Persona = 'recruiter' | 'engineer' | 'client';
export type ArchitectureView = 'before' | 'after';

export interface StoryStep {
  nodeId: string;
  title: string;
  caption: string;
}

export interface StoryPath {
  id: string;
  label: string;
  steps: StoryStep[];
}

export const PERSONA_LABELS: Record<Persona, string> = {
  recruiter: 'Recruiter',
  engineer: 'Engineer',
  client: 'Client',
};

export const STORY_PATHS: StoryPath[] = [
  {
    id: 'overview',
    label: 'Overview Tour',
    steps: [
      { nodeId: 'you', title: 'Identity', caption: 'Start at the center node to see role, strengths, and availability.' },
      { nodeId: 'p-portfolio', title: 'Portfolio System', caption: 'This project demonstrates map-first interaction design and implementation quality.' },
      { nodeId: 'p-crm', title: 'RZ CRM', caption: 'A delivery-focused system with clear architecture and measurable business outcomes.' },
      { nodeId: 's-laravel', title: 'Backend Strength', caption: 'Laravel powers core API workflows and rapid feature iteration.' },
      { nodeId: 'p-ojt', title: 'Team Delivery', caption: 'Academic-team project focused on practical workflow optimization.' },
    ],
  },
  {
    id: 'engineering',
    label: 'Engineering Tour',
    steps: [
      { nodeId: 's-nextjs', title: 'Framework Layer', caption: 'Next.js powers routing, rendering strategy, and deployment flow.' },
      { nodeId: 's-ts', title: 'Type Safety', caption: 'TypeScript keeps map interactions and UI state transitions reliable.' },
      { nodeId: 'p-portfolio', title: 'Interactive Systems', caption: 'Project-level architecture decisions are shown inline with rationale.' },
      { nodeId: 's-supabase', title: 'Data Platform', caption: 'Supabase enables fast schema-backed delivery and iterative content updates.' },
      { nodeId: 'p-crm', title: 'Production Value', caption: 'The CRM case shows backend modeling and API tradeoffs under constraints.' },
    ],
  },
  {
    id: 'business',
    label: 'Business Tour',
    steps: [
      { nodeId: 'p-crm', title: 'Revenue Workflow', caption: 'CRM improves lead handling speed and pipeline visibility.' },
      { nodeId: 'p-ojt', title: 'Operational Flow', caption: 'OJT system shortens approval cycle and reduces manual overhead.' },
      { nodeId: 'p-portfolio', title: 'Product Narrative', caption: 'Portfolio experience itself demonstrates product thinking and UX polish.' },
      { nodeId: 'you', title: 'Collaboration Fit', caption: 'Center node gives a direct overview of role, availability, and contact path.' },
    ],
  },
];

export const PERSONA_DEFAULT_STORY: Record<Persona, string> = {
  recruiter: 'overview',
  engineer: 'engineering',
  client: 'business',
};

export function isPersona(value: string | null | undefined): value is Persona {
  return value === 'recruiter' || value === 'engineer' || value === 'client';
}

export function isArchitectureView(value: string | null | undefined): value is ArchitectureView {
  return value === 'before' || value === 'after';
}

export function getStoryById(storyId: string | null | undefined): StoryPath | null {
  if (!storyId) return null;
  return STORY_PATHS.find((story) => story.id === storyId) ?? null;
}
