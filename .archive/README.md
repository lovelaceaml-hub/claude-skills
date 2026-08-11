# Reviewed skill archive

These 11 skills left active discovery in Section 9 of the Agent Lanes overhaul on August 10, 2026. They are preserved in the private `claude-skills` repository; nothing here is deleted history.

- Merged into current authorities: `building-apps-for-anthony`, `codex-handoff`
- Superseded design/build helpers: `design-md`, `enhance-prompt`, `taste-design`, `stitch-loop`, `react-vite-dashboard`, `remotion`, `shadcn-ui`, `stitch-react-components`, `stitch-react-native`

The stable local alias is `/Users/anthony/.claude/skills-archive/`. Archived skills must not be linked into active discovery roots.

## Restore one skill

1. Review why the current authority no longer covers the need.
2. Move the selected directory from `/Users/anthony/.claude/skills/.archive/<name>` to `/Users/anthony/.claude/skills/<name>`.
3. Recreate symlinks to the active directory in all four roots:
   - `/Users/anthony/Projects/.agents/skills/<name>`
   - `/Users/anthony/.agents/skills/<name>`
   - `/Users/anthony/Projects/plaud-workflow/.agents/skills/<name>`
   - `/Users/anthony/.gemini/config/skills/<name>`
4. Run `/Users/anthony/.claude/scripts/audit-ai-system.sh`, inspect the diff, commit, and push the private skill repository.

Restore only one reviewed skill at a time. Never copy it into a discovery root.
