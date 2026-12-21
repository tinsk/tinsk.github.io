import { registerUploads, checkUploads } from './components/uploads.js';
import { imageKitUploader } from './providers/imagekit.js';

const { cdn = '', imagekit, upload } = document.querySelector('script[data-upload]').dataset;
const endpoint = imagekit || (cdn.startsWith('https://ik.imagekit.io/') ? cdn : '');
const root = url => url.replace(/\/+$/, '') + '/';
const delivery = root(cdn.startsWith('https://') ? cdn : endpoint);
let uploader;
if (endpoint && upload) {
  try {
    uploader = imageKitUploader(upload, delivery, endpoint);
  } catch (error) {
    console.warn('Invalid upload_auth_url. Using the media library instead.', error);
  }
}

// Round-trip the Jekyll photo includes used by existing articles.
CMS.registerEditorComponent({
  id: 'photo',
  label: 'Captioned photo',
  fields: [
    { name: 'src', label: 'Photo', widget: uploader ? 'direct_image' : 'image' },
    { name: 'alt', label: 'Alternative text', widget: 'string' },
    { name: 'caption', label: 'Caption', widget: 'string', required: false }
  ],
  pattern: /^{% include photo\.html src="([^"]*)" alt="([^"]*)"(?: caption="([^"]*)")? %}$/m,
  fromBlock: ([, src, alt, caption]) => ({ src, alt, caption }),
  toBlock: ({ src, alt, caption }) => {
    const quote = value => (value || '').replaceAll('"', '”');
    return `{% include photo.html src="${quote(src)}" alt="${quote(alt)}" caption="${quote(caption)}" %}`;
  }
});

// ImageKit supplies absolute URLs. Keep them in the editor for remote previews,
// but store the same paths used by Jekyll's media-url include in every locale.
const assets = '/assets/';

function mapMedia(entry, convert) {
  if (entry.cover) entry.cover = convert(entry.cover);
  for (const list of [entry.media, entry.photos]) {
    for (const slide of list || []) {
      if (slide.src) slide.src = convert(slide.src);
      if (slide.poster) slide.poster = convert(slide.poster);
    }
  }
  if (entry.body) {
    // Limit changes to image destinations. Leave prose and regular links alone.
    entry.body = entry.body.replace(
      /({% include photo\.html src="|!\[[^\]\n]*\]\(<?)([^"\s>]+)/g,
      (_, prefix, src) => prefix + convert(src)
    );
  }
  return entry;
}

const config = {};
if (endpoint) {
  config.media_libraries = {
    default: false,
    imagekit: { url_endpoint: root(endpoint), default: true }
  };
}

if (endpoint || cdn.startsWith('https://')) {
  const origins = [endpoint, delivery].filter(Boolean).map(root).sort((a, b) => b.length - a.length);
  const preview = src => src.startsWith(assets) ? delivery + src.slice(assets.length) : src;
  const portable = src => {
    const origin = origins.find(prefix => src.startsWith(prefix));
    return origin ? assets + src.slice(origin.length) : src;
  };

  if (uploader) {
    registerUploads(uploader);
    const response = await fetch('./config.yml');
    if (!response.ok) throw new Error('Cannot read editor configuration.');
    Object.assign(config, jsyaml.load(await response.text()), { load_config_file: false });
    for (const collection of config.collections) {
      if (!['posts', 'croatian_posts'].includes(collection.name)) continue;
      collection.fields = collection.fields.map(field => {
        if (field.name === 'cover') return { ...field, widget: 'direct_image' };
        if (!['media', 'photos'].includes(field.name)) return field;
        const { name, label, required, i18n } = field;
        return { name, label, required, i18n, widget: 'direct_gallery',
          hint: name === 'media' ? 'The first photo or video poster is the thumbnail.' : field.hint };
      });
    }
  }

  CMS.registerCustomFormat('frontmatter', 'md', {
    fromFile(text) {
      const match = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(text);
      if (!match || match.index !== 0) return { body: text };
      // Keep Jekyll timestamps as written, including the author's time zone.
      const fields = jsyaml.load(match[1], { schema: jsyaml.CORE_SCHEMA }) || {};
      return mapMedia({ ...fields, body: text.slice(match[0].length) }, preview);
    },
    toFile(entry, { serialize }) {
      checkUploads();
      return serialize(mapMedia(structuredClone(entry), portable));
    }
  });
}

CMS.init({ config });
