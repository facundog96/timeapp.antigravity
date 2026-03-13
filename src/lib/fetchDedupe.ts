const requestCache = new Map<string, Promise<any>>();

/**
 * Deduplicates identical fetch requests that occur within the same tick or a short timeframe.
 * Useful for React Strict Mode and Next.js prefetching where useEffect runs twice.
 */
export async function fetchWithDedupe(url: string, options?: RequestInit): Promise<Response> {
  // Only deduplicate GET requests
  if (options?.method && options.method !== 'GET') {
    return fetch(url, options);
  }

  const cacheKey = `${url}-${JSON.stringify(options || {})}`;

  // If a request is already in progress, return its promise
  if (requestCache.has(cacheKey)) {
    return requestCache.get(cacheKey)!;
  }

  // Otherwise, start a new request and cache the promise
  const requestPromise = fetch(url, options)
    .then((res) => {
      // Clone the response so it can be consumed by multiple callers
      return res.clone();
    })
    .finally(() => {
      // Clean up the cache after the request finishes to allow future refetches
      // A small timeout ensures concurrent effect runs map to the same promise
      setTimeout(() => {
        requestCache.delete(cacheKey);
      }, 50);
    });

  requestCache.set(cacheKey, requestPromise);

  return requestPromise;
}
