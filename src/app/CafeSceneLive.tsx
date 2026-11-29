"use client";

import CafeScene from "./CafeScene";
import { useVisit } from "../lib/visits";

// The café scene that knows which visit this is. The server (and a visitor with
// no JavaScript) always gets the daytime scene; after load it becomes sunset on
// the second visit and night from the third.
export default function CafeSceneLive() {
  const { tod } = useVisit();
  return <CafeScene tod={tod} />;
}
