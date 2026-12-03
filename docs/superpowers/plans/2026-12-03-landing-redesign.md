# Landing Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the public landing page's section order and add one new section, keeping the existing violet/pink brand palette, component library and i18n structure, per the approved design doc.

**Architecture:** `LandingPage.tsx` stays the top-level composition; two sections are removed, one existing section (DM-vs-invoice compare) is replaced by a new `OrderStory` component, two sections change position, and one section's feature count shrinks. `SectionTitle` is extracted to its own file so the new component can reuse it. All copy changes go through the existing 4-locale dictionary files (`az.ts`/`en.ts`/`ru.ts`/`tr.ts`), typed against `typeof az`.

**Tech Stack:** Next.js 16, React, Tailwind CSS, lucide-react icons, existing `Appear` animation wrapper. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-03-landing-redesign-design.md`

## Global Constraints

- Brand color/typography unchanged — reuse `--brand` CSS var and existing violet/pink gradients, no new colors.
- Reuse existing components (`Appear`, `Marquee`, `AiDemo`, `StepsTimeline`, `FeatureCard`, `HeroPhone`, `HeroHeadline`) — do not rewrite them.
- Dark mode (`dark:` variants) must be present on every new/changed element.
- No new npm dependencies.
- Every new dictionary key added to `az.ts` must be mirrored (translated) in `en.ts`, `ru.ts`, `tr.ts` — `npm run typecheck` fails otherwise (`en`/`ru`/`tr` are typed `: typeof az`).
- No unit test framework exists in this repo (`npm run typecheck`, `npm run build`, and manual dev-server visual check are the verification tools available — confirmed, no jest/vitest/testing-library in `package.json`).
- Work happens on a new branch (not directly on `main`); PR opened at the end for the project owner to review and merge.

## Review Focus

- **Removing the two sections also removes their only renderer of `t.stats`, `t.statement`, `t.catalogCta`** — these dict keys become unused but must still type-check (an unused object property is not a TS error); don't let a "clean up unused keys" impulse cause an accidental dict shape mismatch across the 4 locale files.
- **Trimming `features.items` from 6 to 4 must remove the same 2 array indices in all 4 locale files** (positional, not by re-translating) — a mismatched index across locales would silently show the wrong feature text in that language.
- **`FEATURE_ICONS` array in `LandingPage.tsx` must stay the same length and order as `t.features.items`** after the trim, or a feature renders with the wrong icon (or `undefined`).
- **The "lead" (2-column-span) card styling in `FeatureCard` assumes a `lg:grid-cols-4` grid** — switching to 4 items in a 2-column grid without also removing the `lead` span logic will make one card visually span both columns awkwardly.
- **Header's `#nece-isleyir`, `#imkanlar`, `#qiymetler`, `#suallar` anchors must still resolve** after sections move — verify each nav link scrolls to the right section after the reorder, not just that the IDs still exist somewhere on the page.

---

## Task 1: Extract `SectionTitle` into its own component

**Files:**
- Create: `src/components/landing/SectionTitle.tsx`
- Modify: `src/components/landing/LandingPage.tsx:67-75` (remove local definition, add import)

**Interfaces:**
- Produces: `export function SectionTitle({ eyebrow, title, text, dark }: { eyebrow: React.ReactNode; title: string; text?: string; dark?: boolean })` — identical signature and JSX to the current local function, byte-for-byte, just moved.

