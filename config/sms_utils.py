"""SMS alerts via Vonage — companion channel to config/email_utils.py.

Enabled only when VONAGE_API_SECRET is set (Render env / shell). Every
function is fail-safe: an SMS problem never breaks the main email flow.
Templates mirror the five transactional emails:
  payment verified · balance reminder · lesson scheduled · application
  approved · new credentials.
"""
import os

DEFAULT_API_KEY = "31ef7554"
SMS_FROM = os.environ.get("SMS_FROM", "JJDRIVE")
SITE_SHORT = "jandjdrivingschool.org"


def normalize_phone(raw):
    """Normalize to Vonage digits-first format (232… for Sierra Leone).

    Handles '+23277…', '00232…', '077 421 020', '77421020' and multi-number
    strings ('077…, 076…') by using the first number. Returns None if unusable.
    """
    if not raw:
        return None
    import re
    first = re.split(r"[,;/]", str(raw))[0].strip()
    digits = re.sub(r"\D", "", first)
    if not digits:
        return None
    if digits.startswith("00232"):
        digits = digits[2:]
    if digits.startswith("232"):
        return digits
    if digits.startswith("0") and len(digits) >= 9:
        return "232" + digits[1:]
    if len(digits) == 8:
        return "232" + digits
    return digits


def sms_enabled():
    return bool(os.environ.get("VONAGE_API_SECRET"))


def send_sms(phone, text):
    """Queue one SMS. Returns True on success. Never raises."""
    to = normalize_phone(phone)
    if not to:
        print("[SMS] skipped — no usable phone number")
        return False
    if not sms_enabled():
        print(f"[SMS] skipped — VONAGE_API_SECRET not set (would send to {to}): {text}")
        return False
    try:
        from vonage import Auth, Vonage
        from vonage_messages import Sms
        client = Vonage(Auth(api_key=os.environ.get("VONAGE_API_KEY", DEFAULT_API_KEY),
                             api_secret=os.environ["VONAGE_API_SECRET"]))
        client.messages.send(Sms(to=to, from_=SMS_FROM, text=text))
        print(f"[SMS] sent to {to}: {text[:70]}")
        return True
    except Exception as e:
        print(f"[SMS] FAILED to {to}: {e}")
        return False


def send_payment_verified_sms(phone, amount, receipt_number, balance, paid_full):
    if paid_full:
        text = (f"J&J Driving School: your payment of SLe {amount:,} is verified — "
                f"PAID IN FULL. Receipt {receipt_number} has been emailed. No balance due.")
    else:
        text = (f"J&J Driving School: SLe {amount:,} received — receipt {receipt_number} emailed. "
                f"Outstanding balance: SLe {balance:,}.")
    return send_sms(phone, text)


def send_balance_reminder_sms(phone, balance, pay_hint=""):
    text = f"J&J reminder: SLe {balance:,} is still outstanding on your course fee."
    if pay_hint:
        text += f" Pay via {pay_hint}."
    return send_sms(phone, text)


def send_lesson_scheduled_sms(phone, title, date, start_time):
    return send_sms(phone, f"J&J new lesson: {title or 'Driving lesson'} — {date} at {start_time}. "
                           f"See your schedule in the student portal.")


def send_approval_sms(phone, application_number, username=None):
    text = f"J&J: application {application_number} has been APPROVED! "
    if username:
        text += f"Portal username: {username}. "
    return send_sms(phone, text + f"Login: {SITE_SHORT}/studentportal/login")


def send_credentials_sms(phone, username, is_staff=False):
    if is_staff:
        return send_sms(phone, f"J&J staff account created — username: {username}. "
                               f"Password was emailed to you.")
    return send_sms(phone, f"J&J student account ready — username: {username}. Password emailed. "
                           f"Login: {SITE_SHORT}/studentportal/login")
