# Claude Code prompt — ACL prehab block, redesign A "Scoreboard", gym locker (2026-11-26)

Paste everything below into a new Claude Code session opened in `C:\Hybrid21`.

---

You are continuing **Hybrid 21** (`C:\Hybrid21`, see `CLAUDE.md`). The owner's goals changed: the half-marathon is cancelled after a **partial ACL tear** (same knee that was already "under watch"; meniscus and collateral ligaments intact; surgery is needed but has no date). The plan becomes an open-ended **strength + knee prehab** plan, the app gets a **full visual redesign**, and one small feature (**gym locker number**). Work in phases, show each phase at 390 px before continuing, and ask whenever something is unclear (as `CLAUDE.md` section 0 says).

**Design fidelity: 1:1.** The design rules and handoff files left in the project are the source of truth and must be followed **one to one**:
- `docs/design-previews/README.md`;
- blend **A · Scoreboard** in `docs/design-previews/styles-v2.html` (CSS in `styles-v2.src.html`, classes `.A …`);
- the logo and icon SVGs;
- this prompt.

Rules:
- Take colors, fonts, sizes, weights, radii, spacing, stripe proportions, shadows and glass values from those files exactly.
- Do not "improve", reinterpret, swap components for native or shadcn defaults when that changes the look, or add colors, fonts or decoration.
- Where the previews do not cover a screen, extend the same rules and **ask the owner** before inventing anything new. Show each redesigned screen next to the preview at 390 px.
- The impeccable/ponytail rules in the global `CLAUDE.md` apply: no self-initiated visual changes.

Ground rules that still apply: past logs are never changed; the plan is read-only in the UI; color is never the only signal; WCAG AA; 44 px targets; 16 px inputs; `prefers-reduced-motion`; no plan auto-rewrite from logs; one Google Calendar event per session, synced only after a preview the owner approves.

Git: this is the owner's **private** project. Remote is `https://github.com/anandojrio/hybrid-21.git`; commit identity is the global private one (`matijaanikolic@gmail.com`). Never set the work email or the `github-totalturn` SSH alias here. Commit only when the owner asks.

## Phase 1 — Plan data

### Structure

- The plan no longer ends on race day. Keep weeks 1–9 and every logged session as history. From **2026-11-26 (today)** onward, every planned session of the old plan (runs, long runs, race, FULL A/B, optional Thursday hockey, Sunday hockey, MOB) is **removed** and replaced by the sessions below. Today's unlogged sessions (RUN 35 min, optional ICE) are removed too.
- New phase: **"Rebuild"** from 2026-11-27, then 4-week blocks. Generate rolling blocks through **Sunday 2027-04-18**. Keep the end date in one constant so it can be extended when the surgery date is known. Week numbering continues from the old plan or restarts per block, whichever is simpler to show: propose it to the owner first.
- Remove the race from the app: no RACE session, no race countdown, no race marker in Plan. Historic data stays.
- Hockey is **paused**: no regular ICE sessions. The only ICE sessions are the test skates and the championship below.

### New and reused session types

- **`bike`** (new, badge **BIKE**, Lucide `Bike`): home trainer. Fields: duration (required), avg HR, RPE, knee pain during/after (0–10), notes. Coaching rules: stay seated, cadence 80–90, saddle high enough that the knee stays slightly bent at the bottom (raise it 1–2 cm if the top of the stroke pinches), stop if knee pain goes above 2/10.
- **`leg`** gets two new templates, **`leg-k-a`** and **`leg-k-b`**, titled "Leg Strength — Knee A/B" (badge stays LEG).
- **`run`** is used only for walk–jog tests, with the run form.
- **`ice`**: test skates and the championship, one-tap completion as before.
- `push`, `pull`, `mob` reuse the existing templates unchanged (the owner wants his old PUSH/PULL exercises).

### LEG-K templates

Warm-up for both: bike 8 min easy; knee-to-wall ankle rocks 8/side; adductor rock-backs 8/side; bodyweight box squat × 8.

