"""
Vercel serverless entry for Django.
Vercel expects `app` or `handler` — we expose both.
"""
import os

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

from django.core.wsgi import get_wsgi_application

app = get_wsgi_application()
# Vercel also checks for `handler`
handler = app
