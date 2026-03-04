import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Guard: createClient throws if URL is empty/invalid.
// When env vars aren't set (e.g. Vercel deploy without secrets),
// we fall back to a dummy URL so the app still renders with static data.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key'
);

// ─── Types ────────────────────────────────────────────────────

export interface Project {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  tags: string[];
  live_url: string | null;
  source_url: string | null;
  order: number;
  created_at: string;
}

export interface Message {
  id?: string;
  name: string;
  email: string;
  message: string;
  created_at?: string;
}

export interface CaseStudy {
  id: string;
  project_id: string;
  problem: string;
  constraints: string;
  architecture: string;
  tradeoffs: string;
  implementation: string; // markdown with code snippets
  results: string;
  created_at: string;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'center' | 'project' | 'skill' | 'concept';
  x: number;
  y: number;
  color: string | null;
  icon_url: string | null;
}

export interface GraphEdge {
  id: string;
  source_id: string;
  target_id: string;
  label: string | null;
}
