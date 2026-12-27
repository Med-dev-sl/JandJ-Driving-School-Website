"""
Branded email helper for J & J Driving School alerts.
Uses Resend HTTP API directly (more reliable than SMTP).
Falls back to onboarding@resend.dev if domain not verified.
All mails are J&J branded with logo colors #f99652 / #0f1115 and logo icon (not letter).
"""
import os
import json
import urllib.request
import urllib.error
import base64
import mimetypes
import pathlib
from django.conf import settings

BRAND_ORANGE = "#f99652"
BRAND_DARK = "#0f1115"

def _get_logo_data_uri():
    """Read local logo file and return as data URI for email embedding."""
    try:
        logo_path = pathlib.Path(__file__).resolve().parent.parent / "src/assets/logo.jpeg"
        if logo_path.exists():
            mime, _ = mimetypes.guess_type(str(logo_path))
            b64 = base64.b64encode(logo_path.read_bytes()).decode()
            return f"data:{mime or 'image/jpeg'};base64,{b64}"
    except Exception:
        pass
    return ""

LOGO_DATA_URI = _get_logo_data_uri()

# ── Absolute links for email buttons ────────────────────────────────────────
# Mail clients resolve relative hrefs against their own origin, so every CTA
# must be a full URL. The student portal is served at /studentportal on the
# main site (the old studentportal.jandjdrivingschool.org subdomain has no DNS).
SITE_URL = (os.environ.get('SITE_URL') or 'https://www.jandjdrivingschool.org').rstrip('/')
PORTAL_URL = (os.environ.get('PORTAL_URL') or f'{SITE_URL}/studentportal').rstrip('/')
BACKEND_URL = (os.environ.get('BACKEND_URL') or 'https://jandj-backend-8xks.onrender.com').rstrip('/')

def site_link(path=''):
    """Absolute main-site link — site_link('admin/students') → https://…/admin/students"""
    return f'{SITE_URL}/{path.lstrip("/")}' if path else f'{SITE_URL}/'

def portal_link(path=''):
    """Absolute student-portal link — portal_link('login') → https://…/studentportal/login"""
    return f'{PORTAL_URL}/{path.lstrip("/")}' if path else f'{PORTAL_URL}/'

def backend_link(path=''):
    """Absolute backend link (Django admin runs on the Render host, not the Vercel site)."""
    return f'{BACKEND_URL}/{path.lstrip("/")}' if path else f'{BACKEND_URL}/'

