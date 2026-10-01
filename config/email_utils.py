"""
Branded email helper for J & J Driving School alerts.
Uses Django's send_mail (Resend SMTP when EMAIL_HOST set, else console in DEBUG).
All mails are J&J branded with logo colors #f99652 / #0f1115 and logo icon (not letter).
"""
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string

BRAND_ORANGE = "#f99652"
BRAND_DARK = "#0f1115"
LOGO_URL = "https://res.cloudinary.com/domjradk8/image/upload/v1/media/cms/banner/logo_oa89cg"  # fallback to src/assets/logo.jpeg via data URI if needed

def _wrap_html(title, heading, body_html, cta_text=None, cta_url=None):
    return f"""<!doctype html>
<html><body style="margin:0; padding:0; background:#f8f9fb; font-family: 'Public Sans', Arial, sans-serif;">
  <div style="max-width:560px; margin:32px auto; background:#ffffff; border:2px solid {BRAND_ORANGE}; border-radius:0; overflow:hidden; box-shadow:0 12px 32px rgba(16,24,40,0.10);">
    <div style="background:{BRAND_DARK}; padding:20px 24px; display:flex; align-items:center; gap:12px; border-bottom:3px solid {BRAND_ORANGE};">
      <img src="{LOGO_URL}" alt="J&J" width="42" height="42" style="width:42px; height:42px; border-radius:8px; object-fit:cover; border:1px solid #2a2e35; background:#fff;" />
      <div>
        <div style="font-family: Fraunces, Georgia, serif; font-size:18px; font-weight:800; color:#fff; letter-spacing:-.02em;">J&amp;J Driving School</div>
        <div style="font-size:11px; color:#9aa1b1;">Drive with confidence. Arrive with purpose.</div>
      </div>
    </div>
    <div style="padding:24px; text-align:center;">
      <div style="width:64px; height:64px; margin:0 auto 12px; border-radius:0; background:#fff; border:2px solid {BRAND_ORANGE}; display:grid; place-items:center; overflow:hidden; box-shadow:0 4px 14px rgba(249,150,82,0.18);">
        <img src="{LOGO_URL}" alt="" width="64" height="64" style="width:100%; height:100%; object-fit:cover;" />
      </div>
      <div style="font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#964905; background:#fff2e8; border:1px solid #ffd7b8; border-radius:999px; display:inline-block; padding:4px 10px;">{title}</div>
      <h1 style="font-family: Fraunces, Georgia, serif; font-size:22px; font-weight:800; color:{BRAND_DARK}; margin:12px 0 8px; letter-spacing:-.02em;">{heading}</h1>
      <div style="font-size:13px; color:#475467; line-height:1.6; text-align:left; margin-top:12px;">{body_html}</div>
      {f'<a href="{cta_url}" style="display:inline-block; background: linear-gradient(135deg, {BRAND_ORANGE} 0%, #e67a2d 100%); color:#fff; text-decoration:none; font-weight:800; font-size:13px; padding:11px 18px; border:1px solid {BRAND_ORANGE}; border-radius:0; margin-top:16px;">{cta_text}</a>' if cta_text and cta_url else ''}
    </div>
    <div style="background:#f8f9fb; border-top:1px solid #e6e8ec; padding:12px 24px; text-align:center; font-size:11px; color:#9aa1b1;">
      © 2026 J &amp; J Driving School • Freetown, Sierra Leone & Brooklyn, NY • <a href="https://www.jandjdrivingschool.org" style="color:#6b7280; text-decoration:none;">jandjdrivingschool.org</a>
    </div>
  </div>
</body></html>"""

def send_branded_mail(subject, heading, body_html, to_emails, title="Notification", cta_text=None, cta_url=None, from_email=None, fail_silently=True):
    if not to_emails:
        return False
    if isinstance(to_emails, str):
        to_emails = [to_emails]
    # filter empty
    to_emails = [e for e in to_emails if e]
    if not to_emails:
        return False
    from_email = from_email or getattr(settings, 'DEFAULT_FROM_EMAIL', 'J & J Driving School <noreply@jandjdriving.org>')
    html = _wrap_html(title, heading, body_html, cta_text, cta_url)
    text = heading + "\n\n" + body_html.replace("<br>", "\n").replace("</p>", "\n").replace("<li>", "- ")
    # strip tags for text
    import re
    text = re.sub(r"<[^>]+>", "", text)
    msg = EmailMultiAlternatives(subject=subject, body=text, from_email=from_email, to=to_emails)
    msg.attach_alternative(html, "text/html")
    try:
        return msg.send(fail_silently=fail_silently) > 0
    except Exception as e:
        import traceback
        traceback.print_exc()
        if not fail_silently:
            raise
        return False

def get_admin_emails():
    # Primary admin email for all alerts
    return ['mohamedsallu.sl@gmail.com']


def send_otp_verified_mail(email, name):
    """Email when user verifies OTP and proceeds to registration."""
    body = f"<p>Hi {name or 'Applicant'},</p><p>You have successfully verified your email and <strong>begun the registration process</strong> for J & J Driving School.</p><p>Please complete your application by filling in your personal details, training preferences, and uploading your passport photo.</p><p>Once submitted, your application will be reviewed by our team. You will receive another email when it is approved and you can access the student portal.</p>"
    return send_branded_mail(
        subject="Registration process started — J & J Driving School",
        heading="You've started your application!",
        body_html=body,
        to_emails=email,
        title="Registration Started",
        cta_text="Continue Registration",
        cta_url="https://studentportal.jandjdrivingschool.org"
    )


def send_registration_submitted_mail(email, name, application_number):
    """Email when registration is submitted."""
    body = f"<p>Hi {name or 'Applicant'},</p><p>Your application <strong>{application_number}</strong> has been <strong>submitted successfully</strong> and is now under review.</p><p>Our team will review your application and you will be notified once a decision is made. If approved, you will receive login credentials to access the student portal.</p>"
    return send_branded_mail(
        subject=f"Application submitted — {application_number}",
        heading="Application received!",
        body_html=body,
        to_emails=email,
        title="Application Submitted",
        cta_text="Student Portal",
        cta_url="https://studentportal.jandjdrivingschool.org"
    )


def send_approval_mail(email, name, application_number, username=None, password=None):
    """Email when application is approved."""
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
    return send_branded_mail(
        subject=f"Application approved — {application_number}",
        heading="Your application has been approved!",
        body_html=body,
        to_emails=email,
        title="Application Approved",
        cta_text="Login to Portal",
        cta_url="https://studentportal.jandjdrivingschool.org/login"
    )


def send_rejection_mail(email, name, application_number, reason=None):
    """Email when application is rejected."""
    reason_html = f"<p>Reason: {reason}</p>" if reason else ""
    body = f"<p>Hi {name or 'Applicant'},</p><p>We regret to inform you that your application <strong>{application_number}</strong> has not been approved.</p>{reason_html}<p>If you have questions, please contact us at info@jandjdrivingschool.org.</p>"
    return send_branded_mail(
        subject=f"Application update — {application_number}",
        heading="Application status update",
        body_html=body,
        to_emails=email,
        title="Application Update"
    )
