import { useEffect, useState } from "react";
import { isChristmasSeasonActive, millisecondsUntilMuscatMidnight } from "@/lib/christmasSeason";

export function useChristmasSeason() {
  const [enabled, setEnabled] = useState(isChristmasSeasonActive);

  useEffect(() => {
    let timer: number;
    const updateAtMidnight = () => {
      setEnabled(isChristmasSeasonActive());
      timer = window.setTimeout(updateAtMidnight, millisecondsUntilMuscatMidnight() + 1_000);
    };

    timer = window.setTimeout(updateAtMidnight, millisecondsUntilMuscatMidnight() + 1_000);
    return () => window.clearTimeout(timer);
  }, []);

  return enabled;
}
