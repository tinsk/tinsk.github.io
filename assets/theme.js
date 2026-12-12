const appearanceToggle = document.querySelector('.appearance-toggle');
const root = document.documentElement;
appearanceToggle.setAttribute('aria-pressed', root.dataset.appearance === 'light');
appearanceToggle.hidden = false;
appearanceToggle.addEventListener('click', () => {
  const light = root.dataset.appearance !== 'light';
  root.dataset.appearance = light ? 'light' : 'dark';
  appearanceToggle.setAttribute('aria-pressed', light);
  try {
    localStorage.setItem('afterlight-appearance', root.dataset.appearance);
  } catch {
    // The current page can still switch when browser storage is unavailable.
  }
});

const viewer = document.querySelector('.viewer');
const stage = viewer.querySelector('.viewer-stage');
const image = viewer.querySelector('.viewer-image');
const title = viewer.querySelector('#viewer-title');
const caption = viewer.querySelector('.viewer-caption');
const position = viewer.querySelector('.viewer-position');
const previous = viewer.querySelector('.previous');
const next = viewer.querySelector('.next');
const close = viewer.querySelector('.close-viewer');

let photos = [];
let index = 0;
let trigger;
let touchStart;

function showPhoto() {
  const photo = photos[index];
  image.alt = photo.alt;
  image.src = photo.src;
  caption.textContent = photo.caption || photo.alt;
  position.textContent = photos.length > 1 ? `${index + 1} / ${photos.length}` : '';
  previous.hidden = next.hidden = photos.length < 2;
}

function openViewer(items, heading, opener) {
  photos = items;
  index = 0;
  trigger = opener;
  title.textContent = heading;
  showPhoto();
  viewer.showModal();
  document.documentElement.classList.add('viewer-open');
}

function movePhoto(direction) {
  if (photos.length > 1) {
    index = (index + direction + photos.length) % photos.length;
    showPhoto();
  }
}

if (typeof viewer.showModal === 'function') {
  document.querySelectorAll('[data-gallery]').forEach(link => {
    const slides = link.closest('.card').querySelector('template').content;
    const items = Array.from(slides.children, slide => slide.dataset);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      openViewer(items, link.querySelector('h3').textContent, link);
    });
  });

  document.querySelectorAll('[data-article-images] img').forEach(photo => {
    const existingLink = photo.closest('a');
    const opener = existingLink || document.createElement('button');
    if (!existingLink) {
      opener.type = 'button';
      opener.className = 'inline-photo';
      photo.replaceWith(opener);
      opener.append(photo);
    }
    const description = photo.closest('figure')?.querySelector('figcaption')?.textContent.trim();
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.setAttribute('aria-label', photo.alt ? `View photo: ${photo.alt}` : 'View photo');
    opener.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      openViewer([{
        src: photo.currentSrc || photo.src,
        alt: photo.alt,
        caption: description || photo.title
      }], document.querySelector('.entry h1').textContent, opener);
    });
  });

  close.addEventListener('click', () => viewer.close());
  previous.addEventListener('click', () => movePhoto(-1));
  next.addEventListener('click', () => movePhoto(1));

  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewer-open');
    touchStart = undefined;
    trigger?.focus({ preventScroll: true });
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      movePhoto(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary && !event.target.closest('button')) {
      touchStart = { x: event.clientX, y: event.clientY };
      stage.setPointerCapture(event.pointerId);
    }
  });
  stage.addEventListener('pointerup', event => {
    if (!touchStart || !event.isPrimary) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) movePhoto(dx > 0 ? -1 : 1);
    touchStart = undefined;
  });
  stage.addEventListener('pointercancel', () => { touchStart = undefined; });
}

const filters = document.querySelector('.filters');
if (filters) {
  const buttons = filters.querySelectorAll('button');
  const cards = document.querySelectorAll('.card');
  const empty = document.querySelector('[data-empty]');
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    buttons.forEach(button => button.setAttribute('aria-pressed', button === selected));
    let visible = 0;
    cards.forEach(card => {
      card.hidden = selected.dataset.filter !== 'all' && card.dataset.kind !== selected.dataset.filter;
      if (!card.hidden) visible += 1;
    });
    empty.hidden = visible > 0;
  });
}
