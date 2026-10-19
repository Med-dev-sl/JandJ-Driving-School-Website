"""Payment receipts — issuance, professional HTML rendering and balance math.

`render_receipt_html` produces a fully self-contained, inline-styled document:
- `standalone=False` → a fragment to embed inside a branded email
- `standalone=True`  → a complete printable page (student portal / admin preview)

The letterhead, footer note and the admin's uploaded signature come from
`ReceiptSettings.current()` so every receipt carries the authorised signature.
"""
from decimal import Decimal

from config.email_utils import site_link

ORANGE = "#f99652"
DARK = "#0f1115"
GREEN = "#0f5132"
RED = "#c0392b"
AMBER = "#964905"
GRAY = "#6b7280"
LINE = "#e6e8ec"


def payment_totals(app):
    """(cost, paid, balance) for an application — rejected payments excluded."""
    from .models import Payment
    cost = Decimal(str(app.cost)) if app.cost is not None else Decimal("0")
    paid = sum((p.amount_paid for p in Payment.objects.filter(application=app).exclude(status="rejected")), Decimal("0"))
    balance = cost - paid
    if balance < 0:
        balance = Decimal("0")
    return cost, paid, balance


def _money(v):
    try:
        d = Decimal(str(v))
    except Exception:
        d = Decimal("0")
    return f"{d:,.2f}"


def _data_uri(field):
    """Base64 data URI for a stored file (works in email clients + offline print)."""
    if not field:
        return None
    try:
        import base64, mimetypes
        with field.open("rb") as f:
            data = f.read()
        mime = mimetypes.guess_type(field.name)[0] or "image/png"
        return f"data:{mime};base64,{base64.b64encode(data).decode()}"
    except Exception:
        return None


def _logo_uri():
    try:
        from config.email_utils import _get_logo_data_uri
        return _get_logo_data_uri() or None
    except Exception:
        return None


