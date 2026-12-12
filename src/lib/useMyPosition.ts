import { useCallback, useEffect, useState } from "react";
import { getPosition, LocationError, type Position } from "./location";
import { useProfile } from "./session";

/** Кеш останньої позиції між вкладками, щоб не смикати GPS на кожному переході. */
let last: Position | null = null;
let lastAt = 0;

export function useMyPosition(enabled: boolean) {
  const { demoGps } = useProfile();
  const [pos, setPos] = useState<Position | null>(last);
  const [error, setError] = useState<LocationError | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = await getPosition();
      last = p;
      lastAt = Date.now();
      setPos(p);
      return p;
    } catch (e) {
      setError(e instanceof LocationError ? e : new LocationError("unavailable", "Геолокація недоступна"));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const stale = !last || Date.now() - lastAt > 60_000 || (last.source === "demo") !== demoGps;
    if (stale) void refresh();
  }, [enabled, demoGps, refresh]);

  return { pos, error, loading, refresh };
}