def _wrap_html(title, heading, body_html, cta_text=None, cta_url=None):
    logo_img = f"<img src='{LOGO_DATA_URI}' alt='J&J' style='width:42px; height:42px; border-radius:8px; object-fit:cover; border:1px solid #2a2e35; background:#fff;' />" if LOGO_DATA_URI else f"<div style='width:42px; height:42px; background:{BRAND_ORANGE}; border-radius:8px; display:grid; place-items:center; color:#fff; font-weight:800;'>J&J</div>"
    logo_img_lg = f"<img src='{LOGO_DATA_URI}' alt='' style='width:100%; height:100%; object-fit:cover;' />" if LOGO_DATA_URI else f"<span style='background:{BRAND_ORANGE}; color:#fff; width:100%; height:100%; display:grid; place-items:center; font-weight:800;'>J&J</span>"
    return f"""<!doctype html>
<html><body style="margin:0; padding:0; background:#f8f9fb; font-family: 'Public Sans', Arial, sans-serif;">
  <div style="max-width:560px; margin:32px auto; background:#ffffff; border:2px solid {BRAND_ORANGE}; border-radius:0; overflow:hidden; box-shadow:0 12px 32px rgba(16,24,40,0.10);">
    <div style="background:{BRAND_DARK}; padding:20px 24px; display:flex; align-items:center; gap:12px; border-bottom:3px solid {BRAND_ORANGE};">
      {logo_img}
      <div>
        <div style="font-family: Fraunces, Georgia, serif; font-size:18px; font-weight:800; color:#fff; letter-spacing:-.02em;">J&J Driving School</div>
        <div style="font-size:11px; color:#9aa1b1;">Drive with confidence. Arrive with purpose.</div>
      </div>
    </div>
    <div style="padding:24px; text-align:center;">
      <div style="width:64px; height:64px; margin:0 auto 12px; border-radius:0; background:#fff; border:2px solid {BRAND_ORANGE}; display:grid; place-items:center; overflow:hidden; box-shadow:0 4px 14px rgba(249,150,82,0.18);">
        {logo_img_lg}
      </div>
      <div style="font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#964905; background:#fff2e8; border:1px solid #ffd7b8; border-radius:999px; display:inline-block; padding:4px 10px;">{title}</div>
      <h1 style="font-family: Fraunces, Georgia, serif; font-size:22px; font-weight:800; color:{BRAND_DARK}; margin:12px 0 8px; letter-spacing:-.02em;">{heading}</h1>
      <div style="font-size:13px; color:#475467; line-height:1.6; text-align:left; margin-top:12px;">{body_html}</div>
      {f'<a href="{cta_url}" style="display:inline-block; background: linear-gradient(135deg, {BRAND_ORANGE} 0%, #e67a2d 100%); color:#fff; text-decoration:none; font-weight:800; font-size:13px; padding:11px 18px; border:1px solid {BRAND_ORANGE}; border-radius:0; margin-top:16px;">{cta_text}</a>' if cta_text and cta_url else ''}
    </div>
    <div style="background:#f8f9fb; border-top:1px solid #e6e8ec; padding:12px 24px; text-align:center; font-size:11px; color:#9aa1b1;">
      © 2026 J & J Driving School • Freetown, Sierra Leone & Brooklyn, NY • <a href="https://www.jandjdrivingschool.org" style="color:#6b7280; text-decoration:none;">jandjdrivingschool.org</a>
    </div>
  </div>
</body></html>"""

def _send_via_resend(subject, html, to_emails, from_email):
    """Send email via Resend HTTP API. Returns (success, error_msg)."""
    api_key = os.environ.get('RESEND_API_KEY') or os.environ.get('EMAIL_HOST_PASSWORD')
    if not api_key:
        return False, "RESEND_API_KEY not configured"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": "JandJ-Django/1.0"
    }
    results = []
    for to_email in to_emails:
        payload = {"from": from_email, "to": [to_email], "subject": subject, "html": html}
        req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(payload).encode(), headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                if 200 <= resp.status < 300:
                    results.append(True)
                else:
                    body = resp.read().decode()
                    results.append(False)
        except urllib.error.HTTPError as e:
            body = (e.read() or b"").decode("utf-8", errors="replace")
            print(f"[EMAIL] Resend HTTP {e.code} for {to_email}: {body[:200]}")
            body_lower = body.lower()
            # Resend reports an unverified sending domain in a few shapes, e.g.
            # {"name":"validation_error","message":"The ... domain is not verified..."}
            # or (send-only key) "The associated domain with your API key is not verified".
            domain_unverified = (
                "domain_not_verified" in body_lower
                or "domain not verified" in body_lower
                or "domain is not verified" in body_lower
                or "not verified" in body_lower
                or "verify your domain" in body_lower
            )
            if domain_unverified and "onboarding@resend.dev" not in (from_email or "").lower():
                fallback_from = "J & J Driving School <onboarding@resend.dev>"
                payload_fb = {"from": fallback_from, "to": [to_email], "subject": subject, "html": html}
                req_fb = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(payload_fb).encode(), headers=headers, method="POST")
                try:
                    with urllib.request.urlopen(req_fb, timeout=15) as resp_fb:
                        if 200 <= resp_fb.status < 300:
                            results.append(True)
                            continue
                except Exception:
                    pass
            results.append(False)
        except Exception:
            results.append(False)
    return any(results), "sent" if any(results) else "all failed"

