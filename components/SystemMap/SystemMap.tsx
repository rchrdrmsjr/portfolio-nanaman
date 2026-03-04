'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
  type ReactFlowInstance,
  type Viewport,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AnimatePresence, motion } from 'framer-motion';
import { BottomDock, type JourneyEntry } from '@/components/BottomDock/BottomDock';
import { CommandPalette, type PaletteNodeItem } from '@/components/CommandPalette/CommandPalette';
import { ContactModal } from '@/components/ContactModal/ContactModal';
import { AudienceChoice } from '@/components/AudienceChoice/AudienceChoice';
import { useParallax } from '@/hooks/useParallax';
import {
  PERSONA_DEFAULT_STORY,
  STORY_PATHS,
  getStoryById,
  isArchitectureView,
  isPersona,
  type ArchitectureView,
  type Persona,
} from '@/lib/mapExperience';
import { readUrlMapState, writeUrlMapState } from '@/lib/urlMapState';
import { AnimatedEdge } from './AnimatedEdge';
import { CenterNode } from './CenterNode';
import { ProjectNode } from './ProjectNode';
import { SkillNode } from './SkillNode';
import styles from './SystemMap.module.css';

const DI = 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons';

type FocusPhase = 'idle' | 'focusing' | 'expanded' | 'collapsing';

interface FocusNodeOptions {
  allowDuringExpanded?: boolean;
  fromStory?: boolean;
  skipJourney?: boolean;
}

interface InitialExperienceState {
  persona: Persona | null;
  showAudienceChoice: boolean;
  activeStoryId: string | null;
  storyStepIndex: number;
  architectureView: ArchitectureView;
  tradeoffValue: number;
  pendingFocusId: string | null;
}

const FOCUS_DURATION_MS = 720;
const COLLAPSE_DURATION_MS = 620;
const DOCK_SAFE_OFFSET_PX = 118;
const PERSONA_STORAGE_KEY = 'map-persona-v1';
const JOURNEY_STORAGE_KEY = 'map-journey-v1';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function jitter(value: number, amount = 20): number {
  return value + (Math.random() - 0.5) * 2 * amount;
}

function getFocusZoom(nodeId: string): number {
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1366;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 768;
  const safeWidth = Math.max(320, viewportWidth - 72);
  const safeHeight = Math.max(280, viewportHeight - DOCK_SAFE_OFFSET_PX - 56);

  let targetWidth = 680;
  let targetHeight = 660;
  let baseZoom = 0.98;

  if (nodeId === 'you') {
    targetWidth = 700;
    targetHeight = 620;
    baseZoom = 1.02;
  } else if (nodeId.startsWith('s-')) {
    targetWidth = 460;
    targetHeight = 340;
    baseZoom = 1.18;
  }

  const fitZoom = Math.min(safeWidth / targetWidth, safeHeight / targetHeight);
  return clamp(Math.min(baseZoom, fitZoom * 0.98), 0.78, 1.22);
}

function getFocusVerticalBias(nodeId: string, zoom: number): number {
  const smallScreenMultiplier = typeof window !== 'undefined' && window.innerHeight < 760 ? 1.14 : 1;
  const baseOffset = nodeId.startsWith('s-') ? DOCK_SAFE_OFFSET_PX * 0.44 : DOCK_SAFE_OFFSET_PX * 0.68;
  return (baseOffset * smallScreenMultiplier) / Math.max(zoom, 0.75);
}

function readStoredJourney(): JourneyEntry[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(JOURNEY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const nodeId = (entry as { nodeId?: unknown }).nodeId;
        const label = (entry as { label?: unknown }).label;
        const visitedAt = (entry as { visitedAt?: unknown }).visitedAt;

        if (typeof nodeId !== 'string' || typeof label !== 'string' || typeof visitedAt !== 'number') {
          return null;
        }

        return { nodeId, label, visitedAt };
      })
      .filter((entry): entry is JourneyEntry => entry !== null)
      .slice(0, 6);
  } catch {
    return [];
  }
}

