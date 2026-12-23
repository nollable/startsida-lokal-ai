// En gemensam animationsloop för alla rutor, i stället för en loop per ruta.
// Loopen går bara när någon behöver den. Dolda flikar pausas av webbläsaren.

type Tick = (dt: number) => boolean // false = klar, ta bort mig

const MIN_FRAME = 1 / 62 // rita inte oftare än ca 60 gånger i sekunden på snabba skärmar
const ticks = new Set<Tick>()
let raf = 0
let last = 0

function loop(time: number) {
  raf = requestAnimationFrame(loop)
  const passed = last ? (time - last) / 1000 : MIN_FRAME
  if (passed < MIN_FRAME * 0.9) return
  last = time
  const dt = Math.min(passed, 0.1)
  for (const tick of [...ticks]) if (!tick(dt)) ticks.delete(tick)
  if (ticks.size === 0) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

// Returnerar en funktion som tar bort den igen
export function addToTicker(tick: Tick): () => void {
  ticks.add(tick)
  if (!raf) {
    last = 0
    raf = requestAnimationFrame(loop)
  }
  return () => {
    ticks.delete(tick)
  }
}
