import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

export async function api(path, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      credentials: "same-origin",
      headers: { "X-Requested-With": "nomadbooking", ...(body !== undefined && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}) },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("network", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Request failed", res.status, data.fields);
  return data;
}

/** Loads data for a component; `reload` refetches, `setData` updates after a mutation. */
export function useApi(path, { skip = false } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: !skip });
  const ctrl = useRef(null);
  const load = useCallback(() => {
    if (skip || !path) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: c.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== "AbortError") setState({ data: null, error, loading: false });
      });
  }, [path, skip]);
  useEffect(() => {
    load();
    return () => ctrl.current?.abort();
  }, [load]);
  const setData = useCallback((data) => setState((s) => ({ ...s, data: typeof data === "function" ? data(s.data) : data })), []);
  return { ...state, reload: load, setData };
}