function readInitialExperienceState(): InitialExperienceState {
  const fallback: InitialExperienceState = {
    persona: null,
    showAudienceChoice: true,
    activeStoryId: null,
    storyStepIndex: 0,
    architectureView: 'after',
    tradeoffValue: 50,
    pendingFocusId: null,
  };

  if (typeof window === 'undefined') return fallback;

  const urlState = readUrlMapState(window.location.search);
  const rawStoredPersona = window.localStorage.getItem(PERSONA_STORAGE_KEY);
  const personaFromUrl = isPersona(urlState.persona) ? urlState.persona : null;
  const personaFromStorage = isPersona(rawStoredPersona) ? rawStoredPersona : null;
  const resolvedPersona = personaFromUrl ?? personaFromStorage;

  const architectureView = isArchitectureView(urlState.arch) ? urlState.arch : 'after';
  const tradeoffValue =
    typeof urlState.tradeoff === 'number' ? clamp(urlState.tradeoff, 0, 100) : 50;

  const storyFromUrl = getStoryById(urlState.story);
  if (!storyFromUrl) {
    return {
      persona: resolvedPersona,
      showAudienceChoice: !resolvedPersona,
      activeStoryId: null,
      storyStepIndex: 0,
      architectureView,
      tradeoffValue,
      pendingFocusId: urlState.focus,
    };
  }

  const safeStep = clamp(urlState.step ?? 0, 0, storyFromUrl.steps.length - 1);
  const stepNodeId = storyFromUrl.steps[safeStep]?.nodeId ?? null;

  return {
    persona: resolvedPersona,
    showAudienceChoice: !resolvedPersona,
    activeStoryId: storyFromUrl.id,
    storyStepIndex: safeStep,
    architectureView,
    tradeoffValue,
    pendingFocusId: urlState.focus ?? stepNodeId,
  };
}

const BASE_NODES: Omit<Node, 'data'>[] = [
  { id: 'you', type: 'center', position: { x: 0, y: 0 } },
  { id: 'p-crm', type: 'project', position: { x: jitter(-490, 24), y: jitter(-230, 18) } },
  { id: 'p-portfolio', type: 'project', position: { x: jitter(250, 20), y: jitter(-355, 18) } },
  { id: 'p-ojt', type: 'project', position: { x: jitter(355, 20), y: jitter(215, 18) } },
  { id: 's-react', type: 'skill', position: { x: jitter(-55, 12), y: jitter(-345, 10) } },
  { id: 's-nextjs', type: 'skill', position: { x: jitter(-210, 14), y: jitter(-428, 10) } },
  { id: 's-ts', type: 'skill', position: { x: jitter(125, 12), y: jitter(-485, 10) } },
  { id: 's-vue', type: 'skill', position: { x: jitter(488, 14), y: jitter(98, 12) } },
  { id: 's-laravel', type: 'skill', position: { x: jitter(-568, 14), y: jitter(62, 12) } },
  { id: 's-php', type: 'skill', position: { x: jitter(-628, 12), y: jitter(-96, 10) } },
  { id: 's-nodejs', type: 'skill', position: { x: jitter(-368, 12), y: jitter(305, 12) } },
  { id: 's-supabase', type: 'skill', position: { x: jitter(-205, 12), y: jitter(345, 10) } },
  { id: 's-mysql', type: 'skill', position: { x: jitter(205, 12), y: jitter(368, 10) } },
  { id: 's-pg', type: 'skill', position: { x: jitter(-82, 10), y: jitter(428, 10) } },
  { id: 's-docker', type: 'skill', position: { x: jitter(508, 12), y: jitter(-165, 10) } },
  { id: 's-git', type: 'skill', position: { x: jitter(528, 12), y: jitter(-22, 10) } },
];

