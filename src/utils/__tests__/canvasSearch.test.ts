import { describe, it, expect } from 'vitest';
import {
  isEditableTarget,
  isSearchShortcut,
  normalizeQuery,
  reconcileResultIndex,
  searchNodes,
  stepResultIndex,
  type NodeSearchResult,
} from '../canvasSearch';
import type { ChatMessage, Conversation, MessageRole } from '../../types/chat';

function msg(id: string, role: MessageRole, content: string): ChatMessage {
  return { id, role, content, timestamp: 0 };
}

function conv(nodeId: string, messages: ChatMessage[]): Conversation {
  return { nodeId, messages, isStreaming: false };
}

const nodes = [
  { id: 'a', topic: 'Quantum computing' },
  { id: 'b', topic: 'Cooking pasta' },
  { id: 'c', topic: '机器学习' },
  { id: 'd', topic: 'Empty node' },
];

const conversations: Record<string, Conversation> = {
  a: conv('a', [
    msg('a0', 'system', 'You are a helpful assistant about Qubits'),
    msg('a1', 'user', 'What is a qubit?'),
    msg('a2', 'assistant', 'A QUBIT is the basic unit of quantum information.'),
  ]),
  b: conv('b', [
    msg('b1', 'user', 'How long to boil pasta?'),
    msg('b2', 'assistant', 'About 10 minutes, unlike a qubit.'),
  ]),
  c: conv('c', [
    msg('c1', 'user', '什么是神经网络？'),
    msg('c2', 'assistant', '神经网络是一种机器学习模型。'),
  ]),
};

function ids(results: NodeSearchResult[]): string[] {
  return results.map((r) => r.nodeId);
}

describe('normalizeQuery', () => {
  it('trims and lower-cases', () => {
    expect(normalizeQuery('  Qubit ')).toBe('qubit');
  });

  it('returns empty string for whitespace', () => {
    expect(normalizeQuery('   ')).toBe('');
  });
});

describe('searchNodes', () => {
  it('returns matching nodes across conversations in node order', () => {
    const results = searchNodes('qubit', nodes, conversations);
    expect(ids(results)).toEqual(['a', 'b']);
    expect(results[0].messageIds).toEqual(['a1', 'a2']);
    expect(results[1].messageIds).toEqual(['b2']);
  });

  it('matches case-insensitively', () => {
    expect(ids(searchNodes('QuBiT', nodes, conversations))).toEqual(['a', 'b']);
    expect(ids(searchNodes('PASTA', nodes, conversations))).toEqual(['b']);
  });

  it('returns no results for an empty or blank query', () => {
    expect(searchNodes('', nodes, conversations)).toEqual([]);
    expect(searchNodes('   ', nodes, conversations)).toEqual([]);
  });

  it('skips system messages', () => {
    const results = searchNodes('helpful assistant', nodes, conversations);
    expect(results).toEqual([]);
  });

  it('matches node topics even without message matches', () => {
    const results = searchNodes('empty', nodes, conversations);
    expect(results).toEqual([{ nodeId: 'd', topicMatch: true, messageIds: [] }]);
  });

  it('flags topic matches alongside message matches', () => {
    const [result] = searchNodes('quantum', nodes, conversations);
    expect(result).toEqual({ nodeId: 'a', topicMatch: true, messageIds: ['a2'] });
  });

  it('finds Chinese text inside a sentence (no word boundaries)', () => {
    expect(ids(searchNodes('神经', nodes, conversations))).toEqual(['c']);
    expect(searchNodes('机器学习', nodes, conversations)[0]).toEqual({
      nodeId: 'c',
      topicMatch: true,
      messageIds: ['c2'],
    });
  });

  it('ignores conversations of nodes that are not on the canvas', () => {
    const orphan = { ...conversations, z: conv('z', [msg('z1', 'user', 'qubit')]) };
    expect(ids(searchNodes('qubit', nodes, orphan))).toEqual(['a', 'b']);
  });

  it('handles nodes without a conversation', () => {
    expect(searchNodes('nothing', [{ id: 'x', topic: 'x' }], {})).toEqual([]);
  });
});

describe('stepResultIndex', () => {
  it('moves forward and wraps to the start', () => {
    expect(stepResultIndex(0, 3, 1)).toBe(1);
    expect(stepResultIndex(2, 3, 1)).toBe(0);
  });

  it('moves backward and wraps to the end', () => {
    expect(stepResultIndex(1, 3, -1)).toBe(0);
    expect(stepResultIndex(0, 3, -1)).toBe(2);
  });

  it('stays on the only result', () => {
    expect(stepResultIndex(0, 1, 1)).toBe(0);
    expect(stepResultIndex(0, 1, -1)).toBe(0);
  });

  it('returns -1 when there are no results', () => {
    expect(stepResultIndex(0, 0, 1)).toBe(-1);
    expect(stepResultIndex(-1, 0, -1)).toBe(-1);
  });

  it('starts at the first/last result from an invalid index', () => {
    expect(stepResultIndex(-1, 4, 1)).toBe(0);
    expect(stepResultIndex(-1, 4, -1)).toBe(3);
    expect(stepResultIndex(9, 4, 1)).toBe(0);
  });
});

describe('reconcileResultIndex', () => {
  const results: NodeSearchResult[] = [
    { nodeId: 'a', topicMatch: false, messageIds: ['1'] },
    { nodeId: 'b', topicMatch: false, messageIds: ['2'] },
  ];

  it('keeps the current node when it still matches', () => {
    expect(reconcileResultIndex('b', results)).toBe(1);
  });

  it('falls back to the first result when the current node no longer matches', () => {
    expect(reconcileResultIndex('gone', results)).toBe(0);
    expect(reconcileResultIndex(null, results)).toBe(0);
  });

  it('returns -1 for no results', () => {
    expect(reconcileResultIndex('a', [])).toBe(-1);
  });
});

describe('isSearchShortcut', () => {
  const base = { key: 'f', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };

  it('detects Ctrl+F and Cmd+F', () => {
    expect(isSearchShortcut({ ...base, ctrlKey: true })).toBe(true);
    expect(isSearchShortcut({ ...base, metaKey: true })).toBe(true);
    expect(isSearchShortcut({ ...base, key: 'F', ctrlKey: true })).toBe(true);
  });

  it('ignores plain F and other modifier combos', () => {
    expect(isSearchShortcut(base)).toBe(false);
    expect(isSearchShortcut({ ...base, ctrlKey: true, shiftKey: true })).toBe(false);
    expect(isSearchShortcut({ ...base, metaKey: true, altKey: true })).toBe(false);
    expect(isSearchShortcut({ ...base, key: 'g', ctrlKey: true })).toBe(false);
  });
});

describe('isEditableTarget', () => {
  it('detects text fields', () => {
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' })).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  });

  it('treats other elements as non-editable', () => {
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: false })).toBe(false);
    expect(isEditableTarget({ tagName: 'BODY' })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
