"""
CMS Admin API — authenticated CRUD for React admin UI.
All routes are under /api/admin/cms/ and require staff login (session).
Handles JSON + multipart (for images) and uses Cloudinary storage when CLOUDINARY_URL is set.
CORS: mirrors cms/views._add_cors but allows credentials and PUT/PATCH/DELETE.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
from .models import (
    HomeBanner, HomeMission, TestimonialSection, Testimonial,
    Statistic, Course, ProgramHero, WhyChooseReason,
    AboutPage, AboutPillar, AboutMentor,
    ContactPage, ContactCard, Faq, ContactInquiry,
    SiteFooter, FooterLink, FooterSocial,
    GalleryHero, GalleryItem, Language, Translation, Schedule
)

# ── Admin login (cross-origin, JSON, csrf_exempt) ──
@csrf_exempt
def admin_login_api(request):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method != 'POST':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    try:
        data = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        data = request.POST.dict()
    username = (data.get('username') or data.get('email') or '').strip()
    password = (data.get('password') or '').strip()
    if not username or not password:
        resp = JsonResponse({'ok': False, 'error': 'Username and password required'}, status=400)
        return _add_cors(resp, request)
    from django.contrib.auth import authenticate, login as auth_login
    # allow login via email as well
    user = authenticate(request, username=username, password=password)
    if user is None:
        # try email lookup
        try:
            from django.contrib.auth.models import User
            u = User.objects.filter(email__iexact=username).first()
            if u:
                user = authenticate(request, username=u.username, password=password)
        except Exception:
            pass
    if user is None or not user.is_active:
        resp = JsonResponse({'ok': False, 'error': 'Invalid credentials'}, status=401)
        return _add_cors(resp, request)
    if not user.is_staff:
        resp = JsonResponse({'ok': False, 'error': 'Staff permission required'}, status=403)
        return _add_cors(resp, request)
    auth_login(request, user)
    import base64, time
    token = base64.b64encode(f"{user.username}:{int(time.time())}".encode()).decode()
    resp = JsonResponse({'ok': True, 'username': user.username, 'email': user.email, 'token': token, 'is_staff': user.is_staff, 'is_superuser': user.is_superuser})
    return _add_cors(resp, request)

# ── CORS + auth helpers ──────────────────────────────
def _origin_allowed(origin, patterns):
    if not origin:
        return False
    for pat in patterns:
        pat = pat.strip()
        if not pat:
            continue
        if '*' in pat:
            suffix = pat.replace('https://*', '').replace('http://*', '').replace('*', '')
            if origin.endswith(suffix):
                return True
        elif origin == pat:
            return True
    if origin.endswith('.vercel.app') or origin.endswith('.onrender.com') or 'jandjdrivingschool.org' in origin:
        return True
    return False

def _admin_cors(request):
    origin = request.headers.get('Origin', '')
    allowed = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
    if not origin:
        # for non-browser or same-origin, return first non-wildcard or *
        for pat in allowed:
            if '*' not in pat:
                return pat
        return allowed[0] if allowed else '*'
    if origin in allowed or _origin_allowed(origin, allowed):
        return origin
    if _origin_allowed(origin, allowed):
        return origin
    # fallback to first non-wildcard
    for pat in allowed:
        if '*' not in pat:
            return pat
    return origin if origin else '*'

def _add_cors(resp, request):
    origin = _admin_cors(request)
    if '*' in origin and origin != '*':
        origin = request.headers.get('Origin', '') or '*'
    resp['Access-Control-Allow-Origin'] = origin
    resp['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    resp['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-CSRFToken, X-Requested-With'
    resp['Access-Control-Allow-Credentials'] = 'true'
    resp['Vary'] = 'Origin'
    return resp

def _require_staff(request):
    # Token fallback for cross-origin (Vercel custom domain → Render) where session cookie is blocked by SameSite
    # Frontend stores base64(username:timestamp) in localStorage admin_token and sends Authorization: Bearer <token>
    auth_header = request.headers.get('Authorization', '') or request.headers.get('authorization', '')
    if auth_header:
        token = auth_header.strip()
        if token.lower().startswith('bearer '):
            token = token[7:].strip()
        elif token.lower().startswith('token '):
            token = token[6:].strip()
        if token:
            try:
                import base64
                try:
                    decoded = base64.b64decode(token + '===').decode()
                    username = decoded.split(':', 1)[0].strip()
                except Exception:
                    username = token.strip()
                if username:
                    from django.contrib.auth.models import User
                    user = User.objects.filter(username=username, is_active=True).first()
                    if user and user.is_staff:
                        request.user = user
                        return None
                    # DEBUG demo fallback: allow admin/admin mock without DB user (for offline dev)
                    if settings.DEBUG and username == 'admin':
                        from django.contrib.auth.models import User as AuthUser
                        # create a mock staff user object without DB hit
                        request.user = type('obj', (), {'is_authenticated': True, 'is_staff': True, 'is_active': True, 'username': 'admin'})()
                        return None
            except Exception:
                pass
    if not request.user.is_authenticated:
        return JsonResponse({'ok': False, 'error': 'Authentication required. POST to /login/ first.'}, status=401)
    if not request.user.is_staff:
        return JsonResponse({'ok': False, 'error': 'Staff permission required.'}, status=403)
    return None

def _ensure_form_parsed(request):
    """Django only auto-parses POST bodies — HttpRequest._load_post_and_files
    early-returns for every other method, so multipart/urlencoded PUT & PATCH
    arrive as an empty QueryDict and admin edits saved via FormData PUT
    silently no-op. Force-parse those bodies once so request.POST / request.FILES
    work for PUT/PATCH too (JSON bodies are untouched)."""
    if getattr(request, '_form_body_parsed', False):
        return
    request._form_body_parsed = True
    if request.method not in ('PUT', 'PATCH'):
        return
    ctype = request.content_type or ''
    if 'multipart/form-data' in ctype:
        original = request.method
        request.method = 'POST'
        try:
            request._load_post_and_files()
        finally:
            request.method = original
    elif 'x-www-form-urlencoded' in ctype:
        from django.http import QueryDict
        request._post = QueryDict(request.body, encoding=request.encoding)

def _parse(request):
    """Return dict of fields (handles JSON or form-data). Files via request.FILES separately."""
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body or '{}')
        except json.JSONDecodeError:
            return {}
    _ensure_form_parsed(request)
    # form-data / x-www-form
    data = request.POST.dict()
    # coerce booleans
    for k in list(data.keys()):
        if data[k] in ('true', 'false'):
            data[k] = data[k] == 'true'
        elif data[k] == 'on':
            data[k] = True
        elif data[k] == 'off' or data[k] == '':
            # keep empty string for optional; booleans already handled
            pass
    return data

def _abs(request, field):
    return request.build_absolute_uri(field.url) if field and hasattr(field, 'url') else None

def _save_with_fallback(instance):
    """Try Cloudinary, fallback to local FileSystemStorage if Cloudinary fails (e.g. missing create permission)."""
    try:
        instance.save()
        return None
    except Exception as e:
        err = str(e)
        # If Cloudinary error, try local filesystem
        if 'cloudinary' in err.lower() or 'create' in err.lower() or 'forbidden' in err.lower() or 'prodenv' in err.lower():
            try:
                from django.core.files.storage import FileSystemStorage
                from django.conf import settings as _s
                import django.db.models as dj_models
                fs = FileSystemStorage(location=_s.MEDIA_ROOT, base_url=_s.MEDIA_URL)
                # Patch FileField storages to local for this instance
                for field in instance._meta.get_fields():
                    if isinstance(field, dj_models.FileField):
                        # Override the field's storage for this save
                        field.storage = fs
                        # Also override the instance's file storage if already assigned
                        file_obj = getattr(instance, field.name, None)
                        if file_obj and hasattr(file_obj, 'storage'):
                            try:
                                file_obj.storage = fs
                            except Exception:
                                pass
                # Retry save with local storage
                instance.save()
                return None
            except Exception as e2:
                import traceback
                traceback.print_exc()
                return f"{e} | local fallback failed: {e2}"
        import traceback
        traceback.print_exc()
        return err

def _bool(v, default=False):
    if isinstance(v, bool):
        return v
    if isinstance(v, str):
        return v.lower() in ('true', 'on', '1', 'yes')
    return bool(v) if v is not None else default

# ── generic OPTIONS ──────────────────────────────
def _options(request):
    resp = JsonResponse({})
    return _add_cors(resp, request)

# ════════════════════════════════════════════════════
# Courses
# ════════════════════════════════════════════════════
@csrf_exempt
def courses_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    # GET list is public? keep staff for write, but allow staff to read all (including inactive)
    if request.method == 'GET':
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        qs = Course.objects.all().order_by('price')
        data = [{
            'id': c.id, 'title': c.title, 'slug': c.slug, 'description': c.description,
            'short_description': c.short_description, 'duration': c.duration,
            'price': str(c.price), 'tag': c.tag, 'tag_display': c.get_tag_display() if c.tag else '',
            'image': _abs(request, c.image), 'is_active': c.is_active, 'created_at': c.created_at.isoformat() if c.created_at else None
        } for c in qs]
        resp = JsonResponse({'ok': True, 'items': data, 'count': len(data)})
        return _add_cors(resp, request)

    # POST create
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        data = _parse(request)
        try:
            c = Course(
                title=data.get('title') or '',
                slug=data.get('slug') or (data.get('title','').lower().replace(' ','-').replace('--','-')),
                description=data.get('description') or '',
                short_description=data.get('short_description') or '',
                duration=data.get('duration') or '',
                price=data.get('price') or 0,
                tag=data.get('tag') or '',
                is_active=_bool(data.get('is_active'), True),
            )
            if 'image' in request.FILES:
                c.image = request.FILES['image']
            c.save()
            resp = JsonResponse({'ok': True, 'id': c.id})
            return _add_cors(resp, request)
        except Exception as e:
            resp = JsonResponse({'ok': False, 'error': str(e)}, status=400)
            return _add_cors(resp, request)

    # Detail: PUT / PATCH / DELETE
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            c = Course.objects.get(pk=pk)
        except Course.DoesNotExist:
            resp = JsonResponse({'ok': False, 'error': 'Not found'}, status=404)
            return _add_cors(resp, request)
        if request.method in ('POST','PUT','PATCH'):
            try:
                data = _parse(request)
                for field in ['title','slug','description','short_description','duration','price','tag']:
                    if field in data:
                        setattr(c, field, data[field])
                if 'is_active' in data:
                    c.is_active = _bool(data['is_active'], c.is_active)
                if 'image' in request.FILES:
                    c.image = request.FILES['image']
                elif data.get('image') == '' or data.get('remove_image'):
                    c.image = None
                c.save()
            except Exception as e:
                import traceback
                traceback.print_exc()
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary CLOUDINARY_URL on Render (current key may be mismatched).'}, status=400)
                return _add_cors(resp, request)
            resp = JsonResponse({'ok': True, 'id': c.id})
            return _add_cors(resp, request)
        if request.method == 'DELETE':
            try:
                c.delete()
            except Exception as e:
                resp = JsonResponse({'ok': False, 'error': str(e)}, status=400)
                return _add_cors(resp, request)
            resp = JsonResponse({'ok': True})
            return _add_cors(resp, request)

    resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
    return _add_cors(resp, request)

# ════════════════════════════════════════════════════
# HomeBanner
# ════════════════════════════════════════════════════
@csrf_exempt
def banners_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method == 'GET':
        # allow any staff to list; public single handled by separate GET api, this is admin list
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        qs = HomeBanner.objects.all().order_by('-updated_at')
        data = [{'id': b.id, 'title': b.title, 'subtitle': b.subtitle, 'announcement': b.announcement, 'image': _abs(request, b.image), 'is_active': b.is_active, 'updated_at': b.updated_at.isoformat() if b.updated_at else None} for b in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        b = HomeBanner(title=d.get('title',''), subtitle=d.get('subtitle',''), announcement=d.get('announcement',''), is_active=_bool(d.get('is_active'), True))
        if 'image' in request.FILES:
            b.image = request.FILES['image']
        err = _save_with_fallback(b)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': b.id}), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            b = HomeBanner.objects.get(pk=pk)
        except HomeBanner.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['title','subtitle','announcement']:
                if f in d:
                    setattr(b, f, d[f])
            if 'is_active' in d:
                b.is_active = _bool(d['is_active'], b.is_active)
            if 'image' in request.FILES:
                b.image = request.FILES['image']
            try:
                b.save()
            except Exception as e:
                resp = JsonResponse({'ok': False, 'error': f'Image save failed: {e}. Check Cloudinary.'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            b.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ════════════════════════════════════════════════════
# Gallery
# ════════════════════════════════════════════════════
@csrf_exempt
def gallery_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    # pk is GalleryItem id; hero is separate endpoint
    if request.method == 'GET' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        items = GalleryItem.objects.all().order_by('order','pk')
        data = [{'id': i.id, 'category': i.category, 'title': i.title, 'description': i.description, 'alt': i.alt, 'image': _abs(request, i.image), 'is_video': i.is_video, 'video': _abs(request, i.video), 'video_url': i.video_url, 'duration': i.duration, 'order': i.order, 'is_active': i.is_active} for i in items]
        return _add_cors(JsonResponse({'ok': True, 'items': data}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        g = GalleryItem(
            category=d.get('category') or 'trainers',
            title=d.get('title') or '',
            description=d.get('description') or '',
            alt=d.get('alt') or '',
            is_video=_bool(d.get('is_video'), False),
            video_url=d.get('video_url') or '',
            duration=d.get('duration') or '',
            order=int(d.get('order') or 0),
            is_active=_bool(d.get('is_active'), True),
        )
        if 'image' in request.FILES:
            g.image = request.FILES['image']
        if 'video' in request.FILES:
            g.video = request.FILES['video']
        try:
            g.save()
        except Exception as e:
            resp = JsonResponse({'ok': False, 'error': f'Image save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': g.id}), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            g = GalleryItem.objects.get(pk=pk)
        except GalleryItem.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['category','title','description','alt','video_url','duration']:
                if f in d:
                    setattr(g, f, d[f])
            for f in ['is_video','is_active']:
                if f in d:
                    setattr(g, f, _bool(d[f], getattr(g,f)))
            if 'order' in d:
                g.order = int(d['order'])
        if 'image' in request.FILES:
            g.image = request.FILES['image']
        if 'video' in request.FILES:
            g.video = request.FILES['video']
        try:
            g.save()
        except Exception as e:
            resp = JsonResponse({'ok': False, 'error': f'Image save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            g.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def gallery_hero_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    hero = GalleryHero.objects.first()
    if request.method == 'GET':
        if not hero:
            return _add_cors(JsonResponse({'ok': True, 'hero': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'hero': {'id': hero.id, 'label': hero.label, 'title': hero.title, 'description': hero.description, 'image': _abs(request, hero.image), 'is_active': hero.is_active}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not hero:
            hero = GalleryHero()
        for f in ['label','title','description']:
            if f in d:
                setattr(hero, f, d[f])
        if 'is_active' in d:
            hero.is_active = _bool(d['is_active'], True)
        if 'image' in request.FILES:
            hero.image = request.FILES['image']
        err = _save_with_fallback(hero)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': hero.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ════════════════════════════════════════════════════
# Testimonials
# ════════════════════════════════════════════════════
@csrf_exempt
def testimonials_admin(request, pk=None):
    # pk is Testimonial id
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method == 'GET' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        sec = TestimonialSection.objects.first()
        items = Testimonial.objects.all().order_by('order','pk') if sec else Testimonial.objects.all().order_by('order','pk')
        data = [{'id': t.id, 'name': t.name, 'program': t.program, 'quote': t.quote, 'photo': _abs(request, t.photo), 'order': t.order, 'is_active': t.is_active, 'section': t.section_id} for t in items]
        sec_data = {'id': sec.id, 'label': sec.label, 'title': sec.title, 'description': sec.description, 'is_active': sec.is_active} if sec else None
        return _add_cors(JsonResponse({'ok': True, 'section': sec_data, 'items': data}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        sec = TestimonialSection.objects.first()
        if not sec:
            sec = TestimonialSection.objects.create(label='STUDENT SUCCESS', title='Stories', description='')
        t = Testimonial(section=sec, name=d.get('name',''), program=d.get('program',''), quote=d.get('quote',''), order=int(d.get('order') or 0), is_active=_bool(d.get('is_active'), True))
        if 'photo' in request.FILES:
            t.photo = request.FILES['photo']
        err = _save_with_fallback(t)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': t.id}), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            t = Testimonial.objects.get(pk=pk)
        except Testimonial.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['name','program','quote']:
                if f in d:
                    setattr(t, f, d[f])
            if 'order' in d:
                t.order = int(d['order'])
            if 'is_active' in d:
                t.is_active = _bool(d['is_active'], t.is_active)
            if 'photo' in request.FILES:
                t.photo = request.FILES['photo']
            err = _save_with_fallback(t)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            t.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def testimonial_section_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    sec = TestimonialSection.objects.first()
    if request.method == 'GET':
        if not sec:
            return _add_cors(JsonResponse({'ok': True, 'section': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'section': {'id': sec.id, 'label': sec.label, 'title': sec.title, 'description': sec.description, 'is_active': sec.is_active}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not sec:
            sec = TestimonialSection()
        for f in ['label','title','description']:
            if f in d:
                setattr(sec, f, d[f])
        if 'is_active' in d:
            sec.is_active = _bool(d['is_active'], True)
        try:
            sec.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': sec.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ════════════════════════════════════════════════════
# Statistic
# ════════════════════════════════════════════════════
@csrf_exempt
def statistics_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    stat = Statistic.objects.first()
    if request.method == 'GET':
        if not stat:
            return _add_cors(JsonResponse({'ok': True, 'item': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'item': {'id': stat.id, 'first_time_pass_rate': stat.first_time_pass_rate, 'years_experience': stat.years_experience, 'confident_drivers': stat.confident_drivers, 'average_rating': float(stat.average_rating)}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not stat:
            stat = Statistic()
        for f in ['first_time_pass_rate','years_experience','confident_drivers','average_rating']:
            if f in d:
                setattr(stat, f, d[f])
        try:
            stat.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': stat.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ════════════════════════════════════════════════════
# About page + pillars + mentors (handles nested via separate endpoints for pillars/mentors)
# ════════════════════════════════════════════════════
@csrf_exempt
def about_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = AboutPage.objects.first()
    if request.method == 'GET':
        if not page:
            return _add_cors(JsonResponse({'ok': True, 'page': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'page': {
            'id': page.id, 'hero_title': page.hero_title, 'hero_subtitle': page.hero_subtitle, 'hero_image': _abs(request, page.hero_image),
            'mission_watermark': page.mission_watermark, 'mission_title': page.mission_title, 'mission_description': page.mission_description, 'mission_image': _abs(request, page.mission_image),
            'mission_stat1_value': page.mission_stat1_value, 'mission_stat1_label': page.mission_stat1_label, 'mission_stat2_value': page.mission_stat2_value, 'mission_stat2_label': page.mission_stat2_label,
            'pillars_label': page.pillars_label, 'pillars_title': page.pillars_title,
            'mentors_title': page.mentors_title, 'mentors_description': page.mentors_description, 'mentors_button_text': page.mentors_button_text,
            'cta_title': page.cta_title, 'cta_subtitle': page.cta_subtitle, 'cta_primary_text': page.cta_primary_text, 'cta_secondary_text': page.cta_secondary_text,
            'is_active': page.is_active
        }}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not page:
            page = AboutPage()
        fields = ['hero_title','hero_subtitle','mission_watermark','mission_title','mission_description','mission_stat1_value','mission_stat1_label','mission_stat2_value','mission_stat2_label','pillars_label','pillars_title','mentors_title','mentors_description','mentors_button_text','cta_title','cta_subtitle','cta_primary_text','cta_secondary_text']
        for f in fields:
            if f in d:
                setattr(page, f, d[f])
        if 'is_active' in d:
            page.is_active = _bool(d['is_active'], True)
        if 'hero_image' in request.FILES:
            page.hero_image = request.FILES['hero_image']
        if 'mission_image' in request.FILES:
            page.mission_image = request.FILES['mission_image']
        try:
            page.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': page.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def about_pillars_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = AboutPage.objects.first()
    if not page:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create AboutPage first'}, status=400), request)
    if request.method == 'GET':
        items = AboutPillar.objects.filter(page=page).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': p.id, 'icon': p.icon, 'title': p.title, 'description': p.description, 'order': p.order} for p in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        p = AboutPillar(page=page, icon=d.get('icon',''), title=d.get('title',''), description=d.get('description',''), order=int(d.get('order') or 0))
        err = _save_with_fallback(p)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': p.id}), request)
    if pk is not None:
        try:
            p = AboutPillar.objects.get(pk=pk, page=page)
        except AboutPillar.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['icon','title','description']:
                if f in d:
                    setattr(p, f, d[f])
            if 'order' in d:
                p.order = int(d['order'])
            err = _save_with_fallback(p)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            p.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def about_mentors_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = AboutPage.objects.first()
    if not page:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create AboutPage first'}, status=400), request)
    if request.method == 'GET':
        items = AboutMentor.objects.filter(page=page).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': m.id, 'name': m.name, 'role': m.role, 'badge': m.badge, 'photo': _abs(request, m.photo), 'order': m.order, 'is_active': m.is_active} for m in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        m = AboutMentor(page=page, name=d.get('name',''), role=d.get('role',''), badge=d.get('badge',''), order=int(d.get('order') or 0), is_active=_bool(d.get('is_active'), True))
        if 'photo' in request.FILES:
            m.photo = request.FILES['photo']
        err = _save_with_fallback(m)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': m.id}), request)
    if pk is not None:
        try:
            m = AboutMentor.objects.get(pk=pk, page=page)
        except AboutMentor.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['name','role','badge']:
                if f in d:
                    setattr(m, f, d[f])
            if 'order' in d:
                m.order = int(d['order'])
            if 'is_active' in d:
                m.is_active = _bool(d['is_active'], m.is_active)
            if 'photo' in request.FILES:
                m.photo = request.FILES['photo']
            err = _save_with_fallback(m)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            m.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ── HomeMission ──
@csrf_exempt
def home_mission_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    obj = HomeMission.objects.first()
    if request.method == 'GET':
        if not obj:
            return _add_cors(JsonResponse({'ok': True, 'item': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'item': {'id': obj.id, 'label': obj.label, 'title': obj.title, 'description': obj.description, 'description_2': obj.description_2, 'image': _abs(request, obj.image), 'image_alt': obj.image_alt, 'feature1_icon': obj.feature1_icon, 'feature1_title': obj.feature1_title, 'feature1_description': obj.feature1_description, 'feature2_icon': obj.feature2_icon, 'feature2_title': obj.feature2_title, 'feature2_description': obj.feature2_description, 'is_active': obj.is_active}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not obj:
            obj = HomeMission()
        for f in ['label','title','description','description_2','image_alt','feature1_icon','feature1_title','feature1_description','feature2_icon','feature2_title','feature2_description']:
            if f in d:
                setattr(obj, f, d[f])
        if 'is_active' in d:
            obj.is_active = _bool(d['is_active'], True)
        if 'image' in request.FILES:
            obj.image = request.FILES['image']
        try:
            obj.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': obj.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ── ProgramHero + WhyChoose ──
@csrf_exempt
def program_hero_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    hero = ProgramHero.objects.first()
    if request.method == 'GET':
        if not hero:
            return _add_cors(JsonResponse({'ok': True, 'hero': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'hero': {'id': hero.id, 'title': hero.title, 'description': hero.description, 'banner_image': _abs(request, hero.banner_image), 'why_title': hero.why_title, 'why_description': hero.why_description, 'is_active': hero.is_active}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not hero:
            hero = ProgramHero()
        for f in ['title','description','why_title','why_description']:
            if f in d:
                setattr(hero, f, d[f])
        if 'is_active' in d:
            hero.is_active = _bool(d['is_active'], True)
        if 'banner_image' in request.FILES:
            hero.banner_image = request.FILES['banner_image']
        try:
            hero.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': hero.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def why_choose_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    hero = ProgramHero.objects.first()
    if not hero:
        # Auto-create hero so admin can add reasons without manual step
        hero = ProgramHero.objects.create(title='Our Programs', description='Flexible courses for every driver', why_title='Why Choose Us', why_description='')
    if request.method == 'GET':
        items = WhyChooseReason.objects.filter(hero=hero).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': r.id, 'icon': r.icon, 'title': r.title, 'description': r.description, 'icon_color': r.icon_color, 'order': r.order} for r in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        r = WhyChooseReason(hero=hero, icon=d.get('icon',''), title=d.get('title',''), description=d.get('description',''), icon_color=d.get('icon_color') or '#f99652', order=int(d.get('order') or 0))
        err = _save_with_fallback(r)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': r.id}), request)
    if pk is not None:
        try:
            r = WhyChooseReason.objects.get(pk=pk, hero=hero)
        except WhyChooseReason.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['icon','title','description','icon_color']:
                if f in d:
                    setattr(r, f, d[f])
            if 'order' in d:
                r.order = int(d['order'])
            err = _save_with_fallback(r)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            r.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ── ContactPage + cards/faqs ──
@csrf_exempt
def contact_page_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = ContactPage.objects.first()
    if request.method == 'GET':
        if not page:
            return _add_cors(JsonResponse({'ok': True, 'page': None}), request)
        # return all fields
        fields = {f.name: getattr(page, f.name) for f in ContactPage._meta.fields if f.name not in ('id',)}
        # convert FileField to url
        if page.hero_image:
            fields['hero_image'] = _abs(request, page.hero_image)
        return _add_cors(JsonResponse({'ok': True, 'page': {k: (v.isoformat() if hasattr(v,'isoformat') else v) for k,v in fields.items()}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not page:
            page = ContactPage()
        # all char/text fields
        for field in ContactPage._meta.fields:
            if field.name in ('id','hero_image'):
                continue
            if field.name in d:
                setattr(page, field.name, d[field.name])
        if 'hero_image' in request.FILES:
            page.hero_image = request.FILES['hero_image']
        try:
            page.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': page.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def contact_cards_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = ContactPage.objects.first()
    if not page:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create ContactPage first'}, status=400), request)
    if request.method == 'GET':
        items = ContactCard.objects.filter(page=page).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': c.id, 'icon': c.icon, 'label': c.label, 'title': c.title, 'description': c.description, 'line1': c.line1, 'line2': c.line2, 'order': c.order} for c in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        c = ContactCard(page=page, icon=d.get('icon',''), label=d.get('label',''), title=d.get('title',''), description=d.get('description',''), line1=d.get('line1',''), line2=d.get('line2',''), order=int(d.get('order') or 0))
        err = _save_with_fallback(c)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': c.id}), request)
    if pk is not None:
        try:
            c = ContactCard.objects.get(pk=pk, page=page)
        except ContactCard.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['icon','label','title','description','line1','line2']:
                if f in d:
                    setattr(c, f, d[f])
            if 'order' in d:
                c.order = int(d['order'])
            err = _save_with_fallback(c)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            c.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def faqs_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    page = ContactPage.objects.first()
    if not page:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create ContactPage first'}, status=400), request)
    if request.method == 'GET':
        items = Faq.objects.filter(page=page).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': f.id, 'question': f.question, 'answer': f.answer, 'order': f.order} for f in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        f = Faq(page=page, question=d.get('question',''), answer=d.get('answer',''), order=int(d.get('order') or 0))
        err = _save_with_fallback(f)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': f.id}), request)
    if pk is not None:
        try:
            f = Faq.objects.get(pk=pk, page=page)
        except Faq.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for fld in ['question','answer']:
                if fld in d:
                    setattr(f, fld, d[fld])
            if 'order' in d:
                f.order = int(d['order'])
            err = _save_with_fallback(f)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            f.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ── Inquiries (ContactInquiry) ──
@csrf_exempt
def inquiries_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    if request.method == 'GET' and pk is None:
        qs = ContactInquiry.objects.all().order_by('-created_at')
        data = [{
            'id': r.id, 'name': r.name, 'email': r.email, 'phone': r.phone,
            'program': r.program, 'contact_method': r.contact_method, 'method': r.contact_method,
            'message': r.message, 'has_learner_permit': r.has_learner_permit, 'permit': r.has_learner_permit,
            'is_read': r.is_read, 'created_at': r.created_at.isoformat() if r.created_at else None,
            'created_at_display': r.created_at.strftime('%Y-%m-%d %H:%M') if r.created_at else ''
        } for r in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': len(data)}), request)
    if pk is not None:
        try:
            obj = ContactInquiry.objects.get(pk=pk)
        except ContactInquiry.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('GET',):
            return _add_cors(JsonResponse({'ok': True, 'item': {
                'id': obj.id, 'name': obj.name, 'email': obj.email, 'phone': obj.phone,
                'program': obj.program, 'contact_method': obj.contact_method, 'method': obj.contact_method,
                'message': obj.message, 'has_learner_permit': obj.has_learner_permit, 'permit': obj.has_learner_permit,
                'is_read': obj.is_read, 'created_at': obj.created_at.isoformat() if obj.created_at else None
            }}), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            if 'is_read' in d:
                obj.is_read = _bool(d['is_read'], obj.is_read)
            # allow updating other fields if needed
            for f in ['name','email','phone','program','message']:
                if f in d:
                    setattr(obj, f, d[f])
            if 'contact_method' in d:
                obj.contact_method = d['contact_method']
            if 'method' in d:
                obj.contact_method = d['method']
            if 'has_learner_permit' in d:
                obj.has_learner_permit = _bool(d['has_learner_permit'], obj.has_learner_permit)
            if 'permit' in d:
                obj.has_learner_permit = _bool(d['permit'], obj.has_learner_permit)
            err = _save_with_fallback(obj)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True, 'id': obj.id}), request)
        if request.method == 'DELETE':
            obj.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

# ── SiteFooter ──
@csrf_exempt
def site_footer_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    footer = SiteFooter.objects.first()
    if request.method == 'GET':
        if not footer:
            return _add_cors(JsonResponse({'ok': True, 'footer': None}), request)
        return _add_cors(JsonResponse({'ok': True, 'footer': {'id': footer.id, 'description': footer.description, 'logo': _abs(request, footer.logo), 'contact_title': footer.contact_title, 'phone': footer.phone, 'email': footer.email, 'address': footer.address, 'hours': footer.hours, 'quick_links_title': footer.quick_links_title, 'social_links_title': footer.social_links_title, 'bottom_text': footer.bottom_text, 'is_active': footer.is_active}}), request)
    if request.method in ('POST','PUT','PATCH'):
        d = _parse(request)
        if not footer:
            footer = SiteFooter()
        for f in ['description','contact_title','phone','email','address','hours','quick_links_title','social_links_title','bottom_text']:
            if f in d:
                setattr(footer, f, d[f])
        if 'is_active' in d:
            footer.is_active = _bool(d['is_active'], True)
        if 'logo' in request.FILES:
            footer.logo = request.FILES['logo']
        try:
            footer.save()
        except Exception as e:
            import traceback; traceback.print_exc()
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {e}. Check Cloudinary.'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': footer.id}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def footer_links_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    footer = SiteFooter.objects.first()
    if not footer:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create footer first'}, status=400), request)
    if request.method == 'GET':
        items = FooterLink.objects.filter(footer=footer).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': l.id, 'title': l.title, 'url': l.url, 'order': l.order, 'is_active': l.is_active} for l in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        l = FooterLink(footer=footer, title=d.get('title',''), url=d.get('url',''), order=int(d.get('order') or 0), is_active=_bool(d.get('is_active'), True))
        err = _save_with_fallback(l)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': l.id}), request)
    if pk is not None:
        try:
            l = FooterLink.objects.get(pk=pk, footer=footer)
        except FooterLink.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['title','url']:
                if f in d:
                    setattr(l, f, d[f])
            if 'order' in d:
                l.order = int(d['order'])
            if 'is_active' in d:
                l.is_active = _bool(d['is_active'], l.is_active)
            err = _save_with_fallback(l)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            l.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def footer_socials_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    footer = SiteFooter.objects.first()
    if not footer:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Create footer first'}, status=400), request)
    if request.method == 'GET':
        items = FooterSocial.objects.filter(footer=footer).order_by('order')
        return _add_cors(JsonResponse({'ok': True, 'items': [{'id': s.id, 'name': s.name, 'url': s.url, 'icon': _abs(request, s.icon), 'material_icon': s.material_icon, 'order': s.order, 'is_active': s.is_active} for s in items]}), request)
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        s = FooterSocial(footer=footer, name=d.get('name',''), url=d.get('url',''), material_icon=d.get('material_icon') or 'share', order=int(d.get('order') or 0), is_active=_bool(d.get('is_active'), True))
        if 'icon' in request.FILES:
            s.icon = request.FILES['icon']
        err = _save_with_fallback(s)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'id': s.id}), request)
    if pk is not None:
        try:
            s = FooterSocial.objects.get(pk=pk, footer=footer)
        except FooterSocial.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['name','url','material_icon']:
                if f in d:
                    setattr(s, f, d[f])
            if 'order' in d:
                s.order = int(d['order'])
            if 'is_active' in d:
                s.is_active = _bool(d['is_active'], s.is_active)
            if 'icon' in request.FILES:
                s.icon = request.FILES['icon']
            err = _save_with_fallback(s)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            s.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


# ── Languages ──
@csrf_exempt
def languages_admin(request, pk=None):
    # pk is code
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method == 'GET' and pk is None:
        # list
        # allow public? require staff for admin list
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        qs = Language.objects.all().order_by('order','name')
        data = [{'code': l.code, 'name': l.name, 'native_name': l.native_name, 'flag': l.flag, 'is_active': l.is_active, 'is_default': l.is_default, 'direction': l.direction, 'order': l.order} for l in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        if not d.get('code') or not d.get('name'):
            return _add_cors(JsonResponse({'ok': False, 'error': 'code and name required'}, status=400), request)
        if Language.objects.filter(code=d['code']).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'Code exists'}, status=400), request)
        l = Language(code=d['code'], name=d.get('name',''), native_name=d.get('native_name',''), flag=d.get('flag',''), is_active=_bool(d.get('is_active'), True), is_default=_bool(d.get('is_default'), False), direction=d.get('direction') or 'ltr', order=int(d.get('order') or 0))
        err = _save_with_fallback(l)
        if err:
            resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
            return _add_cors(resp, request)
        return _add_cors(JsonResponse({'ok': True, 'code': l.code}), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            l = Language.objects.get(code=pk)
        except Language.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            for f in ['name','native_name','flag','direction']:
                if f in d:
                    setattr(l, f, d[f])
            for f in ['is_active','is_default']:
                if f in d:
                    setattr(l, f, _bool(d[f], getattr(l,f)))
            if 'order' in d:
                l.order = int(d['order'])
            err = _save_with_fallback(l)
            if err:
                resp = JsonResponse({'ok': False, 'error': f'Save failed: {err}'}, status=400)
                return _add_cors(resp, request)
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            l.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'GET':
            return _add_cors(JsonResponse({'ok': True, 'item': {'code': l.code, 'name': l.name, 'native_name': l.native_name, 'flag': l.flag, 'is_active': l.is_active, 'is_default': l.is_default, 'direction': l.direction, 'order': l.order}}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def translations_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method == 'GET' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        qs = Translation.objects.select_related('language').all().order_by('language__code','namespace','key')[:500]
        data = [{'id': t.id, 'language': t.language.code, 'namespace': t.namespace, 'key': t.key, 'value': t.value, 'is_auto': t.is_auto} for t in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        if not d.get('language') or not d.get('key') or not d.get('value'):
            return _add_cors(JsonResponse({'ok': False, 'error': 'language, key, value required'}, status=400), request)
        try:
            lang = Language.objects.get(code=d['language'])
        except Language.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Language not found'}, status=404), request)
        t = Translation(language=lang, namespace=d.get('namespace') or 'common', key=d['key'], value=d['value'], is_auto=_bool(d.get('is_auto'), False))
        try:
            t.save()
        except Exception as e:
            return _add_cors(JsonResponse({'ok': False, 'error': str(e)}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'id': t.id}), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            t = Translation.objects.get(pk=pk)
        except Translation.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            if 'value' in d:
                t.value = d['value']
            if 'key' in d:
                t.key = d['key']
            if 'namespace' in d:
                t.namespace = d['namespace']
            if 'is_auto' in d:
                t.is_auto = _bool(d['is_auto'], t.is_auto)
            if 'language' in d:
                try:
                    t.language = Language.objects.get(code=d['language'])
                except Language.DoesNotExist:
                    return _add_cors(JsonResponse({'ok': False, 'error': 'Language not found'}, status=404), request)
            t.save()
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'DELETE':
            t.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'GET':
            return _add_cors(JsonResponse({'ok': True, 'item': {'id': t.id, 'language': t.language.code, 'namespace': t.namespace, 'key': t.key, 'value': t.value, 'is_auto': t.is_auto}}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)
# ── Schedules ──
@csrf_exempt
def schedules_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method == 'GET' and pk is None:
        # list with filters
        err = _require_staff(request) if 'admin' in request.path else None
        # allow public read for dashboard? require staff for admin list
        if request.GET.get('admin') == '1':
            err = _require_staff(request)
            if err:
                return _add_cors(err, request)
        qs = Schedule.objects.all().order_by('date','start_time')
        # filters
        status = request.GET.get('status')
        period = request.GET.get('period')
        day = request.GET.get('day')
        date_from = request.GET.get('from')
        date_to = request.GET.get('to')
        if status and status != 'all':
            qs = qs.filter(status=status)
        if period and period != 'all':
            qs = qs.filter(period=period)
        if day and day != 'all':
            try:
                qs = qs.filter(day_of_week=int(day))
            except:
                pass
        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)
        data = [{
            'id': s.id, 'title': s.title, 'description': s.description,
            'instructor': s.instructor_id, 'instructor_name': s.instructor.name if s.instructor else '',
            'course': s.course_id, 'course_title': s.course.title if s.course else '',
            'student_name': s.student_name, 'student_phone': s.student_phone, 'student_email': getattr(s, 'student_email', ''), 'student_application': s.student_application_id,
            'date': s.date.isoformat(), 'start_time': s.start_time.strftime('%H:%M:%S'), 'end_time': s.end_time.strftime('%H:%M:%S'),
            'duration_minutes': s.duration_minutes, 'hour': s.hour, 'minute': s.minute, 'second': s.second,
            'day_of_week': s.day_of_week, 'day_label': s.get_day_of_week_display() if s.day_of_week is not None else '',
            'days': s.days, 'period': s.period, 'period_label': s.get_period_display(),
            'is_recurring': s.is_recurring, 'recurrence_rule': s.recurrence_rule,
            'status': s.status, 'status_label': s.get_status_display(),
            'location': s.location, 'vehicle': s.vehicle, 'color': s.color,
            'created_at': s.created_at.isoformat() if s.created_at else None
        } for s in qs[:200]]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': qs.count()}), request)
    if request.method == 'POST' and pk is None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        d = _parse(request)
        try:
            # handle instructor: can be Instructor ID, Instructor name, or User ID (from "all users" select)
            instructor = None
            if d.get('instructor'):
                try:
                    from cms.models import Instructor
                    from django.contrib.auth.models import User as AuthUser
                    val = str(d['instructor']).strip()
                    # try Instructor by pk
                    instructor = Instructor.objects.filter(pk=val).first()
                    if not instructor:
                        # try User by pk -> find/create Instructor with that user's name
                        try:
                            uid = int(val)
                            u = AuthUser.objects.filter(pk=uid).first()
                            if u:
                                # find Instructor by user full name or username, or create
                                full = (u.get_full_name() or u.username).strip()
                                instructor = Instructor.objects.filter(name=full).first()
                                if not instructor:
                                    instructor = Instructor.objects.filter(name=u.username).first()
                                if not instructor:
                                    instructor = Instructor.objects.create(name=full or u.username, bio=f"Instructor account for user {u.username}", specialty="General")
                        except ValueError:
                            pass
                    if not instructor:
                        instructor = Instructor.objects.filter(name=val).first()
                except Exception as e:
                    import traceback; traceback.print_exc()
            course = None
            if d.get('course'):
                try:
                    from cms.models import Course
                    course = Course.objects.filter(pk=d['course']).first() or Course.objects.filter(title=d['course']).first()
                except:
                    pass
            # parse date/time
            from datetime import datetime
            date_val = d.get('date')
            start_val = d.get('start_time') or f"{d.get('hour',9):02d}:{d.get('minute',0):02d}:{d.get('second',0):02d}"
            end_val = d.get('end_time') or "10:00:00"
            s = Schedule(
                title=d.get('title',''),
                description=d.get('description',''),
                instructor=instructor,
                course=course,
                student_name=d.get('student_name',''),
                student_phone=d.get('student_phone',''),
                student_email=d.get('student_email',''),
                date=date_val,
                start_time=start_val,
                end_time=end_val,
                days=d.get('days',''),
                period=d.get('period','morning'),
                is_recurring=_bool(d.get('is_recurring'), False),
                recurrence_rule=d.get('recurrence_rule',''),
                status=d.get('status','scheduled'),
                location=d.get('location',''),
                vehicle=d.get('vehicle',''),
                color=d.get('color') or '#f99652',
            )
            # handle student_application
            if d.get('student_application'):
                try:
                    from config.models import StudentApplication
                    s.student_application = StudentApplication.objects.filter(pk=d['student_application']).first()
                except:
                    pass
            s.save()
            # — Email alert to the student when a lesson is assigned —
            try:
                if (s.student_email or '').strip():
                    from config.email_utils import send_branded_mail, portal_link
                    lesson_body = f"<p>Hi {s.student_name or 'Student'},</p><p>A new driving lesson has been scheduled for you:</p><p><strong>{s.title}</strong><br>{s.date} • {s.start_time} → {s.end_time} ({s.duration_minutes} min)<br>{('Instructor: ' + s.instructor.name + '<br>') if s.instructor else ''}{('Location: ' + s.location + '<br>') if s.location else ''}{('Vehicle: ' + s.vehicle) if s.vehicle else ''}</p>"
                    send_branded_mail(subject=f"New lesson scheduled — {s.date} {s.start_time}", heading="You have a new lesson!", body_html=lesson_body, to_emails=s.student_email, title="Lesson Scheduled", cta_text="My Schedules", cta_url=portal_link('schedules'))
                    _phone = (s.student_phone or '').strip()
                    if not _phone and s.student_application_id:
                        _phone = (s.student_application.phone_numbers or '').strip()
                    if _phone:
                        from config.sms_utils import send_lesson_scheduled_sms
                        send_lesson_scheduled_sms(_phone, s.title, s.date, s.start_time)
            except Exception:
                import traceback; traceback.print_exc()
            return _add_cors(JsonResponse({'ok': True, 'id': s.id}), request)
        except Exception as e:
            import traceback; traceback.print_exc()
            return _add_cors(JsonResponse({'ok': False, 'error': str(e)}, status=400), request)
    if pk is not None:
        err = _require_staff(request)
        if err:
            return _add_cors(err, request)
        try:
            s = Schedule.objects.get(pk=pk)
        except Schedule.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if request.method in ('POST','PUT','PATCH'):
            d = _parse(request)
            try:
                for f in ['title','description','student_name','student_phone','student_email','days','period','recurrence_rule','status','location','vehicle','color']:
                    if f in d:
                        setattr(s, f, d[f])
                if 'is_recurring' in d:
                    s.is_recurring = _bool(d['is_recurring'], s.is_recurring)
                if 'date' in d and d['date']:
                    s.date = d['date']
                if 'start_time' in d and d['start_time']:
                    s.start_time = d['start_time']
                if 'end_time' in d and d['end_time']:
                    s.end_time = d['end_time']
                if 'instructor' in d:
                    try:
                        from cms.models import Instructor
                        from django.contrib.auth.models import User as AuthUser
                        val = str(d['instructor']).strip()
                        inst = Instructor.objects.filter(pk=val).first()
                        if not inst:
                            try:
                                uid = int(val)
                                u = AuthUser.objects.filter(pk=uid).first()
                                if u:
                                    full = (u.get_full_name() or u.username).strip()
                                    inst = Instructor.objects.filter(name=full).first() or Instructor.objects.filter(name=u.username).first()
                                    if not inst:
                                        inst = Instructor.objects.create(name=full or u.username, bio=f"Instructor account for {u.username}", specialty="General")
                            except ValueError:
                                pass
                        if not inst:
                            inst = Instructor.objects.filter(name=val).first()
                        s.instructor = inst
                    except Exception as e:
                        import traceback; traceback.print_exc()
                    if not d['instructor']:
                        s.instructor = None
                if 'course' in d:
                    try:
                        from cms.models import Course
                        s.course = Course.objects.filter(pk=d['course']).first() or Course.objects.filter(title=d['course']).first()
                    except:
                        pass
                s.save()
                return _add_cors(JsonResponse({'ok': True}), request)
            except Exception as e:
                import traceback; traceback.print_exc()
                return _add_cors(JsonResponse({'ok': False, 'error': str(e)}, status=400), request)
        if request.method == 'DELETE':
            s.delete()
            return _add_cors(JsonResponse({'ok': True}), request)
        if request.method == 'GET':
            return _add_cors(JsonResponse({'ok': True, 'item': {'id': s.id, 'title': s.title}}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
def schedule_stats_api(request):
    if request.method == 'OPTIONS':
        return _options(request)
    # public stats, no auth required for dashboard
    from django.db.models import Count
    from datetime import date, timedelta
    qs = Schedule.objects.all()
    total = qs.count()
    by_status = dict(qs.values('status').annotate(c=Count('id')).values_list('status','c'))
    by_period = dict(qs.values('period').annotate(c=Count('id')).values_list('period','c'))
    by_day = dict(qs.values('day_of_week').annotate(c=Count('id')).values_list('day_of_week','c'))
    # last 7 days
    today = date.today()
    week = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        c = qs.filter(date=d).count()
        week.append({'date': d.isoformat(), 'label': d.strftime('%a'), 'count': c})
    # hour distribution
    hour_dist = {}
    for s in qs:
        hour_dist[s.hour] = hour_dist.get(s.hour, 0) + 1
    hour_list = [{'hour': h, 'count': c} for h,c in sorted(hour_dist.items())]
    return _add_cors(JsonResponse({'ok': True, 'total': total, 'by_status': by_status, 'by_period': by_period, 'by_day': by_day, 'week': week, 'hours': hour_list}), request)


@csrf_exempt
def dashboard_stats_api(request):
    """Aggregated stats for admin dashboard — real data from DB."""
    if request.method == 'OPTIONS':
        return _options(request)
    from django.db.models import Count, Avg
    from datetime import date, timedelta
    from config.models import StudentApplication
    from cms.models import Course, ContactInquiry, GalleryItem, PinToken

    today = date.today()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)

    # Inquiries
    inquiries_qs = ContactInquiry.objects.all()
    inquiries_total = inquiries_qs.count()
    inquiries_this_week = inquiries_qs.filter(created_at__date__gte=week_ago).count()
    inquiries_last_week = inquiries_qs.filter(created_at__date__gte=today - timedelta(days=14), created_at__date__lt=week_ago).count()
    inquiries_trend = round(((inquiries_this_week - inquiries_last_week) / max(inquiries_last_week, 1)) * 100) if inquiries_last_week else 0

    # Registrations (StudentApplication)
    reg_qs = StudentApplication.objects.all()
    registrations_total = reg_qs.count()
    registrations_this_week = reg_qs.filter(created_at__date__gte=week_ago).count()
    registrations_this_month = reg_qs.filter(created_at__date__gte=month_ago).count()
    registrations_last_month = reg_qs.filter(created_at__date__gte=today - timedelta(days=60), created_at__date__lt=month_ago).count()
    reg_trend = round(((registrations_this_month - registrations_last_month) / max(registrations_last_month, 1)) * 100) if registrations_last_month else 0

    # Status breakdown
    reg_by_status = dict(reg_qs.values('status').annotate(c=Count('id')).values_list('status', 'c'))

    # Registrations per month — last 6 months (oldest → newest), keys 'Jan'..'Dec'
    reg_by_month = {}
    import calendar as _cal
    for i in range(5, -1, -1):
        y, m = today.year, today.month - i
        while m < 1:
            m += 12
            y -= 1
        m_start = date(y, m, 1)
        if m == 12:
            m_end = date(y + 1, 1, 1)
        else:
            m_end = date(y, m + 1, 1)
        reg_by_month[_cal.month_abbr[m]] = reg_qs.filter(created_at__date__gte=m_start, created_at__date__lt=m_end).count()

    # Courses
    courses_qs = Course.objects.all()
    active_courses = courses_qs.filter(is_active=True).count()
    avg_price = float(courses_qs.filter(price__isnull=False).aggregate(avg=Avg('price'))['avg'] or 0)

    # Estimated revenue (approved registrations × their cost)
    approved_regs = reg_qs.filter(status='approved')
    revenue_est = sum(float(a.cost or 0) for a in approved_regs)

    # Schedules
    from cms.models import Schedule
    sched_qs = Schedule.objects.all()
    schedules_total = sched_qs.count()
    sched_by_status = dict(sched_qs.values('status').annotate(c=Count('id')).values_list('status', 'c'))

    # PIN Tokens
    pins_qs = PinToken.objects.all()
    pins_total = pins_qs.count()
    pins_unused = pins_qs.filter(status='unused').count()
    pins_used = pins_qs.filter(status='used').count()

    # Users
    from django.contrib.auth.models import User
    users_qs = User.objects.all()
    users_total = users_qs.count()
    users_active = users_qs.filter(is_active=True).count()
    users_staff = users_qs.filter(is_staff=True).count()

    # Gallery
    gallery_total = GalleryItem.objects.count()

    return _add_cors(JsonResponse({
        'ok': True,
        'inquiries': {
            'total': inquiries_total,
            'this_week': inquiries_this_week,
            'last_week': inquiries_last_week,
            'trend_pct': inquiries_trend,
        },
        'registrations': {
            'total': registrations_total,
            'this_week': registrations_this_week,
            'this_month': registrations_this_month,
            'last_month': registrations_last_month,
            'trend_pct': reg_trend,
            'by_status': reg_by_status,
            'by_month': reg_by_month,
        },
        'courses': {
            'total': courses_qs.count(),
            'active': active_courses,
            'avg_price': round(avg_price, 2),
        },
        'revenue': {
            'estimated': round(revenue_est, 2),
        },
        'schedules': {
            'total': schedules_total,
            'by_status': sched_by_status,
        },
        'pins': {
            'total': pins_total,
            'unused': pins_unused,
            'used': pins_used,
        },
        'users': {
            'total': users_total,
            'active': users_active,
            'staff': users_staff,
        },
        'gallery': {
            'total': gallery_total,
        },
    }), request)

# ── Approved Students + Users for Schedule selects ──
@csrf_exempt
def approved_students_admin(request):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    if request.method == 'GET':
        from config.models import StudentApplication
        qs = StudentApplication.objects.filter(status='approved').order_by('-created_at')[:100]
        data = [{'id': s.id, 'name': f"{s.surname}, {s.other_names}", 'surname': s.surname, 'other_names': s.other_names, 'phone': s.phone_numbers, 'email': getattr(s, 'email', ''), 'training_type': s.training_type} for s in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)

@csrf_exempt
@csrf_exempt
def permissions_admin(request):
    """GET all Django permissions grouped by app, with real integer IDs."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    if request.method != 'GET':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)
    from django.contrib.auth.models import Permission
    qs = Permission.objects.select_related('content_type').order_by('content_type__app_label', 'content_type__model', 'codename')
    items = []
    for p in qs:
        items.append({
            'id': p.id,
            'app': p.content_type.app_label,
            'model': p.content_type.model,
            'codename': p.codename,
            'name': p.name,
        })
    return _add_cors(JsonResponse({'ok': True, 'items': items, 'count': len(items)}), request)


