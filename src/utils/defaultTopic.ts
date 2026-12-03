import { resources } from '../i18n/resources';

/**
 * Every translation of the default topic given to new chat nodes ("New Chat", "新建对话", ...).
 * Collected across all languages so a node keeps being recognised as untitled even if it was
 * created under a different UI language than the current one.
 */
const DEFAULT_TOPICS: ReadonlySet<string> = new Set(
  Object.values(resources).map((r) => r.translation.canvas.newChat),
);

/** True when the topic is still the untitled default, in any supported UI language. */
export function isDefaultTopic(topic: string | undefined): boolean {
  return topic !== undefined && DEFAULT_TOPICS.has(topic);
}
