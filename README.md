# Afterlight

A Jekyll photo journal theme built into this site. Run `bundle install` and `bundle exec jekyll serve` to preview it locally.

Add entries in `_posts`. A post with a `photos` list opens in the full-screen viewer from the journal. Use one item for a single photo or several for a collection.

```yaml
---
title: The quiet valley
summary: Three views of the forest after dark.
photos:
  - src: /assets/photos/valley.jpg
    alt: Full moon above a dark forest valley
    caption: Moonlight traces the ridges of the Black Forest.
---
```

Use `media` in place of `photos` for video posts and mixed slideshows. Add `type: video` to a video entry and use `poster` for its preview image. Place photo entries in the same list in the order you want them shown.

```yaml
media:
  - type: video
    src: /assets/videos/11721-231759067.mp4
    poster: /assets/videos/11721-231759067.jpg
    alt: The moon seen through bare branches
    caption: Branches cross the moon as clouds pass.
```

For a text article, omit `photos` and `media` and write the article in Markdown below the front matter. Set `cover` for an optional feed thumbnail. Markdown images in the article open in the viewer, with the image title or alt text as a description. To display a caption on the article page too, use the photo include.

```liquid
{% include photo.html src="/assets/photos/woods.jpg" alt="Trees in a dark woodland" caption="The last of the light catches the trunks." %}
```

Photo credits are listed on the site's About page.

Set `image_cdn` in `_config.yml` to the base URL for photos, videos, and their preview images. The default `/assets/` serves them from the Jekyll site. With `https://photos.example.com/`, a post path like `/assets/photos/valley.jpg` loads from `https://photos.example.com/photos/valley.jpg`. Keep the `photos/` and `videos/` paths when uploading files to the CDN.

The GitHub Pages workflow reads the repository Actions variable `IMAGE_CDN` at build time. Both Markdown images and captioned photo includes follow this setting.

Manage categories in **Settings → Categories** in Sveltia or edit the `items` list in `_data/categories.yml`. Each item has a display name (`label`) and a unique key (`value`) stored as `section` in posts. Publish category changes before assigning new categories. The homepage follows the list order and adds All automatically.

To rename a category, change only its display name. Reassign posts before deleting a key. Posts without a section use `journal`. If their key is removed, posts still appear under All. The post's own `label` controls its thumbnail badge.

Set `booking_email` to your address and `booking_email_placeholder` to `false` in `_config.yml` to finalize the Contact page.

## Editing in Sveltia CMS

Open `/admin/` in a browser. For local editing, run `bundle exec jekyll serve`, visit `http://localhost:4000/admin/` in Chrome or Edge, choose **Work with Local Repository**, and select the project root. Local saves write files on disk. Use GitHub sign-in for the online draft and publishing workflow.

Choose **English originals** or **Croatian originals** to create or edit an entry. Pick a category and set the publication date. For a written article use the Article field and leave the slideshow lists empty. **Insert → Captioned photo** uses the site's CDN-aware photo include. **Pages** contains About and Contact. The optional booking email on Contact overrides the site default.

### Direct media uploads (Stage 2.1)

