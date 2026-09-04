---
name: J & J Driving School Design System
colors:
  surface: '#f9f9fa'
  surface-dim: '#dadadb'
  surface-bright: '#f9f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f4'
  surface-container: '#eeeeef'
  surface-container-high: '#e8e8e9'
  surface-container-highest: '#e2e2e3'
  on-surface: '#1a1c1d'
  on-surface-variant: '#554339'
  inverse-surface: '#2f3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#887367'
  outline-variant: '#dbc2b4'
  surface-tint: '#964905'
  primary: '#964905'
  on-primary: '#ffffff'
  primary-container: '#f99652'
  on-primary-container: '#6c3100'
  inverse-primary: '#ffb689'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#5d5f5f'
  on-tertiary: '#ffffff'
  tertiary-container: '#aeafaf'
  on-tertiary-container: '#414243'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbc7'
  primary-fixed-dim: '#ffb689'
  on-primary-fixed: '#311300'
  on-primary-fixed-variant: '#733500'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c7'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#f9f9fa'
  on-background: '#1a1c1d'
  surface-variant: '#e2e2e3'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter-desktop: 32px
  gutter-tablet: 24px
  gutter-mobile: 16px
  margin-desktop: 64px
  margin-tablet: 32px
  margin-mobile: 16px
  space-2: 8px
  space-4: 16px
  space-6: 24px
  space-8: 32px
  space-12: 48px
---

## Brand & Style

This design system establishes a bold, trustworthy, and energetic visual identity tailored for a modern driving school platform. Drawing directly from the energetic vibrancy of the reference logo, the brand personality is confident, clear, and reassuring—critical traits for building trust with new drivers and their families. 

The aesthetic leans toward a high-contrast, modern corporate style that pairs authoritative black structural elements with a high-visibility vibrant orange primary accent and crisp white space. The UI evokes a sense of safety, precision, and forward motion without feeling overly industrial.

## Colors

The color palette is extracted precisely from the vibrant orange, deep black, and clean white of the reference logo. 

- **Primary (`#F99652`):** A high-visibility, energetic orange used for primary actions, active states, and brand focal points.
- **Secondary (`#1A1A1A`):** A deep, commanding near-black utilized for high-contrast typography, structural borders, and primary containers.
- **Tertiary (`#FFFFFF`):** Pure white for maximum legibility on dark backgrounds and clean card surfaces.
- **Neutral (`#F4F4F5`):** A cool, utilitarian off-white for background layering and subtle container separation.

## Typography

The typography system pairs **Plus Jakarta Sans** for approachable, modern, geometric headlines with **Inter** for clean, highly functional body copy. This combination ensures optimal readability across booking schedules, lesson modules, and dashboard interfaces while maintaining a friendly yet authoritative tone.

## Layout & Spacing

A responsive **fluid grid** layout model is employed, scaling seamlessly from mobile touchpoints to desktop dashboards. The system relies on an 8px base spacing rhythm.

- **Breakpoints:** Mobile (< 640px), Tablet (640px - 1024px), Desktop (> 1024px).
- **Desktop:** 12-column grid with 32px gutters and generous 64px outer margins to frame content cleanly.
- **Mobile:** Single-to-2-column reflow with tight 16px gutters to maximize usable screen estate for booking flows and schedule management.

## Elevation & Depth

Depth is established primarily through **bold borders** and high-contrast structural separation rather than heavy shadows, echoing the graphic clarity of the logo. 

- **Surfaces:** Flat white or neutral containers anchored by crisp 2px solid black (`#1A1A1A`) outlines.
- **Interactive Depth:** Hover and active states leverage sharp tonal shifts or offset drop shadows (neo-brutalist pop) to indicate interactivity clearly.

## Shapes

The design system adopts a **soft** shape language (`roundedness: 1`), providing friendly, approachable containers without sacrificing the structural precision required for a professional driving school. Buttons, cards, and input fields utilize subtle radii (`0.25rem` to `0.75rem`) paired with definitive borders.

## Components

- **Buttons:** High-impact elements featuring solid vibrant orange (`#F99652`) or deep black (`#1A1A1A`) backgrounds, crisp dark borders, and bold label text for clear calls to action (e.g., "Book Lesson").
- **Chips:** Compact status indicators for lesson types (e.g., "Highway", "Parallel Parking") utilizing neutral backgrounds with dark borders.
- **Lists:** Clean stacked layouts with high-contrast dividers for scheduling and instructor rosters.
- **Checkboxes & Radio Buttons:** High-contrast square and circular selectors with bold outlines and solid orange check/fill states.
- **Input Fields:** Accessible form controls featuring white backgrounds, neutral borders, and clear focus states in vibrant orange.
- **Cards:** Structured container cards bounded by dark strokes, perfect for displaying package pricing, instructor bios, and milestone progress.
- **Specialized Components:** Progress trackers for driving test readiness and interactive calendar slot pickers for lesson bookings.