**LEG-K A**
1. Squat: weeks 1–2 **goblet box squat** 3 × 8–10 at RIR 3; from week 3 **back squat to a box/parallel** 3 × 5–8 at RIR 3 (start near 60 kg), 3 s lowering, depth only within pain-free flexion.
2. **Leg press** 3 × 10–12 at RIR 2–3, depth within pain-free flexion.
3. Seated leg curl 3 × 8–12 at RIR 2.
4. Seated calf raise 3 × 8–12.
5. Adductor machine 2 × 10–15.
6. Side plank 2 × 25–40 s/side.

**LEG-K B**
1. Romanian deadlift 3 × 6–8 at RIR 2–3 (start near 40–45 kg).
2. **Step-up** to a low box 2 × 8/leg; becomes reverse lunge only after 2–3 symptom-free weeks (alternative, never automatic).
3. **Leg extension, 90–45° only** 2 × 12–15 (optional).
4. **Hip thrust** 3 × 8–12 at RIR 2.
5. Seated leg curl 2 × 10–12.
6. **Hip abduction machine** 2 × 12–15.

Library entries for every new exercise (goblet box squat, leg press, step-up, leg extension 90–45°, hip thrust, hip abduction machine, heel slides, wall slides, quad sets), each with the "why" for the knee:
- closed-chain squat and press: hamstrings co-contract, so less ACL load;
- leg extension: ACL strain is highest in the last 0–40°, so stop at 45°;
- hamstrings: they pull the tibia back like the ACL does;
- glutes and hip abductors: they resist knee valgus.

Sources: Fleming et al. 1998 (`https://pubmed.ncbi.nlm.nih.gov/7726347/`), `https://pmc.ncbi.nlm.nih.gov/articles/PMC5010130`.

**Knee routine** (Library item, not a session): heel slides 2 × 10, wall slides 2 × 10, quad sets 2 × 10, twice a day, to tension, never to pain. Mention it in the coaching note of every LEG-K and BIKE session.

### Loads

- Week 0 and week 1: PUSH/PULL at about 60% of old loads, RIR 3–4.
- From week 2: RIR 2–3.
- Deload weeks: about 2/3 of the sets at RIR 3.
- MOB alternates Core A/B on the Wednesday bike day; 90/90 transitions only to the comfortable range.

### Dated sessions

