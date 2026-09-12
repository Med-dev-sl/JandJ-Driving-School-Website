import { useState } from 'react'
import {
  applyTextScale,
  getTextScale,
  scaleText,
  TEXTSCALE_MAX,
  TEXTSCALE_MIN,
  TEXTSCALE_STEP,
} from '../accessibility.js'
import './TextSize.css'

export default function TextSize() {
  const [scale, setScale] = useState(getTextScale)

  const bump = (delta) => {
    setScale(scaleText(delta))
  }

  return (
    <div className="textsize" role="group" aria-label="Text size adjust">
      <span className="textsize-badge" aria-hidden="true">
        Aa
      </span>
      <button
        type="button"
        className="textsize-btn textsize-btn--minus"
        onClick={() => bump(-TEXTSCALE_STEP)}
        disabled={scale <= TEXTSCALE_MIN}
        aria-label="Decrease text size"
        title="Decrease text size (A-)"
      >
        A−
      </button>
      <span className="textsize-meter" aria-hidden="true">
        {Math.round(scale * 100)}%
      </span>
      <button
        type="button"
        className="textsize-btn textsize-btn--plus"
        onClick={() => bump(TEXTSCALE_STEP)}
        disabled={scale >= TEXTSCALE_MAX}
        aria-label="Increase text size"
        title="Increase text size (A+)"
      >
        A+
      </button>
      <button
        type="button"
        className="textsize-reset"
        onClick={() => setScale(applyTextScale(1))}
        aria-label="Reset text size to default"
        title="Reset text size"
      >
        ↺
      </button>
    </div>
  )
}