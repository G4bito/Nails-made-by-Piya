# Nails Made by Piya

Use Node 24 and npm. From this directory run `npm.cmd ci` and `npm.cmd run dev -- --host 127.0.0.1`. Open http://127.0.0.1:5173/ and use the same browser profile and origin for management. On other shells use npm in place of npm.cmd.

## Local owner demo

Open http://127.0.0.1:5173/admin/login and choose **Open local demo**. The form only demonstrates validation. No credentials are required or sent. The session flag is a UI convenience with no security guarantee. The admin interface is disabled in the production build.

Select **Upload**, choose one or more images, add a title and publish or save a draft. Drag handles reorder items. Use **Appearance** to order slides, select features, adjust timing. Empty slide and featured selections fall back to published works. The gallery remembers a visitor's layout on this device.

The default portfolio includes 195 photos grouped into 104 entries across six collections. The 56 selected photos in public/originals take priority. The 139 additional photos in public/sets retain any existing watermarks. Source filenames and import tools are kept locally. Titles and tags are editable interpretations of the images. Creation dates are left blank where unknown. The original demo is excluded from the default archive. IndexedDB stores uploads as blobs alongside thumbnail versions. Clearing site data resets this browser's archive and removes local uploads. Keep original photos separately. Share links require the same catalog on the receiving device.

## Checks

- `npm.cmd run lint` runs ESLint on src.
- `npm.cmd run build` runs TypeScript and builds dist.
- With the dev server on 127.0.0.1 port 5173 and Chrome installed, `node qa.mjs` uses an ephemeral Playwright profile and saves screenshots in qa. `node qa.mjs --admin` runs the management checks alone.

## Backend migration

Replace local repository calls in src/model.ts with Supabase queries and Storage reads. Split works, categories, collections, ordered memberships, media and appearance into tables. Use stable IDs and unique slugs. Put originals and thumbnails in Storage, with published access enforced for each asset. Replace the development session flag with Supabase Auth and restrict mutations and draft data to the owner with database and storage policies. Public reads should return only published works and visible collections. Configure SPA fallback to index.html on the eventual host for deep links. No cloud resources are connected.