| Date | Sessions |
|---|---|
| Fri 2026-11-27 | BIKE 30 min **test**: 5 easy, 20 at RPE 3–4, 5 easy. Next morning: check swelling and whether flexion is unchanged. |
| Sat 11-28 | rest |
| Sun 11-29 | BIKE 30 min easy (only if Friday's test caused no reaction) |
| Mon 11-30 | PUSH (light: bench 3 sets, the rest 2 sets) |
| Tue 12-01 | BIKE 30 min easy |
| Wed 12-02 | rest |
| Thu 12-03 | PULL (light, as Monday) |
| Fri 12-04 | BIKE 30 min |
| Sat 12-05 | BIKE 40 min |
| Sun 12-06 | rest |
| **Block 1 · week 1** Mon 12-07 – Sun 12-13 | Mon LEG-K A · Tue PUSH · Wed BIKE 35 + MOB A · Thu PULL · Fri rest · Sat BIKE 45 · **Sun 12-13 ICE test skate 1**: 20–30 min with knee brace, easy, no contact, no hard stops or sharp turns |
| Week 2 · 12-14 – 12-20 | Mon LEG-K A · Tue PUSH · Wed BIKE 40 + MOB B · Thu PULL · Fri rest · Sat BIKE 45–50 · **Sun 12-20 ICE test skate 2** (only if skate 1 caused no reaction) |
| Week 3 · 12-21 – 12-27 | Mon LEG-K A (back squat returns) · Tue PUSH · Wed BIKE 40 with 5 × 3 min at RPE 6–7 (2 min easy between) + MOB A · Thu PULL · Fri BIKE 30 easy or rest · **Sat LEG-K B** · Sun rest |
| Week 4 (deload) · 12-28 – 01-03 | Mon LEG-K A light · Tue PUSH light · Wed BIKE 30 easy + MOB B · **Thu 12-31 and Fri 01-01 rest** · Sat 01-02 PULL light · Sun rest |
| Week 5 · 01-04 – 01-10 | Mon LEG-K A · Tue PUSH · Wed BIKE 40 with 6 × 3 min at RPE 6–7 + MOB A · Thu PULL · **Fri 01-08 RUN test 1**: 10 × (1 min easy jog + 1 min walk), flat ground · Sat LEG-K B · **Sun 01-10 ICE test skate 3** (last check before the championship) |
| Week 6 (pre-championship) · 01-11 – 01-16 | Mon LEG-K A (2/3 sets, RIR 3) · Tue PUSH light · **Wed 01-13 BIKE 30 easy + RUN test 2** (same as test 1, only if test 1 caused no reaction) · Thu PULL light · Fri BIKE 20 easy · Sat rest |
| **Sun 01-17 – Sat 01-23** | Every day one **ICE** session titled "Ice Hockey", description **"IIHF Division IIB"** (the owner referees 5 games). No training. |
| Sun 01-24 | rest |

The rolling blocks start on **Monday 2027-01-25**.

**Rolling 4-week block from 2027-01-25:**
- Week 1 (3 gym days, about 90% loads): Mon LEG-K A · Tue PUSH · Wed BIKE 40 + MOB · Thu PULL · Fri RUN (progression) or BIKE · Sat BIKE 45–60 · Sun rest.
- Weeks 2–3 (4 gym days): as week 1, but Sat is LEG-K B and Wed gets 5–6 × 3 min bike intervals.
- Week 4: deload, 2/3 sets at RIR 3, run as in week 2.

**Run progression** (Fridays):
- Block 1: 10 × (1/1) · 8 × (2 min jog/1 min walk) · 6 × (3/1) · deload 8 × (2/1).
- Block 2: 5 × (4/1) · 4 × (5/1) · 20 min continuous easy · deload 15 min.
- Block 3: 25 · 30 · 30 min easy · deload 20.

Every run note says: only if the criteria hold, otherwise ride BIKE for the same time.

**Run-test criteria** (shown on every RUN session):
- no swelling;
- full extension;
- normal walking;
- flexion that does not limit you;
- at least 3 weeks of LEG-K without reaction;
- 10 single-leg box squats on the injured leg without the knee caving in and without pain.

### Coaching rules shown in the app (replace the knee rule)

- Reduce or stop and contact the doctor if knee pain goes above 2/10, the knee swells by next morning, gives way, locks, or loses full extension.
- No sports with cutting or pivoting (football, hockey games) until the surgeon decides. Ice only as the planned test skates and the championship, with the brace.
- Bike, gym and run tests: effort and symptoms beat the plan; the plan never adapts automatically.

### Tests and calendar

- Update `src/data/*.test.ts`: no race; new dates; Dec 31/Jan 1 empty; Jan 17–23 ICE with the IIHF description; first and last dates; stable IDs (`w..-day-type` style, never index-based).
- Calendar sync (section 19 of `CLAUDE.md`): run `npm run calendar:events -- --from 2026-11-26`. Then show the owner a preview: events to delete, to update and to create, counts and samples. After approval, delete the obsolete future events by their mapped IDs, create the new ones (titles like `BIKE · Bike 30 min`, `LEG · Leg Strength — Knee A`, `ICE · Ice Hockey`, `RUN · Walk–jog test`), and update `calendar/google-events.json`.

## Phase 2 — Gym locker number (owner request)

- On any day with a gym session (`leg`, `push`, `pull`, `full`), Today shows a **Gym locker** row. Tapping it opens the existing Animate UI popover with a numeric field (`inputMode="numeric"`, up to 4 characters, 16 px).
- Stored **per date** in Dexie, through a repository (new table, versioned migration). Shown in large League Gothic digits until the day ends. Editable and clearable. Included in JSON backup/restore. Not in CSV.
- Also visible on that day's gym session detail screen. Tests: save, edit, clear, backup round-trip.

## Phase 3 — Redesign, direction A "Scoreboard"

The source of truth is `docs/design-previews/` (read `README.md` there). It replaces the visual decisions in `CLAUDE.md` section 0: Cool White/Charcoal/Mint/Ocean palette, per-type colors, Mint tile nav and the old emblem colors. **Rewrite section 0 accordingly** and keep a pointer to the unchosen blends B/C/D for later.

- **Palette tokens:**
  - amber `#FFB001`, red `#CB0101`, navy `#1A2D72`, black `#000`;
  - page ground `#FFF3D9`, white surfaces, row dividers `#F0E2BE`.
  - Text pairs that pass AA: black or navy on amber, white on red, white or amber on navy. Red on navy and white on amber never carry text. Extend `src/styles/tokens.test.ts` to enforce this.
- **Red has one job:** today, the primary action, and the knee-pain rule.
- **Fonts:** self-host `fonts/ClashDisplay-Variable.woff2`, `LeagueGothic-Regular.woff2` (+ `-Condensed` if needed) and `ChunkFive-Regular.woff2` from `docs/design-previews/fonts/` into `src/assets/fonts/` with their licences. Preload the first two and add them to the PWA precache.
  - League Gothic: screen titles (uppercase, it is a caps display face) and every big number, with tabular figures.
  - Clash Display: section headings and labels.
  - System font: body, lists and all form inputs.
  - Chunk Five: not in the UI (reserved).
- **Layout (see `styles-v2.html`, blend A):**
  - navy hero with rounded bottom corners (28 px), date line, League Gothic title, and the brand stripe under it (amber 55%, red 23%, white);
  - week strip of white day cells, today outlined in red;
  - the main session block in amber with the big League Gothic number;
  - lists as white rounded groups;
  - session detail screens keep the hero pattern, tinted by the session family.
- **Session types as palette families** (replace per-type colors in `type-theme.ts` and the tokens):
  - Strength (`leg`, `full`, `push`, `pull`): navy, white icon.
  - Cardio (`bike`, `run`, `long`): amber, black icon.
  - Ice (`ice`, plus historic `soc`): black, amber icon.
  - Mobility (`mob`): navy outline.
  - Race (historic only): red.
  - Slug and icon always shown.
- **Status shapes:** planned = empty circle, completed = filled navy circle with a check, modified = half-filled amber circle, skipped = triangle. Always with an accessible label.
- **Bottom nav:** floating navy glass bar (`rgba(26,45,114,.8)`, blur 16 px), active tab an amber circle. Glass only on the nav and on floating controls, never on content. Provide an opaque fallback for Reduce Transparency, and keep the slide animation for the active tab.
- **Logo:**
  - App icon: **amber tile**, `docs/design-previews/app-icon-puck-amber.svg`. Use the small variant `app-icon-puck-amber-small.svg` for favicon and sizes ≤ 48 px. Use the SVGs as they are: do not redraw, re-space or re-center them. The maskable icon keeps the badge inside the safe zone.
  - Regenerate the icons with `npm run icons`.
  - In-app: recolor the emblem in `src/assets/logo-submark.svg` (green `#72F77A` → amber, blue `#4026F5` → navy on light surfaces; amber + red facets on navy).
  - Build the **scoreboard wordmark** (emblem + "HYBRID 21" in League Gothic on the brand stripe) for the Today hero and the Settings card.
  - Text in logo assets must be outlined paths, not font-dependent text.
- **Apple design review:** clone `https://github.com/dickwu/apple-design-skill` into `.claude/skills/apple-design` (documentation only; do not run its `scripts/`). Use it for a HIG review of tab bar, glass, typography, color and accessibility after the redesign, and fix what it finds.
- Charts keep the Stats rules from `CLAUDE.md` with new series colors: navy and amber, validated with the dataviz palette script.

## Phase 4 — Verify and hand back

- `npm run lint`, unit tests, Playwright journeys (update them for BIKE, LEG-K, the locker and the removed race), `npm run build`.
- Check 375/390/430 px for overflow and run the offline check.
- Screenshots at 390 px: Today (gym day with locker), Plan week with the championship, BIKE log form, LEG-K detail, Stats, Settings.
- Update `README.md` and `CLAUDE.md`.
- Ask before committing, before writing to Google Calendar, and before deploying to Vercel (`hybrid-21.vercel.app`, owner scope only).
