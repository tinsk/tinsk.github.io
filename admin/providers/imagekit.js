// No credentials in localStorage or in the repository. Concurrent fields share one prompt.
let unlock;
function password() {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'upload-unlock';
    dialog.innerHTML = `<form method="dialog">
      <label>Editor upload passphrase
        <input required type="password" autocomplete="current-password" autofocus>
      </label>
      <p>Remembered until this editor page reloads.</p>
      <button value="unlock">Upload</button>
      <button value="cancel" formnovalidate>Cancel</button></form>`;
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'unlock' ? dialog.querySelector('input').value.trim() : '');
      dialog.remove();
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function imageKitUploader(authURL, delivery, endpoint = delivery) {
  // On ik.imagekit.io the first segment is the account ID. The remaining
  // path is the Media Library folder already included in the delivery URL.
  const library = new URL(endpoint);
  const segments = library.pathname.split('/').filter(Boolean);
  if (library.hostname === 'ik.imagekit.io') segments.shift();
  const base = segments.map(segment => '/' + decodeURIComponent(segment)).join('');


  // Accept a bare workers.dev hostname copied from the Cloudflare dashboard.
  const address = authURL.trim();
  const url = new URL(/^[a-z0-9.-]+\.workers\.dev\/?$/i.test(address) ? 'https://' + address : address);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
    throw new Error('The upload authorization Worker must use HTTPS.');
  }
  return async function upload(file, kind, progress, signal) {
    const secret = await (unlock ??= password());
    if (!secret) {
      unlock = null;
      throw new Error('Upload cancelled.');
    }
    const response = await fetch(url.href, {
      method: 'POST', headers: { Authorization: 'Bearer ' + secret },
      redirect: 'error', signal
    });
    if (response.status === 401) {
      unlock = null;
      throw new Error('Incorrect upload passphrase.');
    }
    if (!response.ok) throw new Error('Upload authorization failed (' + response.status + ').');
    const { token, expire, signature, publicKey } = await response.json();
    const form = new FormData();
    const params = {
      token, expire, signature, publicKey, file,
      fileName: file.name.replace(/[^a-zA-Z0-9._-]/g, '_'),
      folder: base + (kind === 'video' ? '/videos' : '/photos'),
      useUniqueFileName: 'true'
    };
    for (const [key, value] of Object.entries(params)) form.append(key, value);

    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const xhr = new XMLHttpRequest();
      xhr.open('POST', 'https://upload.imagekit.io/api/v1/files/upload');
      xhr.responseType = 'json';
      xhr.upload.onprogress = e => {
        if (e.lengthComputable) progress(Math.round(e.loaded / e.total * 100));
      };
      xhr.onerror = () => reject(new Error('Network error uploading to ImageKit.'));
      xhr.onabort = () => reject(signal.reason);
      xhr.onload = () => {
        const path = xhr.response?.filePath;
        if (xhr.status >= 200 && xhr.status < 300 && path?.startsWith(params.folder + '/')) {
          resolve(delivery.replace(/\/+$/, '') + path.slice(base.length));
        } else {
          reject(new Error(xhr.response?.message || 'ImageKit upload failed (' + xhr.status + ').'));
        }
      };
      signal.addEventListener('abort', () => xhr.abort(), { once: true });
      xhr.send(form);
    });
  };
}