def send_branded_mail(subject, heading, body_html, to_emails, title="Notification", cta_text=None, cta_url=None, from_email=None, fail_silently=True):
    if not to_emails:
        return False
    if isinstance(to_emails, str):
        to_emails = [to_emails]
    to_emails = [e for e in to_emails if e]
    if not to_emails:
        return False
    if cta_url and cta_url.startswith('/'):
        cta_url = site_link(cta_url)  # relative hrefs break in mail clients
    from_email = from_email or getattr(settings, 'DEFAULT_FROM_EMAIL', 'J & J Driving School <onboarding@resend.dev>')
    html = _wrap_html(title, heading, body_html, cta_text, cta_url)
    print(f"[EMAIL] Sending to {to_emails} from {from_email} subject={subject}")
    try:
        success, msg = _send_via_resend(subject, html, to_emails, from_email)
        print(f"[EMAIL] Result: {msg}")
        if success:
            return True
        # Fallback: console output for debugging when Resend not configured
        if "not configured" in msg:
            print(f"[EMAIL FALLBACK] Would send to {to_emails}:")
            print(f"  Subject: {subject}")
            print(f"  Heading: {heading}")
            print(f"  From: {from_email}")
            print(f"  HTML: {html[:500]}...")
            if not fail_silently:
                raise Exception(f"Resend not configured: {msg}")
            return True  # Return True so the flow continues in dev
        if not success and not fail_silently:
            raise Exception(f"Resend failed: {msg}")
        return success
    except Exception as e:
        import traceback
        traceback.print_exc()
        if not fail_silently:
            raise
        return False

def get_admin_emails():
    return ['mohamedsallu.sl@gmail.com']

def send_otp_verified_mail(email, name):
    body = f"<p>Hi {name or 'Applicant'},</p><p>You have successfully verified your email and <strong>begun the registration process</strong> for J & J Driving School.</p><p>Please complete your application by filling in your personal details, training preferences, and uploading your passport photo.</p><p>Once submitted, your application will be reviewed by our team. You will receive another email when it is approved and you can access the student portal.</p>"
    return send_branded_mail(
        subject="Registration process started — J & J Driving School",
        heading="You've started your application!",
        body_html=body,
        to_emails=email,
        title="Registration Started",
        cta_text="Continue Registration",
        cta_url=portal_link()
    )

def send_registration_submitted_mail(email, name, application_number):
    body = f"<p>Hi {name or 'Applicant'},</p><p>Your application <strong>{application_number}</strong> has been <strong>submitted successfully</strong> and is now under review.</p><p>Our team will review your application and you will be notified once a decision is made. If approved, you will receive login credentials to access the student portal.</p>"
    return send_branded_mail(
        subject=f"Application submitted — {application_number}",
        heading="Application received!",
        body_html=body,
        to_emails=email,
        title="Application Submitted",
        cta_text="Student Portal",
        cta_url=portal_link()
    )

def send_approval_mail(email, name, application_number, username=None, password=None, phone=None):
    creds_html = ""
    if username and password:
        creds_html = f"""
        <div style="background:#f8f9fb; border:1px solid #e6e8ec; border-radius:0; padding:16px; margin:16px 0; font-family:monospace; font-size:13px;">
          <p style="margin:0 0 8px; font-weight:700; color:#181a1f;">Your login credentials:</p>
          <p style="margin:0 0 4px;"><strong>Username:</strong> {username}</p>
          <p style="margin:0;"><strong>Password:</strong> {password}</p>
        </div>
        <p style="font-size:12px; color:#964905;"><strong>Security note:</strong> Please log in and change your password immediately after first login.</p>
        """
    else:
        creds_html = "<p>You can now log in to the student portal using the username and password you created during registration.</p>"
    body = f"<p>Hi {name or 'Applicant'},</p><p>Congratulations! Your application <strong>{application_number}</strong> has been <strong>approved</strong>.</p>{creds_html}<p>Access your dashboard, schedules, courses, and profile from the portal.</p>"
    sent = send_branded_mail(
        subject=f"Application approved — {application_number}",
        heading="Your application has been approved!",
        body_html=body,
        to_emails=email,
        title="Application Approved",
        cta_text="Login to Portal",
        cta_url=portal_link('login')
    )
    if phone:
        try:
            from config.sms_utils import send_approval_sms
            send_approval_sms(phone, application_number, username=username)
        except Exception:
            import traceback; traceback.print_exc()
    return sent

