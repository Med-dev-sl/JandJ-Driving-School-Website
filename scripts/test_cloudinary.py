#!/usr/bin/env python3
"""Test Cloudinary API key — reads from .env.local or env vars. Never commit secrets."""
import os
from pathlib import Path

# load .env.local if present (simple parser, no dotenv dep)
env_path = Path(__file__).resolve().parent.parent / ".env.local"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        line=line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k,v=line.split("=",1)
        os.environ.setdefault(k.strip(), v.strip())

# support both CLOUDINARY_URL and 3 vars
url = os.environ.get("CLOUDINARY_URL","")
cloud_name = os.environ.get("CLOUDINARY_CLOUD_NAME","") or "domjradk8"
api_key = os.environ.get("CLOUDINARY_API_KEY","")
api_secret = os.environ.get("CLOUDINARY_API_SECRET","")

print(f"Cloud: {cloud_name}")
print(f"Key: {'***'+api_key[-4:] if api_key else '(missing)'}")
print(f"Secret: {'***'+api_secret[-4:] if api_secret else '(missing)'}")
print(f"URL set: {'yes' if url else 'no'}")

try:
    import cloudinary
    import cloudinary.api
except ImportError:
    print("\ncloudinary not installed locally. Install with: pip install cloudinary django-cloudinary-storage")
    raise SystemExit(1)

# prefer explicit vars over URL for test clarity
if api_key and api_secret:
    cloudinary.config(cloud_name=cloud_name, api_key=api_key, api_secret=api_secret, secure=True)
elif url:
    # cloudinary will parse CLOUDINARY_URL automatically
    cloudinary.config(secure=True)

try:
    res = cloudinary.api.ping()
    print("\n✓ SUCCESS: Cloudinary ping:", res)
    # also test upload list (requires auth)
    try:
        lst = cloudinary.api.resources(max_results=1)
        print("✓ List resources OK:", lst.get("resources", [])[:1])
    except Exception as e:
        print("Ping OK, list failed (maybe empty account):", e)
    print("\nCorrect — key works! Now set same CLOUDINARY_URL in Vercel env and redeploy.")
except Exception as e:
    print("\n✗ FAILED:", e)
    print("Check: cloud_name, api_key, api_secret, and that you rotated the leaked 3hpffL... key to a NEW secret.")
    raise SystemExit(1)
