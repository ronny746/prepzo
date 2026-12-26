---
version: alpha
name: "Prepzo Portal"
description: "A high-trust, information-dense learning platform for students, parents, teachers, and administrators."
colors:
  green: "#0A7A55"
  gold: "#FFC53D"
  blue: "#12407A"
  background: "#F4F8F6"
  surface: "#FFFFFF"
  text: "#14231D"
  danger: "#EF4444"
  warning: "#F59E0B"
  success: "#10B981"
typography:
  sans:
    fontFamily: "Poppins, system-ui, sans-serif"
  display:
    fontFamily: "Poppins, system-ui, sans-serif"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
rounded:
  DEFAULT: "0.75rem"
  sm: "0.375rem"
  lg: "1rem"
spacing:
  page-max: "80rem"
  section-gap: "2rem"
components:
  button: {}
  card: {}
  input: {}
  table: {}
---

# Prepzo Portal Design System

## Overview

### Creative North Star

Prepzo should feel like a well-run learning institute's academic register: deep academic green structure, saffron-gold used only for meaningful progress and priority, and dense information that remains legible under pressure.

### Product context and register

- **Audience and primary job:** Students and parents monitor learning progress; teachers operate batches; administrators manage academic operations.
- **Target market(s):** India, based on the INR fee flow and Indian school/coaching terminology in the maintained requirements.
- **Locale(s) and language policy:** English interface with plain-language labels; dates and fees use Indian conventions.
- **Usage scene:** Mobile checks by parents/students and desktop operations by teachers/admins.
- **Register:** Product. Familiar controls and clear status are more important than decorative expression.
- **Memorable signature:** Topic health uses the red/yellow/green learning signal consistently from analysis through remediation.
- **Restraint:** Avoid dashboard decoration that competes with attendance, performance, fees, or urgent actions.
- **Anti-references:** Do not resemble a generic crypto dashboard or a playful consumer social product.
- **Token ownership/runtime mapping:** `src/app/globals.css` and `tailwind.config.js` are the runtime token owners; this document records their current values.

## Colors

Green (`primary`, `#0A7A55`) is for actions, the active item and the one main panel of a page. Text is `ink` (`#14231D`) and the green-tinted `gray` scale. Gold (`accent`, `#FFC53D`) is only a ground for offers and highlights, always with `ink` text; gold text on white uses `accent-700`. Blue (`secondary`, `#12407A`) is the second colour; `indigo`, `violet`, `purple` and `sky` lead to the same blue. Red, amber, and green always pair with a written flag label and a numeric percentage.

## Typography

Poppins is the only family. Page titles are 600 at 28px (portals) or 40 to 58px (public pages); section titles 600 at 18 to 24px; text 14 to 16px; nothing under 12px. Preserve readable labels in tables; do not rely on all-caps to distinguish critical status.

## Layout

Desktop uses a fixed sidebar and document-scrolling main content. Tables own horizontal overflow rather than forcing global fixed-height layouts. Parent and student cards collapse to a single column on small screens.

## Page patterns (chosen by the owner, December 2026)

- **Public pages:** white `SiteHeader`, a light green (`primary-100`) opening band with dark text, white and `gray-50` sections, `SiteFooter`. Courses always use `CourseCard`.
- **Portal pages:** open with a plain title and one line of text on the page ground, actions on the right. No coloured hero band with badges.
- **One main panel:** at most one solid green panel on a page, for the thing to do next. Everything else is a white card with a `gray-200` border or a light tint.
- **Tints for groups:** subjects and shortcuts may use `primary-100`, `secondary-100` and `accent-100` grounds with dark text of the same colour.
- **Not used:** gradients, glass and blur, glow, coloured strips on cards, small capital labels above titles, emoji in titles, pill-shaped buttons, cards that lift or grow on hover.

## Elevation & Depth

Cards use restrained borders and soft shadows. Dialogs and active navigation may have stronger elevation; static informational blocks should not.

## Shapes

Inputs and action buttons use the documented 12px default radius. Tags and compact status indicators may be pill-shaped.

## Components

### Foundational visual states

Interactive elements provide hover, focus-visible, active, disabled, and busy states. Busy buttons retain their layout while showing the shared spinner.

### Buttons and actions

Primary actions are green/gold-derived. Danger actions are visually separated and named with their real consequence. The shared `Button` component owns busy and disabled behavior.

### Navigation and data display

Use semantic tables for read-focused admin data. Topic flags always display a label, percentage, and remedial state.

### Forms and overlays

Forms use app-owned validation, `noValidate`, visible inline errors, and no browser dialogs for destructive operations.

### Iconography

Lucide icons supplement, never replace, an action label when an action is ambiguous.

### Motion

Use short transitions for state feedback; honor reduced-motion preferences.

## Do's and Don'ts

- **Do:** Show a clear next action for a red topic: start or review the remedial work.
- **Do:** Keep role-specific data exposure minimal, especially on teacher and parent surfaces.
- **Don't:** Use color as the sole meaning of a performance state.
- **Don't:** Hide scrollbars or make dense operational screens depend on hover-only controls.
