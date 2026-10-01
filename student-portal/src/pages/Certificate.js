import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import CertificateDoc, { CERT_W, CERT_H } from '../components/CertificateDoc';

const API = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

function fmtDate(iso) {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }); }
  catch { return iso; }
}

export default function Certificate() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const captureRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('student_token');
    fetch(`${API}/api/cms/portal/certificate/`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error(d.error || `Request failed (${r.status})`);
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message || 'Could not load your certificate.'))
      .finally(() => setLoading(false));
  }, []);

  const cert = data?.certificate;
  const tpl = data?.template || {};
  const canPrint = !!data?.can_print;
  const finished = !!data?.finished;

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3500); };

  const downloadPdf = async () => {
    if (!canPrint || !cert) return;
    setBusy(true);
    try {
      await document.fonts.ready;
      const node = captureRef.current;
      if (!node) throw new Error('Certificate not rendered yet');
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      const img = canvas.toDataURL('image/png');
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
      pdf.addImage(img, 'PNG', 0, 0, 297, 210);
      pdf.save(`J-J-Certificate-${cert.certificate_number}.pdf`);
      flash('Certificate downloaded as PDF.');
    } catch (e) {
      flash(e.message || 'Download failed — try Print instead.');
    } finally { setBusy(false); }
  };

  const printCert = () => {
    const node = captureRef.current;
    if (!node) return;
    const w = window.open('', '_blank');
    if (!w) { flash('Please allow popups to print.'); return; }
    const html = `<!doctype html><html><head><title>${cert?.certificate_number || 'Certificate'}</title>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Public+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
      <style>@page{size:A4 landscape;margin:0}body{margin:0;background:#eee;display:grid;place-items:center}img{max-width:100%}</style></head>
      <body>${node.firstElementChild ? node.firstElementChild.outerHTML : node.outerHTML}
      <script>window.onload=()=>{setTimeout(()=>{window.print();window.close()},500)}</script></body></html>`;
    w.document.write(html); w.document.close();
  };

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '46vh', color: '#9aa1b1', fontSize: 13 }}>
        Loading your certificate…
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '32px auto', textAlign: 'center', padding: 26 }}>
        <span className="material-icons" style={{ fontSize: 40, color: '#964905' }}>workspace_premium</span>
        <h2 style={{ fontFamily: 'Fraunces,serif', margin: '10px 0 6px' }}>No certificate yet</h2>
        <p style={{ color: '#6b7280', fontSize: 13 }}>{error}</p>
      </div>
    );
  }

  // finished but certificate not generated yet (rare race)
  if (finished && !cert) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '32px auto', textAlign: 'center', padding: 26 }}>
        <span className="material-icons" style={{ fontSize: 40, color: '#f99652' }}>autorenew</span>
        <h2 style={{ fontFamily: 'Fraunces,serif', margin: '10px 0 6px' }}>Preparing your certificate…</h2>
        <p style={{ color: '#6b7280', fontSize: 13 }}>
          You have finished your course ({data.course?.duration}). Your certificate is being generated — check back shortly.
        </p>
      </div>
    );
  }

  if (!finished || !cert) {
    return (
      <div className="card" style={{ maxWidth: 620, margin: '32px auto', textAlign: 'center', padding: 26 }}>
        <span className="material-icons" style={{ fontSize: 40, color: '#9aa1b1' }}>timelapse</span>
        <h2 style={{ fontFamily: 'Fraunces,serif', margin: '10px 0 6px' }}>Course in progress</h2>
        <p style={{ color: '#6b7280', fontSize: 13 }}>
          Your certificate appears here once you finish your training.
        </p>
        <div style={{ marginTop: 14, background: '#f2f3f5', border: '1.5px solid #e6e8ec', borderRadius: 0, padding: 14, textAlign: 'left' }}>
          <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8, color: '#344054' }}>Progress</div>
          <Row label="Programme" value={data.course?.name || '—'} />
          <Row label="Duration" value={data.course?.duration || '—'} />
          <Row label="Started" value={fmtDate(data.course?.enrollment_date)} />
          <Row label="Lessons completed" value={`${data.course?.done_lessons || 0} / ${data.course?.total_lessons || 0}`} />
          {data.course?.weeks ? <Row label="Expected finish" value={`${data.course.weeks} weeks from start`} /> : null}
        </div>
      </div>
    );
  }

  const locked = !canPrint;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <span className="material-icons" style={{ color: '#f99652' }}>workspace_premium</span>
        <h2 style={{ fontFamily: 'Fraunces,serif', fontSize: 24, margin: 0 }}>My Certificate</h2>
        <span style={{
          marginLeft: 'auto', fontSize: 11, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase',
          padding: '5px 12px', borderRadius: 999,
          background: canPrint ? '#e8f5ee' : '#fff2e8',
          color: canPrint ? '#0f5132' : '#964905',
          border: `1px solid ${canPrint ? '#c6e9d6' : '#ffd7b8'}`,
        }}>
          {canPrint ? 'Published — ready to print' : 'Awaiting release by the school'}
        </span>
      </div>

      {locked && (
        <div style={{
          background: '#fff2e8', border: '1.5px solid #ffd7b8', borderRadius: 0, padding: '12px 14px',
          display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, fontSize: 13, color: '#964905',
        }}>
          <span className="material-icons" style={{ fontSize: 20 }}>lock</span>
          <span>Your certificate has been generated but is not yet released. The school must publish it before you can print or download — you can preview it below.</span>
        </div>
      )}

      {/* natural-size capture stage (for PDF / print) */}
      <div ref={captureRef} aria-hidden style={{ position: 'fixed', left: -10000, top: 0, zIndex: -1, pointerEvents: 'none' }}>
        <div data-capture>
          <CertificateDoc data={cert} template={tpl} />
        </div>
      </div>

      {/* responsive visible preview — faded until published */}
      <div style={{ overflow: 'auto', border: '1.5px solid #e6e8ec', background: '#f2f3f5', padding: 14 }}>
        <ScaledPreview cert={cert} tpl={tpl} locked={locked} />
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn primary" onClick={printCert} disabled={!canPrint}
          style={{ opacity: canPrint ? 1 : 0.45, cursor: canPrint ? 'pointer' : 'not-allowed' }}>
          <span className="material-icons" style={{ fontSize: 18, verticalAlign: '-4px' }}>print</span> Print
        </button>
        <button className="btn" onClick={downloadPdf} disabled={!canPrint || busy}
          style={{ border: '1.5px solid #f99652', opacity: canPrint ? 1 : 0.45, cursor: canPrint ? 'pointer' : 'not-allowed' }}>
          <span className="material-icons" style={{ fontSize: 18, verticalAlign: '-4px' }}>picture_as_pdf</span> {busy ? 'Rendering…' : 'Download PDF'}
        </button>
        <div style={{ marginLeft: 'auto', fontSize: 11, color: '#6b7280', textAlign: 'right' }}>
          <div>Certificate No. <strong>{cert.certificate_number}</strong></div>
          <div>Completed {fmtDate(cert.completed_at)} • {cert.course_name}</div>
        </div>
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 60,
          background: '#0f1115', color: '#fff', padding: '10px 18px', fontSize: 13, borderRadius: 0,
          border: '1.5px solid #f99652', boxShadow: '0 12px 30px rgba(0,0,0,.3)',
        }}>{toast}</div>
      )}
    </motion.div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '4px 0', borderBottom: '1px dashed #e6e8ec' }}>
      <span style={{ color: '#6b7280' }}>{label}</span>
      <strong style={{ color: '#181a1f' }}>{value}</strong>
    </div>
  );
}

/* responsive scaled copy of the certificate for on-screen viewing */
function ScaledPreview({ cert, tpl, locked }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth - 2;
      setScale(Math.min(1, Math.max(0.2, w / CERT_W)));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <div ref={wrapRef} style={{ width: '100%', maxWidth: CERT_W, margin: '0 auto' }}>
      <div style={{ width: '100%', height: CERT_H * scale, overflow: 'hidden', position: 'relative' }}>
        <div style={{
          position: 'absolute', top: 0, left: 0, width: CERT_W, height: CERT_H,
          transformOrigin: 'top left', transform: `scale(${scale})`,
          filter: locked ? 'grayscale(0.5) opacity(0.75)' : 'none',
          boxShadow: '0 14px 36px rgba(16,24,40,.16)',
        }}>
          <CertificateDoc data={cert} template={tpl} />
        </div>
      </div>
    </div>
  );
}
