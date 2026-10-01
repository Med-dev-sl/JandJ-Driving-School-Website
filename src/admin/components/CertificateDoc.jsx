import logoFallback from '../../assets/logo.jpeg'

// A4 landscape @96dpi
export const CERT_W = 1123
export const CERT_H = 794

function fmtDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return iso
  }
}

function fill(text, data) {
  return String(text || '')
    .replace(/\{name\}/g, data.student_name || '—')
    .replace(/\{course\}/g, data.course_name || '—')
    .replace(/\{duration\}/g, data.duration || '—')
    .replace(/\{application_number\}/g, data.application_number || '—')
}

function CornerOrnaments({ primary, accent }) {
  const base = { position: 'absolute', width: 46, height: 46, pointerEvents: 'none' }
  const line = { position: 'absolute', background: accent }
  return (
    <>
      {[
        { top: 22, left: 22, h: { top: 0, left: 0 }, v: { top: 0, left: 0 } },
        { top: 22, right: 22, h: { top: 0, right: 0 }, v: { top: 0, right: 0 } },
        { bottom: 22, left: 22, h: { bottom: 0, left: 0 }, v: { bottom: 0, left: 0 } },
        { bottom: 22, right: 22, h: { bottom: 0, right: 0 }, v: { bottom: 0, right: 0 } },
      ].map((c, i) => (
        <div key={i} style={{ ...base, top: c.top, left: c.left, right: c.right, bottom: c.bottom }}>
          <div style={{ ...line, ...c.h, width: 46, height: 3 }} />
          <div style={{ ...line, ...c.v, width: 3, height: 46 }} />
          <div style={{
            position: 'absolute', top: '50%', left: '50%', width: 10, height: 10,
            background: primary, transform: 'translate(-50%,-50%) rotate(45deg)',
          }} />
        </div>
      ))}
    </>
  )
}

function Seal({ accent, primary }) {
  return (
    <div style={{
      width: 118, height: 118, borderRadius: '50%', position: 'relative',
      border: `3px solid ${primary}`, background: `radial-gradient(circle at 32% 28%, #fff7ec, #ffe9d2 58%, #ffd9b3)`,
      boxShadow: `0 0 0 4px #fffdf9, 0 0 0 6px ${accent}, 0 6px 18px rgba(15,17,21,.14)`,
      display: 'grid', placeItems: 'center',
    }}>
      <div style={{
        position: 'absolute', inset: 9, borderRadius: '50%',
        border: `1.5px dashed ${primary}`, opacity: .55,
      }} />
      <div style={{ textAlign: 'center', lineHeight: 1.05 }}>
        <div style={{ fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700, fontSize: 26, color: primary }}>J&amp;J</div>
        <div style={{ fontSize: 8, letterSpacing: '.22em', fontWeight: 800, color: '#964905', marginTop: 2 }}>CERTIFIED</div>
        <div style={{ fontSize: 11, color: accent, marginTop: 1 }}>★</div>
        <div style={{ fontSize: 7, letterSpacing: '.16em', fontWeight: 700, color: primary, opacity: .8 }}>OFFICIAL SEAL</div>
      </div>
    </div>
  )
}

/**
 * The J&J certificate — designer A4 landscape document.
 * Renders at natural CERT_W×CERT_H; wrap it yourself for scaling.
 */
