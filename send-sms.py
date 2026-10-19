"""Send a test SMS via the Vonage Messages API.

Usage:
    source venv/bin/activate
    export VONAGE_API_SECRET=<your secret>     # required
    export VONAGE_API_KEY=31ef7554             # optional (default set)
    export SMS_TO=23277421020                  # optional (default set)
    export SMS_FROM=JJDRIVE                    # optional alphanumeric sender
    python send-sms.py
"""
import os
import sys

from vonage import Auth, Vonage
from vonage_messages import Sms

API_KEY = os.environ.get("VONAGE_API_KEY", "31ef7554")
API_SECRET = os.environ.get("VONAGE_API_SECRET", "")
TO = os.environ.get("SMS_TO", "23277421020")
FROM = os.environ.get("SMS_FROM", "JJDRIVE")
TEXT = os.environ.get(
    "SMS_TEXT",
    "This is an SMS text message sent using the Vonage Messages API.",
)


def main():
    if not API_SECRET:
        sys.exit(
            "VONAGE_API_SECRET is not set — run:\n"
            "  export VONAGE_API_SECRET=<your secret>\n"
            "then re-run: python send-sms.py"
        )

    client = Vonage(Auth(api_key=API_KEY, api_secret=API_SECRET))
    try:
        response = client.messages.send(Sms(to=TO, from_=FROM, text=TEXT))
    except Exception as e:
        print(f"FAILED — {e}")
        sys.exit(1)

    # v4 SDK returns a SendMessageResponse object (errors raise above)
    uuid = getattr(response, "message_uuid", None)
    if isinstance(response, dict):
        uuid = response.get("message_uuid", uuid)
    if uuid:
        if isinstance(uuid, list):
            uuid = uuid[0] if uuid else ""
        print(f"OK — message queued for {TO} (from {FROM})")
        print(f"    message_uuid: {uuid}")
    else:
        print("FAILED — unexpected response:", response)
        sys.exit(1)


if __name__ == "__main__":
    main()
