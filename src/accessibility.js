export const TEXTSCALE_KEY = 'jandj-text-scale'
export const TEXTSCALE_MIN = 0.85
export const TEXTSCALE_MAX = 1.3
export const TEXTSCALE_STEP = 0.15

const SCALE_CLASS = {
  0.85: 'ts85',
  1: 'ts100',
  1.15: 'ts115',
  1.3: 'ts130',
}

const NUMERIC = ['0.85', '1', '1.15', '1.3']

function clamp(s) {
  return Math.min(TEXTSCALE_MAX, Math.max(TEXTSCALE_MIN, s))
}

export function getTextScale() {
  try {
    const v = localStorage.getItem(TEXTSCALE_KEY)
    if (!NUMERIC.includes(v)) return 1
    return Number(v)
  } catch {
    return 1
  }
}

export function applyTextScale(scale) {
  const s = clamp(scale)
  const d = document.documentElement
  const set = SCALE_CLASS[s]
  for (const k of Object.keys(SCALE_CLASS)) d.classList.remove(SCALE_CLASS[k])
  if (set) d.classList.add(set)
  try {
    localStorage.setItem(TEXTSCALE_KEY, String(s))
  } catch {
    /* ignore */
  }
  return s
}

export function initTextScale() {
  applyTextScale(getTextScale())
}

export function scaleText(delta) {
  const current = getTextScale()
  const next = Math.round((clamp(current) + delta) * 100) / 100
  return applyTextScale(next)
}