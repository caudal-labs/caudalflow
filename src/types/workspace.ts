import type { ChatNode, TopicEdge } from './flow';
import type { Conversation } from './chat';
import type { Bookmark } from './bookmark';

export interface WorkspaceMetadata {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  description?: string;
  /** Optional system prompt applied to every chat in this workspace (after the global one). */
  systemPrompt?: string;
}

export interface WorkspaceData {
  nodes: ChatNode[];
  edges: TopicEdge[];
  conversations: Record<string, Conversation>;
}

export interface WorkspaceFile {
  version: 1;
  type: 'caudalflow-workspace';
  metadata: WorkspaceMetadata;
  data: WorkspaceData;
  /** Optional so files exported before bookmarks existed still import. */
  bookmarks?: Bookmark[];
}
