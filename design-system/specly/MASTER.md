# Specly design system

> **Source of truth:** the tokens in `app/globals.css` and the primitives in `components/ui/`.
> This file describes them; if the two ever disagree, `app/globals.css` wins and this file should be
> updated. (Rewritten 2026-12-14 to match the shipped UI; the earlier generated version described a
> fuchsia/orange "Subscription Box Service" theme that was never shipped.)

**Product:** Specly — internal tool that turns a one-line idea into a PRD for non-IT users.
**Direction:** professional and calm. Slate neutrals, one blue primary, orange reserved for the main
call to action. Light and dark mode.

## Color tokens

CSS variables are set on `:root` (light) and `.dark`, and exposed to Tailwind as `bg-primary`,
`text-muted-foreground`, etc. via `@theme inline`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | `#f8fafc` | `#0f172a` | Page background |
| `--foreground` | `#1e293b` | `#e2e8f0` | Body text |
| `--card` / `--popover` | `#ffffff` | `#1e293b` | Surfaces |
| `--primary` | `#2563eb` | `#3b82f6` | Primary buttons, links, focus ring |
| `--secondary` | `#3b82f6` | `#1e3a8a` | Secondary emphasis |
| `--muted` | `#e9eff8` | `#1e293b` | Subtle fills |
| `--muted-foreground` | `#475569` | `#94a3b8` | Secondary text |
| `--accent` | `#dbeafe` | `#1e3a8a` | Hover / selected fills |
| `--accent-foreground` | `#1e40af` | `#dbeafe` | Text on accent |
| `--cta` | `#ea580c` | `#ea580c` | The one main call to action per screen (`bg-cta`) |
| `--destructive` | `#dc2626` | `#dc2626` | Delete / errors |
| `--border` | `#e2e8f0` | `#33415580` | Borders |
| `--input` | `#cbd5e1` | `#334155` | Input borders |
| `--ring` | `#2563eb` | `#3b82f6` | Focus ring |

Radius: `--radius: 0.5rem`; `rounded-sm` … `rounded-4xl` scale from it.

## Typography

- Sans (body and headings): **Plus Jakarta Sans** (`--font-jakarta`, loaded with `next/font` in
  `app/layout.tsx`).
- Mono: **Geist Mono** (`--font-geist-mono`), for Markdown/code previews.

## Components

- Primitives live in `components/ui/` (shadcn-style, built on `@base-ui/react`): badge, button, card,
  dialog, input, label, progress, sonner, textarea. Add new ones with the shadcn CLI
  (`components.json`) rather than hand-rolling.
- Icons: `lucide-react` only. No emojis as icons.
- Toasts: `sonner` via `components/ui/sonner.tsx`.
- Class merging: `cn` (from the `cn` package, re-exported by `lib/utils.ts`).

## Rules

- UI copy is Indonesian.
- Every AI wait shows motion (see `components/ai-typing.tsx`) so loading never looks stuck.
- Visible focus states; text contrast at least 4.5:1 in both themes.
- Respect `prefers-reduced-motion` (handled globally in `app/globals.css`).
- Transitions 150–300 ms; no hover effects that shift layout.
- Responsive down to 375 px; no horizontal scroll on mobile.
