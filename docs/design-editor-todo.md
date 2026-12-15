# Design Editor — TODO

What's left in the design editor (`src/features/design-editor`), from the audit on 2026-12-02.
Tick items off here as they land; keep the file paths current.

Status key: **Broken** = gives wrong results today · **Dummy** = UI with nothing behind it ·
**Mismatch** = wired up but misleading · **Feature** = missing capability.

## Done

- [x] **Uploaded images are stored on the server** (was: kept only in the browser tab, lost on
      reload, missing on issued certificates).
  - Backend: `workspace_asset` table, `POST /v1/assets` (bytes-checked PNG/JPG/safe SVG, 2 MB),
    `GET /v1/assets`, `GET /v1/assets/{id}/file`; designs reference uploads as `asset:<uuid>`;
    the renderer inlines them from the certificate's own workspace only.
  - Frontend: Uploads panel uploads to the API and lists "Your Uploads"; session-only warning removed.
- [x] **Undo / redo** with Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y (`editor-history.ts`,
      `hooks/use-undo-shortcuts.ts`). Covers elements, attributes, paper size and templates; a drag,
      typing or repeated nudges count as one step; selection isn't a step.
- [x] **Add Background Image** — picks an upload (or uploads one) and fits it over the page as
      a locked bottom layer; picking again replaces it.
- [x] **Removed** the Premium (gem) toolbar button and the "Premium feature" badges.
- [x] **QR Codes panel hidden for now** (`IS_QR_ENABLED` in `editor-sidebar.tsx`); existing QR
      elements still render and can be moved or deleted.
- [x] **Uploads can be deleted** (`DELETE /v1/assets/{id}`, migration `0013` adds
      `workspace_asset.archived_at`). The file is kept, so designs and certificates already using
      it still show it. The confirmation reads "Delete this image?" (file names can be any length).
      Renaming isn't needed.
- [x] **Script font matches in editor and export** — self-hosted Dancing Script
      (`@fontsource-variable/dancing-script`) in the frontend (`--font-script`) and embedded by the
      backend renderer (`libs/render/fonts.ts`).
- [x] **Elements strip arrows no longer bounce**; added a Prev arrow.
- [x] **New designs are created only by "Create Design Template"**, then autosave. Leaving
      `/designs/create` with edits asks first. See `create-design-action.tsx`.
- [x] **Workspace branding is saved** (was: logo and brand color lost on reload). The logo uses the
      same uploads as the editor; `GET`/`PUT /v1/workspace/branding`, migration `0014`.
- [x] **Toolbar Lock button** locks or unlocks the selected element.
- [x] **Date format per design** (Attributes panel), used by the preview and issued certificates
      (`shared/date-format.ts`; the backend has the same list in `libs/issuance/date-format.ts`).
- [x] **Preview uses the workspace's own issuer name and support email**; template values are
      samples you can edit in the preview.
- [x] **Custom attributes have a type**: text, date or email.
- [x] **Only the person who uploaded an image can delete it** (API and Uploads panel).
- [x] **Link buttons have `nativeButton={false}`**, across the app.
- [x] **Next-step dialog** only shows when the workspace has no certificate template yet.
- [x] **Branding shows on the public certificate page** (`features/verify`). The issuer portal and
      certificate emails don't exist yet; use the branding there when they do.
- [x] **Resizing a rotated element** follows its own axes and keeps the opposite corner in place.
- [x] **Shapes can be recolored** after placing (Elements-panel artwork; not uploads or template artwork).
- [x] **Next-step dialog has an illustration** (`certificate-illustration.tsx`).
- [x] **Uploads and gallery templates load as you scroll** (`GET /v1/assets` now has `offset` and a total).
- [x] **The editor carries on when a new design is first saved** (selection, panel, zoom, undo, latest edits).
- [x] **Background images are cropped to the page** instead of stretched, and follow the paper size.
- [x] **Text color can be changed, and elements can be grouped** to move together (Shift+click).
- [x] **Backgrounds can be deleted**, with their stored file unless something else uses it.
- [x] **Selecting text shows its formatting** (font, weight, size, color, bold, italic, underline, alignment, spacing).
- [x] **`[recipient.name]` is required**: on every blank design, can't be deleted, checked by the API.
- [x] **Alignment guides** appear (and snap) while dragging or resizing, with equal gaps measured.
- [x] **More text styles and combinations** for common certificate parts (dates, signatures, ID, issuer).
- [x] **Google Fonts**: searchable font list, also used on issued certificates.
- [x] **Background colors**: recolor template backgrounds, or give a blank page a color.

## Mismatches

- [x] **QR preview domain**: `qr.ts` builds the link from the app's own origin.

## Smaller issues

- [ ] **Old designs with session-only uploads** show "Image unavailable" for those images; the
      files never reached the server, so they must be re-uploaded.

## Open questions

- **QR codes:** hidden in the editor for now. Decide when to bring them back (and whether they're a
  paid feature, which would need a check in the API too).

## Suggested order

Nothing left that code can fix before v2.
