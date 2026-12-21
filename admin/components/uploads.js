const { createElement: h, useState, useRef, useEffect, useImperativeHandle, forwardRef } = CMS.React;
const images = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
const videos = 'video/mp4,video/webm,video/quicktime';
const button = (text, onClick, disabled = false, title) => h('button', { type: 'button', onClick, disabled, title, 'aria-label': title }, text);
const videoURL = src => /\.(mp4|mov|webm|m4v)(?:[?#]|$)/i.test(src);
const pending = new Set();

export function checkUploads() {
  if (pending.size) throw new Error('Finish or dismiss pending media uploads before saving.');
}

export function registerUploads(upload) {
  function Drop({ multiple, mixed, pickFile, insert, label }) {
    const [jobs, update] = useState([]);
    const [error, setError] = useState('');
    const input = useRef();
    const latest = useRef();
    latest.current = insert;
    const controller = useRef();
    useEffect(() => {
      const session = new AbortController();
      controller.current = session;
      return () => {
        session.abort();
        pending.delete(session);
      };
    }, []);

    const accept = mixed ? images + ',' + videos : images;
    // Process in selection order, including after a retry. Don't append a
    // placeholder to the draft while ImageKit is still receiving a file.
    async function run(queue) {
      const session = controller.current;
      pending.add(session);
      for (let i = 0; i < queue.length; i++) {
        const job = queue[i];
        const file = job.file;
        const type = file.type.startsWith('video/') ? 'video' : 'photo';
        function show(status, failed = false) {
          update([{ file, status, failed }, ...queue.slice(i + 1)]);
        }
        show('Authorizing…');
        try {
          if (!accept.split(',').includes(file.type)) throw new Error('Unsupported file type.');
          const url = await upload(file, type, n => show(n + '%'), session.signal);
          if (session.signal.aborted) return;
          latest.current(url, type);
        } catch (e) {
          if (!session.signal.aborted) show(e.message, true);
          return;
        }
      }
      pending.delete(session);
      update([]);
    }

    function start(files) {
      if (!files.length || jobs.length) return;
      if (!multiple && files.length > 1) return setError('Choose just one image.');
      setError('');
      run(Array.from(files, file => ({ file, status: 'Waiting' })));
    }

    async function browse() {
      setError('');
      try {
        const picked = await pickFile({ kind: mixed ? 'file' : 'image', accept, multiple });
        if (!picked) return;
        for (const { value } of multiple ? picked : [picked]) {
          latest.current(value, mixed && videoURL(value) ? 'video' : 'photo');
        }
      } catch (e) {
        setError(e.message);
      }
    }

    return h('div', {
      className: 'upload-drop',
      onDragOver(e) { e.preventDefault(); e.stopPropagation(); },
      onDrop(e) { e.preventDefault(); e.stopPropagation(); start(e.dataTransfer.files); }
    },
    h('input', { hidden: true, type: 'file', ref: input, accept, multiple, onChange(e) {
      start(e.target.files);
      e.target.value = '';
    } }),
    button(label, () => input.current.click(), !!jobs.length),
    button('Media library', browse, !!jobs.length),
    error && h('p', { role: 'alert' }, error),
    jobs.map(({ file, status }, i) => h('div', { key: i, role: 'status' }, file.name, ' · ', status)),
    jobs[0]?.failed && h('div', null,
      button('Retry', () => run(jobs)),
      button('Skip file', () => run(jobs.slice(1))))
    );
  }

  function ImageInput({ value, onChange, pickFile, label }) {
    return h('div', { className: 'upload-field' },
      value && h('img', { src: value, alt: '' }),
      h(Drop, { label, pickFile, insert: onChange }),
      value && button('Remove image', () => onChange('')));
  }

  CMS.registerFieldType('direct_image', props =>
    h(ImageInput, { ...props, label: 'Drop or choose an image' }));

  const Gallery = forwardRef(function Gallery({ value, field, entry, onChange, pickFile }, ref) {
    const name = field.get('name');
    const mixed = name === 'media';
    const original = entry.get('collection') === 'croatian_posts' ? 'hr' : 'en';
    const translated = entry.hasIn(['i18n', original]);
    const other = entry.getIn(['data', mixed ? 'photos' : 'media']);
    const source = entry.getIn(['i18n', original, 'data', name])?.toJS() || [];
    const items = Array.isArray(value) ? value : [];
    // The Jekyll language generator also pairs captions by source URL.
    const remaining = items.slice();
    const slides = translated ? source.map(slide => {
      const index = remaining.findIndex(item => item.src === slide.src);
      const text = index < 0 ? {} : remaining.splice(index, 1)[0];
      return { ...slide, alt: text.alt || '', caption: text.caption || '' };
    }) : items;
    const current = useRef();
    current.current = slides;
    const drag = useRef();
    function commit(next) {
      current.current = next;
      onChange(next);
    }
    function patch(i, change) {
      commit(current.current.map((item, index) => index === i ? { ...item, ...change } : item));
    }
    function move(from, to) {
      if (from == null || from === to) return;
      const next = current.current.slice();
      next.splice(to, 0, ...next.splice(from, 1));
      commit(next);
    }
    useImperativeHandle(ref, () => ({
      isValid() {
        if (!translated && current.current.some(item => !item.alt?.trim())) {
          return { error: { message: 'Add alternative text for each slide.' } };
        }
        return true;
      }
    }), [translated]);

    if (other?.size && !slides.length) {
      return h('p', null, mixed ? 'This post uses Photo collection.' : 'This post uses Slideshow.');
    }
    return h('div', { className: 'upload-gallery' },
      !translated && h(Drop, {
        multiple: true, mixed, pickFile, label: mixed ? 'Drop or choose photos and videos' : 'Drop or choose photos',
        insert(src, type) {
          const slide = { src, alt: '', caption: '' };
          if (mixed) slide.type = type;
          commit([...current.current, slide]);
        }
      }),
      slides.map((slide, i) => {
        const video = slide.type === 'video';
        const text = (key, label) => h('label', null, label,
          h(key === 'caption' ? 'textarea' : 'input', {
            value: slide[key] || '', onChange: e => patch(i, { [key]: e.target.value })
          }));
        return h('div', {
          className: 'upload-slide', key: slide.src + ':' + slides.slice(0, i).filter(s => s.src === slide.src).length,
          onDragOver(e) { if (drag.current != null) e.preventDefault(); },
          onDrop(e) { if (drag.current != null) { e.preventDefault(); move(drag.current, i); drag.current = null; } }
        },
        !translated && h('div', null,
          h('span', { draggable: true, onDragStart(e) {
            drag.current = i;
            e.dataTransfer.setData('text/plain', String(i));
          }, onDragEnd() { drag.current = null; } }, '☰ ' + (i + 1)),
          button('↑', () => move(i, i - 1), !i, 'Move slide up'),
          button('↓', () => move(i, i + 1), i === slides.length - 1, 'Move slide down'),
          button('Remove', () => commit(slides.filter((_, n) => n !== i)))),
        video ? h('video', { controls: true, preload: 'none', src: slide.src, poster: slide.poster }) :
          h('img', { src: slide.src, alt: slide.alt || '', loading: 'lazy' }),
        video && !translated && h(ImageInput, {
          value: slide.poster, onChange: poster => patch(i, { poster }), pickFile, label: 'Drop or choose a video poster'
        }),
        text('alt', 'Alternative text'), text('caption', 'Caption'));
      })
    );
  });
  CMS.registerFieldType('direct_gallery', Gallery);
}