def send_rejection_mail(email, name, application_number, reason=None):
    reason_html = f"<p>Reason: {reason}</p>" if reason else ""
    body = f"<p>Hi {name or 'Applicant'},</p><p>We regret to inform you that your application <strong>{application_number}</strong> has not been approved.</p>{reason_html}<p>If you have questions, please contact us at info@jandjdrivingschool.org.</p>"
    return send_branded_mail(
        subject=f"Application update — {application_number}",
        heading="Application status update",
        body_html=body,
        to_emails=email,
        title="Application Update"
    )
def send_new_credentials_mail(email, name, username, password, portal_url=None, is_staff=False, phone=None):
    """Sent when an admin creates a new user account with credentials."""
    portal_url = portal_url or portal_link('login')
    admin_url = site_link('admin/login')
    creds_html = f"""
    <div style="background:#f8f9fb; border:1px solid #e6e8ec; border-radius:0; padding:16px; margin:16px 0; font-family:monospace; font-size:13px;">
      <p style="margin:0 0 8px; font-weight:700; color:#181a1f;">Your login credentials:</p>
      <p style="margin:0 0 4px;"><strong>Username:</strong> {username}</p>
      <p style="margin:0;"><strong>Password:</strong> {password}</p>
    </div>
    """
    links = f'<p>Log in to the <a href="{portal_url}" style="color:#964905;">student portal</a>.</p>'
    if is_staff:
        links += f'<p>This is a staff account — access the <a href="{admin_url}" style="color:#964905;">admin console</a> with it.</p>'
    body = f"<p>Hi {name or username},</p><p>An account has been created for you on the J & J Driving School platform.</p>{creds_html}{links}<p style='font-size:12px; color:#964905;'><strong>Security note:</strong> Please change your password after your first login.</p>"
    sent = send_branded_mail(
        subject="Your account credentials — J & J Driving School",
        heading="Your account is ready!",
        body_html=body,
        to_emails=email,
        title="Account Created",
        cta_text="Login Now",
        cta_url=portal_url if not is_staff else admin_url,
    )
    if phone:
        try:
            from config.sms_utils import send_credentials_sms
            send_credentials_sms(phone, username, is_staff=is_staff)
        except Exception:
            import traceback; traceback.print_exc()
    return sent

def send_certificate_ready_mail(email, name, certificate_number, course):
    """Sent when admin assigns/publishes a certificate to a student."""
    body = f"""
    <p>Hi {name or 'Student'},</p>
    <p>Congratulations! You have successfully completed your training and your
    <strong>Certificate of Completion</strong> is now available in your student portal.</p>
    <div style="background:#f8f9fb; border:1px solid #e6e8ec; border-radius:0; padding:16px; margin:16px 0; font-family:monospace; font-size:13px;">
      <p style="margin:0 0 4px;"><strong>Certificate No.:</strong> {certificate_number}</p>
      <p style="margin:0;"><strong>Programme:</strong> {course}</p>
    </div>
    <p>Open the <strong>Certificate</strong> section in your portal to view, print or download your certificate.</p>
    """
    return send_branded_mail(
        subject=f"Your certificate is ready — {certificate_number}",
        heading="Your certificate is ready!",
        body_html=body,
        to_emails=email,
        title="Certificate Issued",
        cta_text="View Certificate",
        cta_url=portal_link('certificate'),
    )


