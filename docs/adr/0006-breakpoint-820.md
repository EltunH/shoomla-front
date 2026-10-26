# 0006 - Mobile breakpoint at 820px

- Status: accepted (2026-10-26)
- Context: the prototype switches layout with JS `isMobile = vw < 820`.
- Decision: Tailwind `md` breakpoint redefined to 820px in `src/app/styles.css`; layout switches only with CSS
  (no JS media queries for layout).
- Why: matches the prototype exactly; CSS switching avoids layout flashes and keeps components free of viewport state.
