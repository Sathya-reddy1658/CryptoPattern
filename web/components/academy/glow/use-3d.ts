"use client";

import { useSyncExternalStore } from "react";
import { useDevice } from "@/lib/ui/capable";

let weak: boolean | null = null;
const never = () => () => {};
function isWeak() {
  if (weak !== null) return weak;
  const n = navigator as { deviceMemory?: number; hardwareConcurrency?: number; connection?: { saveData?: boolean } };
  return (weak = (n.deviceMemory ?? 8) <= 1 || (n.hardwareConcurrency ?? 8) <= 2 || n.connection?.saveData === true);
}
/** Null when the still version should stay: no 3D here, a very weak phone, or data saving. */
export function use3d(): { light: boolean } | null {
  const device = useDevice();
  const slow = useSyncExternalStore(never, isWeak, () => true);
  return device?.webgl && !slow ? device : null;
}
