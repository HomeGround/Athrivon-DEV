# Pre-Launch Changes Log

Tracks every change made to hide/disable incomplete or non-functional
features ahead of launch, so they can be found and re-enabled later once
the underlying functionality (booking system, etc.) is built.

Each entry: what was hidden, where, how, why, and how to revert.

---

## Template for new entries

```
### <Short title>
- **Date:** YYYY-MM-DD
- **Files:** path/to/file.tsx (line range if useful)
- **What changed:** <one-line description>
- **Method:** disabled-with-"coming soon" | removed from view | other
- **Why:** <reason this is incomplete/non-functional right now>
- **How to revert:** <exact steps to restore/re-enable>
```

---

## Changes

### Header sport/city search bar hidden site-wide
- **Date:** 2026-10-19
- **Files:** `apps/web/components/layout/header.tsx`
- **What changed:** The header's "All Sports / All Cities / Find Coaches" search bar (desktop expanded bar, desktop scrolled pill, mobile stacked version) is now hidden for every page and every user, not just on `/coaches` or for logged-in coaches.
- **Method:** disabled via flag — added `const PRE_LAUNCH_HIDE_HEADER_SEARCH = true;` near the top of the file, OR'd into the existing `hideSearchBar` computation. All underlying state/handlers/href-building logic is untouched.
- **Why:** The Elite Coaches directory isn't ready to promote to new users yet.
- **How to revert:** Set `PRE_LAUNCH_HIDE_HEADER_SEARCH = false` (or delete the line and the `||` it was added to). Original per-route/per-role behavior (hidden only on `/coaches` and for logged-in coaches) is preserved as-is underneath.

### Explore Sports carousel made non-clickable
- **Date:** 2026-10-19
- **Files:** `apps/web/features/landing/sports-carousel.tsx`
- **What changed:** Tapping/clicking a slide in the landing page's "Explore Sports" carousel no longer navigates to `/coaches?sport=...`. Drag/swipe browsing is untouched.
- **Method:** disabled via flag — added `const PRE_LAUNCH_DISABLE_SPORT_CLICK = true;`, with an early `return` guarding the `router.push(...)` call in `handlePointerUp`.
- **Why:** Same reason as above — the Elite Coaches directory isn't ready to be the destination of this click.
- **How to revert:** Set `PRE_LAUNCH_DISABLE_SPORT_CLICK = false` (or delete the guard line). The `router.push` call and `useRouter` import are untouched.

### Footer links removed: Find a Coach, Privacy Policy, Terms of Service
- **Date:** 2026-10-19
- **Files:** `apps/web/components/layout/footer.tsx`
- **What changed:** Removed "Find a Coach" from the Platform column, and removed "Privacy Policy"/"Terms of Service" from the bottom legal row (kept "About Us").
- **Method:** removed from view — deleted the entries from the `footerLinks`/`legalLinks` arrays (not just visually hidden).
- **Why:** "Find a Coach" points at the same not-yet-ready Elite Coaches directory. Privacy Policy/Terms of Service were already dead `href: '#'` links with no real page behind them — removed rather than left as fake links.
- **How to revert:** Re-add `{ title: 'Find a Coach', href: '/coaches' }` to the Platform section's `links` array, and `{ title: 'Privacy Policy', href: '#' }` / `{ title: 'Terms of Service', href: '#' }` to `legalLinks` — or point them at real pages once those exist.

### "My Sessions" hidden from coach nav dropdown
- **Date:** 2026-10-19
- **Files:** `apps/web/components/layout/header.tsx`
- **What changed:** The coach account's header nav no longer shows "My Sessions" — with only "My Profile" left, it now renders as a plain link instead of a dropdown. The `/dashboard/sessions` page and its functionality are completely untouched and still load fine when visited directly.
- **Method:** disabled via flag — added `const PRE_LAUNCH_HIDE_COACH_SESSIONS_NAV = true;`, spread conditionally into `coachNavItems`.
- **Why:** Sessions UI isn't ready to surface to coaches yet (mock/demo data, no real booking system behind it).
- **How to revert:** Set `PRE_LAUNCH_HIDE_COACH_SESSIONS_NAV = false` (or delete the conditional spread and restore the plain array entry).

### Venues Associated mock data removed
- **Date:** 2026-10-19
- **Files:** `apps/web/features/coach/profile/venues-associated.tsx` (rewritten), `apps/web/mocks/venues.ts` (deleted)
- **What changed:** The coach profile's "Venues Associated" sidebar section no longer shows the 16 fake demo venues — it now always renders "No venues associated yet.", for every coach (new or existing), since there's no real data source behind it at all.
- **Method:** removed from view — mock data file deleted, component rewritten to a static empty state. Not wired to the real `CoachVenue` relation (explicitly deferred — that relation is admin-linked and not yet meant to surface here).
- **Why:** Was pure mock with zero DB connection; a new coach signup was seeing fabricated venues that don't belong to them.
- **How to revert:** Either restore `demoVenues`/the mock-rendering version from git history, or (preferred long-term) wire the component to the coach's real `CoachVenue` → `VenueProfile` relation once that's meant to be coach-facing.

### Programs Associated — confirmed already correct, no change
- **Date:** 2026-10-19
- **Files:** `apps/web/features/coach/profile/programs-associated.tsx`
- **What was checked:** Already fully wired to the real `CoachProgram` DB relation (`profile.programs`), already shows "No programs assigned yet." when empty. A new coach signup (no admin-assigned programs) correctly sees a blank state. No action taken.

