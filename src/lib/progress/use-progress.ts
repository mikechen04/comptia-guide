"use client";

import { useSyncExternalStore } from "react";
import { emptyProgress } from "./progress";
import { getProgress, subscribe } from "./store";

/** The current progress. Empty on the server, since progress lives in the browser. */
export function useProgress() {
  return useSyncExternalStore(subscribe, getProgress, () => emptyProgress);
}
