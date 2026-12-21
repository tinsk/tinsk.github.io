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

Set `section` to `fashion`, `concerts`, `reviews`, or `journal` to place a post under a Work filter. Posts without a section appear under Journal. Use `label` to set the badge text.

Set `booking_email` to your address and `booking_email_placeholder` to `false` in `_config.yml` to finalize the Contact page.
