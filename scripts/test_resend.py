#!/usr/bin/env python3
import os, pathlib, base64, mimetypes, sys

# load .env.local
env_path = pathlib.Path(__file__).resolve().parent.parent / ".env.local"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        line=line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k,v=line.split("=",1)
        os.environ.setdefault(k.strip(), v.strip())

api_key = os.environ.get("RESEND_API_KEY") or os.environ.get("EMAIL_HOST_PASSWORD") or ""
to_email = "mohamedsallu24@gmail.com"
from_email = os.environ.get("DEFAULT_FROM_EMAIL", "J & J Driving School <noreply@connectsierraleone.com>")
# Resend requires verified domain; fallback to resend test sender if needed
# Use onboarding@resend.dev for testing if domain not verified
if "connectsierraleone.com" in from_email and "resend" not in api_key.lower() if api_key else True:
    pass

# Logo as data URI — read local file
logo_path = pathlib.Path(__file__).resolve().parent.parent / "src/assets/logo.jpeg"
logo_data_uri = ""
if logo_path.exists():
    mime,_ = mimetypes.guess_type(str(logo_path))
    b64 = base64.b64encode(logo_path.read_bytes()).decode()
    logo_data_uri = f"data:{mime or 'image/jpeg'};base64,{b64}"

brand_orange = "#f99652"
brand_dark = "#0f1115"

html = f"""<!doctype html>
<html>
<body style="margin:0; padding:0; background:#f8f9fb; font-family: 'Public Sans', Arial, sans-serif;">
  <div style="max-width:560px; margin:32px auto; background:#ffffff; border:2px solid {brand_orange}; border-radius:0; overflow:hidden; box-shadow:0 12px 32px rgba(16,24,40,0.10);">
    <!-- Header — J&J branded with logo color -->
    <div style="background: {brand_dark}; padding:20px 24px; display:flex; align-items:center; gap:12px; border-bottom:3px solid {brand_orange};">
      {"<img src='"+logo_data_uri+"' alt='J&J' style='width:42px; height:42px; border-radius:8px; object-fit:cover; border:1px solid #2a2e35; background:#fff;' />" if logo_data_uri else "<div style='width:42px; height:42px; background:#f99652; border-radius:8px; display:grid; place-items:center; color:#fff; font-weight:800;'>J&J</div>"}
      <div>
        <div style="font-family: Fraunces, Georgia, serif; font-size:18px; font-weight:800; color:#fff; letter-spacing:-.02em; line-height:1;">J&amp;J Driving School</div>
        <div style="font-size:11px; color:#9aa1b1; letter-spacing:.04em;">Drive with confidence. Arrive with purpose.</div>
      </div>
    </div>
    <!-- Message icon — uses J&J logo, NOT letter abbreviate -->
    <div style="padding:24px 24px 0; text-align:center;">
      <div style="width:64px; height:64px; margin:0 auto 12px; border-radius:0; background:#fff; border:2px solid {brand_orange}; display:grid; place-items:center; overflow:hidden; box-shadow:0 4px 14px rgba(249,150,82,0.18);">
        {f"<img src='{logo_data_uri}' alt='' style='width:100%; height:100%; object-fit:cover;' />" if logo_data_uri else f"<span style='background:{brand_orange}; color:#fff; width:100%; height:100%; display:grid; place-items:center; font-weight:800;'>J&J</span>"}
      </div>
      <div style="font-size:12px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#964905; background:#fff2e8; border:1px solid #ffd7b8; border-radius:999px; display:inline-block; padding:4px 10px;">Welcome Message</div>
    </div>
    <div style="padding:18px 24px 24px; text-align:center;">
      <h1 style="font-family: Fraunces, Georgia, serif; font-size:24px; font-weight:800; color:{brand_dark}; margin:10px 0 8px; letter-spacing:-.02em; line-height:1.2;">
        Hello! <span style="color:{brand_orange};">Student</span> — Welcome to <span style="color:{brand_orange};">J and J Driving</span>
      </h1>
      <p style="font-size:14px; color:#475467; line-height:1.6; margin:0 0 16px;">
        We’re thrilled to have you join <strong style="color:{brand_dark};">J &amp; J Driving School</strong>. Your journey to confident, safe driving starts here — with certified instructors, dual-pedal safety fleet, and door-to-door pickup.
      </p>
      <div style="background:#fcfcfd; border:1px solid #e6e8ec; border-radius:0; padding:14px; text-align:left; margin:16px 0;">
        <div style="font-size:12px; font-weight:800; color:#344054; margin-bottom:6;">What’s next?</div>
        <ul style="margin:0; padding-left:18px; font-size:13px; color:#475467; line-height:1.7;">
          <li>Complete your registration at <a href="https://jandjdriving.com/register" style="color:{brand_orange}; font-weight:700; text-decoration:none;">jandjdriving.com/register</a></li>
          <li>Our team will call you within hours to confirm your training type</li>
          <li>Bring your learner’s permit (if you have one) on day one</li>
        </ul>
      </div>
      <a href="https://jandjdriving.com" style="display:inline-block; background: linear-gradient(135deg, {brand_orange} 0%, #e67a2d 100%); color:#fff; text-decoration:none; font-weight:800; font-size:13px; padding:11px 18px; border:1px solid {brand_orange}; border-radius:0; margin-top:8px;">Explore Programs</a>
      <p style="font-size:11px; color:#9aa1b1; margin:16px 0 0;">Questions? Reply to this email or call <strong style="color:{brand_dark};">1-800-DRIVE-JJ</strong></p>
    </div>
    <div style="background:#f8f9fb; border-top:1px solid #e6e8ec; padding:12px 24px; text-align:center; font-size:11px; color:#9aa1b1;">
      © 2026 J &amp; J Driving School • Freetown, Sierra Leone & Brooklyn, NY • <a href="https://jandjdriving.com" style="color:#6b7280; text-decoration:none;">jandjdriving.com</a>
    </div>
  </div>
</body>
</html>
"""

# Send via Resend API (fallback to smtp not needed for test)
import json, urllib.request, urllib.error

headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0"
}
payload = {
    "from": from_email,
    "to": [to_email],
    "subject": "Hello! Student Welcome to J and J Driving",
    "html": html
}
# If from domain not verified, Resend will error with 422; try fallback sender
def send(payload):
    req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(payload).encode(), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode()
            print(f"✓ Sent: HTTP {resp.status}")
            print(body)
            return True
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"✗ Failed: HTTP {e.code}")
        print(body)
        return False

print(f"From: {from_email}")
print(f"To: {to_email}")
print(f"Key: ***{api_key[-4:] if api_key else 'missing'}")
print("Sending branded HTML with logo icon (not letter)...")

ok = send(payload)
if not ok and "Domain not verified" in open("","r").read() if False else True:
    # try fallback to resend test domain (only works to your own verified email, but try)
    fallback = "J & J Driving School <onboarding@resend.dev>"
    print(f"\nRetrying with fallback sender {fallback} (Resend test domain)...")
    payload["from"] = fallback
    ok = send(payload)

if not ok:
    print("\nTip: Verify your domain in Resend Dashboard → Domains → Add connectsierraleone.com, or use onboarding@resend.dev for testing.")
    sys.exit(1)
else:
    print("\nDone — check mohamedsallu24@gmail.com (including Spam). Logo icon used, not letter abbreviate.")
