# J & J Driving School — Full-Stack Platform

Modern driving school platform with **Django + PostgreSQL** backend and **React + Vite** frontend. Admin portal for managing students, instructors, courses and website content; public site with hero, statistics and CMS-driven pages.

Live: `http://localhost:5173/` (Vite) + `http://127.0.0.1:8000/` (Django)

---

## Brand & Design

- **Colors:** Primary `#F99652` (orange accent), Secondary `#1A1A1A` (near-black), Surface `#f9f9fa` / `#ffffff`, Outline `#887367`
- **Typography:** Headlines `Fraunces` (Variable SOFT/WONK), Body `Public Sans` (Variable), Accent `Caveat` — all self-hosted from `public/fonts/` via `static/css/fonts.css` + `src/styles/fonts.css` (no Google Fonts)
- **Pattern:** Subtle dot-grid `radial-gradient(rgba(249,150,82,0.09))` + `linear-grid` fixed on `body`; header `3px #F99652` border + `headerSlideDown`
- **Language:** Neo-brutalist: `2px #1A1A1A` borders + `4-8px` offset shadows, `12-16px` rounded cards

---

## Stack

- **Backend:** Django 4.2, PostgreSQL (via Postgress.app), `Pillow` optional (FileField for photos), `cms` app for Website CMS, `config` for auth/profile
- **Frontend:** React 18 + Vite 8, `react-router-dom`, Material Icons, Chart.js 4 via CDN
- **Auth:** Django `Admin` + custom `CustomLoginView` (remember-me 2-week session), `PasswordReset` (console email), `Profile` photo
- **Admin UI:** Custom `base_site.html` + `dashboard` (stats, charts, modules, activity), `change_list`/`change_form` with modern tables

---

## Features

**Auth & Accounts**
- System Login at `/login/` and `/admin/login/` — username + password with `person`/`lock` icons, `Remember me` (session expiry control), `Forgot password?` → `/password-reset/` flow (console backend, `DEFAULT_FROM_EMAIL`), `System Login` heading, 520px inputs `18px` padding
- Profile photo at `/profile/` — 140px circle + camera edit, 5MB validation, preview `URL.createObjectURL`, saved to `media/profile_photos/user_<id>.ext`, shown in navbar `32px` avatar / `48px` dropdown

**Admin Dashboard** `/admin/` (superuser account configured for deployment)
- Navbar `64px` sticky `J & J` logo + `36px` `logo.jpeg`, user menu with photo/initial, `My Profile` + `Change Password` + `Log Out`
- Sidebar `280px` modern cards: Portal (Student Registrations, Instructors, Inquiries), Website CMS collapsible (`campaign` HomePage Banner / Announcement, `info` About Content, `menu_book` Course Catalog and Pricing, `contact_mail` Contact Information, `photo_library` Instructor Profile/Gallery, `bar_chart` Statistics), Governance collapsible (`person_add` Add Users, `manage_accounts` Manage Users, `admin_panel_settings` Give Permissions, `history_edu` Audit Logs → `/admin/admin/logentry/`), System Settings — Governance/CMS dropdowns slide `max-height` + chevron rotate
- Dashboard `/admin/` — Stats grid (Users/Groups/Profiles with live counts via `model_count` tag, sparklines), Live Charts grid (User Growth line, Distribution donut, Module Activity bar, System Load area — Chart.js live `2s` pulse + `live-dot` ping), Quick Actions (Add User, Create Group, Backup, Logs), Modules grid (module-card with header gradient + model list + sparkline), Recent Activity feed
- Tables — All changelists (`/admin/auth/user/`, `/admin/auth/group/`, `/admin/config/profile/`, `/admin/cms/*`) show stats cards (e.g., Total Users/Active/Staff/With Photo) + `charts-grid` (trend line + donut) + searchable `data-table-wrapper` with sortable `unfold_more`, bulk bar slide, pagination, status badges, `24px` avatar thumbs (photo or initial) with `52px` photo column