const NODE_DATA: Record<string, Record<string, unknown>> = {
  you: { name: 'Richard M. Ramos Jr.', role: 'Full Stack Developer', available: true },
  'p-crm': {
    nodeId: 'p-crm',
    title: 'RZ CRM System',
    description: 'Full-featured CRM for leads, clients, and sales pipelines.',
    tags: ['Laravel', 'Next.js', 'Supabase'],
    color: '#5EEAD4',
    index: 1,
  },
  'p-portfolio': {
    nodeId: 'p-portfolio',
    title: 'Portfolio v2',
    description: 'A map-first portfolio with rich inline project narratives.',
    tags: ['Next.js', 'React Flow', 'Framer Motion'],
    color: '#D4A574',
    index: 2,
  },
  'p-ojt': {
    nodeId: 'p-ojt',
    title: 'OJT Journal System',
    description: 'Digital OJT journal with daily tracking and supervision.',
    tags: ['Laravel', 'Vue.js', 'MySQL'],
    color: '#A78BFA',
    index: 3,
  },
  's-react': { label: 'React', iconUrl: `${DI}/react/react-original.svg`, color: '#61DBFB' },
  's-nextjs': { label: 'Next.js', iconUrl: `${DI}/nextjs/nextjs-original.svg`, color: '#E7E5E4' },
  's-ts': { label: 'TypeScript', iconUrl: `${DI}/typescript/typescript-original.svg`, color: '#3178C6' },
  's-vue': { label: 'Vue.js', iconUrl: `${DI}/vuejs/vuejs-original.svg`, color: '#42B883' },
  's-laravel': { label: 'Laravel', iconUrl: `${DI}/laravel/laravel-original.svg`, color: '#FF2D20' },
  's-php': { label: 'PHP', iconUrl: `${DI}/php/php-original.svg`, color: '#8892BE' },
  's-nodejs': { label: 'Node.js', iconUrl: `${DI}/nodejs/nodejs-original.svg`, color: '#539E43' },
  's-supabase': { label: 'Supabase', iconUrl: `${DI}/supabase/supabase-original.svg`, color: '#3ECF8E' },
  's-mysql': { label: 'MySQL', iconUrl: `${DI}/mysql/mysql-original.svg`, color: '#4479A1' },
  's-pg': { label: 'PostgreSQL', iconUrl: `${DI}/postgresql/postgresql-original.svg`, color: '#336791' },
  's-docker': { label: 'Docker', iconUrl: `${DI}/docker/docker-original.svg`, color: '#0DB7ED' },
  's-git': { label: 'Git', iconUrl: `${DI}/git/git-original.svg`, color: '#F05032' },
};

const NODE_LABELS: Record<string, string> = {
  you: 'Richard M. Ramos Jr.',
  'p-crm': 'RZ CRM System',
  'p-portfolio': 'Portfolio v2',
  'p-ojt': 'OJT Journal System',
  's-react': 'React',
  's-nextjs': 'Next.js',
  's-ts': 'TypeScript',
  's-vue': 'Vue.js',
  's-laravel': 'Laravel',
  's-php': 'PHP',
  's-nodejs': 'Node.js',
  's-supabase': 'Supabase',
  's-mysql': 'MySQL',
  's-pg': 'PostgreSQL',
  's-docker': 'Docker',
  's-git': 'Git',
};

const SEARCHABLE_NODES: PaletteNodeItem[] = BASE_NODES.map((node) => ({
  id: node.id,
  label: NODE_LABELS[node.id] ?? node.id,
  kind: node.id === 'you' ? 'identity' : node.id.startsWith('p-') ? 'project' : 'skill',
}));

const KNOWN_NODE_IDS = new Set(BASE_NODES.map((node) => node.id));

const EDGE_DEFS: Omit<Edge, 'type'>[] = [
  { id: 'e-you-crm', source: 'you', target: 'p-crm' },
  { id: 'e-you-port', source: 'you', target: 'p-portfolio' },
  { id: 'e-you-ojt', source: 'you', target: 'p-ojt' },
  { id: 'e-crm-laravel', source: 'p-crm', target: 's-laravel' },
  { id: 'e-crm-nextjs', source: 'p-crm', target: 's-nextjs' },
  { id: 'e-crm-supa', source: 'p-crm', target: 's-supabase' },
  { id: 'e-crm-php', source: 'p-crm', target: 's-php' },
  { id: 'e-port-nextjs', source: 'p-portfolio', target: 's-nextjs' },
  { id: 'e-port-react', source: 'p-portfolio', target: 's-react' },
  { id: 'e-port-ts', source: 'p-portfolio', target: 's-ts' },
  { id: 'e-port-supa', source: 'p-portfolio', target: 's-supabase' },
  { id: 'e-ojt-laravel', source: 'p-ojt', target: 's-laravel' },
  { id: 'e-ojt-vue', source: 'p-ojt', target: 's-vue' },
  { id: 'e-ojt-mysql', source: 'p-ojt', target: 's-mysql' },
  { id: 'e-you-docker', source: 'you', target: 's-docker' },
  { id: 'e-you-git', source: 'you', target: 's-git' },
  { id: 'e-you-nodejs', source: 'you', target: 's-nodejs' },
  { id: 'e-you-pg', source: 'you', target: 's-pg' },
];

const PROJECT_TITLES: Record<string, string> = {
  'p-crm': 'RZ CRM System',
  'p-portfolio': 'Portfolio v2',
  'p-ojt': 'OJT Journal System',
};

