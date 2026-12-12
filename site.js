(() => {
  const root = document.querySelector('#foton');
  const source = window.weddingPhotos;
  if (!source?.length || !window.renderMosaic) return;
  // Preserve the opening of the selected mosaic and follow its original reading order.
  const photos = source.slice(7).concat(source.slice(0, 7));
  window.renderMosaic(root, photos);

  const viewer = document.querySelector('dialog');
  if (!viewer?.showModal) return; // The links still open the individual photos.
  // A reload cannot restore the previous opener. Discard its stale marker.
  if (history.state?.weddingViewer) history.replaceState(null, '');
  const image = viewer.querySelector('img');
  const error = viewer.querySelector('[role="alert"]');
  const counter = viewer.querySelector('output');
  let current = 0;
  let opener;
  let touch;

  function show(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    error.hidden = true;
    image.hidden = false;
    image.alt = photo.alt;
    image.src = photo.src;
    counter.textContent = (current + 1) + ' / ' + photos.length;
  }

  image.addEventListener('error', () => {
    image.hidden = true;
    error.hidden = false;
  });
  root.addEventListener('click', event => {
    const link = event.target.closest('a[data-index]');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    show(Number(link.dataset.index));
    viewer.showModal();
    // One history entry for the entire visit, regardless of how many photos are viewed.
    history.pushState({ weddingViewer: true }, '');
  });
  window.addEventListener('popstate', () => {
    if (viewer.open) viewer.close();
    else if (history.state?.weddingViewer && opener) viewer.showModal();
  });
  viewer.addEventListener('close', () => {
    if (history.state?.weddingViewer) history.back();
    opener?.focus({ preventScroll: true });
    touch = null;
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.prev').addEventListener('click', () => show(current - 1));
  viewer.querySelector('.next').addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  // Let the browser handle pinch zoom and keep panning available while zoomed.
  const stage = viewer.querySelector('.stage');
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touch = null; });
  stage.addEventListener('touchend', event => {
    if (!touch || window.visualViewport?.scale > 1) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(45, 1.5 * Math.abs(dy))) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