def send_payment_receipt_mail(email, name, receipt, receipt_html, paid_full, balance, phone=None):
    """Sent when an admin verifies a payment — includes the official receipt.

    Full payment → 'paid in full' alert. Partial payment → 'received, balance
    outstanding' alert + note that weekly reminders will continue until settled.
    """
    amount = f"{receipt.amount_paid:,}"
    bal = f"{balance:,}"
    if paid_full:
        heading = "Payment verified — paid in full"
        lead = (f"Hi {name or 'Student'},<br><br>Your payment of <strong>SLe {amount}</strong> has been "
                f"<strong>verified</strong> and your account is now <strong>settled in full</strong>. "
                f"Thank you — no further payments are due and no more reminders will be sent.")
    else:
        heading = "Payment verified — balance outstanding"
        lead = (f"Hi {name or 'Student'},<br><br>Your payment of <strong>SLe {amount}</strong> has been "
                f"<strong>verified</strong>. Your course fee is not yet fully settled — an outstanding "
                f"balance of <strong style=\"color:#b42318;\">SLe {bal}</strong> remains. "
                f"We will send a friendly reminder every week until it is cleared in full.")
    body = f"""
    {lead}
    <div style="margin-top:16px;">{receipt_html}</div>
    <p style="font-size:12px; color:#6b7280; margin-top:14px;">
      This is your official receipt for the payment above — keep it safe, it is also available
      anytime under <strong>My Payments</strong> in your student portal.
    </p>
    """
    sent = send_branded_mail(
        subject=f"Receipt {receipt.receipt_number} — " + ("payment settled" if paid_full else "balance outstanding"),
        heading=heading,
        body_html=body,
        to_emails=email,
        title="Payment Receipt",
        cta_text="Open My Payments",
        cta_url=portal_link('dashboard'),
    )
    if phone:
        try:
            from config.sms_utils import send_payment_verified_sms
            send_payment_verified_sms(phone, receipt.amount_paid, receipt.receipt_number, balance, paid_full)
        except Exception:
            import traceback; traceback.print_exc()
    return sent


def send_balance_reminder_mail(email, name, balance, pay_hint="", last_receipt="", phone=None):
    """Weekly reminder sent until the student's balance is cleared in full."""
    bal = f"{balance:,}"
    receipt_line = (
        f"<p style=\"font-size:12px;color:#6b7280;\">Your last verified payment "
        f"(receipt <strong>{last_receipt}</strong>) was received — the amount below is what is still owed.</p>"
        if last_receipt else ""
    )
    pay_line = (
        f"<div style=\"background:#fff7ed; border:1.5px solid #ffd7b8; padding:12px 14px; margin:14px 0; font-size:13px;\">\n"
        f"  <strong style=\"color:#964905;\">How to pay:</strong> {pay_hint}\n"
        f"</div>"
        if pay_hint else ""
    )
    body = f"""
    <p>Hi {name or 'Student'},</p>
    <p>This is a friendly weekly reminder that your course fee still has an outstanding
    balance of <strong style="color:#b42318;">SLe {bal}</strong>.</p>
    {receipt_line}
    {pay_line}
    <p style="font-size:12px;color:#6b7280;">You are receiving this reminder once a week until your
    balance is settled in full — as soon as it is, we will email your final receipt and stop these reminders.</p>
    """
    sent = send_branded_mail(
        subject=f"Reminder: SLe {bal} balance outstanding",
        heading=f"Payment reminder — SLe {bal} due",
        body_html=body,
        to_emails=email,
        title="Balance Reminder",
        cta_text="View balance in portal",
        cta_url=portal_link('dashboard'),
    )
    if phone:
        try:
            from config.sms_utils import send_balance_reminder_sms
            send_balance_reminder_sms(phone, balance, pay_hint=pay_hint)
        except Exception:
            import traceback; traceback.print_exc()
    return sent
