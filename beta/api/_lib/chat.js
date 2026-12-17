// Pure helpers for /api/creature, kept apart from the handler so they can be tested.

export const LIMITS = {
  /** Turns of history sent to the model (user and assistant together). */
  turns: 12,
  /** Characters in one message, and in the whole conversation. */
  message: 800,
  total: 6000,
};

/**
 * Checks the request body and returns the conversation to send, or an error.
 * Only user and assistant turns are accepted; the last one must be the visitor's.
 */
export function readConversation(body) {
  const list = body && Array.isArray(body.messages) ? body.messages : null;
  if (!list || !list.length) return { error: 'messages is required' };
  const turns = [];
  for (const m of list.slice(-LIMITS.turns)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return { error: 'each message needs a role of user or assistant, and text content' };
    }
    const content = m.content.trim().slice(0, LIMITS.message);
    if (content) turns.push({ role: m.role, content });
  }
  if (!turns.length || turns[turns.length - 1].role !== 'user') return { error: 'the last message must be from the user' };
  let total = 0;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    total += turns[i].content.length;
    if (total > LIMITS.total) return { turns: dropToUser(turns.slice(i + 1)) };
  }
  return { turns: dropToUser(turns) };
}

/** Conversations sent to the model start with a user turn. */
function dropToUser(turns) {
  const first = turns.findIndex((t) => t.role === 'user');
  return first < 0 ? turns : turns.slice(first);
}

/**
 * Turns an OpenAI-compatible chat completions SSE stream into plain reply text.
 * Reasoning tokens (delta.reasoning, delta.reasoning_content) are dropped.
 */
export function sseToText(upstream) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  let done = false;

  function emit(line, controller) {
    if (done) return;
    if (line.trim() === 'data: [DONE]') {
      done = true;
      return;
    }
    const text = deltaText(line);
    if (text) controller.enqueue(encoder.encode(text));
  }
  return upstream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) emit(line, controller);
    },
    flush(controller) {
      emit(buffer + decoder.decode(), controller);
      if (!done) throw new Error('Incomplete model stream');
    },
  }));
}

function deltaText(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return '';
  const data = trimmed.slice(5).trim();
  if (!data || data === '[DONE]') return '';
  try {
    const content = JSON.parse(data)?.choices?.[0]?.delta?.content;
    return typeof content === 'string' ? content : '';
  } catch {
    return '';
  }
}
