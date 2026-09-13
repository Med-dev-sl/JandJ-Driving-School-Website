class SecurityHeadersMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        # CSP - allow self, fonts, cdn for Chart.js, and inline styles needed for admin (unsafe-inline)
        csp = (
            "default-src 'self'; "
            "script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net 'unsafe-inline'; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: blob: https: http:; "
            "connect-src 'self' http://127.0.0.1:8000 http://localhost:5173; "
            "frame-ancestors 'none'; "
            "base-uri 'self'; "
            "form-action 'self';"
        )
        response.setdefault('Content-Security-Policy', csp)
        response.setdefault('X-Content-Type-Options', 'nosniff')
        response.setdefault('X-Frame-Options', 'DENY')
        response.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
        response.setdefault('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
        # Remove server header if present
        response.setdefault('X-XSS-Protection', '0')  # modern browsers ignore, CSP is preferred
        return response

class RateLimitMiddleware:
    """Simple IP-based rate limiting for login endpoints (5 attempts / 15 min)."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Only check POST to login paths
        if request.method == 'POST' and request.path in ('/admin/login/', '/login/'):
            from django.core.cache import cache
            ip = request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip() or request.META.get('REMOTE_ADDR', 'unknown')
            key = f'ratelimit:{request.path}:{ip}'
            attempts = cache.get(key, 0)
            if attempts >= 5:
                from django.http import HttpResponse
                return HttpResponse('Too many login attempts. Try again in 15 minutes.', status=429)
        response = self.get_response(request)
        # Increment on failed login (200 with form errors, not redirect)
        if request.method == 'POST' and request.path in ('/admin/login/', '/login/') and response.status_code == 200:
            # Heuristic: login failed if response contains error text and user not authenticated
            try:
                content = response.content.decode(errors='ignore') if hasattr(response, 'content') else ''
                if 'Please enter' in content or 'correct username and password' in content.lower() or 'Invalid' in content:
                    from django.core.cache import cache
                    ip = request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip() or request.META.get('REMOTE_ADDR', 'unknown')
                    key = f'ratelimit:{request.path}:{ip}'
                    cache.set(key, cache.get(key, 0) + 1, 900)
            except Exception:
                pass
        # Clear on success (302 redirect to /admin/ or /)
        if request.method == 'POST' and request.path in ('/admin/login/', '/login/') and response.status_code in (302, 301):
            try:
                from django.core.cache import cache
                ip = request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0].strip() or request.META.get('REMOTE_ADDR', 'unknown')
                cache.delete(f'ratelimit:{request.path}:{ip}')
            except Exception:
                pass
        return response