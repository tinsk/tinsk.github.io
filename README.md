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

The GitHub Pages workflow reads the repository Actions variable `IMAGE_CDN` at build time. For images embedded in article bodies, use the photo include above so those URLs also follow the setting.

Manage categories in **Settings → Categories** in Sveltia or edit the `items` list in `_data/categories.yml`. Each item has a display name (`label`) and a unique key (`value`) stored as `section` in posts. Publish category changes before assigning new categories. The homepage follows the list order and adds All automatically.

To rename a category, change only its display name. Reassign posts before deleting a key. Posts without a section use `journal`. If their key is removed, posts still appear under All. The post's own `label` controls its thumbnail badge.

Set `booking_email` to your address and `booking_email_placeholder` to `false` in `_config.yml` to finalize the Contact page.

## Editing in Sveltia CMS

Open `/admin/` in a browser. For local editing, run `bundle exec jekyll serve`, visit `http://localhost:4000/admin/` in Chrome or Edge, choose **Work with Local Repository**, and select the project root. Local saves write files on disk. Use GitHub sign-in for the online draft and publishing workflow.

Choose **Posts** to create or edit an entry. Pick a category and set the publication date. For a written article use the Article field and leave the slideshow lists empty. **Insert → Captioned photo** uses the site's CDN-aware photo include. The built-in file picker uploads to the repository under `assets/photos`. Existing photo collections and mixed slideshows have separate lists. **Pages** contains About and Contact. The optional booking email on Contact overrides the site default.

### GitHub sign-in

For immediate access, choose **Sign In Using Access Token** and paste a fine-grained GitHub token restricted to `tinsk/tinsk.github.io` with **Contents** and **Pull requests** set to **Read and write**. The browser stores the token. Sign out when using a shared device.

For the **Sign In with GitHub** button, deploy the [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) to Cloudflare Workers, following its GitHub App instructions.

1. Register a GitHub App with the Worker URL followed by `/callback` as its redirect URI. Grant read/write access to Contents and Pull requests. Install it on this repository.
2. In the Worker dashboard under **Settings → Runtime variables and secrets**, set `GITHUB_CLIENT_ID`, store `GITHUB_CLIENT_SECRET` as a secret, and set `ALLOWED_DOMAINS` to `zoadev.com` (or the hostname serving the editor).
3. Uncomment `backend.base_url` in `admin/config.yml` and replace the example with the Worker origin, without `/callback`. Deploy the site. Keep credentials out of the public files.
4. Sign in with an account that can write to the repository. Saving drafts uses branches and pull requests. Publishing merges into `main`, triggering the existing Pages workflow. Drafts in a public repository are publicly readable.

The local editor distribution in `admin/sveltia/` comes from `@sveltia/cms` 5.15.0 (MIT). For upgrades, copy the package's browser build from `dist/` and its license. Rename the `_shared-module` prefix to `shared-module` in filenames and JS imports so Jekyll copies every chunk. Verify with `diff -qr admin _site/admin` after building.