const SKILL_DETAILS: Record<string, { summary: string; role: string }> = {
  's-react': {
    summary: 'Component-driven UI architecture used for map rendering and composable interactions.',
    role: 'Frontend rendering engine',
  },
  's-nextjs': {
    summary: 'App Router foundation for server/client composition and production deployment pipeline.',
    role: 'Framework and routing layer',
  },
  's-ts': {
    summary: 'Type-safe contracts across components and UI state transitions.',
    role: 'Type safety and maintainability',
  },
  's-vue': {
    summary: 'Used in OJT system for SPA workflows and reactive component composition.',
    role: 'Alternate frontend stack',
  },
  's-laravel': {
    summary: 'Primary backend framework for API-first business workflows and fast iteration.',
    role: 'Backend domain and API core',
  },
  's-php': {
    summary: 'Runtime foundation behind Laravel applications and backend logic.',
    role: 'Backend runtime language',
  },
  's-nodejs': {
    summary: 'Tooling and runtime support for frontend ecosystem scripts and services.',
    role: 'JavaScript runtime support',
  },
  's-supabase': {
    summary: 'Managed Postgres + auth + storage used for rapid delivery and live data wiring.',
    role: 'Backend platform and data services',
  },
  's-mysql': {
    summary: 'Relational storage for structured OJT workflow records and reports.',
    role: 'Relational database engine',
  },
  's-pg': {
    summary: 'Primary relational core for modern app data modeling and analytics-ready storage.',
    role: 'Relational database engine',
  },
  's-docker': {
    summary: 'Containerized local development and reproducible deployment behavior.',
    role: 'Environment consistency',
  },
  's-git': {
    summary: 'Version control backbone for iterative engineering and release discipline.',
    role: 'Collaboration and history',
  },
};

const ABOUT_PARAGRAPHS = [
  'I am a Full Stack Developer based in the Philippines, focused on clean and high-performance web applications from backend APIs to modern frontend systems.',
  'My work spans architecture, implementation, and delivery. I optimize for clarity, maintainability, and measurable business impact.',
  'Outside work, I explore software architecture, developer tooling, and personal projects that solve real operational problems.',
];

const SKILL_CONNECTED_PROJECTS = EDGE_DEFS.reduce<Record<string, string[]>>((acc, edge) => {
  if (edge.source.startsWith('p-') && edge.target.startsWith('s-')) {
    const title = PROJECT_TITLES[edge.source];
    if (title) {
      if (!acc[edge.target]) acc[edge.target] = [];
      acc[edge.target].push(title);
    }
  }
  return acc;
}, {});

const NODE_TYPES = { center: CenterNode, project: ProjectNode, skill: SkillNode };
const EDGE_TYPES = { animated: AnimatedEdge };

