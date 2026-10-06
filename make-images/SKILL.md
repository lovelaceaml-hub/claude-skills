---
name: make-images
description: Make an AI image (or a whole matching set) from inside any project, using Image Studio's `makeimg`, no new subscription, no API key. Use whenever Anthony asks for a picture, photo, graphic, or image in chat ("make me a picture of X", "generate an image for the deck", "I need a photo of Y for the site/doc/presentation"), or wants it turned into a slide deck, Word doc, PDF, web asset, or Canva-ready folder. Also use when he mentions Image Studio, makeimg, or an AI image library by name.
compatibility: "macOS, Anthony's Mac only"
---

# Make an image, from any project

`makeimg` is a global command (`~/Projects/image-studio`, symlinked onto PATH), run it directly with Bash from wherever this conversation already is. No `cd`,
no setup, no subscription or API key: it uses the ChatGPT and Google AI plans
Anthony already pays for.

**Do the work yourself, run the command, don't ask Anthony to.** He is not a
programmer; that's the whole point of this tool existing.

## One picture

```bash
makeimg "an open stone doorway at dawn" --name entrance --project passover-exhibition
```

- **`--project`**, the folder it's filed under. First check what already
  exists so a near-duplicate isn't created for the same thing:
  `ls ~/Pictures/AI\ Images/`. Reuse an existing name if one clearly matches;
  otherwise pick a short slug for what this is (the current project's folder
  name is usually right, e.g. `lv-zion`, `worship-duty-app`).
- **`--name`**, a short filename, e.g. `entrance`. If left off, it's built from
  the prompt, fine for a one-off, worse for finding it again later.
- Takes 15 to 30 seconds. It tries Codex first, falls back to Antigravity
  automatically, no engine choice to make.
- **`--variants 3`** gives three options to choose between before picking one.

After it finishes, **show Anthony the result in chat** with the Read tool
(`Read` on the printed path) rather than just naming the file, he should see
the picture immediately, not go find it in Finder.

## A whole matching set (a deck's worth of images, one shared style)

For more than a couple of images that need to look like they belong together, write a recipe instead of calling `makeimg` in a loop:

```bash
makeimg project recipes/my-set.yaml --dry-run   # see the plan first, free
makeimg project recipes/my-set.yaml             # make it
```

Full format and examples: `~/Projects/image-studio/docs/RECIPES.md`. It's
resumable, safe to re-run if it's interrupted or an engine runs out mid-set.

## Turning a set into something to actually hand someone

Once the images exist, deliver them, this never calls an engine, so it's
instant and never blocked by a rate limit:

```bash
makeimg deliver pptx --project passover-exhibition    # PowerPoint, full-bleed slides
makeimg deliver docx --project passover-exhibition    # Word booklet
makeimg deliver pdf  --project passover-exhibition    # PDF booklet
makeimg deliver web  --project passover-exhibition --out <app>/public/img
makeimg deliver dataurl --project passover-exhibition # inline images for a Claude artifact
makeimg deliver canva --project passover-exhibition   # a folder ready to drag into Canva
```

Full list and options: `~/Projects/image-studio/docs/DELIVERY.md`. (Canva has
no automatic upload, its connector exposes no tools, so that one prepares a
drag-and-drop folder, not a real upload.)

## Where things land

- **Library:** `~/Pictures/AI Images/<project>/<name>.png`, every image ever
  made, real filenames, nothing lost.
- **Ledger:** `~/Projects/image-studio/docs/ASSET-LEDGER.md`, every image's
  full prompt, engine, and date, updated automatically. Don't write to it by
  hand.
- **Contact sheet:** `makeimg catalog --project <name> --open` builds
  `catalog.html`, every image in a project with its prompt, on one page.

## If Anthony would rather click than ask

There is a local page, `makeimg app`, at <http://127.0.0.1:8770>, with the
prompt box, a set builder, a searchable gallery of everything he has made, and
buttons for the folder, PowerPoint, Word and PDF. Offer it when he says he
wants to browse what he has, or make several pictures himself.

**Don't start it for him from inside a task.** It blocks until Ctrl-C. Give him
the command. Details: `~/Projects/image-studio/docs/LOCAL-APP.md`.

## Videos and audio (media-studio MCP, Sep 25, 2026)

The `media-studio` MCP server (registered for Claude Code and Codex) adds
videos and audio beside pictures. Prefer its tools when they are loaded;
otherwise the commands `makevid` and `makeaudio` do the same from Bash.

- Videos: `make_video` / `animate_image` (Google Flow, about 10 Flow credits
  per 8-second clip at the cheapest model; max 4 per call, 8 per day). Files
  land in `~/Movies/AI Videos/<project>/`.
- Audio: `speak`, `sound_effect`, `make_music`, `transcribe`, `change_voice`
  (ElevenLabs credits; speech is about 1 credit per character). Files land in
  `~/Music/AI Audio/<project>/`. Never send confidential or patient audio.
- Long work returns a job id: poll `job_status`, never start the same
  spending call again. A Flow failure after create gives a `makevid fetch`
  line that files the video without paying twice.
- Free checks: `flow_credits`, `elevenlabs_credits`, `list_voices`.
- If Flow needs a sign-in, Anthony runs `makevid login` (plain Chrome opens;
  he signs in and quits it with Cmd+Q).
- Notes: `~/Projects/image-studio/docs/FLOW-NOTES.md`,
  `~/Projects/image-studio/docs/ELEVENLABS-NOTES.md`.

## Current engine state

Check `~/Projects/image-studio/docs/ENGINE-NOTES.md` for what's live right
now, it's kept current there rather than repeated here. As of this skill's
last edit: Antigravity makes images today in ~15s; Codex is rate-limited until
Aug 4, 2026 and falls back automatically in the meantime. If both engines are
ever down at once, `makeimg` says so plainly rather than hanging, there is no
offline fallback (Anthony decided against a local model).

## For Codex

Same commands, same tool, see
`~/Projects/image-studio/docs/CODEX-HANDOFF.md`.