Direct uploads are optional. Until you configure the authorization Worker, the existing Sveltia picker stays active. The Worker issues short-lived [ImageKit upload credentials](https://imagekit.io/docs/integration/javascript). Photos and videos travel directly from the browser to ImageKit. Editors can still use **Media library** for existing assets.

#### One-time setup

1. Confirm the GitHub Actions variable `IMAGE_CDN` points to your public ImageKit delivery root, e.g. `https://ik.imagekit.io/your_id/afterlight/`. For a custom domain also set `imagekit_endpoint` in `_config.yml` to the corresponding ImageKit root. The uploader uses the folder after the ImageKit account ID. With this URL, photos, covers and posters go to `/afterlight/photos` and videos go to `/afterlight/videos`.
2. In `_workers/upload-auth/wrangler.toml`, set `EDITOR_ORIGIN` to the exact origin hosting the editor, including the scheme and any port. The default is `https://zoadev.com`. Omit `/admin/` and the trailing slash.
3. Get the public and private keys for this account from ImageKit's developer settings. Generate a separate high-entropy `UPLOAD_SECRET` with a password manager (at least 32 random ASCII characters). This shared passphrase authorizes uploads independently of GitHub. Give **only this passphrase** to trusted editors via a secure channel. Anyone with it can request upload grants. Rotate it when access changes.
4. With Node.js and npm installed, run the following in PowerShell or a terminal from the project root. Wrangler prompts for each value privately. The Worker rejects upload requests until all three [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/) are set.

```sh
cd _workers/upload-auth
npx wrangler login
npx wrangler deploy
npx wrangler secret put IMAGEKIT_PRIVATE_KEY
npx wrangler secret put IMAGEKIT_PUBLIC_KEY
npx wrangler secret put UPLOAD_SECRET
```

5. Copy the HTTPS Worker URL printed by Wrangler into the existing `upload_auth_url` setting in `_config.yml`, e.g. `upload_auth_url: "https://afterlight-upload-auth.your-account.workers.dev"`. Only the URL belongs there. Keep all secrets out of the site, GitHub and the browser code. Publish the site and reload `/admin/`. Clear the setting to return to the original picker.
6. Verify with a small draft. Upload a photo and a short MP4, select a poster, add alt text, reorder, save and reopen. Check that the draft contains `/assets/photos/…` and `/assets/videos/…`. An authorization network error usually means the Worker URL or editor origin is incorrect. A 503 indicates missing configuration or a short passphrase.

For local integration testing use a separate Worker with `EDITOR_ORIGIN` matching the local Jekyll origin, and set both the public delivery URL and Worker URL in a local Jekyll override. To run the Worker unit tests from the project root use `node --test _workers/upload-auth/worker.test.mjs` with Node 22.16 or newer.

#### Editing

- **Slideshow** accepts a batch of photos and videos dropped together or chosen from a file picker. **Photo collection** accepts stills. Use one list. The first upload after a page load prompts for the upload passphrase, held in memory until reload. Reload the tab after signing out on a shared device.
- Uploads run in selection order. A failure pauses the queue. Choose **Retry** or **Skip file**. Let the queue finish before saving or leaving. Removing a slide or discarding a draft does not delete uploaded files.
- Drag the ☰ handle or use the up and down buttons. Add alternative text and an optional caption. Upload a still for each video poster. For broad playback support use H.264 MP4. Files are uploaded as supplied, without transcoding.
- Use **Article cover** for a written post. In the rich text editor choose **Insert → Captioned photo** and drop a photo into the block. The ordinary Markdown image button still uses Sveltia’s standard picker.
- The upload UI lives in `admin/components/uploads.js`. The ImageKit adapter in `admin/providers/imagekit.js` returns the delivery URL. The editor converts it to a portable path on save. Sveltia's custom fields use a local Immutable.js 5.2.1 module (MIT) via the import map in `admin/index.html`. Check the mapped version when upgrading Sveltia.

### Photography workflow with the original ImageKit picker

1. Set **GitHub → Settings → Secrets and variables → Actions → Variables → IMAGE_CDN** to the public delivery root, for example `https://ik.imagekit.io/your_id/afterlight/`. Redeploy the site. The editor detects this domain and opens ImageKit by default. Keep existing files at the same relative paths, including the intro photo.
2. For a custom delivery domain, set `imagekit_endpoint` in `_config.yml` to the public ImageKit URL that the picker returns. Both roots must point to the same folder. This option also enables ImageKit during local development. To preview uploads on the local site, set `image_cdn` to the remote root too and restart Jekyll. With only `/assets/` configured, the CMS retains the local repository picker.
3. In **/admin/** open a post and choose **Slideshow → Add Slideshow**. Select **photo** or **video** to match the file. Choose **Browse → Open ImageKit**, sign in to the correct ImageKit account, and upload or select a file. Choose **Insert**. Use the `photos/` and `videos/` folders under the delivery root. Use browser-compatible video such as H.264 MP4.
4. Describe each item in **Alternative text** and optionally add a visible **Caption**. For video, select a still image in **Video poster**. The first slide supplies the grid thumbnail. A video without a poster uses the article cover if available.
5. Keep one item for a standalone post, or add more and drag them or use the up/down arrows to reorder. Existing **Photo collection** entries work the same way for stills. Use only one list per post. Edit order and files in the original language and translate the text separately.
6. Save a draft, reopen it to check the previews, then publish. ImageKit uploads happen immediately. Discarding a draft or removing a slide leaves the remote file in place.

The [ImageKit widget](https://sveltiacms.app/docs/media/imagekit) uses each editor’s ImageKit session. Give editors upload access and allow third-party cookies for the widget if sign-in fails. The original picker needs no API keys. GitHub sign-in remains separate.

The editor converts URLs beneath the configured roots to `/assets/…` on save and expands them for previews. Unrelated external URLs stay absolute. To switch delivery providers, copy the folder tree, change `IMAGE_CDN` and redeploy. Configure the new upload library in `admin/editor.js` if you also leave ImageKit. The editor uses a local copy of js-yaml (MIT) to read YAML front matter before resolving previews.

### GitHub sign-in

For immediate access, choose **Sign In Using Access Token** and paste a fine-grained GitHub token restricted to `tinsk/tinsk.github.io` with **Contents** and **Pull requests** set to **Read and write**. The browser stores the token. Sign out when using a shared device.

For the **Sign In with GitHub** button, deploy the [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) to Cloudflare Workers, following its GitHub App instructions.

1. Register a GitHub App with the Worker URL followed by `/callback` as its redirect URI. Grant read/write access to Contents and Pull requests. Install it on this repository.
2. In the Worker dashboard under **Settings → Runtime variables and secrets**, set `GITHUB_CLIENT_ID`, store `GITHUB_CLIENT_SECRET` as a secret, and set `ALLOWED_DOMAINS` to `zoadev.com` (or the hostname serving the editor).
3. Uncomment `backend.base_url` in `admin/config.yml` and replace the example with the Worker origin, without `/callback`. Deploy the site. Keep credentials out of the public files.
4. Sign in with an account that can write to the repository. Saving drafts uses branches and pull requests. Publishing merges into `main`, triggering the existing Pages workflow. Drafts in a public repository are publicly readable.

The local editor distribution in `admin/sveltia/` comes from `@sveltia/cms` 5.15.0 (MIT). For upgrades, copy the package's browser build from `dist/` and its license. Rename the `_shared-module` prefix to `shared-module` in filenames and JS imports so Jekyll copies every chunk. Verify with `diff -qr admin _site/admin` after building.

## Stage 1 · English and Croatian

Start Jekyll with `bundle exec jekyll serve`. Restart any server that predates the language generator. The GitHub Actions build runs the same generator in `_plugins/languages.rb`. Use the repository's Actions deployment since the generator needs Jekyll plugins enabled.

- Open `/en/` or `/hr/` to choose a language explicitly. The root uses the saved choice, then browser preferences, then English. Existing article URLs continue to work.
- In Sveltia, choose **English originals** or **Croatian originals** according to the language you are writing in. Open an existing post in its original collection to add a translation. Use the language control above the editor to enable the other language and edit it. Publishing just the original makes it available on both sides. A draft translation stays on its work branch until publication.
- Use **Pages** for About and Contact. Under **Settings → Categories**, edit the English and Croatian display names. Keep the category key stable. Empty Croatian labels use the English name.
- English originals live in `_posts/`. Croatian originals live in `hr/_posts/`. Sveltia creates the latter folder when needed. A translation sits beside the original, e.g. `2026-12-11-nosferatu.hr.md` or `2026-12-11-zagreb.en.md`. Keep the original date and filename stem. The filename stem after the date must be unique across both collections and cannot be `about` or `contact`.
- One original and its translations share the article URL suffix, date, category, visibility, cover, gallery order and file paths. Edit the media list in the original pane. Translate each slide's captions and alt text. An untranslated article uses the original content and canonical URL. Only actual language versions are advertised as search alternates.
- To add another language, add its code and name in `_data/languages.yml`, copy and translate `_data/translations/en.yml` to a matching locale file, and extend the locale arrays in `admin/config.yml`. Add a category field such as `label_de` alongside `label_hr`. For original posts in the new language, copy the Croatian collection override with the new folder, name and default locale. Add a date format in `_includes/date.html` if needed. Build and verify both directions before publishing.

## Stage 2 · Google Cloud Translation in Sveltia

The CMS already has the translation controls. This workflow generates editable suggestions on demand. Only the editor needs Google access. The public website serves static pages.

### Prepare Google Cloud

1. Sign in to the [Google Cloud console](https://console.cloud.google.com/projectcreate) and create a project such as Afterlight translations. Select that project in the top bar. Link an active billing account in **Billing**. Google requires billing even for usage covered by the monthly credit. [Project setup](https://cloud.google.com/translate/docs/setup)
2. Open the [Cloud Translation API](https://console.cloud.google.com/apis/library/translate.googleapis.com) and click **Enable**. Sveltia uses the Basic v2 translation API with an API key. [Authentication](https://docs.cloud.google.com/translate/docs/authentication)
3. Under **APIs & Services → Credentials**, click **Create credentials → API key**. Give the key a descriptive name for the editor and device, then open its restrictions. Use a standard API key. [Credentials](https://console.cloud.google.com/apis/credentials)
4. Under **Application restrictions**, select **Websites**. Add `https://zoadev.com/*` for the deployed editor. Use the actual hostname if it changes. Browsers may send only the origin to Google, so a restriction to the admin path alone can reject legitimate requests. For local testing, use a separate key restricted to `http://localhost:4000/*` and open the editor using that exact hostname and port.
5. Under **API restrictions**, choose **Restrict key**, select **Cloud Translation API**, and save. Allow a few minutes for changes to propagate. Copy the key for the next step. Keep it out of Git, the public admin config and the Jekyll build. Website restrictions limit browser use, but a browser key is visible to the person using it. [Google key restrictions](https://docs.cloud.google.com/docs/authentication/api-keys)
6. Review **APIs & Services → Cloud Translation API → Quotas & System Limits**. For a low-volume portfolio, consider a project quota of 15,000 general-model characters per day where adjustable. This is at most 465,000 characters in 31 days. Google currently credits the first 500,000 standard NMT characters per month and charges $20 per million at the next tier. Check other projects sharing the billing account and set a billing alert. Alerts alone do not cap usage. [Pricing](https://cloud.google.com/translate/pricing) · [Quotas](https://docs.cloud.google.com/translate/quotas)

### Translate and review a post

1. Open `/admin/` and sign in. For a first test, open **English originals → Nosferatu**. Open the language menu above the form and enable Croatian. Choose English as source and Croatian as target. For a Croatian original, open **Croatian originals** and reverse the languages.
2. In the **target** pane, click the translation icon next to the three-dot menu on **Title**. Choose **Google Cloud Translation** and paste the restricted key when prompted. Sveltia stores it locally in that browser. Repeat setup on a different device or browser profile. You can also manage the key and preferred service in Sveltia settings. The selected text is sent to Google.
3. Check that the title is translated into the intended language. Use the pane-level translation button to fill empty fields. A field-level action can replace existing text, so use it only when you want to regenerate that particular field. [Sveltia translation controls](https://sveltiacms.app/docs/integrations/ai/translation)
4. Review the title, summary, article, slide captions and alt text. Check Croatian grammar, names, quotes and film titles. Inspect captioned photo blocks and links in Markdown view for damaged Liquid tags or changed paths. Verify that media, category keys and dates still match. Use a draft to test before publishing.
5. Save the draft. With GitHub editorial workflow the live site continues serving the published version. After review, mark the draft ready and publish. Wait for the Pages build, then check both language URLs, the article switcher, the gallery and the category listing. A local-repository session writes to local files and requires a separate Git commit and push.
6. If the original changes later, open the translated fields and revise the affected parts manually or retranslate those fields individually. This setup does not monitor edits or automatically publish machine translations.

### Troubleshooting

- Missing translation control — open a multilingual post or page, enable the second language, and select a translatable field. Shared fields such as media paths are intentionally read-only in a translation.
- Invalid key or 403 — check the selected Google project, billing, API enablement, key restrictions, actual editor origin, and quota usage. Check the browser network response for a referrer or quota error.
- Only some fields translate — the pane action skips populated fields. Try the individual field control. Break a long review into smaller sections if a request exceeds the API limit.
- To revoke access, disable or delete the key under Credentials and remove it from Sveltia settings. Issue a replacement for the affected editor if necessary.

### Importing Instagram photo posts

Use the [Instagram API with Facebook Login](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api) to import from public professional accounts through Business Discovery. You need a Meta app, a linked professional Instagram account and Facebook Page, and an access token with the app's required permissions. Use your connected Instagram account ID and the Graph API version configured for your app. Public personal profiles are outside Business Discovery's coverage.

Set `META_ACCESS_TOKEN` in your shell. For the deployed site, also set `IMAGEKIT_PRIVATE_KEY` locally and run the importer with `--imagekit`. Keep both credentials out of Git. Replace the sample account and version in this command.

```sh
python _scripts/import_instagram.py example_profile --account-id 123456789 --api-version v25.0 --imagekit
```

The importer checks the latest three posts, skips previously imported entries and video-only posts, and keeps the image order in mixed carousels. Without `--imagekit`, images go into `assets/photos/` for local preview. With it, images go into ImageKit's `/afterlight/photos/` by default. Change the root with `--imagekit-folder` if your delivery URL uses a different folder.

Run it for photos you have permission to publish. Review the generated Markdown in `_posts/`, add descriptive alt text, then commit when ready. Each run checks the current three latest posts. The script stops on HTTP 429 without retrying.
