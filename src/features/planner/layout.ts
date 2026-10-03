import type { TimeBlock } from "@/lib/types"

export type PlacedBlock = {
  block: TimeBlock
  /** minutes from the column's midnight */
  startMin: number
  endMin: number
  lane: number
  lanes: number
}

/**
 * Clips blocks to one day column and assigns side-by-side lanes so
 * overlapping blocks stay readable. Lanes are shared within a cluster of
 * mutually overlapping blocks.
 */
export function layoutColumn(blocks: TimeBlock[], dayStart: Date, dayEnd: Date): PlacedBlock[] {
  const segments = blocks
    .filter((b) => b.startsAt < dayEnd && b.endsAt > dayStart)
    .map((block) => {
      const s = Math.max(block.startsAt.getTime(), dayStart.getTime())
      const e = Math.min(block.endsAt.getTime(), dayEnd.getTime())
      return {
        block,
        startMin: (s - dayStart.getTime()) / 60_000,
        endMin: (e - dayStart.getTime()) / 60_000,
        lane: 0,
        lanes: 1,
      }
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)

  let cluster: PlacedBlock[] = []
  let laneEnds: number[] = []
  let clusterEnd = -Infinity
  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length
    cluster = []
    laneEnds = []
  }

  for (const seg of segments) {
    if (seg.startMin >= clusterEnd) flush()
    let lane = laneEnds.findIndex((end) => end <= seg.startMin)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(seg.endMin)
    } else {
      laneEnds[lane] = seg.endMin
    }
    seg.lane = lane
    cluster.push(seg)
    clusterEnd = Math.max(clusterEnd, seg.endMin)
  }
  flush()
  return segments
}
