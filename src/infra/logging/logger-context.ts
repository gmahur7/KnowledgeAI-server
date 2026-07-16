import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Per-request context propagated implicitly through async calls. Lets any layer
 * (services, repositories, caches) emit logs stamped with the request's
 * correlationId without having to thread it through every function signature.
 */
export interface LogContext {
  correlationId?: string;
}

const storage = new AsyncLocalStorage<LogContext>();

/** Run `fn` (and everything it awaits) with the given log context bound. */
export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  return storage.run(context, fn);
}

/** Read the active log context, if the caller is inside `runWithLogContext`. */
export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}
