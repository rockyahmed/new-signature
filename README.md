# Email signature studio

Live site: https://rockyahmed.github.io/new-signature/

React + TypeScript + Vite. No backend: edits are kept in the visitor's own browser.

- `npm run dev` – run locally
- `npm run build` – production files in `dist/`

## Changing what every visitor sees

1. Open the site, press **Edit page**, and change wording, colors, logo, layouts and the signature.
2. Press **Export settings** to get `site-config.json`.
3. Put that file in `public/`, commit and push. The live site rebuilds itself. New visitors, and anyone who presses **Reset all**, start from it.

## Where things are

- `src/model.ts` – default content, types, storage, and checks on imported files
- `src/signature.ts` – the email HTML (one renderer for the preview, copy and export)
- `src/App.tsx` – the page; `src/ui.tsx` – editable text and icons; `src/styles.css` – styling
