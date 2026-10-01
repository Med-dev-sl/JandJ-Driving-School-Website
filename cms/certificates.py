"""
Certificate auto-generation for J & J Driving School.

A student has finished their course when EITHER:
  1. their course duration (in weeks) has elapsed since the enrollment date, OR
  2. every lesson (Schedule) assigned to them is completed.

`check_and_generate()` creates a Certificate (status='generated') for finished
students who don't have one yet. The certificate only becomes printable/
downloadable on the student portal after an admin ASSIGNS it (status='assigned'),
which also emails the student.
"""
import re
from datetime import timedelta

from django.utils import timezone

WEEKS_RE = re.compile(r'(\d+)\s*week', re.I)
LESSONS_RE = re.compile(r'(\d+)\s*(?:lesson|hour|session)', re.I)


def parse_weeks(duration_text):
    """'2 weeks' -> 2, '6 lessons' -> None, '1 week' -> 1."""
    if not duration_text:
        return None
    m = WEEKS_RE.search(str(duration_text))
    return int(m.group(1)) if m else None


def start_date(app):
    """Best-effort date training began."""
    if getattr(app, 'enrollment_date', None):
        return app.enrollment_date
    dt = app.submitted_at or app.created_at
    if dt is None:
        return None
    return dt.date()


def course_finished(app):
    """Return (finished: bool, completed_at: date|None, reason: str)."""
    from .models import Schedule
    start = start_date(app)
    weeks = parse_weeks(app.training_duration)

    # 1) Duration elapsed (enrollment + N weeks)
    if start and weeks:
        due = start + timedelta(weeks=weeks)
        today = timezone.localdate()
        if today >= due:
            return True, due, 'duration elapsed'

    # 2) All assigned lessons completed
    lessons = Schedule.objects.filter(student_application=app)
    total = lessons.count()
    if total:
        pending = lessons.exclude(status='completed').count()
        if pending == 0:
            last = lessons.order_by('-date').first()
            return True, (last.date if last else start), 'all lessons completed'
        # duration unknown but lessons exist and not all done → not finished
        if not weeks:
            return False, None, 'lessons in progress'

    if not weeks and not total:
        # No duration and no lessons — cannot determine
        return False, None, 'no duration or lessons set'
    if weeks and start:
        return False, None, 'duration in progress'
    return False, None, 'no duration or lessons set'


def check_and_generate(student=None):
    """Generate certificates for finished students. Returns list of new Certificates.

    If `student` is given only that student is checked (portal request path);
    otherwise every approved application is scanned (admin scan path).
    """
    from config.models import StudentApplication
    from .models import Certificate

    if student is not None:
        apps = [student]
    else:
        apps = StudentApplication.objects.filter(status='approved').select_related(None)

    created = []
    for app in apps:
        if not app.email and not app.surname:
            continue
        if Certificate.objects.filter(student=app).exists():
            continue
        finished, completed_at, _reason = course_finished(app)
        if not finished:
            continue
        name = f"{app.surname}, {app.other_names}".strip(', ')
        cert = Certificate(
            student=app,
            student_name=name,
            application_number=app.application_number or '',
            email=app.email or '',
            course_name=app.training_type or 'Driving Programme',
            duration=app.training_duration or '',
            completed_at=completed_at or timezone.localdate(),
            status='generated',
        )
        cert.save()
        created.append(cert)
    return created
