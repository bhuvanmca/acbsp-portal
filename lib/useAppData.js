'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getData, saveData } from './storage';

// Loads the portal data once `enabled` is true (after the login check).
// update(fn): copies the data, lets fn change the copy, saves it and re-renders.
export function useAppData(enabled) {
  const [data, setData] = useState(null);
  const ref = useRef(null);

  const reload = useCallback(() => {
    const d = getData();
    ref.current = d;
    setData(d);
  }, []);

  useEffect(() => { if (enabled) reload(); }, [enabled, reload]);

  const update = useCallback((fn) => {
    const next = structuredClone(ref.current);
    fn(next);
    saveData(next);
    ref.current = next;
    setData(next);
    return next;
  }, []);

  return { data, update, reload };
}