def _esc(v):
    return (str(v if v is not None else "")
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def render_receipt_html(receipt, standalone=False):
    from .models import ReceiptSettings
    s = ReceiptSettings.current()
    logo = _logo_uri()
    signature = _data_uri(s.signature)

    full = receipt.status == "full"
    status_label = "PAID IN FULL" if full else "PART PAYMENT — BALANCE DUE"
    status_bg, status_fg = (GREEN, "#e8f5ee") if full else (AMBER, "#fff2e8")
    balance_fg = "#4ade80" if full else "#ff8f6b"

    logo_html = (
        f'<img src="{logo}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.25);background:#fff;">'
        if logo else
        '<div style="width:46px;height:46px;border-radius:50%;background:#f99652;border:2px solid rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;color:#0f1115;font-weight:800;font-size:15px;letter-spacing:-.02em;">J&amp;J</div>'
    )
    sig_html = (
        f'<img src="{signature}" alt="Signature" style="height:54px;max-width:220px;object-fit:contain;object-position:right bottom;display:block;">'
        if signature else
        '<div style="height:54px;max-width:220px;"></div>'
    )

    issued = receipt.issued_at.strftime("%d %B %Y, %H:%M") if receipt.issued_at else ""
    method = receipt.method_name or "—"
    paid_with = receipt.payer_phone or "—"
    ref = receipt.reference or "—"
    # clickable public verification link (absolute — receipts are read in mail clients)
    verify_app = receipt.application_number or ""
    verify_href = _esc(site_link("verify/" + verify_app))
    verify_text = _esc("jandjdrivingschool.org/verify/" + verify_app)

    def row(k, v):
        return (
            f'<tr>'
            f'<td style="padding:9px 0;border-bottom:1px solid {LINE};color:{GRAY};font-size:12px;width:38%;">{k}</td>'
            f'<td style="padding:9px 0;border-bottom:1px solid {LINE};color:{DARK};font-size:13px;font-weight:700;text-align:right;">{v}</td>'
            f'</tr>'
        )

    inner = f'''
<div style="font-family:'Public Sans',Helvetica,Arial,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;border:1px solid {LINE};overflow:hidden;position:relative;box-shadow:0 18px 44px rgba(16,24,40,.10);">
  <!-- watermark -->
  <div style="position:absolute;top:120px;left:50%;transform:translateX(-50%) rotate(-16deg);font-family:Georgia,'Times New Roman',serif;font-size:120px;font-weight:800;color:{DARK};opacity:.035;letter-spacing:.06em;pointer-events:none;white-space:nowrap;">J&amp;J RECEIPT</div>
  <!-- header -->
  <div style="background:{DARK};padding:22px 28px 18px;border-bottom:4px solid {ORANGE};display:flex;gap:16px;align-items:center;position:relative;">
    {logo_html}
    <div style="flex:1;min-width:0;">
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-.01em;line-height:1.2;">{_esc(s.organization)}</div>
      <div style="font-size:11px;color:#9aa1b1;margin-top:3px;">{_esc(s.tagline)}</div>
      <div style="font-size:10.5px;color:#6b7280;margin-top:6px;line-height:1.5;">{_esc(s.address)}{_esc(' • ' + s.phone) if s.phone else ''}{_esc(' • ' + s.email) if s.email else ''}</div>
    </div>
    <div style="text-align:right;flex-shrink:0;">
      <div style="font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:{ORANGE};">{_esc(s.receipt_title)}</div>
      <div style="display:inline-block;margin-top:8px;padding:7px 12px;border:1px dashed rgba(255,255,255,.4);">
        <div style="font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:#9aa1b1;">Receipt No.</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:17px;font-weight:700;color:#ffffff;letter-spacing:.03em;margin-top:2px;">{_esc(receipt.receipt_number)}</div>
      </div>
      <div style="font-size:10.5px;color:#9aa1b1;margin-top:8px;">Issued {_esc(issued)}</div>
    </div>
  </div>

  <!-- status strip -->
  <div style="background:#f8f9fb;border-bottom:1px solid {LINE};padding:10px 28px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
    <span style="font-size:11px;color:{GRAY};">Payment reference for <strong style="color:{DARK};">{_esc(receipt.application_number)}</strong></span>
    <span style="font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:{status_fg};background:{status_bg};border:1px solid {status_bg};padding:5px 12px;">{status_label}</span>
  </div>

  <div style="padding:26px 28px 8px;position:relative;">
    <!-- received from -->
    <div style="font-size:9.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:{AMBER};margin-bottom:8px;">Received from</div>
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;color:{DARK};letter-spacing:-.01em;">{_esc(receipt.student_name)}</div>
    <div style="font-size:12.5px;color:{GRAY};margin-top:4px;">{_esc(receipt.course_name) or 'Driving programme'} · {_esc(receipt.application_number)}</div>

    <!-- amounts -->
    <div style="background:{DARK};margin-top:20px;padding:20px 22px;display:flex;gap:14px;flex-wrap:wrap;">
      <div style="flex:1;min-width:150px;border-right:1px solid rgba(255,255,255,.14);padding-right:14px;">
        <div style="font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#9aa1b1;font-weight:700;">Course fee</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:#ffffff;margin-top:6px;">SLe {_money(receipt.cost_at_issue)}</div>
      </div>
      <div style="flex:1;min-width:150px;border-right:1px solid rgba(255,255,255,.14);padding-right:14px;">
        <div style="font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#9aa1b1;font-weight:700;">Amount received</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:{ORANGE};margin-top:6px;">SLe {_money(receipt.amount_paid)}</div>
      </div>
      <div style="flex:1;min-width:150px;">
        <div style="font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#9aa1b1;font-weight:700;">Balance due</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:{balance_fg};margin-top:6px;">SLe {_money(receipt.balance_after)}</div>
      </div>
    </div>

    <!-- details -->
    <div style="display:flex;gap:26px;flex-wrap:wrap;margin-top:22px;">
      <div style="flex:1;min-width:240px;">
        <div style="font-size:9.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:{AMBER};margin-bottom:4px;">Payment details</div>
        <table style="width:100%;border-collapse:collapse;">
          {row("Payment method", _esc(method))}
          {row("Paid with", _esc(paid_with))}
          {row("Transaction reference", _esc(ref))}
          {row("Date issued", _esc(issued))}
        </table>
      </div>
      <div style="flex:1;min-width:240px;">
        <div style="font-size:9.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:{AMBER};margin-bottom:4px;">Notes</div>
        <table style="width:100%;border-collapse:collapse;">
          {row("Status", "Paid in full" if full else "Part payment received")}
          {row("Remaining balance", f"SLe {_money(receipt.balance_after)}")}
          {row("Student account", _esc(receipt.application_number))}
        </table>
      </div>
    </div>

    <!-- note -->
    <div style="margin-top:20px;background:#fffdf9;border:1px solid #ffe3cd;border-left:3px solid {ORANGE};padding:12px 14px;font-size:12px;color:{GRAY};line-height:1.65;">
      {'Your account is fully settled — no further payments are required. Thank you.' if full else
       f'Your account has an outstanding balance of <strong style="color:{RED};">SLe {_money(receipt.balance_after)}</strong>. '
       'Kindly clear it at the earliest — we will send a weekly reminder until the balance is settled in full.'}
    </div>

    <!-- footer note -->
    <div style="margin-top:16px;padding-top:12px;border-top:1px solid {LINE};font-size:11px;color:{GRAY};line-height:1.6;font-style:italic;">{_esc(s.footer_note)}</div>
  </div>

  <!-- signature -->
  <div style="padding:6px 28px 26px;display:flex;justify-content:space-between;gap:24px;align-items:flex-end;flex-wrap:wrap;position:relative;">
    <div style="font-size:10.5px;color:{GRAY};line-height:1.7;max-width:280px;">
      <strong style="color:{DARK};">Authorised receipt</strong><br>
      Verify this receipt anytime at<br>
      <a href="{verify_href}" style="font-family:monospace;color:{AMBER};text-decoration:underline;">{verify_text}</a><br>
      Issued electronically by {_esc(s.organization)}.
    </div>
    <div style="text-align:right;min-width:230px;">
      {sig_html}
      <div style="border-top:1.5px dotted #9aa1b1;margin-top:2px;padding-top:7px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;font-weight:700;color:{DARK};">{_esc(s.signatory_name)}</div>
        <div style="font-size:10.5px;color:{GRAY};margin-top:2px;">{_esc(s.signatory_title)}</div>
        <div style="font-size:10px;color:#9aa1b1;margin-top:4px;">Date: {_esc(issued.split(',')[0])}</div>
      </div>
    </div>
  </div>

  <div style="height:6px;background:linear-gradient(90deg,{ORANGE} 0%, #964905 100%);"></div>
</div>'''

    if not standalone:
        return inner

    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{_esc(receipt.receipt_number)} — {_esc(s.organization)}</title>
<style>
  body{{margin:0;padding:24px;background:#f2f3f5;font-family:'Public Sans',Helvetica,Arial,sans-serif;}}
  @media print {{
    body {{ background:#fff; padding:0; }}
    .receipt-wrap {{ box-shadow:none !important; border:none !important; }}
    @page {{ margin: 12mm; }}
  }}
</style></head>
<body>{inner}</body></html>'''


def issue_receipt_for_payment(payment, resend=False):
    """Create (or re-email) the receipt for a verified payment.

    - No receipt yet → create it and email the student.
    - Receipt exists, amounts changed since issuance → refresh the snapshot and re-email.
    - Receipt exists, unchanged → email only when `resend=True`.

    Returns (receipt | None, emailed: bool, error: str | None).
    """
    from django.utils import timezone
    from .models import PaymentReceipt

    if payment.status != "verified":
        return None, False, "Payment must be verified before a receipt is issued."
    app = payment.application
    cost, paid, balance = payment_totals(app)
    receipt = PaymentReceipt.objects.filter(payment=payment).first()
    created = False
    refresh = False
    if receipt is None:
        receipt = PaymentReceipt(
            payment=payment,
            application=app,
            student_name=f"{app.surname}, {app.other_names}".strip(", ").strip(),
            application_number=app.application_number,
            course_name=app.training_type or "Driving Programme",
            amount_paid=payment.amount_paid,
            cost_at_issue=cost,
            balance_after=balance,
            status="full" if balance <= 0 else "partial",
            method_name=payment.method_name or (payment.method.name if payment.method else ""),
            payer_phone=payment.payer_phone,
            reference=payment.reference,
        )
        try:
            receipt.save()
        except Exception as e:
            return None, False, f"Could not save receipt: {e}"
        created = True
    else:
        # keep the receipt truthful if the payment or later payments changed the totals
        new_balance = balance
        new_status = "full" if new_balance <= 0 else "partial"
        if (receipt.amount_paid != payment.amount_paid or receipt.balance_after != new_balance
                or receipt.cost_at_issue != cost or receipt.status != new_status):
            receipt.amount_paid = payment.amount_paid
            receipt.balance_after = new_balance
            receipt.cost_at_issue = cost
            receipt.status = new_status
            receipt.save(update_fields=["amount_paid", "balance_after", "cost_at_issue", "status"])
            refresh = True

    should_email = created or refresh or resend
    emailed = False
    error = None
    if not should_email:
        return receipt, False, None
    if app.email:
        try:
            from config.email_utils import send_payment_receipt_mail
            html = render_receipt_html(receipt, standalone=False)
            name = f"{app.other_names} {app.surname}".strip()
            emailed = send_payment_receipt_mail(
                app.email, name, receipt, html,
                paid_full=(receipt.status == "full"),
                balance=receipt.balance_after,
                phone=(app.phone_numbers or receipt.payer_phone or ""),
            )
        except Exception as e:
            error = str(e)
        if emailed:
            receipt.emailed_at = timezone.now()
            receipt.save(update_fields=["emailed_at"])
    else:
        error = "No email on the application — receipt generated but not emailed."
    return receipt, emailed, error


def send_weekly_reminder_for(app, dry_run=False, force=False):
    """One student's weekly reminder (shared by the cron command and the
    portal payments endpoint as a safety net).

    Returns (outcome, detail) where outcome is one of:
    'sent' • 'dry' • 'cadence' • 'settled' • 'no_email' • 'error'.
    """
    from datetime import timedelta
    from django.utils import timezone
    from .models import Payment, PaymentMethod, PaymentReceipt, PaymentReminder

    min_gap = timedelta(days=7)
    cost, paid, balance = payment_totals(app)
    if cost <= 0 or balance <= 0:
        return 'settled', 'balance cleared — chain stops'

    if not app.email:
        return 'no_email', 'no email on application'

    now = timezone.now()
    last = PaymentReminder.objects.filter(application=app).order_by('-sent_at').first()
    if not force:
        anchor = last.sent_at if last else None
        if anchor is None:
            last_pay = Payment.objects.filter(application=app).order_by('-created_at').first()
            anchor = (last_pay.created_at if last_pay else (app.submitted_at or app.created_at))
        if now - anchor < min_gap:
            return 'cadence', f'last reminder {anchor:%Y-%m-%d} — waits 7 days'

    if dry_run:
        return 'dry', f'would email {app.email} — balance SLe {balance}'

    hint_parts = []
    for m in PaymentMethod.objects.filter(is_active=True).exclude(pay_number='').order_by('order', 'name')[:4]:
        hint_parts.append(f"{m.name} — {m.pay_number}")
    receipt = PaymentReceipt.objects.filter(application=app).order_by('-issued_at').first()
    name = f"{app.other_names} {app.surname}".strip()
    try:
        from config.email_utils import send_balance_reminder_mail
        ok = send_balance_reminder_mail(
            app.email, name, balance,
            pay_hint=" · ".join(hint_parts),
            last_receipt=receipt.receipt_number if receipt else '',
            phone=app.phone_numbers or '',
        )
    except Exception as e:
        return 'error', str(e)
    if not ok:
        return 'error', 'mail backend returned False (is RESEND_API_KEY set?)'
    PaymentReminder.objects.create(application=app, balance_at_send=balance,
                                   subject=f"Reminder: SLe {balance} balance outstanding")
    return 'sent', f'{app.email} — balance SLe {balance}'
