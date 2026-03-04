'use client';

import { Command } from 'cmdk';
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import {
  PERSONA_DEFAULT_STORY,
  PERSONA_LABELS,
  STORY_PATHS,
  type Persona,
} from '@/lib/mapExperience';
import type { JourneyEntry } from '@/components/BottomDock/BottomDock';
import styles from './CommandPalette.module.css';

type SearchNodeKind = 'identity' | 'project' | 'skill';

export interface PaletteNodeItem {
  id: string;
  label: string;
  kind: SearchNodeKind;
}

interface Props {
  onClose: () => void;
  onOpenContact: () => void;
  onFocusNode: (id: string) => void;
  onStartStory: (storyId?: string) => void;
  onStopStory: () => void;
  onSetPersona: (persona: Persona) => void;
  onOpenAudienceChoice: () => void;
  persona: Persona | null;
  searchableNodes: PaletteNodeItem[];
  recentJourney: JourneyEntry[];
}

interface AskResult {
  id: string;
  label: string;
  hint: string;
  value: string;
  run: () => void;
}

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function CommandPalette({
  onClose,
  onOpenContact,
  onFocusNode,
  onStartStory,
  onStopStory,
  onSetPersona,
  onOpenAudienceChoice,
  persona,
  searchableNodes,
  recentJourney,
}: Props) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const askResults = useMemo<AskResult[]>(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];

    const tokens = tokenize(normalizedQuery);
    const isProjectIntent = tokens.some((token) => token === 'project' || token === 'projects');
    const isSkillIntent = tokens.some((token) => token === 'skill' || token === 'skills' || token === 'tech');

    const semanticActions: AskResult[] = [];

    if (normalizedQuery.includes('stop story') || normalizedQuery.includes('stop tour')) {
      semanticActions.push({
        id: 'ask-stop-story',
        label: 'Stop guided story',
        hint: 'tour',
        value: 'stop guided story tour',
        run: () => {
          onStopStory();
          onClose();
        },
      });
    }

    if (
      normalizedQuery.includes('story') ||
      normalizedQuery.includes('tour') ||
      normalizedQuery.includes('guide')
    ) {
      semanticActions.push({
        id: 'ask-start-story',
        label: 'Start guided story',
        hint: 'tour',
        value: 'start guided story tour guide',
        run: () => {
          onStartStory();
          onClose();
        },
      });
    }

    if (normalizedQuery.includes('audience') || normalizedQuery.includes('persona') || normalizedQuery.includes('path')) {
      semanticActions.push({
        id: 'ask-audience',
        label: 'Open audience choice',
        hint: 'persona',
        value: 'audience persona path',
        run: () => {
          onOpenAudienceChoice();
          onClose();
        },
      });
    }

    const personaFromQuery = (Object.keys(PERSONA_LABELS) as Persona[]).find((candidate) =>
      normalizedQuery.includes(candidate),
    );

    if (personaFromQuery) {
      semanticActions.push({
        id: `ask-persona-${personaFromQuery}`,
        label: `Switch persona to ${PERSONA_LABELS[personaFromQuery]}`,
        hint: 'persona',
        value: `persona ${personaFromQuery} ${PERSONA_LABELS[personaFromQuery].toLowerCase()}`,
        run: () => {
          onSetPersona(personaFromQuery);
          onStartStory(PERSONA_DEFAULT_STORY[personaFromQuery]);
          onClose();
        },
      });
    }

    if (normalizedQuery.includes('journey') && recentJourney.length > 0) {
      const latest = recentJourney[0];
      semanticActions.push({
        id: 'ask-latest-journey',
        label: `Jump back to ${latest.label}`,
        hint: 'journey',
        value: `journey latest ${latest.label.toLowerCase()}`,
        run: () => {
          onFocusNode(latest.nodeId);
          onClose();
        },
      });
    }

    const scoredNodes = searchableNodes
      .map((node) => {
        const searchable = `${node.label} ${node.id} ${node.kind}`.toLowerCase();
        let score = 0;

        if (searchable.includes(normalizedQuery)) score += 8;
        tokens.forEach((token) => {
          if (searchable.includes(token)) score += 2;
        });
        if (isProjectIntent && node.kind === 'project') score += 2;
        if (isSkillIntent && node.kind === 'skill') score += 2;

        return { node, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const nodeActions: AskResult[] = scoredNodes.map(({ node }) => ({
      id: `ask-focus-${node.id}`,
      label: `Focus ${node.label}`,
      hint: node.kind,
      value: `${node.label} ${node.id} ${node.kind}`,
      run: () => {
        onFocusNode(node.id);
        onClose();
      },
    }));

    return [...semanticActions, ...nodeActions];
  }, [
    onClose,
    onFocusNode,
    onOpenAudienceChoice,
    onSetPersona,
    onStartStory,
    onStopStory,
    query,
    recentJourney,
    searchableNodes,
  ]);

  const openGitHub = () => {
    window.open('https://github.com/richardramos-dev', '_blank');
    onClose();
  };

  const openCv = () => {
    window.open('/cv-richard-ramos.pdf');
    onClose();
  };

  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <motion.div
        className={styles.palette}
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -8 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        <Command label="Command palette">
          <div className={styles.inputWrap}>
            <span className={styles.kbdIcon}>?</span>
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Ask the map, jump to nodes, or run actions..."
              className={styles.input}
            />
            <button className={styles.escBtn} onClick={onClose} type="button">
              ESC
            </button>
          </div>

          <Command.List className={styles.list}>
            <Command.Empty className={styles.empty}>No matching command.</Command.Empty>

            {askResults.length > 0 && (
              <Command.Group heading="Ask The Map" className={styles.group}>
                {askResults.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={item.value}
                    onSelect={item.run}
                    className={styles.item}
                  >
                    <span className={styles.itemLabel}>{item.label}</span>
                    <span className={styles.itemHint}>{item.hint}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group heading="Navigate" className={styles.group}>
              <Command.Item
                value="about richard center identity node"
                onSelect={() => {
                  onFocusNode('you');
                  onClose();
                }}
                className={styles.item}
              >
                <span className={styles.itemLabel}>About Richard</span>
                <span className={styles.itemHint}>focus</span>
              </Command.Item>

              <Command.Item
                value="contact send message hire"
                onSelect={() => {
                  onOpenContact();
                  onClose();
                }}
                className={styles.item}
              >
                <span className={styles.itemLabel}>Send a Message</span>
                <span className={styles.itemHint}>modal</span>
              </Command.Item>

              <Command.Item
                value="open audience choice persona"
                onSelect={() => {
                  onOpenAudienceChoice();
                  onClose();
                }}
                className={styles.item}
              >
                <span className={styles.itemLabel}>Choose Audience Path</span>
                <span className={styles.itemHint}>persona</span>
              </Command.Item>

              <Command.Item value="github profile external" onSelect={openGitHub} className={styles.item}>
                <span className={styles.itemLabel}>GitHub Profile</span>
                <span className={styles.itemHint}>external</span>
              </Command.Item>

              <Command.Item value="download cv resume pdf" onSelect={openCv} className={styles.item}>
                <span className={styles.itemLabel}>Download CV</span>
                <span className={styles.itemHint}>pdf</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Guided Story" className={styles.group}>
              <Command.Item
                value="start guided story"
                onSelect={() => {
                  onStartStory();
                  onClose();
                }}
                className={styles.item}
              >
                <span className={styles.itemLabel}>Start Guided Story</span>
                <span className={styles.itemHint}>tour</span>
              </Command.Item>
              <Command.Item
                value="stop guided story"
                onSelect={() => {
                  onStopStory();
                  onClose();
                }}
                className={styles.item}
              >
                <span className={styles.itemLabel}>Stop Guided Story</span>
                <span className={styles.itemHint}>tour</span>
              </Command.Item>
              {STORY_PATHS.map((story) => (
                <Command.Item
                  key={story.id}
                  value={`${story.label} ${story.id} story`}
                  onSelect={() => {
                    onStartStory(story.id);
                    onClose();
                  }}
                  className={styles.item}
                >
                  <span className={styles.itemLabel}>{story.label}</span>
                  <span className={styles.itemHint}>path</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Personas" className={styles.group}>
              {(Object.keys(PERSONA_LABELS) as Persona[]).map((candidate) => (
                <Command.Item
                  key={candidate}
                  value={`persona ${candidate} ${PERSONA_LABELS[candidate]} audience`}
                  onSelect={() => {
                    onSetPersona(candidate);
                    onStartStory(PERSONA_DEFAULT_STORY[candidate]);
                    onClose();
                  }}
                  className={styles.item}
                >
                  <span className={styles.itemLabel}>
                    {PERSONA_LABELS[candidate]}
                    {candidate === persona ? ' (active)' : ''}
                  </span>
                  <span className={styles.itemHint}>persona</span>
                </Command.Item>
              ))}
            </Command.Group>

            {recentJourney.length > 0 && (
              <Command.Group heading="Journey Memory" className={styles.group}>
                {recentJourney.map((entry) => (
                  <Command.Item
                    key={`${entry.nodeId}-${entry.visitedAt}`}
                    value={`journey ${entry.label} ${entry.nodeId}`}
                    onSelect={() => {
                      onFocusNode(entry.nodeId);
                      onClose();
                    }}
                    className={styles.item}
                  >
                    <span className={styles.itemLabel}>{entry.label}</span>
                    <span className={styles.itemHint}>recent</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group heading="All Nodes" className={styles.group}>
              {searchableNodes.map((node) => (
                <Command.Item
                  key={node.id}
                  value={`${node.label} ${node.id} ${node.kind}`}
                  onSelect={() => {
                    onFocusNode(node.id);
                    onClose();
                  }}
                  className={styles.item}
                >
                  <span className={styles.itemLabel}>{node.label}</span>
                  <span className={styles.itemHint}>{node.kind}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </motion.div>
    </motion.div>
  );
}
