# Design system rules

When a redesign loses familiar behavior, test the interaction contract separately
from the visual system. Use the product's own tokens and accessible components.
The order-management case below illustrates this process. Its palette, layout,
dependencies and timings belong to that product alone.

**Reproduction.** Open the old and new forms with the same data. Record when a
save starts, what a keyboard user can activate and where errors appear. Repeat
with a slow request and an invalid code. Compare those observations before
comparing screenshots. A visual diff cannot detect a lost autosave.

## 1. Two things, kept separate

A team wanted four surfaces (staff, suppliers, customers and tools) to share one
visual system. Their first attempt ignored the original interactions and produced
a generic dashboard. Their second copied the old dark card, black background,
26px radius and fills. Both missed the purpose of the reference.

The useful specification was a 450 ms autosave debounce, six-cell code entry
with automatic submission, a 30-second resend timer, clickable rows, field-level
errors and loading states naming the pending action. A regression test can type
twice within 450 ms and verify a single save with the latest value after typing
stops. For code entry, verify one submission on completion, including paste.
Check server-side resend enforcement separately.

<a id="2-where-the-brand-colours-come-from"></a>

### Worked example of a brand palette

The original stylesheet supplied the following values.

| Token | Legacy source | Value |
|---|---|---|
| **RS Indigo** | `--rs-brand` | `#241A8F` → `oklch(33.3% 0.179 274.4)` |
| **RS Cyan** | `--accent` | `#58D6FF` → `oklch(82.2% 0.124 223)` |
| Dark ground | page background | `#050914` |
| Dark card | panel background | `#0D162B` |
| Typeface | `font-family` | **Inter** |

The redesign replaced default slate neutrals with a low-chroma ramp near hue 265.

<a id="how-the-oms-uses-them-differently"></a>
### Same palette, different composition

| Original | Redesign |
|---|---|
| A centred card floating on black | An editorial split: a deep indigo field against a quiet form column |
| Heavy borders and fills on every control | Rules and baselines to separate controls |
| Boxed input cells for the code | Six numerals on rules, with a caret and a lift on fill |
| Two competing tab boxes | One segmented control with a sliding indicator |
| No background detail | Subtle brand texture in the background |

Same palette, same typeface, same interaction. Different composition.

---

## 2. Colour

### Roles, not shades

Example semantic tokens for the four surfaces follow. Test each role in context.

| Token | Use for |
|---|---|
| `background` / `foreground` | The page and its default text |
| `card` | Any raised surface: panels, dialogs, popovers |
| `primary` | The single most important action on a screen. **One per view.** |
| `secondary` | Supporting actions |
| `muted` / `muted-foreground` | Table zebra, labels, secondary text, disabled states |
| `accent` | Highlight and focus only — never a large fill |
| `border` / `input` / `ring` | Structure and focus |
| `success` `warning` `destructive` | **State only.** Never decoration. |

### The two brand colours behave differently

