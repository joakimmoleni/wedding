(() => {
  window.renderMosaic = function renderMosaic(root, photos) {
    const wall = document.createElement('section');
    wall.className = 'sj-mosaic';
    wall.setAttribute('aria-label', 'Fotomosaik');
    root.replaceChildren(wall);

    const entries = photos.filter(photo => photo && photo.src).map((photo, index) => {
      const frame = document.createElement('a');
      frame.href = photo.src;
      frame.dataset.index = index;
      frame.setAttribute('aria-label', 'Visa bild ' + (index + 1) + '. ' + photo.alt);
      const image = document.createElement('img');
      image.addEventListener('error', () => {
        image.hidden = true;
        frame.textContent = 'Visa bild ' + (index + 1);
      }, { once: true });
      image.alt = photo.alt || '';
      image.decoding = 'async';
      image.loading = index < 5 ? 'eager' : 'lazy';
      if (photo.focus) image.style.objectPosition = photo.focus;
      if (photo.w && photo.h) {
        image.width = photo.w;
        image.height = photo.h;
      }
      frame.append(image);
      image.src = photo.src;

      const portrait = photo.h > photo.w;
      const ratio = photo.w && photo.h ? photo.h / photo.w : 0.8;
      // Preserve portrait height. Give horizontal pictures room to vary from wide to nearly square.
      const weight = portrait ? Math.min(1.54, ratio) : ratio * [1.08, 1.38, 0.94, 1.18][index % 4];
      frame.style.flexGrow = String(weight);
      return { frame, weight };
    });

    const narrow = matchMedia('(max-width: 660px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const inView = new Set();
    let tick = 0;
    const observer = new IntersectionObserver(changes => {
      for (const change of changes) {
        if (change.isIntersecting) inView.add(change.target);
        else inView.delete(change.target);
      }
      queuePaint();
    }, { rootMargin: '32px' });

    function arrange() {
      const focused = wall.contains(document.activeElement) ? document.activeElement : null;
      if (!entries.length) return;
      const count = Math.min(entries.length, narrow.matches ? 2 : 3);
      const tracks = Array.from({ length: count }, () => {
        const node = document.createElement('div');
        node.className = 'sj-mosaic__track';
        return { node, height: 0 };
      });
      for (const entry of entries) {
        const track = tracks.reduce((shortest, candidate) =>
          candidate.height < shortest.height ? candidate : shortest);
        track.node.append(entry.frame);
        track.height += entry.weight;
      }
      // A common bottom edge keeps the final row as closely joined as the first.
      const total = tracks.reduce((sum, track) => sum + track.height, 0);
      wall.style.aspectRatio = count + ' / ' + (total / count);
      wall.style.gridTemplateColumns = 'repeat(' + count + ', minmax(0, 1fr))';
      wall.replaceChildren(...tracks.map(track => track.node));
      focused?.focus({ preventScroll: true });
      queuePaint();
    }

    function paint() {
      tick = 0;
      if (reduced.matches) return;
      const height = window.innerHeight;
      for (const frame of inView) {
        const rect = frame.getBoundingClientRect();
        const center = (height - rect.top * 2 - rect.height) / (height + rect.height);
        const drift = Math.max(-1, Math.min(1, center)) * 2.5;
        frame.style.setProperty('--drift', drift.toFixed(2) + '%');
      }
    }

    function queuePaint() {
      if (!tick && !reduced.matches) tick = requestAnimationFrame(paint);
    }

    arrange();
    entries.forEach(({ frame }) => observer.observe(frame));
    narrow.addEventListener('change', arrange);
    reduced.addEventListener('change', queuePaint);
    window.addEventListener('resize', queuePaint);
    window.addEventListener('scroll', queuePaint, { passive: true });

    return () => {
      cancelAnimationFrame(tick);
      observer.disconnect();
      narrow.removeEventListener('change', arrange);
      reduced.removeEventListener('change', queuePaint);
      window.removeEventListener('resize', queuePaint);
      window.removeEventListener('scroll', queuePaint);
      wall.remove();
    };
  };
})();