**Website CMS** `cms/` app (6 models, `cms/admin.py`)
- `HomeBanner` (title/subtitle/announcement/image/is_active) → `GET /api/cms/banner/` → Hero on `/#home` with image as `background-size:cover` + overlay, `Confidence` orange underline, `Book A Lesson →` + `Explore Courses` (white/orange) CTAs, fully responsive `clamp` + `60vh`
- `Statistic` (98% first-time pass, 15+ years, 5000 → 5k+ drivers, 5.0 rating) → `GET /api/cms/statistics/` → `Statistics` card `1080px` `16px` radius `8px` shadow overlapping hero `-48px`, `Fraunces 52px` orange numbers + count-up `1.6s` + `cardJumpIn` bounce, staggered `itemPop`
- `AboutContent`, `Course`, `ContactInfo`, `Instructor + InstructorGallery` — CRUD in admin, future frontend pages

**Frontend** `http://localhost:5173/`
- Header `88px` `Fraunces 30px` `J&J` + `Public Sans 13px` Driving School, centered `About/Courses/Gallery/Contact` + `Login` (after Contact) with orange underline `2px #F99652` `scaleX` + `activePulse`, modern hamburger `44px` `F99652` `12px` radius → slide-in drawer `78vw` from right with backdrop blur, drawer header logo `40px`, `68px` logo `72px` `30px` title, `Public Sans` nav
- Hero + Statistics as above, loading states: brand orange spinner `44px` `border-top #F99652` centered
- Pattern + fonts from `public/fonts/Fraunces|Public_Sans|Caveat`, fully responsive `320-428` (iPhone SE/ProMax) + `768/1024` tablets via `env(safe-area-inset)`, `44px` tap targets, `16px` inputs (iOS zoom fix), `100dvh`

---

## Quick Start

```bash
# Backend
python3 -m venv venv && source venv/bin/activate
pip install django psycopg2-binary
createdb jandj  # Postgress.app
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000

# Frontend
npm install
npm run dev  # http://localhost:5173/
```

Env `DB_NAME=jandj DB_USER=$USER DB_HOST=127.0.0.1 DB_PORT=5432` (defaults in `config/settings.py`).

Media: `MEDIA_URL=/media/` → `media/profile_photos/` + `media/cms/banner/` (served in `DEBUG` via `static()`).

---

## Structure

```
jandj/
├── cms/                 # Website CMS (HomeBanner, Statistic, About, Course, Contact, Instructor)
├── config/              # Auth, Profile (FileField), admin custom, signals, context_processors
├── static/
│   ├── css/
│   │   ├── fonts.css    # Fraunces/Public Sans/Caveat @font-face
│   │   ├── pattern.css  # orange dot-grid
│   │   ├── variables.css# --font-display/body
│   │   └── admin/       # base.css, dashboard.css, components/*, profile.css
│   └── fonts/           # copied from public/fonts
├── templates/
│   ├── admin/           # base_site, index (dashboard), change_list/form, profile, components
│   └── registration/    # password reset flow
├── src/
│   ├── components/      # Header (slide-down), Hero (bg image), Statistics (count-up)
│   ├── styles/fonts.css
│   └── App.jsx          # <Header/> + <Hero/> + <Statistics/>
├── public/fonts/        # Fraunces, Public Sans, Caveat variable TTFs
└── media/               # git-ignored except .gitkeep, profile_photos, cms/banner
```

---

## API

- `GET /api/cms/banner/` → `{title, subtitle, image, announcement}`
- `GET /api/cms/statistics/` → `{first_time_pass_rate:98, years_experience:15, confident_drivers:5000, confident_drivers_display:"5k+", average_rating:5.0}`

CORS: `Access-Control-Allow-Origin:*` on views.

---

## Admin Account

The Render deployment provisions a superuser using `DJANGO_SUPERUSER_USERNAME` and
`DJANGO_SUPERUSER_EMAIL`. Set `DJANGO_SUPERUSER_PASSWORD` as a secret in the Render
service environment before deployment. For local development, create an account with
`python manage.py createsuperuser`.

---

## Scripts

- `npm run dev` — Vite HMR
- `npm run build` — production
- `python manage.py check` — 0 issues
- `git push origin main` — deploy key `SHA256:oInxEujsWo72qO3EDIsPt8F1XEVcJw0YY4FRFPAfjWg` (write-enabled)