export default function SystemMap() {
  const initialExperience = useMemo(() => readInitialExperienceState(), []);

  const canvasRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<ReactFlowInstance<Node, Edge> | null>(null);
  const hoverClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recenterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingInitialFocusRef = useRef<string | null>(initialExperience.pendingFocusId);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [focusPhase, setFocusPhase] = useState<FocusPhase>('idle');
  const [viewportBeforeFocus, setViewportBeforeFocus] = useState<Viewport | null>(null);

  const [persona, setPersona] = useState<Persona | null>(initialExperience.persona);
  const [showAudienceChoice, setShowAudienceChoice] = useState(initialExperience.showAudienceChoice);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(initialExperience.activeStoryId);
  const [storyStepIndex, setStoryStepIndex] = useState(initialExperience.storyStepIndex);
  const [architectureView, setArchitectureView] = useState<ArchitectureView>(
    initialExperience.architectureView,
  );
  const [tradeoffValue, setTradeoffValue] = useState(initialExperience.tradeoffValue);
  const [recentJourney, setRecentJourney] = useState<JourneyEntry[]>(() => readStoredJourney());

  const [contactOpen, setContactOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const activeStory = useMemo(() => getStoryById(activeStoryId), [activeStoryId]);
  const activeStoryStep = activeStory?.steps[storyStepIndex] ?? null;

  const parallaxIntensity = focusPhase === 'idle' ? 1 : 0.35;
  useParallax(canvasRef as React.RefObject<HTMLElement | null>, parallaxIntensity);
  const isTransitioning = focusPhase === 'focusing' || focusPhase === 'collapsing';
  const isExpandedView = focusPhase === 'expanded';

  const activeRelationNode = focusedNodeId ?? hoveredId;
  const { connectedNodeIds, connectedEdgeIds } = useMemo(() => {
    if (!activeRelationNode) {
      return {
        connectedNodeIds: new Set<string>(),
        connectedEdgeIds: new Set<string>(),
      };
    }

    const nodeIds = new Set<string>([activeRelationNode]);
    const edgeIds = new Set<string>();

    EDGE_DEFS.forEach((edge) => {
      if (edge.source === activeRelationNode || edge.target === activeRelationNode) {
        edgeIds.add(edge.id);
        nodeIds.add(edge.source);
        nodeIds.add(edge.target);
      }
    });

    return {
      connectedNodeIds: nodeIds,
      connectedEdgeIds: edgeIds,
    };
  }, [activeRelationNode]);

  const buildInitialNodes = useCallback((): Node[] => {
    return BASE_NODES.map((base) => {
      const data: Record<string, unknown> = {
        ...NODE_DATA[base.id],
        nodeId: base.id,
        dimmed: false,
        deEmphasized: false,
        connectedToFocus: false,
        isFocused: false,
        isExpanded: false,
        focusPhase: 'idle',
      };

      if (base.id === 'you') {
        data.aboutParagraphs = ABOUT_PARAGRAPHS;
        data.githubUsername = 'richardramos-dev';
      }

      if (base.id.startsWith('s-')) {
        data.skillDetail = SKILL_DETAILS[base.id] ?? {
          summary: 'Systems and tools used across portfolio projects.',
          role: 'Engineering support',
        };
        data.connectedProjects = SKILL_CONNECTED_PROJECTS[base.id] ?? [];
      }

      return {
        ...base,
        data,
      } as Node;
    });
  }, []);

  const buildInitialEdges = useCallback((): Edge[] => {
    return EDGE_DEFS.map((edge) => ({
      ...edge,
      type: 'animated',
      data: {
        highlighted: false,
        dimmed: false,
      },
    }));
  }, []);

  useEffect(() => {
    setNodes(buildInitialNodes());
    setEdges(buildInitialEdges());
  }, [buildInitialEdges, buildInitialNodes, setEdges, setNodes]);

  const clearFocusTimer = useCallback(() => {
    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
  }, []);

  const clearRecenterTimer = useCallback(() => {
    if (recenterTimerRef.current) {
      clearTimeout(recenterTimerRef.current);
      recenterTimerRef.current = null;
    }
  }, []);

  const rememberJourney = useCallback((nodeId: string) => {
    const label = NODE_LABELS[nodeId] ?? nodeId;
    const visitedAt = Date.now();

    setRecentJourney((current) => {
      const deduped = current.filter((entry) => entry.nodeId !== nodeId);
      return [{ nodeId, label, visitedAt }, ...deduped].slice(0, 6);
    });
  }, []);

  const focusNode = useCallback(
    (nodeId: string, options: FocusNodeOptions = {}) => {
      const {
        allowDuringExpanded = true,
        fromStory = false,
        skipJourney = false,
      } = options;

      if (focusPhase === 'focusing' || focusPhase === 'collapsing') return;
      if (focusPhase === 'expanded' && !allowDuringExpanded) return;

      const flow = flowRef.current;
      if (!flow) return;

      const node = flow.getNode(nodeId);
      if (!node) return;

      if (hoverClearTimerRef.current) {
        clearTimeout(hoverClearTimerRef.current);
        hoverClearTimerRef.current = null;
      }

      clearFocusTimer();

      if (!skipJourney) {
        rememberJourney(nodeId);
      }

      if (!fromStory && activeStory) {
        const matchingStepIndex = activeStory.steps.findIndex((step) => step.nodeId === nodeId);
        if (matchingStepIndex >= 0) {
          setStoryStepIndex(matchingStepIndex);
        } else {
          setActiveStoryId(null);
          setStoryStepIndex(0);
        }
      }

      if (focusPhase === 'idle') {
        setViewportBeforeFocus(flow.getViewport());
      }

      setHoveredId(null);
      setFocusedNodeId(nodeId);
      setFocusPhase('focusing');

      const measuredWidth = node.measured?.width ?? node.width ?? 0;
      const measuredHeight = node.measured?.height ?? node.height ?? 0;
      const targetZoom = getFocusZoom(nodeId);
      const targetX = node.position.x + measuredWidth / 2;
      const targetY = node.position.y + measuredHeight / 2 - getFocusVerticalBias(nodeId, targetZoom);

      flow.setCenter(targetX, targetY, {
        zoom: targetZoom,
        duration: FOCUS_DURATION_MS,
      });

      focusTimerRef.current = setTimeout(() => {
        focusTimerRef.current = null;
        setFocusPhase('expanded');
      }, FOCUS_DURATION_MS + 20);
    },
    [activeStory, clearFocusTimer, focusPhase, rememberJourney],
  );

  const closeFocus = useCallback(() => {
    if (focusPhase !== 'expanded') return;

    const flow = flowRef.current;
    clearFocusTimer();
    clearRecenterTimer();
    setFocusPhase('collapsing');

    if (flow && viewportBeforeFocus) {
      flow.setViewport(viewportBeforeFocus, {
        duration: COLLAPSE_DURATION_MS,
      });
    }

    focusTimerRef.current = setTimeout(() => {
      focusTimerRef.current = null;
      setFocusedNodeId(null);
      setViewportBeforeFocus(null);
      setFocusPhase('idle');
    }, COLLAPSE_DURATION_MS + 20);
  }, [clearFocusTimer, clearRecenterTimer, focusPhase, viewportBeforeFocus]);

  const openContact = useCallback(() => {
    setContactOpen(true);
  }, []);

  const handleArchitectureChange = useCallback((view: ArchitectureView) => {
    setArchitectureView(view);
  }, []);

  const handleTradeoffChange = useCallback((value: number) => {
    setTradeoffValue(clamp(value, 0, 100));
  }, []);

  const handleNodeFocus = useCallback(
    (nodeId: string) => {
      focusNode(nodeId, { allowDuringExpanded: true });
    },
    [focusNode],
  );

  const applyPersona = useCallback((nextPersona: Persona) => {
    setPersona(nextPersona);
    setShowAudienceChoice(false);
  }, []);

  const startStory = useCallback(
    (storyId?: string) => {
      const story =
        getStoryById(storyId) ??
        (persona ? getStoryById(PERSONA_DEFAULT_STORY[persona]) : null) ??
        STORY_PATHS[0] ??
        null;

      if (!story) return;

      setActiveStoryId(story.id);
      setStoryStepIndex(0);

      const firstStep = story.steps[0];
      if (firstStep) {
        focusNode(firstStep.nodeId, { allowDuringExpanded: true, fromStory: true });
      }
    },
    [focusNode, persona],
  );

  const stopStory = useCallback(() => {
    setActiveStoryId(null);
    setStoryStepIndex(0);
  }, []);

  const goToNextStoryStep = useCallback(() => {
    if (!activeStory) {
      startStory();
      return;
    }

    if (storyStepIndex >= activeStory.steps.length - 1) {
      stopStory();
      return;
    }

    const nextIndex = storyStepIndex + 1;
    setStoryStepIndex(nextIndex);

    const nextStep = activeStory.steps[nextIndex];
    if (nextStep) {
      focusNode(nextStep.nodeId, { allowDuringExpanded: true, fromStory: true });
    }
  }, [activeStory, focusNode, startStory, stopStory, storyStepIndex]);

  const selectPersonaAndStart = useCallback(
    (nextPersona: Persona) => {
      applyPersona(nextPersona);
      startStory(PERSONA_DEFAULT_STORY[nextPersona]);
    },
    [applyPersona, startStory],
  );

  useEffect(() => {
    if (!pendingInitialFocusRef.current) return;
    if (!flowRef.current) return;
    if (nodes.length === 0) return;
    if (focusPhase !== 'idle') return;

    const nodeId = pendingInitialFocusRef.current;
    pendingInitialFocusRef.current = null;
    if (!nodeId || !KNOWN_NODE_IDS.has(nodeId)) return;

    const frame = window.requestAnimationFrame(() => {
      focusNode(nodeId, { allowDuringExpanded: true, fromStory: true, skipJourney: true });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [focusNode, focusPhase, nodes.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const nextUrl = writeUrlMapState(window.location.pathname, window.location.search, {
      focus: focusPhase === 'idle' ? null : focusedNodeId,
      persona,
      story: activeStoryId,
      step: activeStoryId ? storyStepIndex : null,
      arch: architectureView,
      tradeoff: tradeoffValue,
    });

    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [
    activeStoryId,
    architectureView,
    focusPhase,
    focusedNodeId,
    persona,
    storyStepIndex,
    tradeoffValue,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      if (persona) {
        window.localStorage.setItem(PERSONA_STORAGE_KEY, persona);
      } else {
        window.localStorage.removeItem(PERSONA_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [persona]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(recentJourney.slice(0, 6)));
    } catch {
      // ignore storage errors
    }
  }, [recentJourney]);

  useEffect(() => {
    const isFocusActive = focusPhase !== 'idle';

    setNodes((currentNodes) =>
      currentNodes.map((node) => {
        const nodeData = (node.data ?? {}) as Record<string, unknown>;
        const isFocused = focusedNodeId === node.id;
        const connectedToFocus = isFocusActive ? connectedNodeIds.has(node.id) : false;

        const hoverDimmed = !isFocusActive && hoveredId ? !connectedNodeIds.has(node.id) : false;
        const dimmed = isFocusActive ? !connectedToFocus : hoverDimmed;
        const deEmphasized = isFocusActive && !isFocused;
        const isExpanded = isFocused && focusPhase === 'expanded';

        const nextZIndex = isFocused ? 120 : isFocusActive ? (connectedToFocus ? 40 : 5) : 10;

        const nextData: Record<string, unknown> = {
          ...nodeData,
          dimmed,
          deEmphasized,
          connectedToFocus,
          isFocused,
          isExpanded,
          focusPhase,
          persona: persona ?? undefined,
          architectureView,
          tradeoffValue,
          onFocus: handleNodeFocus,
          onCloseFocus: closeFocus,
          onOpenContact: openContact,
          onArchitectureChange: handleArchitectureChange,
          onTradeoffChange: handleTradeoffChange,
        };

        const unchanged =
          Boolean(nodeData.dimmed) === dimmed &&
          Boolean(nodeData.deEmphasized) === deEmphasized &&
          Boolean(nodeData.connectedToFocus) === connectedToFocus &&
          Boolean(nodeData.isFocused) === isFocused &&
          Boolean(nodeData.isExpanded) === isExpanded &&
          nodeData.focusPhase === focusPhase &&
          nodeData.persona === (persona ?? undefined) &&
          nodeData.architectureView === architectureView &&
          nodeData.tradeoffValue === tradeoffValue &&
          nodeData.onFocus === handleNodeFocus &&
          nodeData.onCloseFocus === closeFocus &&
          nodeData.onOpenContact === openContact &&
          nodeData.onArchitectureChange === handleArchitectureChange &&
          nodeData.onTradeoffChange === handleTradeoffChange &&
          node.zIndex === nextZIndex;

        if (unchanged) return node;

        return {
          ...node,
          zIndex: nextZIndex,
          data: nextData,
        };
      }),
    );

    setEdges((currentEdges) =>
      currentEdges.map((edge) => {
        const edgeData = (edge.data ?? {}) as Record<string, unknown>;
        const highlighted = activeRelationNode ? connectedEdgeIds.has(edge.id) : false;
        const dimmed = activeRelationNode ? !highlighted : false;

        if (Boolean(edgeData.highlighted) === highlighted && Boolean(edgeData.dimmed) === dimmed) {
          return edge;
        }

        return {
          ...edge,
          data: {
            ...edgeData,
            highlighted,
            dimmed,
          },
        };
      }),
    );
  }, [
    activeRelationNode,
    architectureView,
    closeFocus,
    connectedEdgeIds,
    connectedNodeIds,
    focusPhase,
    focusedNodeId,
    handleArchitectureChange,
    handleNodeFocus,
    handleTradeoffChange,
    hoveredId,
    openContact,
    persona,
    setEdges,
    setNodes,
    tradeoffValue,
  ]);

  useEffect(() => {
    clearRecenterTimer();
    if (focusPhase !== 'expanded' || !focusedNodeId) return;

    recenterTimerRef.current = setTimeout(() => {
      recenterTimerRef.current = null;

      const flow = flowRef.current;
      if (!flow) return;
      const node = flow.getNode(focusedNodeId);
      if (!node) return;

      const width = node.measured?.width ?? node.width ?? 0;
      const height = node.measured?.height ?? node.height ?? 0;
      const currentZoom = flow.getViewport().zoom || getFocusZoom(focusedNodeId);

      flow.setCenter(
        node.position.x + width / 2,
        node.position.y + height / 2 - getFocusVerticalBias(focusedNodeId, currentZoom),
        {
          zoom: currentZoom,
          duration: 260,
        },
      );
    }, 120);

    return () => clearRecenterTimer();
  }, [clearRecenterTimer, focusPhase, focusedNodeId]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((current) => !current);
        return;
      }

      if (event.key === 'Escape' && focusPhase === 'expanded') {
        event.preventDefault();
        closeFocus();
      }

      if (event.key === 'ArrowRight' && activeStory) {
        event.preventDefault();
        goToNextStoryStep();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeStory, closeFocus, focusPhase, goToNextStoryStep]);

  const handleNodeMouseEnter = useCallback(
    (_: unknown, node: Node) => {
      if (focusPhase !== 'idle') return;

      if (hoverClearTimerRef.current) {
        clearTimeout(hoverClearTimerRef.current);
        hoverClearTimerRef.current = null;
      }

      setHoveredId((current) => (current === node.id ? current : node.id));
    },
    [focusPhase],
  );

  const handleNodeMouseLeave = useCallback(() => {
    if (focusPhase !== 'idle') return;

    if (hoverClearTimerRef.current) clearTimeout(hoverClearTimerRef.current);
    hoverClearTimerRef.current = setTimeout(() => {
      hoverClearTimerRef.current = null;
      setHoveredId(null);
    }, 40);
  }, [focusPhase]);

  const handlePaneClick = useCallback(() => {
    if (focusPhase === 'expanded') {
      closeFocus();
    }
  }, [closeFocus, focusPhase]);

  useEffect(() => {
    return () => {
      if (hoverClearTimerRef.current) clearTimeout(hoverClearTimerRef.current);
      clearFocusTimer();
      clearRecenterTimer();
    };
  }, [clearFocusTimer, clearRecenterTimer]);

  return (
    <div className={`${styles.canvas} ${focusPhase !== 'idle' ? styles.canvasFocus : ''}`} ref={canvasRef}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodeMouseEnter={handleNodeMouseEnter}
        onNodeMouseLeave={handleNodeMouseLeave}
        onPaneClick={handlePaneClick}
        onInit={(instance) => {
          flowRef.current = instance;
        }}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.25}
        maxZoom={2}
        nodesDraggable={!isTransitioning && !isExpandedView}
        panOnDrag={!isTransitioning}
        zoomOnDoubleClick={!isTransitioning && !isExpandedView}
        zoomOnPinch={!isTransitioning}
        zoomOnScroll={!isTransitioning && !isExpandedView}
        elementsSelectable={!isTransitioning && !isExpandedView}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={28}
          size={1}
          color="var(--border)"
          data-parallax="bg"
          style={{ transition: 'transform 0.1s linear' }}
        />
        <Controls showInteractive={false} className={styles.controls} />
      </ReactFlow>

      <AnimatePresence>
        {activeStory && activeStoryStep && (
          <motion.div
            className={styles.storyBanner}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.2 }}
          >
            <div className={styles.storyBannerTop}>
              <span className={styles.storyBadge}>Guided Story</span>
              <span className={styles.storyProgress}>
                {storyStepIndex + 1}/{activeStory.steps.length}
              </span>
            </div>
            <p className={styles.storyTitle}>{activeStoryStep.title}</p>
            <p className={styles.storyCaption}>{activeStoryStep.caption}</p>
            <div className={styles.storyActions}>
              <button className={styles.storyActionBtn} onClick={goToNextStoryStep} type="button">
                {storyStepIndex >= activeStory.steps.length - 1 ? 'Finish' : 'Next'}
              </button>
              <button className={styles.storyGhostBtn} onClick={stopStory} type="button">
                Exit
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAudienceChoice && <AudienceChoice onSelect={selectPersonaAndStart} />}
      </AnimatePresence>

      <AnimatePresence>{contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}</AnimatePresence>

      <AnimatePresence>
        {paletteOpen && (
          <CommandPalette
            onClose={() => setPaletteOpen(false)}
            onOpenContact={() => {
              setPaletteOpen(false);
              setContactOpen(true);
            }}
            onFocusNode={(nodeId) => {
              setPaletteOpen(false);
              focusNode(nodeId, { allowDuringExpanded: true });
            }}
            onStartStory={(storyId) => {
              setPaletteOpen(false);
              startStory(storyId);
            }}
            onStopStory={() => {
              setPaletteOpen(false);
              stopStory();
            }}
            onSetPersona={(nextPersona) => applyPersona(nextPersona)}
            onOpenAudienceChoice={() => {
              setPaletteOpen(false);
              setShowAudienceChoice(true);
            }}
            persona={persona}
            searchableNodes={SEARCHABLE_NODES}
            recentJourney={recentJourney}
          />
        )}
      </AnimatePresence>

      <BottomDock
        onOpenPalette={() => setPaletteOpen(true)}
        onFocusCenter={() => focusNode('you', { allowDuringExpanded: true })}
        onFocusNode={(nodeId) => focusNode(nodeId, { allowDuringExpanded: true })}
        onStartStory={() => startStory()}
        onStopStory={stopStory}
        onStoryNext={goToNextStoryStep}
        isStoryActive={Boolean(activeStory)}
        persona={persona}
        recentJourney={recentJourney}
      />
    </div>
  );
}
