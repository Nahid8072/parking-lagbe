# UI, animation and audit guide

The website is tested first by real people in phone browsers. It should feel like an app: quick, calm and easy to use with one hand. Usability comes before decoration.

Read Part 1 before building any screen. Follow Part 2 when the user says "run the UI audit" and in Step 12.

---

# Part 1: Rules for every screen

## 1.1 Layout

- Design at 360 px wide first, then widen. Nothing may break at 320 px.
- One spacing scale: 4, 8, 12, 16, 24, 32. Page side padding is 16 on phones and 24 from 768 px.
- Up to 767 px: one column with bottom tabs. From 768 px: two columns where it helps. From 1024 px: sidebar, and content no wider than about 1200 px.
- Never use `100vh`. On phones it is taller than the visible area. Use a flexible layout, or `100dvh` where a fixed height is needed, such as the map.
- Every bar fixed to the bottom adds the safe-area inset to its padding, using `useSafeAreaInsets()`. The page adds the same height at its end, so the last item can always be reached.
- Never show two fixed bars at the bottom. On garage details and booking, the booking bar replaces the tabs.
- Long names and addresses wrap to two lines, then end with an ellipsis. Prices, times and statuses are never cut.
- Test with long text: `Bashundhara Residential Area Block D Underground Parking`.

Layers, from low to high, as named constants in `theme.ts`: page 0, sticky header 10, bottom bar 20, sheet and its backdrop 30, dialog 40, toast 50. No other z-index values.

## 1.2 Touch and input

- Every control is at least 44 × 44 px, with 8 px between neighbours. A small icon gets padding, not a bigger icon.
- The main action sits in the lower half of the screen, full width on phones.
- Nothing depends on hover.
- Input text is 16 px or larger, or iOS zooms the page. Never block zooming to avoid this.
- Set the right keyboard and autofill: `email`, `tel`, `numeric`, `current-password`, `new-password`.
- When the keyboard opens, the active field and its error stay visible.
- Show errors next to the field, in the words of PRD 26. Keep what the user typed.
- For date and time, offer quick choices first (Now, In 1 hour, Tomorrow; 1, 2, 3 hours), then large selectable times. Times go in steps of 30 minutes.

## 1.3 Sheets, dialogs and the map

- Sheet on phones, centred dialog from 768 px. One shared component for both.
- While open: the page behind does not scroll, focus stays inside, and Escape, the backdrop, a close button and the browser's Back button all close it. Focus then returns to where it was.
- At most 90% of the visible height. The content scrolls and the action stays visible.
- Dragging down closes a sheet only when it starts on the handle or when the content is at the top. A visible close button is always there too.
- The map moves with one finger on its own screen. A small map inside a scrolling page must not trap scrolling: show a still preview that opens the full map.
- A sheet never covers the selected pin. Move the map so the pin stays in view.

## 1.4 Colour, type and depth

Colours come from PRD 22.2 and live only in `theme.ts`. Three of them are too light for text on white, so text uses a darker partner:

| Use | Fill, icon, border | Text on white |
| --- | --- | --- |
| Primary | `#7C3AED` | `#7C3AED` (5.7:1) |
| Available, success | `#16A34A` | `#15803D` (5.0:1). The original is 3.3:1. |
| Full, error | `#DC2626` | `#B91C1C` (6.5:1) |
| Pending, warning | `#D97706` | `#B45309` (5.0:1). The original is 3.2:1. |
| Violet, lavender | `#8B5CF6`, `#C4B5FD` | Decoration only, never text |

On a light lavender `#EDE9FE` background, use only the main text colour or deep purple `#5B21B6`.

- One font family, at most three weights, and the sizes in PRD 22.4. Include the ৳ sign in the font files.
- One card style: white, 16 px corners, a thin border **or** a soft shadow, never both.
- Gradients only on the home header and promotional areas. No blur effects.
- Status is always text plus icon plus colour.

## 1.5 What each key screen must do

| Screen | Must be true on a phone |
| --- | --- |
| Home | Search is the first thing visible. Active booking or unpaid booking comes next, if there is one. |
| Search and map | The chosen period is always visible. A switch between List and Map. **Open on the list**: it loads faster, and each new map is billed. |
| Garage card | Price per hour, spaces left and distance readable at a glance, without opening the card |
| Garage details | Photo, price, availability, hours and address before scrolling far. Booking bar fixed at the bottom. |
| Booking bar | Total on the left, one button on the right. It never hides text. |
| Date and time | Usable with a thumb. Closed and full times are shown as unavailable, with the reason. |
| Confirmation | Status, time left to pay, address, directions, and what to do next |
| Bottom tabs | Icon and label, clear active state, unread dot. Tapping the active tab scrolls to the top. |
| Profile and settings | Plain list. Sign out and delete account are separated from the rest. |
| Owner dashboard | What needs action today comes first, then numbers |
| Garage form | Short steps with progress. Entries survive a reload. |

## 1.6 Loading, empty and error

- Show a skeleton with the same size and shape as the real content, so nothing jumps. Mark the area `aria-busy="true"` while it loads. The automatic audit waits for this.
- For waits under about 300 ms, show nothing.
- Buttons keep their width while working, show progress, and ignore a second tap.
- Empty states say what is missing and offer one action: "No bookings yet" with **Find parking**.
- Error states say what happened and offer **Try again**. Losing the connection shows a bar and keeps the loaded content.
- Images have a fixed ratio and a soft placeholder colour.

## 1.7 Animation

Animation explains a change. If it explains nothing, leave it out.

