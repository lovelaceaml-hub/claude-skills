# App and website review

Use the project's own tools first. For a new project, use `skill/build-polished-apps/assets/page-review` in the private [App Design System](https://github.com/lovelaceaml-hub/app-design-system) and follow its review instructions. A previously approved direction can serve as the baseline. Keep product-specific content, branding and accounts with that product.

For a focused revision, use the intake and baseline from `design-pass`. Apply these checks to the affected states, shared components and widths. For material changes, start with a representative phone comparison and use a clickable preview for flow changes. A clear yes in chat covers the recorded revision and pattern across affected screens. Verify each screen and take any exception back to Anthony. Use the full inventory and viewport sweep when the scope calls for a comprehensive review.

## Inventory before styling

1. Identify the correct repository, host, environment and deployed version. Capture the current behavior before changing it. Reuse the same role, date, locale, state and synthetic content in both versions.
2. Inventory screens, tabs, dialogs, menus, forms, permissions, confirmations, long values, large lists, loading, empty, error, offline and recovery cases. Check the most crowded phone workflow first. Track each page and crucial decision state by a stable ID.
3. Measure how far the user must scroll, how many taps the main flow needs and how many useful rows are visible. Use the project's density goals. Save space by removing duplication and regrouping actions before shrinking text or touch targets.

## Make layouts predictable

- Use a shared type hierarchy and spacing scale. Start with 4, 8, 12, 16, 20, 24 and 32 CSS pixels when the project lacks tokens. Preserve established visual identity, theme and platform behavior.
- Use equal columns for equivalent decisions. Give a wide set of choices an intentional grid, compact selector or labeled menu. Four options usually fit as two pairs on phones. Place names and variable data outside fixed action labels. Use explicit breakpoints or container queries instead of accidental wrapping.
- Separate navigation, decisions, filtering and destructive actions. Place the primary action consistently. Preserve labels for consequential choices. Familiar utilities may use compact icons with accessible names, keyboard focus and tooltips. Keep confirmation, permissions and existing business logic intact.
- Aim for at least 44px touch boxes, 48px prominent submissions and 16 to 20px icons in 32 to 36px faces. Do not overlap hit areas. Grow rows for larger text. Switch the entire group to a deliberate stack if it cannot fit. Keep full names and titles reachable.
- Constrain forms and narrow text on desktop. Use additional columns or full-width tables where they aid comparison. Check headers, safe areas, footers, floating controls, soft keyboards and focus after scrolling.

## Compare, decide and revise

- Provide Before, Compare and After with an item picker, progress and short rationale. Fit two panes in portrait and landscape, with full-width alternatives. Keep the same state across view changes. Test phone, tablet and desktop, light and dark, enlarged text, crowded data and different permissions.
- Prefer an authorized, private phone-accessible HTTPS preview using fictional data. Use a clickable local preview on Anthony's Mac when that preview is unavailable. Keep production disconnected.
- Offer Approve & next, Adjust with a named target or point, notes and live visual alternatives where appropriate, skip, undo, reopen and a checklist. Adjustments are proposals. Apply them in the source, rebuild and review the affected items again.
- Prefer private sync and direct feedback lookup. Use a project-specific review workspace, verified reviewer access, least privilege and a separate version identifier. Sync existing local choices, show pending versus acknowledged writes, preserve offline edits and resolve competing edits explicitly. Check sign-in and readback without fabricating decisions. Keep local review and export available when sync is unavailable. Each browser signs in separately. Never publish records, grant credentials or authentication links.
- Read the current review using the owning project's documented reader before asking for a recap. Report only confirmed decisions for that version. Explain if another browser still has unsynced work. No automatic monitoring is implied.

## Verify and deliver

Test representative states at 320, 360, 375, 390, 393, 412, 430, 480, 568, 640, 641, 767, 768, 820, 899, 900, 1024, 1180, 1280, 1440 and 1920px for comprehensive review. Add widths just below, at and above actual breakpoints and any content-driven failures. Use Chromium, Firefox and WebKit plus real touch hardware when available. Use phone emulation when hardware is unavailable and record actual coverage. Check 200% text, zoom and reflow, contrast, focus, keyboard operation, reduced motion and transparency, gesture alternatives and save or validation shifts.

Check page and group overflow, unintended final rows, comparable heights and corners, hit-area intersections, clipped labels, obstructed actions and duplicate titles. Run the project's accessibility and fidelity checks, inspect actual screenshots and exercise the primary journeys. Fix findings at the source and recheck the original failures. Show the verified comparison and state untested cases. Freeze approved targets and record release status separately.
