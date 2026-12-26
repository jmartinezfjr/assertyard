"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False until React controls the page. Buttons stay disabled until then, so an early click is never lost. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
