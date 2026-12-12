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

For a text article, omit `photos` and write the article in Markdown below the front matter. Set `cover` for an optional feed thumbnail. Markdown images in the article open in the viewer, with the image title or alt text as a description. To display a caption on the article page too, use the photo include.

```liquid
{% include photo.html src="/assets/photos/woods.jpg" alt="Trees in a dark woodland" caption="The last of the light catches the trunks." %}
```

Photo credits are listed on the site's About page.

Set `section` to `fashion`, `concerts`, `reviews`, or `journal` to place a post under a Work filter. Posts without a section appear under Journal. Use `label` to set the badge text.

Set `booking_email` to your address and `booking_email_placeholder` to `false` in `_config.yml` to finalize the Contact page.
