import { useEffect, useState } from "react";
export function useNow(read: () => number, ms = 1000) { const [now, set] = useState(read); useEffect(() => { set(read()); const i = setInterval(() => set(read()), ms); return () => clearInterval(i); }, [read, ms]); return now; }