| Movement | Time | Curve |
| --- | --- | --- |
| Button press: scale to 0.97 | 100 ms | ease-out |
| Colour, tab indicator, chip | 150 ms | ease-out |
| Page content fades in, moving up 8 px | 200 ms | ease-out |
| Sheet or dialog opens | 250 ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Sheet or dialog closes | 180 ms | ease-in |
| Map pin selected: scale to 1.15 | 150 ms | ease-out |
| Booking confirmed: tick draws once | 400 ms | ease-out |

- Animate only `transform` and `opacity`. Never width, height, top, margin or shadow.
- Nothing lasts longer than 400 ms, except the skeleton shimmer.
- Never delay a tap or the first content for an animation. Lists do not animate item by item.
- No parallax, no bouncing, no endless decoration.
- With reduced motion on, content appears at once. The base file `+html.tsx` handles CSS. Check `useReducedMotion()` for anything driven by JavaScript.
- Use CSS transitions or the Reanimated library that Expo already includes. Do not add another animation library.

## 1.8 Speed

Target: a mid-range Android phone on slow mobile data.

| Measure | Target |
| --- | --- |
| Largest content visible, Lighthouse mobile, home and search list | Under 2.5 s, and never over 4 s |
| Layout shift | Under 0.1 |
| Response to a tap | Under 200 ms |
| JavaScript for the first page, compressed | Under 550 KB. Record it at every step. |
| Garage photo in a list | Under 60 KB |

A nearly empty Expo web build with this project's libraries measured about 515 KB, so there is little room to add packages.

- The map code loads only when the map opens. Check that it is not in the first page's files.
- Upload one large and one small version of each garage photo. Lists use the small one. Photos below the screen load lazily.
- Use a virtualised list when more than about 30 items can appear.
- Wait 300 ms after typing and 400 ms after the map stops before searching. Cancel the older request.
- Do not fetch again what TanStack Query already has. Keep `staleTime` at 30 seconds for search and 1 hour for amenities.
- Remove every listener, timer and subscription when a screen closes.
- The React Compiler is on in the template. Do not add `memo` or `useMemo` without a measurement.

---

# Part 2: The audit

Acts as a senior mobile UI and UX engineer: inspect the real pages, **fix what is wrong**, and report honestly.

- "Run the UI audit" covers every built page.
- "Run the UI audit on the booking page" covers that page.
- Every build step ends with the quick version for the pages it touched.

## 2.1 Sizes

| Kind | Sizes |
| --- | --- |
| Phones | 320×568, 360×800, 375×667, 390×844, 393×852, 412×915 |
| Tablets | 768×1024, 820×1180, 1024×768 |
| Desktop | 1366×768, 1440×900 |

## 2.2 Steps

1. **Prepare.** Run the production build, not the development server: `npx expo export -p web`, then `npx expo serve`. Use test data with long names, no photo, a full garage, many bookings and an empty account.
2. **Before.** Run the automatic check. Copy its screenshots from `app/e2e/shots/` to `app/e2e/shots-before/`.

   ```bash
   cd app
   WEB_URL=http://localhost:<port> npx playwright test audit
   ```

   PowerShell: `$env:WEB_URL='http://localhost:<port>'; npx playwright test audit`

   It covers all 11 sizes and finds sideways scrolling, content outside the screen, cut-off text, stretched images, small touch targets, inputs that make iOS zoom, controls hidden behind bars, layout shift, script errors and serious accessibility faults.
3. **Look.** Open the screenshots and judge what a machine cannot: alignment, spacing, hierarchy, consistency, empty space, and whether price and availability stand out. Look at every page at 320, 390, 768 and 1366 at least.
4. **Use it.** In a browser, at 390×844 with touch on, go through: search, map, garage, booking, payment page, cancel, and the owner's garage form. Open and close every sheet. Check the open sheet, the open keyboard, loading, empty, error and offline.
5. **Read the code** for what cannot be seen: listeners not removed, needless re-renders, hard-coded colours, sizes or z-index.
6. **Fix**, most harmful first: blocks a booking, then hides content, then hard to use, then looks wrong. Fix a shared component rather than each page.
7. **After.** Run the automatic check, the type check, lint, the build and the functional tests again.
8. **Report** in `docs/UI_AUDIT.md`, using 2.5.

Never make the checker pass by weakening it or by hiding elements from it.

## 2.3 Check on every page

- [ ] No sideways scrolling, overflow, overlap or control outside the screen
- [ ] Images keep their proportions, cards line up
- [ ] Even padding, no large empty areas, one set of type sizes
- [ ] Touch targets 44 × 44, main action within thumb reach
- [ ] Fixed bars cover nothing, safe areas respected, layers in the right order
- [ ] Map height correct, map and sheet gestures do not fight
- [ ] Sheets and dialogs fit, scroll inside, and lock the page behind
- [ ] Inputs do not zoom on iOS
- [ ] Back button, links and tabs all go where expected
- [ ] No excess borders or shadows
- [ ] Animations short, and absent with reduced motion
- [ ] Skeletons match the content, nothing jumps
- [ ] Good empty, error and offline states
- [ ] Usable with keyboard only on desktop

## 2.4 Must still work afterwards

Sign-in, Supabase connection, map, garage search, location, booking rules, payment, owner management, reviews and notifications. Run the tests for these, not only a look.

## 2.5 Report

Put the newest report at the top of `docs/UI_AUDIT.md`:

```text
## Audit YYYY-MM-DD, commit
Pages inspected:
Sizes tested:            automatic / looked at by eye / used by hand
Browsers:                which engine, and whether a real phone was used
Problems found:          page, size, problem, how serious
Problems fixed:          what changed
Files changed:
Remaining limits:        what is still wrong or was not checked, and why
Speed:                   before and after, with numbers
Accessibility:           before and after
Functional tests:        what ran, and the result
Build, types and lint:   result
```

**Claim only what was really done.** A browser window at 390×844 is not an iPhone. If no real phone was used, say so.
