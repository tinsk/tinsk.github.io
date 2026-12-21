// Round-trip the Jekyll photo includes used by existing articles.
CMS.registerEditorComponent({
  id: 'photo',
  label: 'Captioned photo',
  fields: [
    { name: 'src', label: 'Photo', widget: 'image' },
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