# ── User serialization ──
def _user_to_dict(request, u):
    from config.models import Profile
    try:
        profile = u.profile
        photo = profile.photo.url if profile.photo else None
    except Exception:
        photo = None
    if photo:
        photo = request.build_absolute_uri(photo)
    return {
        'id': u.id,
        'username': u.username,
        'email': u.email,
        'first_name': u.first_name,
        'last_name': u.last_name,
        'full_name': u.get_full_name() or u.username,
        'is_active': u.is_active,
        'is_staff': u.is_staff,
        'is_superuser': u.is_superuser,
        'date_joined': u.date_joined.isoformat() if u.date_joined else None,
        'last_login': u.last_login.isoformat() if u.last_login else None,
        'groups': list(u.groups.values_list('id', flat=True)),
        'user_permissions': list(u.user_permissions.values_list('id', flat=True)),
        'photo': photo,
    }


# ── Group serialization ──
def _group_to_dict(g):
    return {
        'id': g.id,
        'name': g.name,
        'desc': '',
        'permissions': list(g.permissions.values_list('id', flat=True)),
    }


@csrf_exempt
def users_admin(request, pk=None):
    """GET list • POST create • GET/PUT/PATCH/DELETE detail."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from django.contrib.auth.models import User, Group, Permission
    from django.contrib.auth.hashers import make_password

    # LIST
    if request.method == 'GET' and pk is None:
        qs = User.objects.all().order_by('-date_joined')
        q = (request.GET.get('q') or '').strip()
        if q:
            from django.db.models import Q
            qs = qs.filter(Q(username__icontains=q) | Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q))
        is_active = request.GET.get('is_active')
        if is_active == 'true':
            qs = qs.filter(is_active=True)
        elif is_active == 'false':
            qs = qs.filter(is_active=False)
        is_staff = request.GET.get('is_staff')
        if is_staff == 'true':
            qs = qs.filter(is_staff=True)
        elif is_staff == 'false':
            qs = qs.filter(is_staff=False)
        group_id = request.GET.get('group')
        if group_id:
            qs = qs.filter(groups__id=group_id)
        total = qs.count()
        data = [_user_to_dict(request, u) for u in qs[:200]]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': total}), request)

    # DETAIL
    if request.method == 'GET' and pk is not None:
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _user_to_dict(request, u)}), request)

    # CREATE
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        username = (d.get('username') or '').strip()
        email = (d.get('email') or '').strip()
        first_name = (d.get('first_name') or '').strip()
        last_name = (d.get('last_name') or '').strip()
        password = d.get('password') or ''
        is_active = d.get('is_active', True)
        is_staff = d.get('is_staff', False)
        is_superuser = d.get('is_superuser', False)
        if not username or not email:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Username and email are required'}, status=400), request)
        if User.objects.filter(username=username).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'Username already exists'}, status=400), request)
        if User.objects.filter(email__iexact=email).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'Email already exists'}, status=400), request)
        if not password or len(password) < 8:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Password must be at least 8 characters'}, status=400), request)
        u = User.objects.create_user(username=username, email=email, password=password)
        u.first_name = first_name
        u.last_name = last_name
        u.is_active = bool(is_active)
        u.is_staff = bool(is_staff)
        u.is_superuser = bool(is_superuser)
        u.save()
        # groups
        groups = d.get('groups') or []
        if groups:
            u.groups.set(Group.objects.filter(id__in=groups))
        # user_permissions
        perms = d.get('user_permissions') or []
        if perms:
            u.user_permissions.set(Permission.objects.filter(id__in=perms))
        # photo -> Profile
        from config.models import Profile
        Profile.objects.update_or_create(user=u, defaults={'photo': None})  # photo handled via multipart separately
        # email the new user their credentials
        email_sent = False
        if email:
            try:
                from config.email_utils import send_new_credentials_mail
                full_name = f"{first_name} {last_name}".strip()
                _phone = ""
                try:
                    from config.models import StudentApplication as _App
                    _app = _App.objects.filter(email__iexact=email).first()
                    _phone = (_app.phone_numbers if _app else "") or ""
                except Exception:
                    _phone = ""
                email_sent = bool(send_new_credentials_mail(
                    email, full_name or username, username, password,
                    is_staff=bool(is_staff), phone=_phone,
                ))
            except Exception:
                import traceback; traceback.print_exc()
        return _add_cors(JsonResponse({'ok': True, 'item': _user_to_dict(request, u), 'email_sent': email_sent}), request)

    # UPDATE
    if request.method in ('PUT', 'PATCH') and pk is not None:
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        # simple fields
        for f in ('first_name', 'last_name', 'email'):
            if f in d:
                val = (d[f] or '').strip()
                if f == 'email' and val and User.objects.filter(email__iexact=val).exclude(pk=u.pk).exists():
                    return _add_cors(JsonResponse({'ok': False, 'error': 'Email already in use'}, status=400), request)
                setattr(u, f, val)
        for f in ('is_active', 'is_staff', 'is_superuser'):
            if f in d:
                setattr(u, f, bool(d[f]))
        # password
        if d.get('password'):
            u.password = make_password(d['password'])
        # groups
        if 'groups' in d:
            u.groups.set(Group.objects.filter(id__in=d['groups'] or []))
        # user_permissions
        if 'user_permissions' in d:
            u.user_permissions.set(Permission.objects.filter(id__in=d['user_permissions'] or []))
        u.save()
        return _add_cors(JsonResponse({'ok': True, 'item': _user_to_dict(request, u)}), request)

    # DELETE
    if request.method == 'DELETE' and pk is not None:
        try:
            u = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        if u.is_superuser and User.objects.filter(is_superuser=True).count() == 1:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Cannot delete the last superuser'}, status=400), request)
        u.delete()
        return _add_cors(JsonResponse({'ok': True}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


@csrf_exempt
def groups_admin(request, pk=None):
    """GET list • POST create • GET/PUT/PATCH/DELETE detail."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from django.contrib.auth.models import Group, Permission

    # LIST
    if request.method == 'GET' and pk is None:
        qs = Group.objects.all().order_by('name')
        q = (request.GET.get('q') or '').strip()
        if q:
            qs = qs.filter(Q(name__icontains=q))
        total = qs.count()
        data = [_group_to_dict(g) for g in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': total}), request)

    # DETAIL
    if request.method == 'GET' and pk is not None:
        try:
            g = Group.objects.get(pk=pk)
        except Group.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _group_to_dict(g)}), request)

    # CREATE
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        name = (d.get('name') or '').strip()
        if not name:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Group name is required'}, status=400), request)
        if Group.objects.filter(name__iexact=name).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'Group name already exists'}, status=400), request)
        g = Group.objects.create(name=name)
        perms = d.get('permissions') or []
        if perms:
            g.permissions.set(Permission.objects.filter(id__in=perms))
        return _add_cors(JsonResponse({'ok': True, 'item': _group_to_dict(g)}), request)

    # UPDATE
    if request.method in ('PUT', 'PATCH') and pk is not None:
        try:
            g = Group.objects.get(pk=pk)
        except Group.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        if 'name' in d:
            new_name = (d['name'] or '').strip()
            if not new_name:
                return _add_cors(JsonResponse({'ok': False, 'error': 'Group name is required'}, status=400), request)
            if Group.objects.filter(name__iexact=new_name).exclude(pk=g.pk).exists():
                return _add_cors(JsonResponse({'ok': False, 'error': 'Group name already exists'}, status=400), request)
            g.name = new_name
        if 'permissions' in d:
            g.permissions.set(Permission.objects.filter(id__in=d['permissions'] or []))
        g.save()
        return _add_cors(JsonResponse({'ok': True, 'item': _group_to_dict(g)}), request)

    # DELETE
    if request.method == 'DELETE' and pk is not None:
        try:
            g = Group.objects.get(pk=pk)
        except Group.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        g.delete()
        return _add_cors(JsonResponse({'ok': True}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


# ── Students (StudentApplication) full CRUD for React admin ──
def _student_to_dict(request, s):
    photo_url = _abs(request, s.passport_photo) if getattr(s, 'passport_photo', None) else None
    return {
        'id': s.id,
        'application_number': s.application_number,
        'status': s.status,
        'surname': s.surname,
        'other_names': s.other_names,
        'gender': s.gender,
        'date_of_birth': s.date_of_birth.isoformat() if s.date_of_birth else None,
        'dob': s.date_of_birth.isoformat() if s.date_of_birth else None,
        'nationality': s.nationality,
        'birth_region': s.birth_region,
        'birth_city': s.birth_city,
        'marital_status': s.marital_status,
        'address': s.address,
        'phone_numbers': s.phone_numbers,
        'phone': s.phone_numbers,
        'email': getattr(s, 'email', '') or '',
        'occupation': s.occupation,
        'passport_photo': photo_url,
        'photo': photo_url,
        'image': photo_url,
        'eye_problem': s.eye_problem,
        'mental_illness': s.mental_illness,
        'severe_illness': s.severe_illness,
        'temperament': s.temperament,
        'health_explanation': s.health_explanation,
        'invited_to_police': s.invited_to_police,
        'arrested_by_police': s.arrested_by_police,
        'detained': s.detained,
        'charged_with_offence': s.charged_with_offence,
        'jailed': s.jailed,
        'driven_before': s.driven_before,
        'vehicle_class': s.vehicle_class,
        'ready_to_start': s.ready_to_start,
        'accepts_other_class': s.accepts_other_class,
        'training_type': s.training_type,
        'training_duration': s.training_duration,
        'enrollment_date': s.enrollment_date.isoformat() if getattr(s, 'enrollment_date', None) else None,
        'cost': str(s.cost) if s.cost is not None else '',
        'applicant_choice': s.applicant_choice,
        'created_at': s.created_at.isoformat() if s.created_at else None,
        'updated_at': s.updated_at.isoformat() if s.updated_at else None,
        'submitted_at': s.submitted_at.isoformat() if s.submitted_at else None,
    }


@csrf_exempt
def students_admin(request, pk=None):
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from config.models import StudentApplication

    # LIST
    if request.method == 'GET' and pk is None:
        qs = StudentApplication.objects.all().order_by('-created_at')
        status = request.GET.get('status')
        q = (request.GET.get('q') or '').strip().lower()
        if status and status != 'all':
            qs = qs.filter(status=status)
        if q:
            from django.db.models import Q
            qs = qs.filter(Q(application_number__icontains=q) | Q(surname__icontains=q) | Q(other_names__icontains=q) | Q(phone_numbers__icontains=q) | Q(email__icontains=q))
        total = qs.count()
        qs = qs[:200]
        data = [_student_to_dict(request, s) for s in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': total}), request)

    # DETAIL
    if request.method == 'GET' and pk is not None:
        try:
            s = StudentApplication.objects.get(pk=pk)
        except StudentApplication.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _student_to_dict(request, s)}), request)

    # CREATE — reuse StudentApplicationForm validation
    if request.method == 'POST' and pk is None:
        from config.forms import StudentApplicationForm
        from django.utils import timezone
        if request.content_type and 'application/json' in request.content_type:
            data = _parse(request)
            form = StudentApplicationForm(data, {})
        else:
            form = StudentApplicationForm(request.POST, request.FILES)
        if form.is_valid():
            app = form.save(commit=False)
            status_val = (request.POST.get('status') if request.content_type and 'multipart' in (request.content_type or '') else _parse(request).get('status', None)) or 'submitted'
            if status_val not in dict(StudentApplication.STATUS_CHOICES):
                status_val = 'submitted'
            app.status = status_val
            if status_val == 'submitted' and not app.submitted_at:
                app.submitted_at = timezone.now()
            err_msg = _save_with_fallback(app)
            if err_msg:
                return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
            return _add_cors(JsonResponse({'ok': True, 'id': app.pk, 'application_number': app.application_number, 'item': _student_to_dict(request, app)}), request)
        errors = {name: [str(e) for e in errs] for name, errs in form.errors.items()}
        return _add_cors(JsonResponse({'ok': False, 'errors': errors, 'non_field': [str(e) for e in form.non_field_errors()]}, status=400), request)

    # UPDATE — allow partial edits; keep existing photo if none uploaded
    if request.method in ('POST', 'PUT', 'PATCH') and pk is not None:
        try:
            s = StudentApplication.objects.get(pk=pk)
        except StudentApplication.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        from config.forms import StudentApplicationForm
        is_json = bool(request.content_type and 'application/json' in request.content_type)
        if is_json:
            data = _parse(request)
            # merge with existing for required-field validation
            merged = {
                'surname': s.surname, 'other_names': s.other_names, 'gender': s.gender,
                'date_of_birth': s.date_of_birth.isoformat() if s.date_of_birth else '',
                'nationality': s.nationality, 'birth_region': s.birth_region or '', 'birth_city': s.birth_city or '',
                'marital_status': s.marital_status or '', 'address': s.address, 'phone_numbers': s.phone_numbers,
                'email': getattr(s, 'email', '') or '', 'occupation': s.occupation or '',
                'temperament': s.temperament or '', 'health_explanation': s.health_explanation or '',
                'vehicle_class': s.vehicle_class or '', 'training_type': s.training_type,
                'training_duration': s.training_duration, 'cost': str(s.cost) if s.cost is not None else '',
                'enrollment_date': s.enrollment_date.isoformat() if getattr(s, 'enrollment_date', None) else '',
                'applicant_choice': s.applicant_choice or '',
            }
            merged.update({k: v for k, v in data.items() if v is not None})
            # booleans
            for b in ['eye_problem', 'mental_illness', 'severe_illness', 'invited_to_police', 'arrested_by_police',
                      'detained', 'charged_with_offence', 'jailed', 'driven_before', 'ready_to_start', 'accepts_other_class']:
                if b in data:
                    merged[b] = _bool(data[b], getattr(s, b))
                else:
                    merged[b] = getattr(s, b)
            form = StudentApplicationForm(merged, {}, instance=s)
            # photo already exists — don't require re-upload
            try:
                form.fields['passport_photo'].required = False
            except Exception:
                pass
        else:
            # multipart: POST dict + FILES; allow missing photo if one exists
            # (force-parse first — this branch may receive PUT/PATCH from the admin UI)
            _ensure_form_parsed(request)
            form = StudentApplicationForm(request.POST, request.FILES, instance=s)
            if s.passport_photo and 'passport_photo' not in request.FILES:
                try:
                    form.fields['passport_photo'].required = False
                except Exception:
                    pass
        if form.is_valid():
            app = form.save(commit=False)
            # allow status change via same endpoint
            status_val = None
            if is_json:
                status_val = _parse(request).get('status')
            else:
                status_val = request.POST.get('status')
            if status_val and status_val in dict(StudentApplication.STATUS_CHOICES):
                app.status = status_val
                if status_val == 'submitted' and not app.submitted_at:
                    from django.utils import timezone
                    app.submitted_at = timezone.now()
            err_msg = _save_with_fallback(app)
            if err_msg:
                return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
            return _add_cors(JsonResponse({'ok': True, 'id': app.pk, 'item': _student_to_dict(request, app)}), request)
        errors = {name: [str(e) for e in errs] for name, errs in form.errors.items()}
        return _add_cors(JsonResponse({'ok': False, 'errors': errors, 'non_field': [str(e) for e in form.non_field_errors()]}, status=400), request)

    # DELETE
    if request.method == 'DELETE' and pk is not None:
        try:
            s = StudentApplication.objects.get(pk=pk)
        except StudentApplication.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        # delete file from storage best-effort
        try:
            if s.passport_photo:
                s.passport_photo.delete(save=False)
        except Exception:
            pass
        s.delete()
        return _add_cors(JsonResponse({'ok': True}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


@csrf_exempt
def student_status_api(request, pk):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method != 'POST':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from config.models import StudentApplication
    try:
        s = StudentApplication.objects.get(pk=pk)
    except StudentApplication.DoesNotExist:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
    data = _parse(request)
    status_val = (data.get('status') or '').strip()
    if status_val not in dict(StudentApplication.STATUS_CHOICES):
        return _add_cors(JsonResponse({'ok': False, 'error': 'Invalid status. Use draft/submitted/approved/rejected.'}, status=400), request)
    s.status = status_val
    if status_val == 'submitted' and not s.submitted_at:
        from django.utils import timezone
        s.submitted_at = timezone.now()
    if status_val == 'approved' and not getattr(s, 'enrollment_date', None):
        from django.utils import timezone
        s.enrollment_date = timezone.localdate()  # training starts → certificate timer begins
    err_msg = _save_with_fallback(s)
    if err_msg:
        return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
    # email the student on approve/reject if email available
    if status_val in ('approved', 'rejected') and getattr(s, 'email', ''):
        try:
            from config.email_utils import send_approval_mail, send_rejection_mail
            from django.contrib.auth.models import User as AuthUser
            if status_val == 'approved':
                # Find the portal user by email to get username
                portal_user = AuthUser.objects.filter(email__iexact=s.email).first()
                username = portal_user.username if portal_user else None
                send_approval_mail(s.email, f"{s.surname}, {s.other_names}", s.application_number, username=username, phone=s.phone_numbers)
            else:
                send_rejection_mail(s.email, f"{s.surname}, {s.other_names}", s.application_number)
        except Exception:
            import traceback; traceback.print_exc()
    return _add_cors(JsonResponse({'ok': True, 'id': s.id, 'status': s.status, 'item': _student_to_dict(request, s)}), request)


@csrf_exempt
def student_document_api(request, pk):
    if request.method == 'OPTIONS':
        return _options(request)
    if request.method != 'GET':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from config.models import StudentApplication, Country, LetterheadSetting
    try:
        s = StudentApplication.objects.get(pk=pk)
    except StudentApplication.DoesNotExist:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
    from django.template.loader import render_to_string
    try:
        html = render_to_string('admin/student_application_document.html', {
            'application': s,
            'letterhead': LetterheadSetting.current(),
            'country': Country.objects.filter(is_active=True, name=s.nationality).first(),
        }, request=request)
    except Exception as e:
        import traceback; traceback.print_exc()
        return _add_cors(JsonResponse({'ok': False, 'error': f'Document render failed: {e}'}, status=500), request)
    return _add_cors(JsonResponse({'ok': True, 'id': s.id, 'application_number': s.application_number, 'html': html, 'item': _student_to_dict(request, s)}), request)


# ── PIN Tokens (12-char alphanumeric codes) ──
def _pin_to_dict(p):
    return {
        'id': p.id, 'code': p.code, 'purpose': p.purpose, 'status': p.status,
        'assigned_to': p.assigned_to,
        'expires_at': p.expires_at.isoformat() if p.expires_at else None,
        'used_at': p.used_at.isoformat() if p.used_at else None,
        'used_by': p.used_by,
        'is_expired': p.is_expired,
        'created_at': p.created_at.isoformat() if p.created_at else None,
    }


@csrf_exempt
def pins_admin(request, pk=None):
    """GET list • POST bulk-generate {quantity, purpose, expires_in_days} • detail GET/PUT/PATCH/DELETE."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import PinToken

    if request.method == 'GET' and pk is None:
        qs = PinToken.objects.all().order_by('-created_at')
        status = request.GET.get('status')
        q = (request.GET.get('q') or '').strip()
        if status and status != 'all':
            qs = qs.filter(status=status)
        if q:
            from django.db.models import Q
            qs = qs.filter(Q(code__icontains=q) | Q(purpose__icontains=q) | Q(assigned_to__icontains=q))
        total = qs.count()
        data = [_pin_to_dict(p) for p in qs[:500]]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': total}), request)

    if request.method == 'GET' and pk is not None:
        try:
            p = PinToken.objects.get(pk=pk)
        except PinToken.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _pin_to_dict(p)}), request)

    if request.method == 'POST' and pk is None:
        import random
        import string
        from datetime import timedelta
        from django.utils import timezone
        d = _parse(request)
        try:
            qty = int(d.get('quantity') or 0)
        except (TypeError, ValueError):
            return _add_cors(JsonResponse({'ok': False, 'error': 'Quantity must be a number.'}, status=400), request)
        if qty < 1 or qty > 1000:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Quantity must be between 1 and 1000.'}, status=400), request)
        purpose = (d.get('purpose') or '').strip()[:120]
        try:
            exp_days = int(d.get('expires_in_days') or 0)
        except (TypeError, ValueError):
            exp_days = 0
        expires_at = timezone.now() + timedelta(days=exp_days) if exp_days > 0 else None
        existing = set(PinToken.objects.values_list('code', flat=True))
        codes, attempts = set(), 0
        alphabet = string.ascii_uppercase + string.digits  # A-Z, 0-9
        while len(codes) < qty and attempts < qty * 30 + 200:
            code = ''.join(random.choices(alphabet, k=12))
            if code not in existing and code not in codes:
                codes.add(code)
            attempts += 1
        if len(codes) < qty:
            return _add_cors(JsonResponse(
                {'ok': False, 'error': f'Only {len(existing)} of 10,000 codes used, but could not find {qty} free ones. Try a smaller batch.'},
                status=400), request)
        objs = [PinToken(code=c, purpose=purpose, expires_at=expires_at) for c in sorted(codes)]
        PinToken.objects.bulk_create(objs)
        created = PinToken.objects.filter(code__in=codes).order_by('code')
        return _add_cors(JsonResponse({'ok': True, 'count': len(codes), 'items': [_pin_to_dict(p) for p in created]}), request)

    if request.method in ('PUT', 'PATCH') and pk is not None:
        from django.utils import timezone
        try:
            p = PinToken.objects.get(pk=pk)
        except PinToken.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        if 'purpose' in d:
            p.purpose = (d['purpose'] or '')[:120]
        if 'assigned_to' in d:
            p.assigned_to = (d['assigned_to'] or '')[:200]
        if 'status' in d:
            st = (d['status'] or '').strip()
            if st not in ('unused', 'used'):
                return _add_cors(JsonResponse({'ok': False, 'error': 'Invalid status.'}, status=400), request)
            if st == 'used' and p.is_expired:
                return _add_cors(JsonResponse({'ok': False, 'error': 'PIN is expired and cannot be marked used.'}, status=400), request)
            p.status = st
            p.used_at = timezone.now() if st == 'used' else None
        err_msg = _save_with_fallback(p)
        if err_msg:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _pin_to_dict(p)}), request)

    if request.method == 'DELETE' and pk is not None:
        try:
            p = PinToken.objects.get(pk=pk)
        except PinToken.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        p.delete()
        return _add_cors(JsonResponse({'ok': True}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


# ════════════════════════════════════════════════════
# Certificates (auto-generated, admin assigns to student)
# ════════════════════════════════════════════════════
def _certificate_to_dict(request, c):
    from cms.models import CertificateTemplate
    tpl = CertificateTemplate.current()
    sig = _abs(request, tpl.signature) if tpl.signature else None
    logo = _abs(request, tpl.logo) if tpl.logo else None
    return {
        'id': c.id,
        'certificate_number': c.certificate_number,
        'student_name': c.student_name,
        'application_number': c.application_number,
        'email': c.email,
        'course_name': c.course_name,
        'duration': c.duration,
        'completed_at': c.completed_at.isoformat() if c.completed_at else None,
        'status': c.status,
        'status_label': c.get_status_display(),
        'assigned_at': c.assigned_at.isoformat() if c.assigned_at else None,
        'notes': c.notes,
        'created_at': c.created_at.isoformat(),
        'student_id': c.student_id,
        'template': {
            'eyebrow': tpl.eyebrow, 'title': tpl.title, 'subtitle': tpl.subtitle,
            'body_text': tpl.body_text, 'course_label': tpl.course_label,
            'duration_label': tpl.duration_label, 'date_label': tpl.date_label,
            'number_label': tpl.number_label, 'signatory_name': tpl.signatory_name,
            'signatory_title': tpl.signatory_title, 'signature': sig, 'logo': logo,
            'primary_color': tpl.primary_color, 'accent_color': tpl.accent_color,
            'background_color': tpl.background_color, 'border_style': tpl.border_style,
            'show_seal': tpl.show_seal, 'footer_text': tpl.footer_text,
        },
    }


def _template_to_dict(request):
    from cms.models import CertificateTemplate
    tpl = CertificateTemplate.current()
    return {
        'id': tpl.id,
        'eyebrow': tpl.eyebrow, 'title': tpl.title, 'subtitle': tpl.subtitle,
        'body_text': tpl.body_text, 'course_label': tpl.course_label,
        'duration_label': tpl.duration_label, 'date_label': tpl.date_label,
        'number_label': tpl.number_label, 'signatory_name': tpl.signatory_name,
        'signatory_title': tpl.signatory_title,
        'signature': _abs(request, tpl.signature) if tpl.signature else None,
        'logo': _abs(request, tpl.logo) if tpl.logo else None,
        'primary_color': tpl.primary_color, 'accent_color': tpl.accent_color,
        'background_color': tpl.background_color, 'border_style': tpl.border_style,
        'show_seal': tpl.show_seal, 'footer_text': tpl.footer_text,
        'updated_at': tpl.updated_at.isoformat(),
    }


@csrf_exempt
def certificate_template_admin(request):
    """GET current design • POST/PUT update design + signature/logo upload."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import CertificateTemplate
    if request.method == 'GET':
        return _add_cors(JsonResponse({'ok': True, 'item': _template_to_dict(request)}), request)
    if request.method in ('POST', 'PUT', 'PATCH'):
        tpl = CertificateTemplate.current()
        d = _parse(request)
        for f in ('eyebrow', 'title', 'subtitle', 'body_text', 'course_label', 'duration_label',
                  'date_label', 'number_label', 'signatory_name', 'signatory_title',
                  'primary_color', 'accent_color', 'background_color', 'border_style',
                  'footer_text'):
            if f in d and d[f] is not None:
                setattr(tpl, f, d[f])
        if 'show_seal' in d:
            tpl.show_seal = _bool(d.get('show_seal'), tpl.show_seal)
        # signature + logo uploads (multipart)
        if 'signature' in request.FILES:
            tpl.signature = request.FILES['signature']
        if 'logo' in request.FILES:
            tpl.logo = request.FILES['logo']
        err_msg = _save_with_fallback(tpl)
        if err_msg:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _template_to_dict(request)}), request)
    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


