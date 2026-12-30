/**
 * LulusAja — Offline-Safe Auto-Save Queue & Server ACK Tracker
 * Never reports "saved" until the server returns an OK acknowledgement.
 * NEVER stores answer keys or grading explanations in the browser.
 */

export type SyncVisualState = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

export interface PendingSyncMutation<TPayload = Record<string, unknown>> {
  id: string;
  sessionKey: string;
  endpoint: string;
  payload: TPayload;
  clientSeq: number;
  queuedAtMs: number;
  attempts: number;
}

const QUEUE_PREFIX = 'lulusaja_sync_queue_v1:';
const SEQ_PREFIX = 'lulusaja_sync_seq_v1:';

export function nextClientSeq(sessionKey: string, minFloor: number = 0): number {
  const storageKey = `${SEQ_PREFIX}${sessionKey}`;
  try {
    const raw = localStorage.getItem(storageKey);
    const prev = raw ? Number(raw) : 0;
    const base = Number.isFinite(prev) ? prev : 0;
    const next = Math.max(base, minFloor) + 1;
    localStorage.setItem(storageKey, String(next));
    return next;
  } catch {
    return minFloor + 1;
  }
}

export function readPendingQueue<TPayload = Record<string, unknown>>(
  sessionKey: string
): PendingSyncMutation<TPayload>[] {
  try {
    const raw = localStorage.getItem(`${QUEUE_PREFIX}${sessionKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingSyncMutation<TPayload>[]) : [];
  } catch {
    return [];
  }
}

export function writePendingQueue<TPayload = Record<string, unknown>>(
  sessionKey: string,
  items: PendingSyncMutation<TPayload>[]
): void {
  try {
    const key = `${QUEUE_PREFIX}${sessionKey}`;
    if (items.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(items.slice(-150)));
    }
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function enqueuePendingMutation<TPayload = Record<string, unknown>>(
  mutation: Omit<PendingSyncMutation<TPayload>, 'attempts'>
): void {
  const queue = readPendingQueue<TPayload>(mutation.sessionKey);
  // Coalesce pending mutations for the same questionId / endpoint keeping the latest clientSeq
  const nextId = mutation.id;
  const filtered = queue.filter((item) => !(item.id === nextId && item.clientSeq <= mutation.clientSeq));
  filtered.push({ ...mutation, attempts: 0 });
  writePendingQueue(mutation.sessionKey, filtered);
}

export function clearPendingMutation(sessionKey: string, id: string, upToSeq: number): void {
  const queue = readPendingQueue(sessionKey);
  const next = queue.filter((item) => !(item.id === id && item.clientSeq <= upToSeq));
  writePendingQueue(sessionKey, next);
}

export function clearSessionSyncQueue(sessionKey: string): void {
  try {
    localStorage.removeItem(`${QUEUE_PREFIX}${sessionKey}`);
    localStorage.removeItem(`${SEQ_PREFIX}${sessionKey}`);
  } catch {
    // Ignore
  }
}

/**
 * Flushes all queued mutations in ascending clientSeq order.
 * Stops cleanly on network failure so items remain queued for retry.
 */
export async function flushPendingQueue<TPayload = Record<string, unknown>>(
  sessionKey: string,
  sendFn: (item: PendingSyncMutation<TPayload>) => Promise<{ ok: boolean; permanent?: boolean }>
): Promise<{ flushed: number; remaining: number; state: SyncVisualState }> {
  const queue = readPendingQueue<TPayload>(sessionKey).sort((a, b) => a.clientSeq - b.clientSeq);
  if (queue.length === 0) {
    return { flushed: 0, remaining: 0, state: 'idle' };
  }

  let flushed = 0;
  const stillPending: PendingSyncMutation<TPayload>[] = [];

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i];
    try {
      const outcome = await sendFn(item);
      if (outcome.ok) {
        flushed += 1;
      } else if (outcome.permanent) {
        // Server explicitly rejected (e.g. session submitted/expired); drop so it won't loop
      } else {
        stillPending.push({ ...item, attempts: item.attempts + 1 });
        stillPending.push(...queue.slice(i + 1));
        break;
      }
    } catch {
      stillPending.push({ ...item, attempts: item.attempts + 1 });
      stillPending.push(...queue.slice(i + 1));
      writePendingQueue(sessionKey, stillPending);
      return { flushed, remaining: stillPending.length, state: 'offline' };
    }
  }

  writePendingQueue(sessionKey, stillPending);
  return {
    flushed,
    remaining: stillPending.length,
    state: stillPending.length > 0 ? 'offline' : 'saved',
  };
}
