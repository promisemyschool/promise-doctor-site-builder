import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Keeps the last 30 versions of `value`. While `editing` is false (just loaded
 * or saved) the history restarts from the current value.
 */
export function useUndo<T>(value: T, restore: (previous: T) => void, editing: boolean) {
  const past = useRef<T[]>([]);
  const current = useRef(value);
  const [size, setSize] = useState(0);
  const key = JSON.stringify(value);

  useEffect(() => {
    if (!editing) {
      past.current = [];
      current.current = value;
      setSize(0);
      return;
    }
    // Group quick keystrokes into one step.
    const timer = setTimeout(() => {
      if (JSON.stringify(current.current) === key) return;
      past.current = [...past.current.slice(-29), current.current];
      current.current = value;
      setSize(past.current.length);
    }, 600);
    return () => clearTimeout(timer);
    // `key` stands for `value`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, editing]);

  const undo = useCallback(() => {
    const previous = past.current.pop();
    if (previous === undefined) return;
    current.current = previous;
    setSize(past.current.length);
    restore(previous);
  }, [restore]);

  return { undo, canUndo: size > 0 };
}
