import { Button } from './Controls'

// Cells the app lowered so they can be cut from an imported shape, with a button for the other number. from: the user's
// own number. to: the one that suits the shape. count: the one in use.
export type CellChoice = { from: number; to: number; count: number }

export function CellNote({ choice, onChoose }: { choice: CellChoice; onChoose: (count: number) => void }) {
  const n = (count: number) => count.toLocaleString()
  const fewer = choice.count === choice.to
  const other = fewer ? choice.from : choice.to
  return <div className="cell-note">
    <p className="hint">{fewer ? `Cells lowered from ${n(choice.from)} to ${n(choice.to)}. Many of ${n(choice.from)} would be too small to cut.`
      : `Many of the ${n(choice.from)} cells are too small to cut at this size.`}</p>
    <Button className="wide" onClick={() => onChoose(other)}
      tip={fewer ? `Make ${n(other)} cells anyway, for finer detail. That’s fine for print or screen, but many would be too small to cut.`
        : `Go back to ${n(other)} cells, which are big enough to cut.`}>Use {n(other)} cells</Button>
  </div>
}