@csrf_exempt
def certificates_admin(request, pk=None):
    """GET list • POST create for one student • GET/PUT/PATCH/DELETE detail.
    PATCH {status:'assigned'} publishes to the student portal + emails them.
    """
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import Certificate
    from cms.certificates import check_and_generate, course_finished
    from config.models import StudentApplication

    # LIST
    if request.method == 'GET' and pk is None:
        # auto-generate for finished students before listing (keeps it real-time)
        try:
            check_and_generate()
        except Exception:
            import traceback; traceback.print_exc()
        qs = Certificate.objects.all()
        status_f = request.GET.get('status')
        if status_f in ('generated', 'assigned'):
            qs = qs.filter(status=status_f)
        q = (request.GET.get('q') or '').strip()
        if q:
            from django.db.models import Q
            qs = qs.filter(Q(student_name__icontains=q) | Q(certificate_number__icontains=q) |
                           Q(application_number__icontains=q) | Q(course_name__icontains=q))
        total = qs.count()
        items = [_certificate_to_dict(request, c) for c in qs[:300]]
        # students eligible (finished, no cert yet) for the manual-create picker
        eligible = []
        for app in StudentApplication.objects.filter(status='approved')[:300]:
            if Certificate.objects.filter(student=app).exists():
                continue
            finished, completed_at, reason = course_finished(app)
            if finished:
                eligible.append({'id': app.id, 'name': f"{app.surname}, {app.other_names}",
                                 'application_number': app.application_number,
                                 'course': app.training_type, 'duration': app.training_duration,
                                 'completed_at': completed_at.isoformat() if completed_at else None})
        return _add_cors(JsonResponse({'ok': True, 'items': items, 'count': total, 'eligible': eligible}), request)

    # SCAN — force-generate for all finished students
    if request.method == 'POST' and pk is None and (request.GET.get('scan') or (request.content_type or '').startswith('application/json') and _parse(request).get('scan')):
        created = check_and_generate()
        return _add_cors(JsonResponse({'ok': True, 'created': len(created),
                                       'numbers': [c.certificate_number for c in created]}), request)

    # CREATE for one student
    if request.method == 'POST' and pk is None:
        d = _parse(request)
        app_id = d.get('student_id')
        if not app_id:
            return _add_cors(JsonResponse({'ok': False, 'error': 'student_id is required'}, status=400), request)
        try:
            app = StudentApplication.objects.get(pk=app_id)
        except StudentApplication.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Student not found'}, status=404), request)
        cert, _, _ = None, None, None
        if Certificate.objects.filter(student=app).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'Certificate already exists for this student'}, status=400), request)
        from django.utils import timezone as _tz
        finished, completed_at, _r = course_finished(app)
        cert = Certificate(
            student=app,
            student_name=f"{app.surname}, {app.other_names}",
            application_number=app.application_number or '',
            email=app.email or '',
            course_name=app.training_type or 'Driving Programme',
            duration=app.training_duration or '',
            completed_at=completed_at or _tz.localdate(),
            status='generated',
            notes=(d.get('notes') or ''),
        )
        cert.save()
        return _add_cors(JsonResponse({'ok': True, 'item': _certificate_to_dict(request, cert),
                                       'finished': finished}), request)

    # DETAIL
    if request.method == 'GET' and pk is not None:
        try:
            c = Certificate.objects.get(pk=pk)
        except Certificate.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _certificate_to_dict(request, c)}), request)

    # UPDATE (assign/publish, notes, dates)
    if request.method in ('PUT', 'PATCH') and pk is not None:
        try:
            c = Certificate.objects.get(pk=pk)
        except Certificate.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        prev_status = c.status
        for f in ('notes', 'student_name', 'course_name', 'duration'):
            if f in d and d[f] is not None:
                setattr(c, f, d[f])
        if d.get('completed_at'):
            try:
                from datetime import date as _date
                c.completed_at = _date.fromisoformat(str(d['completed_at'])[:10])
            except ValueError:
                pass
        new_status = d.get('status')
        if new_status in ('generated', 'assigned'):
            c.status = new_status
        err_msg = _save_with_fallback(c)
        if err_msg:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {err_msg}'}, status=400), request)
        # assigning → email the student
        if c.status == 'assigned' and prev_status != 'assigned':
            from django.utils import timezone as _tz
            if not c.assigned_at:
                c.assigned_at = _tz.now()
                c.save(update_fields=['assigned_at'])
            if c.email:
                try:
                    from config.email_utils import send_certificate_ready_mail
                    send_certificate_ready_mail(c.email, c.student_name, c.certificate_number, c.course_name)
                except Exception:
                    import traceback; traceback.print_exc()
        return _add_cors(JsonResponse({'ok': True, 'item': _certificate_to_dict(request, c)}), request)

    # DELETE
    if request.method == 'DELETE' and pk is not None:
        try:
            c = Certificate.objects.get(pk=pk)
        except Certificate.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        c.delete()
        return _add_cors(JsonResponse({'ok': True, 'deleted': pk}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


# ════════════════════════════════════════════════════
# Payments — methods (configured in admin) + student payments
# ════════════════════════════════════════════════════
def _payment_method_to_dict(request, m):
    return {
        'id': m.id,
        'name': m.name,
        'code': m.code,
        'logo': _abs(request, m.logo),
        'photo': _abs(request, m.photo),
        'pay_number': m.pay_number,
        'pay_name': m.pay_name,
        'instructions': m.instructions,
        'is_active': m.is_active,
        'order': m.order,
        'created_at': m.created_at.isoformat() if m.created_at else None,
        'updated_at': m.updated_at.isoformat() if m.updated_at else None,
    }


def _application_paid_map():
    """app_id -> (paid Decimal, payment count) for all payments (rejected excluded)."""
    from decimal import Decimal
    from cms.models import Payment
    m = {}
    for p in Payment.objects.exclude(status='rejected').values_list('application_id', 'amount_paid'):
        app_id, amt = p
        total, n = m.get(app_id, (Decimal('0'), 0))
        m[app_id] = (total + Decimal(str(amt)), n + 1)
    return m


def _payment_to_dict(request, p, app_paid):
    from decimal import Decimal
    from django.core.exceptions import ObjectDoesNotExist
    app = p.application
    cost = Decimal(str(app.cost)) if app.cost is not None else Decimal('0')
    paid, n_payments = app_paid.get(app.id, (Decimal('0'), 0))
    balance = cost - paid
    if balance < 0:
        balance = Decimal('0')
    try:
        r = p.receipt
    except ObjectDoesNotExist:
        r = None
    return {
        'id': p.id,
        'application_id': app.id,
        'application_number': app.application_number,
        'student': f"{app.surname}, {app.other_names}".strip(', ').strip(),
        'email': app.email,
        'phone': app.phone_numbers,
        'course': app.training_type,
        'duration': app.training_duration,
        'status_student': app.status,
        'cost': str(cost),
        'paid': str(paid),
        'balance': str(balance),
        'is_full': cost > 0 and paid >= cost,
        'payment_count': n_payments,
        'method_id': p.method_id,
        'method': p.method_name or (p.method.name if p.method else ''),
        'payer_phone': p.payer_phone,
        'amount': str(p.amount_paid),
        'reference': p.reference,
        'proof': _abs(request, p.proof),
        'status': p.status,
        'status_label': p.get_status_display(),
        'notes': p.notes,
        'verified_at': p.verified_at.isoformat() if p.verified_at else None,
        'created_at': p.created_at.isoformat() if p.created_at else None,
        'created_display': p.created_at.strftime('%Y-%m-%d %H:%M') if p.created_at else '',
        'receipt': None if r is None else {
            'id': r.id,
            'receipt_number': r.receipt_number,
            'amount': str(r.amount_paid),
            'balance_after': str(r.balance_after),
            'status': r.status,
            'issued_at': r.issued_at.isoformat() if r.issued_at else None,
            'emailed_at': r.emailed_at.isoformat() if r.emailed_at else None,
        },
    }


@csrf_exempt
def payment_methods_admin(request, pk=None):
    """GET list • POST create • PUT/PATCH update • DELETE — payment channels (logo, photo, pay-to number)."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import PaymentMethod

    if request.method == 'GET' and pk is None:
        qs = PaymentMethod.objects.all().order_by('order', 'name')
        data = [_payment_method_to_dict(request, m) for m in qs]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': len(data)}), request)

    if request.method == 'GET' and pk is not None:
        try:
            m = PaymentMethod.objects.get(pk=pk)
        except PaymentMethod.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_method_to_dict(request, m)}), request)

    if request.method == 'POST' and pk is None:
        d = _parse(request)
        name = (d.get('name') or '').strip()
        pay_number = (d.get('pay_number') or '').strip()
        if not name:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Method name is required.'}, status=400), request)
        if not pay_number:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Pay-to phone number is required — students see it before paying.'}, status=400), request)
        if PaymentMethod.objects.filter(name__iexact=name).exists():
            return _add_cors(JsonResponse({'ok': False, 'error': 'A payment method with that name already exists.'}, status=400), request)
        m = PaymentMethod(name=name, pay_number=pay_number)
        m.pay_name = (d.get('pay_name') or '').strip()[:120]
        m.instructions = (d.get('instructions') or '').strip()
        m.is_active = _bool(d.get('is_active'), True)
        try:
            m.order = int(d.get('order') or 0)
        except (TypeError, ValueError):
            m.order = 0
        if 'logo' in request.FILES:
            m.logo = request.FILES['logo']
        if 'photo' in request.FILES:
            m.photo = request.FILES['photo']
        save_err = _save_with_fallback(m)
        if save_err:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {save_err}'}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_method_to_dict(request, m)}), request)

    if request.method in ('PUT', 'PATCH') and pk is not None:
        try:
            m = PaymentMethod.objects.get(pk=pk)
        except PaymentMethod.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        if 'name' in d:
            name = (d.get('name') or '').strip()
            if not name:
                return _add_cors(JsonResponse({'ok': False, 'error': 'Method name is required.'}, status=400), request)
            m.name = name
        if 'pay_number' in d:
            pay_number = (d.get('pay_number') or '').strip()
            if not pay_number:
                return _add_cors(JsonResponse({'ok': False, 'error': 'Pay-to phone number is required — students see it before paying.'}, status=400), request)
            m.pay_number = pay_number
        for f, lim in (('pay_name', 120), ('instructions', 5000)):
            if f in d:
                setattr(m, f, (d.get(f) or '').strip()[:lim])
        if 'is_active' in d:
            m.is_active = _bool(d.get('is_active'), m.is_active)
        if 'order' in d:
            try:
                m.order = int(d.get('order') or 0)
            except (TypeError, ValueError):
                pass
        if 'logo' in request.FILES:
            m.logo = request.FILES['logo']
        if 'photo' in request.FILES:
            m.photo = request.FILES['photo']
        save_err = _save_with_fallback(m)
        if save_err:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {save_err}'}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_method_to_dict(request, m)}), request)

    if request.method == 'DELETE' and pk is not None:
        try:
            m = PaymentMethod.objects.get(pk=pk)
        except PaymentMethod.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        m.delete()
        return _add_cors(JsonResponse({'ok': True, 'deleted': pk}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


@csrf_exempt
def payments_admin(request, pk=None):
    """GET list (student name, course cost, paid, balance, status) • POST manual entry • PATCH verify/reject • DELETE."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from decimal import Decimal
    from cms.models import Payment, PaymentMethod
    from config.models import StudentApplication

    if request.method == 'GET' and pk is None:
        app_paid = _application_paid_map()
        qs = Payment.objects.select_related('application', 'method', 'receipt').order_by('-created_at')
        status = (request.GET.get('status') or 'all').strip()
        flt = (request.GET.get('filter') or 'all').strip()
        q = (request.GET.get('q') or '').strip()
        if status in ('pending', 'verified', 'rejected'):
            qs = qs.filter(status=status)
        if q:
            from django.db.models import Q
            qs = qs.filter(
                Q(application__surname__icontains=q) | Q(application__other_names__icontains=q)
                | Q(application__application_number__icontains=q) | Q(application__email__icontains=q)
                | Q(application__training_type__icontains=q) | Q(reference__icontains=q)
                | Q(method_name__icontains=q) | Q(payer_phone__icontains=q))
        payments = list(qs[:1000])
        if flt in ('full', 'balance'):
            keep = []
            for p in payments:
                app = p.application
                cost = Decimal(str(app.cost)) if app.cost is not None else Decimal('0')
                paid = app_paid.get(app.id, (Decimal('0'), 0))[0]
                is_full = cost > 0 and paid >= cost
                if (flt == 'full' and is_full) or (flt == 'balance' and not is_full):
                    keep.append(p)
            payments = keep

        # stats over ALL payments / applications
        total_verified = Decimal('0')
        total_pending = Decimal('0')
        total_rejected = Decimal('0')
        for p in Payment.objects.all():
            amt = Decimal(str(p.amount_paid))
            if p.status == 'verified':
                total_verified += amt
            elif p.status == 'pending':
                total_pending += amt
            elif p.status == 'rejected':
                total_rejected += amt
        outstanding = Decimal('0')
        full_students = 0
        balance_students = 0
        for app in StudentApplication.objects.exclude(status='rejected'):
            cost = Decimal(str(app.cost)) if app.cost is not None else Decimal('0')
            if cost <= 0:
                continue
            paid = app_paid.get(app.id, (Decimal('0'), 0))[0]
            if paid >= cost:
                full_students += 1
            else:
                balance_students += 1
                outstanding += cost - paid
        stats = {
            'collected_verified': str(total_verified),
            'awaiting_verification': str(total_pending),
            'rejected': str(total_rejected),
            'outstanding': str(outstanding),
            'full_students': full_students,
            'balance_students': balance_students,
            'total_payments': Payment.objects.count(),
        }
        methods = [_payment_method_to_dict(request, m) for m in PaymentMethod.objects.all().order_by('order', 'name')]
        data = [_payment_to_dict(request, p, app_paid) for p in payments]
        return _add_cors(JsonResponse({'ok': True, 'items': data, 'count': len(data), 'stats': stats, 'methods': methods}), request)

    if request.method == 'GET' and pk is not None:
        try:
            p = Payment.objects.select_related('application', 'method', 'receipt').get(pk=pk)
        except Payment.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_to_dict(request, p, _application_paid_map())}), request)

    if request.method == 'POST' and pk is None:
        # manual payment entry (cash / office / correction)
        d = _parse(request)
        try:
            app_id = int(d.get('application_id') or 0)
        except (TypeError, ValueError):
            app_id = 0
        app = StudentApplication.objects.filter(pk=app_id).first() if app_id else None
        if app is None:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Select a student application.'}, status=400), request)
        try:
            amount = Decimal(str(d.get('amount_paid') or '0').replace(',', ''))
        except Exception:
            amount = Decimal('0')
        if amount <= 0:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Amount must be greater than zero.'}, status=400), request)
        method = None
        if d.get('method_id'):
            try:
                method = PaymentMethod.objects.get(pk=int(d['method_id']))
            except (PaymentMethod.DoesNotExist, TypeError, ValueError):
                method = None
        st = (d.get('status') or 'pending').strip()
        if st not in ('pending', 'verified', 'rejected'):
            st = 'pending'
        from django.utils import timezone as _tz
        p = Payment(
            application=app, method=method,
            method_name=(method.name if method else (d.get('method') or '')).strip()[:80],
            payer_phone=(d.get('payer_phone') or '').strip()[:40],
            amount_paid=amount,
            reference=(d.get('reference') or '').strip()[:120],
            status=st,
            notes=(d.get('notes') or '').strip(),
            verified_at=_tz.now() if st == 'verified' else None,
        )
        if 'proof' in request.FILES:
            p.proof = request.FILES['proof']
        save_err = _save_with_fallback(p)
        if save_err and not p.pk:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {save_err}'}, status=400), request)
        receipt_msg = None
        if st == 'verified':
            from cms.receipts import issue_receipt_for_payment
            try:
                rcpt, emailed, rerr = issue_receipt_for_payment(p)
                if rcpt:
                    receipt_msg = f"Receipt {rcpt.receipt_number} issued" + (" and emailed." if emailed else f" — {rerr or 'not emailed.'}")
            except Exception as e:
                receipt_msg = f"Receipt issue failed: {e}"
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_to_dict(request, p, _application_paid_map()),
                                       'receipt_notice': receipt_msg,
                                       'warning': save_err}), request)

    if request.method in ('PUT', 'PATCH') and pk is not None:
        try:
            p = Payment.objects.select_related('application', 'method', 'receipt').get(pk=pk)
        except Payment.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        d = _parse(request)
        old_status = p.status
        old_amount = p.amount_paid
        if 'status' in d:
            st = (d.get('status') or '').strip()
            if st not in ('pending', 'verified', 'rejected'):
                return _add_cors(JsonResponse({'ok': False, 'error': 'Invalid status.'}, status=400), request)
            if st != p.status:
                from django.utils import timezone as _tz
                p.status = st
                p.verified_at = _tz.now() if st == 'verified' else None
        if 'amount_paid' in d:
            try:
                amt = Decimal(str(d.get('amount_paid') or '0').replace(',', ''))
            except Exception:
                amt = Decimal('0')
            if amt <= 0:
                return _add_cors(JsonResponse({'ok': False, 'error': 'Amount must be greater than zero.'}, status=400), request)
            p.amount_paid = amt
        for f, lim in (('payer_phone', 40), ('reference', 120), ('notes', 5000), ('method_name', 80)):
            if f in d:
                setattr(p, f, (d.get(f) or '').strip()[:lim])
        if d.get('method_id'):
            try:
                p.method = PaymentMethod.objects.get(pk=int(d['method_id']))
                if not p.method_name or 'method_name' not in d:
                    p.method_name = p.method.name
            except (PaymentMethod.DoesNotExist, TypeError, ValueError):
                pass
        if 'proof' in request.FILES:
            p.proof = request.FILES['proof']
        save_err = _save_with_fallback(p)
        if save_err and not p.pk:
            return _add_cors(JsonResponse({'ok': False, 'error': f'Save failed: {save_err}'}, status=400), request)
        receipt_msg = None
        newly_verified = (p.status == 'verified' and old_status != 'verified')
        edited_unreceipted = (p.status == 'verified' and old_amount != p.amount_paid)
        if newly_verified or edited_unreceipted:
            from cms.receipts import issue_receipt_for_payment
            try:
                rcpt, emailed, rerr = issue_receipt_for_payment(p, resend=newly_verified)
                if rcpt:
                    receipt_msg = f"Receipt {rcpt.receipt_number} " + ("emailed." if emailed else f"— {rerr or 'saved (not emailed).'}")
            except Exception as e:
                receipt_msg = f"Receipt issue failed: {e}"
        return _add_cors(JsonResponse({'ok': True, 'item': _payment_to_dict(request, p, _application_paid_map()),
                                       'receipt_notice': receipt_msg,
                                       'warning': save_err}), request)

    if request.method == 'DELETE' and pk is not None:
        try:
            p = Payment.objects.get(pk=pk)
        except Payment.DoesNotExist:
            return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)
        p.delete()
        return _add_cors(JsonResponse({'ok': True, 'deleted': pk}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


def _sample_receipt(paid_full=False):
    from cms.models import PaymentReceipt
    from decimal import Decimal
    if paid_full:
        return PaymentReceipt(
            receipt_number='JJ-RCPT-00012', student_name='Kamara, Isata', application_number='JJ-APP-00042',
            course_name='Standard Driving Course', amount_paid=Decimal('3500.00'), cost_at_issue=Decimal('3500.00'),
            balance_after=Decimal('0.00'), status='full', method_name='Orange Money',
            payer_phone='+232 76 123 456', reference='TXN-EXAMPLE')
    return PaymentReceipt(
        receipt_number='JJ-RCPT-00012', student_name='Kamara, Isata', application_number='JJ-APP-00042',
        course_name='Standard Driving Course', amount_paid=Decimal('1500.00'), cost_at_issue=Decimal('3500.00'),
        balance_after=Decimal('2000.00'), status='partial', method_name='Orange Money',
        payer_phone='+232 76 123 456', reference='TXN-EXAMPLE')


def _receipt_settings_dict(request, preview_full=False):
    from cms.models import ReceiptSettings
    from cms.receipts import render_receipt_html
    s = ReceiptSettings.current()
    preview = render_receipt_html(_sample_receipt(paid_full=preview_full), standalone=True)
    return {
        'organization': s.organization,
        'tagline': s.tagline,
        'address': s.address,
        'phone': s.phone,
        'email': s.email,
        'receipt_title': s.receipt_title,
        'footer_note': s.footer_note,
        'signatory_name': s.signatory_name,
        'signatory_title': s.signatory_title,
        'signature': _abs(request, s.signature) if s.signature else '',
        'signature_name': s.signature.name.split('/')[-1] if s.signature else '',
        'updated_at': s.updated_at.isoformat() if s.updated_at else None,
        'preview_html': preview,
    }


@csrf_exempt
def receipt_settings_admin(request):
    """GET receipt letterhead + signature + live preview • POST save (multipart)."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import ReceiptSettings
    s = ReceiptSettings.current()

    if request.method == 'GET':
        full = (request.GET.get('preview') or '') == 'full'
        return _add_cors(JsonResponse({'ok': True, 'item': _receipt_settings_dict(request, preview_full=full)}), request)

    if request.method in ('POST', 'PUT', 'PATCH'):
        d = _parse(request)
        fields = (('organization', 160), ('tagline', 200), ('address', 240), ('phone', 80),
                  ('email', 120), ('receipt_title', 120), ('signatory_name', 160), ('signatory_title', 160))
        for f, lim in fields:
            if f in d:
                setattr(s, f, (d.get(f) or '').strip()[:lim])
        if 'footer_note' in d:
            s.footer_note = (d.get('footer_note') or '').strip()[:2000]
        if 'signature' in request.FILES:
            s.signature = request.FILES['signature']
        elif _bool(d.get('clear_signature')):
            s.signature.delete(save=False)
            s.signature = None
        save_err = _save_with_fallback(s)
        notice = 'Receipt settings saved.'
        if save_err:
            notice = save_err
        return _add_cors(JsonResponse({'ok': True, 'item': _receipt_settings_dict(request), 'notice': notice}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)


@csrf_exempt
def payment_receipt_admin(request, pk):
    """GET receipt + printable HTML • POST issue/resend the receipt email."""
    if request.method == 'OPTIONS':
        return _options(request)
    err = _require_staff(request)
    if err:
        return _add_cors(err, request)
    from cms.models import Payment, PaymentReceipt
    from cms.receipts import issue_receipt_for_payment, render_receipt_html
    try:
        p = Payment.objects.select_related('application').get(pk=pk)
    except Payment.DoesNotExist:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Not found'}, status=404), request)

    if request.method == 'GET':
        receipt = PaymentReceipt.objects.filter(payment=p).first()
        html = render_receipt_html(receipt, standalone=True) if receipt else ''
        if receipt is None:
            return _add_cors(JsonResponse({'ok': True, 'receipt': None, 'html': '',
                                           'error': 'No receipt yet — verify the payment or press Issue.'}), request)
        return _add_cors(JsonResponse({'ok': True, 'receipt': {
            'id': receipt.id, 'receipt_number': receipt.receipt_number, 'amount': str(receipt.amount_paid),
            'balance_after': str(receipt.balance_after), 'status': receipt.status,
            'issued_at': receipt.issued_at.isoformat() if receipt.issued_at else None,
            'emailed_at': receipt.emailed_at.isoformat() if receipt.emailed_at else None,
        }, 'html': html}), request)

    if request.method == 'POST':
        if p.status != 'verified':
            return _add_cors(JsonResponse({'ok': False, 'error': 'Verify the payment before issuing a receipt.'}, status=400), request)
        receipt, emailed, error = issue_receipt_for_payment(p, resend=True)
        if receipt is None:
            return _add_cors(JsonResponse({'ok': False, 'error': error or 'Could not issue receipt.'}, status=400), request)
        return _add_cors(JsonResponse({'ok': True, 'emailed': emailed, 'error': error, 'notice':
            f"Receipt {receipt.receipt_number} " + ("emailed to the student." if emailed else (error or "saved.")),
            'receipt': {
                'id': receipt.id, 'receipt_number': receipt.receipt_number, 'amount': str(receipt.amount_paid),
                'balance_after': str(receipt.balance_after), 'status': receipt.status,
                'issued_at': receipt.issued_at.isoformat() if receipt.issued_at else None,
                'emailed_at': receipt.emailed_at.isoformat() if receipt.emailed_at else None,
            }, 'html': render_receipt_html(receipt, standalone=True)}), request)

    return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405), request)
