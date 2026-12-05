import { useCallback, useEffect, useRef, useState } from "react";

// un message court qui disparaît seul après `duration` ms
export function useToast(duration = 2000) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // on quitte l'écran : le minuteur ne doit plus modifier l'état
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const show = useCallback(
    (text: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setMessage(text);
      timerRef.current = setTimeout(() => setMessage(null), duration);
    },
    [duration],
  );

  return { message, show };
}