export default function CertificateDoc({ data = {}, template = {} }) {
  const t = {
    eyebrow: 'J & J DRIVING SCHOOL',
    title: 'Certificate of Completion',
    subtitle: 'This is to certify that',
    body_text: '{name} has successfully completed the {course} programme ({duration}) of the J & J Driving School curriculum.',
    course_label: 'Programme',
    duration_label: 'Duration',
    date_label: 'Date of completion',
    number_label: 'Certificate No.',
    signatory_name: 'The Management',
    signatory_title: 'J & J Driving School',
    primary_color: '#0f1115',
    accent_color: '#f99652',
    background_color: '#fffdf9',
    border_style: 'classic',
    show_seal: true,
    footer_text: 'Drive with confidence. Arrive with purpose. • Freetown, Sierra Leone',
    ...template,
  }
  const primary = t.primary_color
  const accent = t.accent_color
  const body = fill(t.body_text, data)
  const name = data.student_name || 'Student Name'

  return (
    <div style={{
      width: CERT_W, height: CERT_H, position: 'relative', overflow: 'hidden',
      background: t.background_color, color: primary,
      fontFamily: "'Public Sans', system-ui, Arial, sans-serif",
      boxSizing: 'border-box',
    }}>
      {/* ── background watermark ── */}
      <div style={{
        position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
        pointerEvents: 'none',
      }}>
        <span style={{
          fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700, fontSize: 460,
          color: primary, opacity: .035, letterSpacing: '-.04em', lineHeight: 1,
        }}>J&amp;J</span>
      </div>

      {/* ── frames ── */}
      {t.border_style === 'classic' && (
        <>
          <div style={{ position: 'absolute', inset: 20, border: `4px solid ${primary}` }} />
          <div style={{ position: 'absolute', inset: 33, border: `2px solid ${accent}` }} />
          <CornerOrnaments primary={primary} accent={accent} />
        </>
      )}
      {t.border_style === 'modern' && (
        <>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 16, background: primary }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 22, width: 5, background: accent }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 16, background: primary }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, right: 22, width: 5, background: accent }} />
          <div style={{ position: 'absolute', inset: 40, borderTop: `2px solid ${accent}`, borderBottom: `2px solid ${accent}` }} />
        </>
      )}
      {t.border_style === 'minimal' && (
        <div style={{ position: 'absolute', inset: 28, border: `1.5px solid ${primary}`, opacity: .8 }} />
      )}

      {/* ── content ── */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', padding: '44px 84px 40px', boxSizing: 'border-box', textAlign: 'center',
      }}>
        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <img
            src={t.logo || logoFallback}
            alt="J&J"
            style={{ width: 62, height: 62, objectFit: 'cover', border: `2px solid ${primary}`, borderRadius: 4 }}
            crossOrigin="anonymous"
          />
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.34em', color: '#964905' }}>{t.eyebrow}</div>
            <div style={{ fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700, fontSize: 27, letterSpacing: '-.01em', color: primary }}>
              J&amp;J Driving School
            </div>
            <div style={{ fontSize: 10, letterSpacing: '.18em', color: '#6b7280', textTransform: 'uppercase' }}>
              Drive with confidence. Arrive with purpose.
            </div>
          </div>
        </div>

        {/* title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', margin: '20px 0 6px' }}>
          <div style={{ flex: 1, height: 1.5, background: `linear-gradient(90deg, transparent, ${accent})` }} />
          <div style={{
            fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700, fontSize: 34,
            letterSpacing: '.16em', textTransform: 'uppercase', color: primary, whiteSpace: 'nowrap',
            textShadow: `0 1px 0 ${t.background_color}`,
          }}>{t.title}</div>
          <div style={{ flex: 1, height: 1.5, background: `linear-gradient(90deg, ${accent}, transparent)` }} />
        </div>

        <div style={{ fontSize: 14, fontStyle: 'italic', color: '#6b7280', marginBottom: 8 }}>{t.subtitle}</div>

        {/* name */}
        <div style={{ position: 'relative', padding: '0 40px 10px' }}>
          <div style={{
            fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700, fontSize: 47,
            color: primary, lineHeight: 1.15, maxWidth: 820,
          }}>{name}</div>
          <div style={{
            width: 460, maxWidth: '100%', height: 2.5, margin: '10px auto 0',
            background: `linear-gradient(90deg, transparent, ${accent} 18%, ${accent} 82%, transparent)`,
          }} />
          <div style={{
            position: 'absolute', right: -4, top: -8, width: 12, height: 12,
            background: accent, transform: 'rotate(45deg)',
          }} />
          <div style={{
            position: 'absolute', left: -4, top: -8, width: 12, height: 12,
            background: accent, transform: 'rotate(45deg)',
          }} />
        </div>

        {/* body */}
        <p style={{
          maxWidth: 760, fontSize: 15.5, lineHeight: 1.75, color: '#475467',
          margin: '10px 0 0', fontFamily: "'Public Sans', Georgia, serif",
        }}>{body}</p>

        {/* meta strip */}
        <div style={{
          display: 'flex', gap: 0, marginTop: 22, width: 860,
          borderTop: `1px solid ${primary}22`, borderBottom: `1px solid ${primary}22`,
        }}>
          {[
            { label: t.course_label, value: data.course_name || '—' },
            { label: t.duration_label, value: data.duration || '—' },
            { label: t.date_label, value: fmtDate(data.completed_at) },
            { label: t.number_label, value: data.certificate_number || '—' },
          ].map((m, i) => (
            <div key={i} style={{
              flex: 1, padding: '11px 8px',
              borderLeft: i ? `1px solid ${primary}18` : 'none',
            }}>
              <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.16em', textTransform: 'uppercase', color: '#964905' }}>{m.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: primary, marginTop: 3 }}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* signatures */}
        <div style={{
          display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
          width: '100%', marginTop: 'auto', padding: '0 24px',
        }}>
          {/* date */}
          <div style={{ width: 250, textAlign: 'left' }}>
            <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.16em', textTransform: 'uppercase', color: '#964905' }}>{t.date_label}</div>
            <div style={{ fontSize: 17, fontWeight: 700, fontFamily: 'Fraunces, Georgia, serif', marginTop: 4 }}>
              {fmtDate(data.completed_at)}
            </div>
            <div style={{ width: 190, height: 1.5, background: primary, opacity: .5, marginTop: 8 }} />
            <div style={{ fontSize: 9.5, color: '#6b7280', marginTop: 5, letterSpacing: '.06em' }}>
              {data.application_number || ''}
            </div>
          </div>

          {/* seal */}
          {t.show_seal && <Seal accent={accent} primary={primary} />}

          {/* signature */}
          <div style={{ width: 300, textAlign: 'center' }}>
            <div style={{ height: 66, display: 'grid', placeItems: 'end center' }}>
              {t.signature ? (
                <img src={t.signature} alt="signature" style={{ maxHeight: 64, maxWidth: 230, objectFit: 'contain' }} crossOrigin="anonymous" />
              ) : null}
            </div>
            <div style={{ width: 250, height: 1.5, background: primary, margin: '2px auto 0' }} />
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 7, fontFamily: 'Fraunces, Georgia, serif' }}>{t.signatory_name}</div>
            <div style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: '#6b7280', marginTop: 2 }}>{t.signatory_title}</div>
          </div>
        </div>

        {/* footer */}
        <div style={{
          marginTop: 14, fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase',
          color: '#6b7280', display: 'flex', gap: 18, alignItems: 'center',
        }}>
          <span>{t.footer_text}</span>
        </div>
      </div>
    </div>
  )
}
