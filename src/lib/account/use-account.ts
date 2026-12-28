"use client";

import { useSyncExternalStore } from "react";
import { getAccount, getServerAccount, subscribeAccount } from "./account";

export function useAccount() {
  return useSyncExternalStore(subscribeAccount, getAccount, getServerAccount);
}