The original design used indigo for actions and cyan for highlights. Calculated
against opaque white with the [WCAG relative luminance formula](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html),
the sRGB samples `#241A8F` and `#58D6FF` give approximately 12.97:1 and 1.68:1.
OKLCH lightness alone cannot determine contrast. Check the actual rendered pair,
including opacity, adjacent surfaces and interaction states. For normal text target
at least 4.5:1 at AA. For [required non-text indicators](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
check 3:1 against adjacent colors. Cyan alone on white fails both.

Dark mode used `oklch(64% 0.17 272)`, a nearby hue. Adjust the palette when
necessary for accessibility. These are project samples, checked 17 December 2026.

### Semantic colour is information

A green badge means something succeeded. A red one means something failed. If colour is not
carrying information, it should not be there. Colour is also never the *only* signal —
pair it with an icon or text, because a meaningful share of users cannot distinguish red
from green.

---

## 3. Typography

The example used Inter with system fallbacks and a separate monospace role.

| Role | Size | Weight |
|---|---|---|
| Page title | `text-lg` | 600 |
| Section / card title | `text-xs` uppercase, tracked | 500 |
| Body & table cells | `text-sm` | 400 |
| Secondary / labels | `text-sm` muted | 400 |
| Metadata, code, IDs | `text-xs` mono | 400 |

`font-variant-numeric: tabular-nums` is set globally so quantities and money align in
columns. This matters constantly in an OMS — `Sewing 12/14` sits in a table next to a
hundred other numbers.

The team capped headings at `text-lg` to leave room for operational data.

## 4. Space, density and shape

The desktop layout used 32px controls, `px-4 py-3` for cards, `px-4 py-2.5`
for cells, spacing steps 2, 3, 4, 6 and 8 and a 0.375rem base radius with
derived variants. Test density with real text, zoom, keyboard and touch input
before adopting these values.

### Elevation

**Borders do the work. Shadows generally do not exist.** A `1px` border against a slightly
different surface is enough separation. Reserve shadow for genuinely floating layers —
dropdowns, dialogs, popovers — and keep it subtle.

---

## 5. Components

Map a component library's tokens to the shared theme, then verify dialogs,
menus and tables on each surface. An example React stack follows.

| Need | Use |
|---|---|
| Tables, sorting, filtering | **TanStack Table** + shadcn table |
| Icons | **Lucide**, one family, `size-4` default |
| Forms & validation | shadcn form + **Zod** (the same schemas the API validates with) |
| Dialogs, menus, tooltips | shadcn with Radix primitives, tested for focus and keyboard behavior |
| Charts, if ever needed | one charting library, chosen once |

A shared component prevented each team from implementing its own modal,
toast or input behavior. Check focus restoration after closing a dialog and
the visibility of validation errors when switching themes.

## 6. Dark mode

Both themes are first-class — vendors update production from phones in poorly lit
warehouses; staff work long sessions.

Implemented as a `.dark` class on `<html>`, following the OS by default. Every token has a
dark value. **If you write a colour that only works in one theme, it is a bug.**

---

## 7. What this system does not look like

The example product excluded the following treatments in design review.

- ❌ Gradient hero sections, or gradients used because they look "modern"
- ❌ Glassmorphism, blur, floating blobs, decorative SVG waves
- ❌ Everything wrapped in a card; cards nested inside cards
- ❌ An icon on every button and every section heading
- ❌ Fabricated metrics or fake avatars to make a screen look populated
- ❌ Five border radii, excessive shadows, pill-shaped everything
- ❌ Oversized headings with vague marketing copy
- ❌ Hand-drawn SVG illustrations

**Show real data or show nothing.** An empty state that says "No vendors yet" is honest and
useful. A dashboard of invented numbers is neither.

---

## 8. Writing

Interface copy is plain and specific.

- Buttons say what happens: **Create vendor**, not *Submit*.
- Errors say what went wrong and what to do next.
- Empty states explain what would appear and how to get one.
- No exclamation marks. No "Oops!". No congratulating the user for routine work.
- Vendor-facing copy avoids internal jargon — vendors are not staff and never see internal
  pricing.

---

## 9. Accessibility

Test the assembled screens. These are project targets. Apply
[WCAG 2.2](https://www.w3.org/TR/WCAG22/) criteria and exceptions to each context:

- Text contrast **≥ 4.5:1**; UI boundaries ≥ 3:1. This is why cyan is not a light-mode text colour.
- Every interactive element is keyboard reachable, with the single global focus ring.
- Icon-only buttons carry an accessible label.
- Colour is never the only carrier of meaning.
- Respect `prefers-reduced-motion`. Motion is functional — it shows where something came
  from — never ornamental.

---

## 10. Adding a screen: the checklist

- [ ] Every colour comes from a token. No hex values in the component.
- [ ] Components reuse the shared library or document an unmet need.
- [ ] Icons follow the existing family, weight and size.
- [ ] Spacing uses the scale. Density matches the rest of the system.
- [ ] Works in light **and** dark.
- [ ] Keyboard navigable; focus visible.
- [ ] Real data or an honest empty state.
- [ ] Styling follows the product’s own design constraints.

## Full width — no side margins
A centered page wrapper on just one portal introduced large side margins while
the rest of the application used the available width. Compare page gutters at
the same viewport, especially with the sidebar collapsed. Wide tables benefit
from the space. Limit the measure of prose, forms or chat bubbles independently.
