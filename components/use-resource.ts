"use client";

import { useCallback, useEffect, useState } from "react";

type Resource<T> =
  { status: "loading" } | { status: "error" } | { status: "ready"; value: T };

export function useResource<T>(url: string) {
  const [resource, setResource] = useState<Resource<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    setResource({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Request failed");
        const value = (await response.json()) as T;
        if (!controller.signal.aborted) setResource({ status: "ready", value });
      } catch {
        if (!controller.signal.aborted) setResource({ status: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, attempt]);

  return { resource, reload };
}
