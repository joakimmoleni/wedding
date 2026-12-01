(() => {
  const photos = window.weddingPhotos;
  // Keep the same opening photographs as the selected mosaic preview.
  const offset = Math.min(7, photos.length);
  window.renderMosaic(document.querySelector("#foton"), photos.slice(offset).concat(photos.slice(0, offset)));
})();
