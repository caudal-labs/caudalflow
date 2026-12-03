import { useFlowStore } from '../stores/flowStore';
import { useChatStore } from '../stores/chatStore';
import { calculateBranchPosition } from './nodeLayout';
import { getBranchSystemPrompt } from './systemPrompts';

const LABEL_MAX_LENGTH = 40;

/**
 * Parent messages used to build a branch's system prompt.
 *
 * For a branch anchored to a parent message (created with "Branch from this message"),
 * the conversation is cut after that message, so questions asked later in the parent
 * don't leak into the branch's topic hint. Without an anchor, or if the anchored
 * message no longer exists in the parent, all parent messages are used.
 */
export function getBranchParentMessages(
  parentNodeId: string,
  anchorMessageId?: string,
): Array<{ role: string; content: string }> {
  const messages = useChatStore.getState().getMessages(parentNodeId);
  const anchorIndex = anchorMessageId ? messages.findIndex((m) => m.id === anchorMessageId) : -1;
  const relevant = anchorIndex >= 0 ? messages.slice(0, anchorIndex + 1) : messages;
  return relevant.map((m) => ({ role: m.role, content: m.content }));
}

/**
 * Creates a child chat node branched from `parentNodeId`: positions it next to
 * the parent, links it with a labelled edge, and seeds its conversation with
 * the branch system prompt built from the parent's conversation.
 *
 * Shared by "branch from selection" and "branch from message". `anchorMessageId` is only
 * passed for message branches and is stored as `branchFromMessageId` on the node.
 * Returns the new node id, or null if the parent does not exist.
 */
export function createBranchNode(
  parentNodeId: string,
  label: string,
  anchorMessageId?: string,
): string | null {
  const flowStore = useFlowStore.getState();
  const parentNode = flowStore.nodes.find((n) => n.id === parentNodeId);
  if (!parentNode) return null;

  const position = calculateBranchPosition(parentNode, flowStore.getChildCount(parentNodeId));
  const newNodeId = flowStore.addChatNode(position, {
    topic: label,
    parentNodeId,
    branchText: label,
    collapsed: false,
    ...(anchorMessageId ? { branchFromMessageId: anchorMessageId } : {}),
  });
  flowStore.addEdge(parentNodeId, newNodeId, label);

  const chatStore = useChatStore.getState();
  chatStore.initConversation(newNodeId);
  const parentMessages = getBranchParentMessages(parentNodeId, anchorMessageId);
  chatStore.addMessage(newNodeId, 'system', getBranchSystemPrompt(parentNode.data.topic, parentMessages));

  return newNodeId;
}

/** Short single-line label for a message, used as the branch topic and edge label. */
export function messageBranchLabel(content: string): string {
  const plain = content
    .replace(/[#*_`>[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > LABEL_MAX_LENGTH ? `${plain.slice(0, LABEL_MAX_LENGTH).trimEnd()}…` : plain;
}

/**
 * Branches a new chat node from the end of an assistant message, without a text selection.
 *
 * The new node gets the same branch context as a selection branch, plus copies of the
 * anchored exchange (the user question that led to the reply, and the reply itself) so the
 * branch visibly starts from that message and the model sees it as conversation history.
 * The user then types their own follow-up; nothing is auto-sent.
 *
 * Returns the new node id, or null if the node/message does not exist or is not a
 * non-empty assistant message.
 */
export function createBranchFromMessage(parentNodeId: string, messageId: string): string | null {
  const parentMessages = useChatStore.getState().getMessages(parentNodeId);
  const index = parentMessages.findIndex((m) => m.id === messageId);
  const message = parentMessages[index];
  if (!message || message.role !== 'assistant' || !message.content.trim()) return null;

  const newNodeId = createBranchNode(parentNodeId, messageBranchLabel(message.content), message.id);
  if (!newNodeId) return null;

  const chatStore = useChatStore.getState();
  const question = parentMessages
    .slice(0, index)
    .reverse()
    .find((m) => m.role === 'user');
  if (question) {
    chatStore.addMessage(newNodeId, 'user', question.content, question.images);
  }
  chatStore.addMessage(newNodeId, 'assistant', message.content);

  return newNodeId;
}
