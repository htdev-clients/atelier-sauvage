import PhotoSwipe from '/assets/js/photoswipe.esm.min.js';

// Texts in the page's language, rendered by _layouts/default.html from _data/translations.yml (lightbox).
const readTexts = () => {
  try {
    return JSON.parse(document.getElementById('lightbox-i18n')?.textContent || '{}');
  } catch {
    return {};
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const texts = readTexts();
  // PhotoSwipe's own English texts stay wherever a translation is missing.
  const textOptions = Object.fromEntries(
    [['closeTitle', texts.close], ['zoomTitle', texts.zoom], ['arrowPrevTitle', texts.previous],
      ['arrowNextTitle', texts.next], ['errorMsg', texts.error]].filter(([, text]) => text)
  );

  // Every photo that opens large is a link to its large copy, with data-lightbox ("catalog" on catalogue
  // cards): Tab reaches it, Enter or a click opens the lightbox, and without JavaScript the link opens the
  // photo itself. Clicks with a modifier key (new tab, download) are left to the browser.
  let opening = false;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest?.('a[data-lightbox]');
    const img = link?.querySelector('img');
    if (!img) return;
    e.preventDefault();
    // A second click, or a held Enter, while the catalogue opener is still reading photo sizes. Once
    // PhotoSwipe is open it covers the page and holds the focus, so no click reaches a link.
    if (opening) return;
    opening = true;
    (async () => {
      if (link.dataset.lightbox === 'catalog') {
        await openCatalogLightbox(img, link);
      } else {
        openGroupLightbox(img, link);
      }
    })().finally(() => { opening = false; });
  });

  // --- HELPERS ---

  const parseSrcset = (srcset) => {
    if (!srcset) return [];
    return srcset.split(',')
      .map((s) => {
        const [url, descriptor] = s.trim().split(/\s+/);
        return { url, w: parseInt(descriptor) || 0 };
      })
      .sort((a, b) => b.w - a.w);
  };

  const sortGalleryImgs = (section) =>
    Array.from(section.querySelectorAll('a[data-lightbox] img'))
      .map((image) => ({ image, rect: image.getBoundingClientRect() }))
      .sort((a, b) => {
        const diffY = a.rect.top - b.rect.top;
        return Math.abs(diffY) > 15 ? diffY : a.rect.left - b.rect.left;
      })
      .map((p) => p.image);

  // Builds a slide from a DOM img already loaded on the page.
  const imgToSlide = (image) => {
    const entries = parseSrcset(image.srcset);
    const largest = entries[0];
    const src = largest ? largest.url : image.src;

    let width, height;
    if (image.naturalWidth > 0 && largest) {
      width = largest.w;
      height = Math.round(image.naturalHeight * (largest.w / image.naturalWidth));
    } else if (image.naturalWidth > 0) {
      width = image.naturalWidth;
      height = image.naturalHeight;
    }

    return {
      src,
      srcset: image.srcset || undefined,
      alt: image.alt,
      ...(width && height ? { width, height } : {}),
      msrc: image.src,
    };
  };

  // Fetches an image URL and resolves with its natural dimensions.
  // Uses a 1s timeout as a safety net; resolves null on failure.
  const fetchDimensions = (url) =>
    Promise.race([
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = () => resolve(null);
        img.src = url;
      }),
      new Promise((resolve) => setTimeout(() => resolve(null), 1000)),
    ]);

  // --- OPENERS ---

  // Interior and event photos: every photo of the same .gallery, in the order they show on screen.
  const openGroupLightbox = (img, link) => {
    const imgs = sortGalleryImgs(link.closest('.gallery') || link);
    openPswp({
      slides: imgs.map(imgToSlide),
      index: Math.max(0, imgs.indexOf(img)),
      opener: link,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
    });
  };

  const openCatalogLightbox = async (img, link) => {
    const itemNumber = img.dataset.itemNumber;
    const count = parseInt(img.dataset.imageCount || 1);

    // Indices of the extra images that actually exist on disk. The numbering may
    // contain gaps (e.g. 1,3,4), so never assume a contiguous 1..count-1 range.
    // Falls back to that range when the attribute is missing (stale cached HTML).
    const indices = (img.dataset.imageIndices || '')
      .split(',')
      .map((s) => parseInt(s, 10))
      .filter((n) => Number.isInteger(n) && n > 0);
    const extraIndices = img.dataset.imageIndices !== undefined
      ? indices
      : Array.from({ length: Math.max(0, count - 1) }, (_, i) => i + 1);

    const makeSrcset = (suffix) =>
      [
        `/assets/img/catalog/480/${itemNumber}${suffix}-480.webp 480w`,
        `/assets/img/catalog/800/${itemNumber}${suffix}-800.webp 800w`,
        `/assets/img/catalog/1400/${itemNumber}${suffix}-1400.webp 1400w`,
      ].join(', ');

    const dimsAt1400 = (naturalW, naturalH) =>
      naturalW > 0
        ? { width: 1400, height: Math.round(1400 * (naturalH / naturalW)) }
        : {};

    const firstSlide = {
      src: `/assets/img/catalog/1400/${itemNumber}-1400.webp`,
      srcset: makeSrcset(''),
      alt: img.alt,
      description: img.alt,
      msrc: img.src,
      ...dimsAt1400(img.naturalWidth, img.naturalHeight),
    };

    const slides = [firstSlide];

    if (extraIndices.length) {
      // Preload extra images at 480px to read their aspect ratios.
      // These are likely already cached since they appear as thumbnails on the page.
      const extraDims = await Promise.all(
        extraIndices.map((n) =>
          fetchDimensions(`/assets/img/catalog/480/${itemNumber}-${n}-480.webp`)
        )
      );

      extraIndices.forEach((n, i) => {
        const dim = extraDims[i];
        slides.push({
          src: `/assets/img/catalog/1400/${itemNumber}-${n}-1400.webp`,
          srcset: makeSrcset(`-${n}`),
          alt: img.alt,
          description: img.alt,
          ...(dim ? dimsAt1400(dim.w, dim.h) : {}),
        });
      });
    }

    openPswp({ slides, index: 0, opener: link, hasCaption: true, roundedCorners: true });
  };

  // --- PHOTOSWIPE ---

  // opener: the link that opened the lightbox; focus goes back to it on close.
  const openPswp = ({ slides, index, opener, hasCaption = false, padding = null, roundedCorners = false }) => {
    const defaultPadding = { top: 16, bottom: hasCaption ? 48 : 16, left: 16, right: 16 };
    const pswp = new PhotoSwipe({
      dataSource: slides,
      index,
      bgOpacity: 1,
      spacing: 0.12,
      pinchToClose: false,
      padding: padding || defaultPadding,
      ...textOptions,
      // Focus goes back to the link below, after the page is put back in place, without scrolling.
      returnFocus: false,
    });

    pswp.on('beforeOpen', () => {
      const scrollY = window.scrollY;
      document.body.dataset.pswpScrollY = scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overscrollBehavior = 'none';
    });
    pswp.on('destroy', () => {
      const scrollY = parseInt(document.body.dataset.pswpScrollY || '0');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overscrollBehavior = '';
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, scrollY);
      setTimeout(() => { document.documentElement.style.scrollBehavior = ''; }, 10);
    });
    // The hold brings the browser's bars back while the viewer opens, and the screen gets 40 to 90 px shorter, but
    // PhotoSwipe measured it at the tap and only listens for size changes once the opening animation has ended: the
    // photo stayed too low, a tall one cut off at the bottom. Fit it again then (HTDev PhotoSwipe playbook, part 4).
    pswp.on('openingAnimationEnd', () => pswp.updateSize(true));
    pswp.on('destroy', () => {
      // PhotoSwipe moved focus into the viewer when it opened: give it back to the photo's link (unless
      // something else on the page has taken it since).
      const active = document.activeElement;
      if (!active || active === document.body || pswp.element?.contains(active)) opener?.focus({ preventScroll: true });
    });

    // Chrome on iPhone: with the page held, Chrome can leave a band above and under the viewer, in the page's
    // background colour. Fade that colour to the viewer's and back, with the viewer, in Chrome only (HTDev
    // PhotoSwipe playbook, "Hold the page still", part 3). Only the style attributes of <html> and <body> change.
    if (/CriOS\//.test(navigator.userAgent)) {
      const html = document.documentElement.style;
      const body = document.body.style;
      let before = null;
      const fadeTo = (colours) => {
        const { element, options } = pswp;
        // PhotoSwipe sets its duration just before both animation events.
        const duration = element.style.getPropertyValue('--pswp-transition-duration') || '0ms';
        html.transition = body.transition = `background-color ${duration} ${options.easing}`;
        [html.backgroundColor, body.backgroundColor] = colours;
      };
      pswp.on('openingAnimationStart', () => {
        before = {
          colours: [html.backgroundColor, body.backgroundColor],
          transitions: [html.transition, body.transition],
        };
        const colour = getComputedStyle(pswp.element).getPropertyValue('--pswp-bg').trim() || '#000';
        fadeTo([colour, colour]);
      });
      pswp.on('closingAnimationStart', () => { if (before) fadeTo(before.colours); });
      pswp.on('destroy', () => {
        if (!before) return;
        [html.transition, body.transition] = before.transitions;
        [html.backgroundColor, body.backgroundColor] = before.colours;
        before = null;
      });
    }

    if (hasCaption) {
      pswp.on('uiRegister', () => {
        pswp.ui.registerElement({
          name: 'caption',
          order: 9,
          isButton: false,
          appendTo: 'root',
          onInit: (el) => {
            el.className = 'pswp__custom-caption';
            pswp.on('change', () => {
              el.textContent = pswp.currSlide.data.description || '';
            });
          },
        });
      });
    }

    // Safari on iOS 26 paints the areas behind its bottom bar and around the clock in a colour it picks itself, at
    // the moment the viewer appears, while the backdrop is still fading in: with the page held, a block with its own
    // background colour behind the screen's edge gave that band its colour until the viewer closed. Two boxes that
    // carry the backdrop's colour in their styles, across the viewer's top and bottom, make Safari take the viewer's
    // colour every time; they paint nothing. Styles: .pswp__edge in assets/css/input.css (iPhone and iPad browsers
    // only). firstUpdate runs inside init(), once pswp.element is in the page; the boxes go away with the viewer.
    pswp.on('firstUpdate', () => {
      for (const side of ['top', 'bottom']) {
        const edge = document.createElement('div');
        edge.className = `pswp__edge pswp__edge--${side}`;
        edge.setAttribute('aria-hidden', 'true');
        pswp.element.append(edge);
      }
    });

    pswp.init();
    // pswp.element exists only after init(). It is a dialog: give it a name (axe: aria-dialog-name), and say it
    // is modal, since PhotoSwipe keeps the focus inside it.
    if (texts.viewer) pswp.element.setAttribute('aria-label', texts.viewer);
    pswp.element.setAttribute('aria-modal', 'true');
    if (roundedCorners) pswp.element.classList.add('pswp--rounded');
  };
});
