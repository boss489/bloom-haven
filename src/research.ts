// The lab has its own sample IDs. The first five use the original garden
// flowers. Further samples inherit the marks of their discovered parent card.
const originals = [0b000011, 0b000101, 0b001011, 0b001101, 0b010111]
export const variantIndex = (sample: number) => sample - originals.length

// Append only. Cards and their first successful crosses survive in v1 saves.
export const variants = [
  {
    name: '보랏별',
    note: '하얀 꽃잎 끝마다 보랏빛 별이 앉았어요.',
    roots: [0, 2],
    pollen: [1, 3, 4],
    target: 0b011001,
  },
  {
    name: '꿀빛잔',
    note: '노란 잔 안쪽에 해바라기씨처럼 갈색 점이 박혔어요.',
    roots: [4, 1],
    pollen: [0, 2, 3],
    target: 0b101001,
  },
  {
    name: '눈송이장미',
    note: '겹겹이 말린 분홍 꽃잎에 하얀 테가 둘렸어요.',
    roots: [3, 4],
    pollen: [1, 0, 2],
    target: 0b001111,
  },
  {
    name: '저녁종',
    note: '보랏빛 종 두 개가 나란히 매달렸어요. 안쪽은 꿀빛이에요.',
    roots: [1, 5],
    pollen: [4, 6, 2],
    target: 0b010100,
  },
  {
    name: '살구나비',
    note: '바람이 불면 살구색 날개 네 장이 가볍게 떨려요.',
    roots: [6, 3],
    pollen: [2, 0, 7],
    target: 0b011010,
  },
  {
    name: '달무리',
    note: '초승달처럼 휜 꽃잎 사이로 작은 보름달이 떠올랐어요.',
    roots: [4, 8],
    pollen: [9, 0, 2],
    target: 0b000111,
  },
]

export type Cross = { id: number; root: number; pollen: number; turn: number }
export type Research = { album: Cross[]; drafts: Cross[] }

export function missingParents(album: Cross[], id: number) {
  const v = variants[id]
  return [...v.roots, ...v.pollen]
    .map(variantIndex)
    .filter((parent) => parent >= 0 && !album.some((x) => x.id === parent))
}

export function canStudy(album: Cross[], id: number) {
  return Number.isInteger(id) && !!variants[id] && !missingParents(album, id).length
}

export function currentCross(research: Research | undefined, id: number): Cross {
  const draft = research?.drafts.find((x) => x.id === id)
  if (draft) return draft
  const v = variants[id]
  return { id, root: v.roots[0], pollen: v.pollen[0], turn: 0 }
}

// Bit zero is at twelve o'clock. Advancing one step wraps the sixth mark
// back to the top. A mark present on both parents disappears.
const marks = (sample: number) => originals[sample] ?? variants[variantIndex(sample)].target
export function pattern(cross: Cross) {
  const { id, root, pollen, turn } = cross
  const v = variants[id]
  if (
    !Number.isInteger(id) ||
    !v ||
    !v.roots.includes(root) ||
    !v.pollen.includes(pollen) ||
    !Number.isInteger(turn) ||
    turn < 0 ||
    turn > 5
  )
    throw Error('연구 화단에서 꽃과 방향을 다시 골라 주세요.')
  const left = marks(root)
  const source = marks(pollen)
  const right = ((source << turn) | (source >> (6 - turn))) & 63
  const result = left ^ right
  return { left, right, result, target: v.target, match: result === v.target }
}

export function study(previous: Research | undefined, cross: Cross, submit: boolean): Research {
  const album = previous?.album ?? []
  if (!canStudy(album, cross.id)) throw Error('먼저 필요한 품종을 찾아보세요.')
  const { match } = pattern(cross)
  const drafts = previous?.drafts.filter((x) => x.id !== cross.id) ?? []
  if (!submit) return { album, drafts: [...drafts, { ...cross }] }
  if (!match) throw Error('예상 무늬와 목표 무늬가 달라요.')
  if (album.some((x) => x.id === cross.id)) return { album, drafts }
  return { album: [...album, { ...cross }], drafts }
}

export function validResearch(research: Research) {
  if (!research) return false
  for (const list of [research.album, research.drafts]) {
    if (!Array.isArray(list) || list.length > variants.length) return false
  }
  const seen: Cross[] = []
  try {
    for (const cross of research.album) {
      if (!canStudy(seen, cross.id) || seen.some((x) => x.id === cross.id) || !pattern(cross).match)
        return false
      seen.push(cross)
    }
    const pending = new Set<number>()
    for (const cross of research.drafts) {
      if (!canStudy(seen, cross.id) || pending.has(cross.id)) return false
      pattern(cross)
      pending.add(cross.id)
    }
    return true
  } catch {
    return false
  }
}
