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
    from django.contrib.auth.models import User
    # all staff with email
    emails = list(User.objects.filter(is_staff=True, is_active=True).exclude(email='').values_list('email', flat=True))
    # fallback to DEFAULT_FROM_EMAIL's email if no staff emails
    if not emails:
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', '')
        # extract email from "Name <email>"
        import re
        m = re.search(r'<([^>]+)>', from_email)
        if m:
            emails = [m.group(1)]
        elif '@' in from_email:
            emails = [from_email]
    # also include info@jandjdriving.org explicitly if not in list
    if 'info@jandjdriving.org' not in emails:
        emails.append('info@jandjdriving.org')
    return emails