- [ ] **Step 1: Create `src/components/landing/SectionTitle.tsx`** with the exact current implementation (copy the function body from `LandingPage.tsx:67-75` unchanged, add `"use client"` only if the existing `Appear` import requires it — check `Appear.tsx`'s own directive; if `Appear` has no `"use client"` itself, this file needs none either since it has no hooks/event handlers).

- [ ] **Step 2: In `LandingPage.tsx`, delete the local `SectionTitle` function and add `import { SectionTitle } from "@/components/landing/SectionTitle";`**

- [ ] **Step 3: Run typecheck**

Run: `npm run typecheck`
Expected: no errors

- [ ] **Step 4: Run build**

Run: `npm run build`
Expected: succeeds

- [ ] **Step 5: Commit**

```bash
git add src/components/landing/SectionTitle.tsx src/components/landing/LandingPage.tsx
git commit -m "refactor: extract SectionTitle into its own file"
```

---

## Task 2: Dictionary content changes (all 4 locales)

**Files:**
- Modify: `src/i18n/dictionaries/az.ts` (`hero.note`, `features.items`, add `orderStory`)
- Modify: `src/i18n/dictionaries/en.ts` (same keys)
- Modify: `src/i18n/dictionaries/ru.ts` (same keys)
- Modify: `src/i18n/dictionaries/tr.ts` (same keys)

**Interfaces:**
- Produces: `Dict["orderStory"]` shape (new), consumed by Task 3's `OrderStory` component:

```ts
orderStory: {
  eyebrow: string;
  title: string;
  text: string;
  timeline: { time: string; text: string }[]; // exactly 3 items
  quote: { text: string; author: string };
  miniStats: { value: string; label: string }[]; // exactly 4 items
};
```

- [ ] **Step 1: In `az.ts`, update `hero.note`** (currently `"Kart tələb olunmur · 3 dəqiqəyə hazır · Komissiya yoxdur"`) to:
`"Kart tələb olunmur · 3 dəqiqəyə hazır · Komissiya yoxdur · 24/7 sifariş qəbulu"`

- [ ] **Step 2: In `az.ts`, trim `features.items` from 6 to 4** by deleting array indices 4 and 5 (`"Analitika"` and `"Xidmətlər kataloqu"` objects), keeping indices 0-3 (`"Link-in-bio səhifə"`, `"Sifariş formu"`, `"PDF faktura və QR"`, `"Ödəniş izləmə"`) unchanged.

- [ ] **Step 3: In `az.ts`, add a new top-level `orderStory` key** (placed after `compare`, before `steps`) with this exact content:

```ts
orderStory: {
  eyebrow: "Necə baş verir",
  title: "Bir mesajdan — bir günə",
  text: "Bir sifarişin neçə dəqiqəyə bitdiyinə baxın — sonra bunu gün ərzində neçə dəfə təkrarlandığına.",
  timeline: [
    { time: "09:14", text: "“Sifariş etmək istəyirəm” DM-i gəlir" },
    { time: "09:15", text: "Karvan linki paylaşılır, müştəri formu doldurur" },
    { time: "09:16", text: "Faktura avtomatik yaranır, QR ilə göndərilir" },
  ],
  quote: {
    text: "Artıq kimin ödədiyini Excel-də axtarmıram.",
    author: "Nərmin, makiyaj ustası",
  },
  miniStats: [
    { value: "+18", label: "sifariş bu gün" },
    { value: "2.4 san", label: "faktura yaranma vaxtı" },
    { value: "340 ₼", label: "bu gün yığılan" },
    { value: "0", label: "əl hesablama" },
  ],
},
```

- [ ] **Step 4: Repeat steps 1-3 in `en.ts`, `ru.ts`, `tr.ts`** — same structure, translated content matching each file's existing tone (these files already translate every other key; match their register). For `features.items`, delete the array entries at the same indices 4 and 5 (positional — do not re-match by meaning).

- [ ] **Step 5: Run typecheck**

Run: `npm run typecheck`
Expected: no errors (confirms all 4 locale files still satisfy `typeof az`)

- [ ] **Step 6: Commit**

```bash
git add src/i18n/dictionaries/az.ts src/i18n/dictionaries/en.ts src/i18n/dictionaries/ru.ts src/i18n/dictionaries/tr.ts
git commit -m "content: add orderStory copy, extend hero note, trim features to 4"
```

---

## Task 3: Build the `OrderStory` component

**Files:**
- Create: `src/components/landing/OrderStory.tsx`

**Interfaces:**
- Consumes: `SectionTitle` from Task 1 (`import { SectionTitle } from "@/components/landing/SectionTitle";`), `Appear` from `@/components/landing/Appear`, `Dict["orderStory"]` shape from Task 2.
- Produces: `export function OrderStory({ t }: { t: Dict["orderStory"] })`, consumed by Task 4 in `LandingPage.tsx` as `<OrderStory t={t.orderStory} />`.

- [ ] **Step 1: Create `src/components/landing/OrderStory.tsx`** with a default export... (named export) `OrderStory({ t }: { t: import("@/i18n/server").Dict["orderStory"] })` that renders, inside a `<SectionTitle eyebrow={t.eyebrow} title={t.title} text={t.text} />` followed by three stacked, mobile-first blocks in a single `max-w-2xl mx-auto` column (no responsive multi-column — this section is deliberately a single narrative column at every width per the design doc):
  1. `t.timeline.map(...)` rendered as a vertical list, each item showing `time` then `text`, with the **last item visually emphasized** (bolder weight / stronger background — reuse the violet/pink brand tones, e.g. `bg-[var(--brand)]/10` on the last item only, `bg-gray-50 dark:bg-white/[0.03]` on the others).
  2. `t.quote` rendered as a single centered card using the existing final-CTA gradient treatment (`bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 text-white`, rounded-2xl, padding), with `t.quote.text` bold and `t.quote.author` smaller/muted below it.
  3. `t.miniStats.map(...)` rendered as a `grid grid-cols-2 sm:grid-cols-4 gap-3` (4 side-by-side on `sm` and up, per the owner's revised call; 2x2 only below `sm`), each cell showing `value` (large, bold) over `label` (small, muted), consistent with the existing "Rəqəmlər" stat styling being removed in Task 4 (reuse its `font-display text-4xl font-bold` treatment for `value`, scaled down to fit the cell, e.g. `text-2xl sm:text-3xl`).
  Wrap the whole three-block stack (or each block) in `Appear stagger={0.08}` for entrance animation, matching how other sections in `LandingPage.tsx` animate.

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: no errors

- [ ] **Step 3: Run build**

Run: `npm run build`
Expected: succeeds

- [ ] **Step 4: Commit**

```bash
git add src/components/landing/OrderStory.tsx
git commit -m "feat: add OrderStory landing section component"
```

---

## Task 4: Restructure `LandingPage.tsx`

**Files:**
- Modify: `src/components/landing/LandingPage.tsx`

**Interfaces:**
- Consumes: `OrderStory` from Task 3, trimmed `t.features.items` (4 entries) from Task 2.

- [ ] **Step 1: Remove the "Rəqəmlər" stats section** (the `<section>` mapping over `t.stats`, currently around `LandingPage.tsx:265-275`).

- [ ] **Step 2: Remove the "Böyük bəyanat + kataloqa keçid" section** (the `<section>` with `ScrollReveal` over `t.statement` and the `t.catalogCta` link, currently around `LandingPage.tsx:277-300`). Confirm before deleting that `Header.tsx`'s nav already links to the catalog (`CATALOG_PATH[locale]`, labeled `nav.catalog`) — it does — so no replacement link is needed.

- [ ] **Step 3: Replace the "Fərq" compare section** (currently rendering `ChatMock`/`InvoiceMock`, around `LandingPage.tsx:302-321`) with `<OrderStory t={t.orderStory} />`, keeping the same `<section className="mx-auto max-w-6xl px-4 pb-28">` wrapper (or narrower max-width if `OrderStory`'s single-column design looks better centered — builder's call, test visually).

- [ ] **Step 4: Delete the now-unused `ChatMock` and `InvoiceMock` functions** (`LandingPage.tsx:135-194`) and remove any icon imports that were only used by them (check `CheckCheck` and `QrCode` against the rest of the file — `npm run build`'s ESLint pass will flag unused imports if any remain).

- [ ] **Step 5: Move the "AI" section** (currently `<section id="ai" ...>`, around `LandingPage.tsx:363-374`) to immediately after the `<OrderStory />` section from Step 3 (and before "İmkanlar") — i.e. final order is Hero → Etibar zolağı → OrderStory → AI → İmkanlar (owner swapped the AI/OrderStory order from the original design doc draft; `<OrderStory />` sits directly after the marquee section, AI comes right after it). Keep its JSX unchanged, only its position in the file moves.

- [ ] **Step 6: Move the "Necə işləyir" section** (currently `<section id="nece-isleyir" ...>`, around `LandingPage.tsx:323-337`) to immediately after the "İmkanlar" section (after Step 7 below). Keep its JSX unchanged, only its position moves.

- [ ] **Step 7: Update the "İmkanlar" section** to match the trimmed 4-item feature list:
  - Change `FEATURE_ICONS` (top of file, currently `[Smartphone, ShoppingBag, FileText, Wallet, ChartColumn, LayoutGrid]`) to its first 4 entries: `[Smartphone, ShoppingBag, FileText, Wallet]`.
  - In the `t.features.items.map((f, i) => ...)` block, remove the `lead` logic (`const lead = i === 0 || i === 3;`) and stop passing `lead` to `FeatureCard` (omit the prop — it's optional).
  - Change the grid wrapper from `sm:grid-cols-2 lg:grid-cols-4` to `sm:grid-cols-2` only (4 items settle naturally into a 2x2 grid at `sm` and up, single column below).

- [ ] **Step 8: Shrink the "Etibar zolağı" marquee section's padding** from `py-8` to `py-6` (`LandingPage.tsx`, the `<section aria-label={t.features.eyebrow} className="border-y ... py-8 ...">` wrapping `<Marquee>`), per the design doc's "daha kompakt olsun".

- [ ] **Step 9: Run typecheck**

Run: `npm run typecheck`
Expected: no errors

- [ ] **Step 10: Run build**

Run: `npm run build`
Expected: succeeds, no ESLint unused-import/variable warnings

- [ ] **Step 11: Manual visual check** — run `npm run dev`, open the landing page in a desktop viewport and a 390px-wide mobile viewport (via the Browser pane's `resize_window` or equivalent), and confirm in this order, top to bottom: Hero → Etibar zolağı (marquee) → OrderStory → AI demo → İmkanlar (4 cards) → Necə işləyir → Qiymətlər → FAQ → Son çağırış. Confirm no section is empty, duplicated, or visually broken in either viewport, and that dark mode (toggle via the existing `ThemeToggle`) renders correctly on the new/moved sections.

- [ ] **Step 12: Commit**

```bash
git add src/components/landing/LandingPage.tsx
git commit -m "refactor: new landing page section order, add OrderStory, trim features to 4"
```

---

## Task 5: Reorder header navigation to match the new visual order

**Files:**
- Modify: `src/components/landing/Header.tsx:29-35`

**Interfaces:**
- Consumes: no interface change — same `items` array shape, just reordered.

- [ ] **Step 1: Reorder the `items` array** in `Header.tsx` from `[how, features, catalog, pricing, faq]` to `[features, how, catalog, pricing, faq]`, matching the new visual order where "İmkanlar" now appears above "Necə işləyir" on the page.

- [ ] **Step 2: Manual check** — on the rebuilt dev server, click each header nav link (desktop and the mobile hamburger menu) and confirm each scrolls to the correct section in its new position.

- [ ] **Step 3: Run typecheck and build**

Run: `npm run typecheck && npm run build`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add src/components/landing/Header.tsx
git commit -m "fix: reorder header nav links to match new landing section order"
```

---

## Task 6: Branch, push, open PR

**Files:** none (git/GitHub operations only)

- [ ] **Step 1: Confirm all prior commits are on a feature branch**, not `main` (e.g. `claude/landing-redesign-v2`, created before Task 1's first commit — if work happened on `main` by mistake, create the branch now from the current commit and do not push to `main` directly).

- [ ] **Step 2: Push the branch**

Run: `git push -u origin <branch-name>`

- [ ] **Step 3: Open a pull request** against `main` (e.g. via `gh pr create`) summarizing the section reorder, the new `OrderStory` section, and the 4-locale content changes, for the project owner to review before merging (Render auto-deploys on merge to `main`).
