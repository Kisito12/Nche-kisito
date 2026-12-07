/* =====================================================================
   JT STUDIOS: SCRIPT
   Sections:
     1. Settings (your WhatsApp number)
     2. Elements used by the script
     3. WhatsApp links and contact form
     4. Footer year and back-to-top button
     5. Hero slideshow
     6. Touch glow on cards
     7. Video preview (6 seconds on hover or touch)
     8. Photo / video viewer (pop-up)
     9. Fade-in on scroll
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. SETTINGS
   WHATSAPP: country code + your number, digits only (no plus sign,
             no spaces). For Cameroon, 237 + your 9-digit number,
             for example '237612345678'
   --------------------------------------------------------------------- */
const WHATSAPP = '237650241568';
const SLIDE_MS = 6000;     // time between hero photos (milliseconds)
const PREVIEW_MS = 6000;   // length of the video preview (milliseconds)


/* ---------------------------------------------------------------------
   2. ELEMENTS USED BY THE SCRIPT
   --------------------------------------------------------------------- */
const cards = Array.from(document.querySelectorAll('.card'));
const viewer = document.getElementById('lb');
const viewerMedia = document.getElementById('lbbox');
const viewerCaption = document.getElementById('lbcap');
let current = 0;


/* ---------------------------------------------------------------------
   3. WHATSAPP LINKS AND CONTACT FORM
   Every message from the form goes to your WhatsApp.
   --------------------------------------------------------------------- */
function whatsappReady() {
  return /^\d{8,15}$/.test(WHATSAPP);
}

// the "Chat with us" link
document.querySelectorAll('[data-wa]').forEach(function (link) {
  if (whatsappReady()) {
    link.href = 'https://wa.me/' + WHATSAPP;
  }
});
  // the floating green WhatsApp button
const waFloat = document.getElementById('waFloat');
const helloText = 'Hello JT Studios, I would like to know more about your services.';

if (whatsappReady()) {
  waFloat.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(helloText);
} else {
  waFloat.addEventListener('click', function (e) {
    e.preventDefault();
    alert('The WhatsApp number is not set yet. Please try again later.');
  });
}

// the contact form
const contactForm = document.getElementById('contactForm');

contactForm.addEventListener('submit', function (e) {
  e.preventDefault();

  if (!whatsappReady()) {
    alert('The WhatsApp number is not set yet. Please try again later.');
    return;
  }

  const name = document.getElementById('cname').value.trim();
  const service = document.getElementById('cservice').value;
  const message = document.getElementById('cmsg').value.trim();

  const t = window.JT_t || function (x) { return x; };   // French or English, set by lang.js
  const text = t('Hello JT Studios, my name is ') + name + '.\n' +
               t('I am interested in: ') + t(service) + '.\n\n' + message;
  const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);

  // open WhatsApp in a new tab; if the browser blocks it, open it in this tab
  const opened = window.open(url, '_blank');
  if (!opened) {
    window.location.href = url;
  }

  contactForm.reset();
});


/* ---------------------------------------------------------------------
   4. FOOTER YEAR AND BACK-TO-TOP BUTTON
   --------------------------------------------------------------------- */
document.getElementById('year').textContent = new Date().getFullYear();

const toTop = document.getElementById('toTop');
window.addEventListener('scroll', function () {
  toTop.classList.toggle('show', window.scrollY > 600);
}, { passive: true });
toTop.addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});


/* ---------------------------------------------------------------------
   5. HERO SLIDESHOW
   --------------------------------------------------------------------- */
const slides = Array.from(document.querySelectorAll('.slide'));
const dotsBox = document.getElementById('dots');
let slideIndex = 0;
let slideTimer;

const dots = slides.map(function (slide, i) {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'dot' + (i === 0 ? ' on' : '');
  dot.setAttribute('aria-label', 'Slide ' + (i + 1));
  dot.addEventListener('click', function () {
    goToSlide(i);
    restartSlides();
  });
  dotsBox.appendChild(dot);
  return dot;
});

function goToSlide(i) {
  slides[slideIndex].classList.remove('active');
  dots[slideIndex].classList.remove('on');
  slideIndex = (i + slides.length) % slides.length;
  slides[slideIndex].classList.add('active');
  dots[slideIndex].classList.add('on');
}

function restartSlides() {
  clearInterval(slideTimer);
  slideTimer = setInterval(function () {
    goToSlide(slideIndex + 1);
  }, SLIDE_MS);
}

restartSlides();


/* ---------------------------------------------------------------------
   6. TOUCH GLOW ON CARDS (the shadow shows the moment a finger touches)
   --------------------------------------------------------------------- */
document.querySelectorAll('.card, .member, .service, .step').forEach(function (el) {
  el.addEventListener('touchstart', function () {
    el.classList.add('touched');
  }, { passive: true });

  ['touchend', 'touchcancel'].forEach(function (eventName) {
    el.addEventListener(eventName, function () {
      setTimeout(function () {
        el.classList.remove('touched');
      }, 250);
    }, { passive: true });
  });
});


/* ---------------------------------------------------------------------
   7. VIDEO PREVIEW (muted, plays for 6 seconds on hover or touch)
   --------------------------------------------------------------------- */
const previewTimers = new WeakMap();

function startPreview(card) {
  const video = card.querySelector('video');
  if (!video) return;
  clearTimeout(previewTimers.get(card));
  video.muted = true;
  video.currentTime = 0;
  video.play().catch(function () {});
  card.classList.add('playing');
  previewTimers.set(card, setTimeout(function () {
    stopPreview(card);
  }, PREVIEW_MS));
}

function stopPreview(card) {
  const video = card.querySelector('video');
  if (!video) return;
  clearTimeout(previewTimers.get(card));
  video.pause();
  video.currentTime = 0;
  card.classList.remove('playing');
}

cards.filter(function (card) {
  return card.dataset.type === 'video';
}).forEach(function (card) {
  card.addEventListener('mouseenter', function () { startPreview(card); });
  card.addEventListener('mouseleave', function () { stopPreview(card); });
  card.addEventListener('touchstart', function () { startPreview(card); }, { passive: true });
  card.addEventListener('touchmove', function () { stopPreview(card); }, { passive: true });
});


/* ---------------------------------------------------------------------
   8. PHOTO / VIDEO VIEWER (pop-up)
   --------------------------------------------------------------------- */
function openViewer(i) {
  current = (i + cards.length) % cards.length;
  const card = cards[current];
  cards.forEach(stopPreview);
  viewerMedia.innerHTML = '';

  let media;
  if (card.dataset.type === 'video') {
    media = document.createElement('video');
    media.src = card.dataset.src;
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
  } else {
    media = document.createElement('img');
    media.src = card.dataset.src;
    media.alt = card.querySelector('figcaption').textContent;
  }

  viewerMedia.appendChild(media);
  viewerCaption.textContent = card.querySelector('figcaption').textContent;
  viewer.classList.add('open');
}

function closeViewer() {
  viewer.classList.remove('open');
  viewerMedia.innerHTML = '';   // also stops a playing video
}

cards.forEach(function (card, i) {
  card.addEventListener('click', function () { openViewer(i); });
});

document.getElementById('lbx').addEventListener('click', closeViewer);
document.getElementById('lbp').addEventListener('click', function () { openViewer(current - 1); });
document.getElementById('lbn').addEventListener('click', function () { openViewer(current + 1); });

viewer.addEventListener('click', function (e) {
  if (e.target === viewer) closeViewer();
});

document.addEventListener('keydown', function (e) {
  if (!viewer.classList.contains('open')) return;
  if (e.key === 'Escape') closeViewer();
  if (e.key === 'ArrowLeft') openViewer(current - 1);
  if (e.key === 'ArrowRight') openViewer(current + 1);
});

// swipe left or right inside the viewer (iPad)
let swipeStartX = 0;
viewer.addEventListener('touchstart', function (e) {
  swipeStartX = e.touches[0].clientX;
}, { passive: true });
viewer.addEventListener('touchend', function (e) {
  const diff = e.changedTouches[0].clientX - swipeStartX;
  if (Math.abs(diff) > 60) openViewer(current + (diff < 0 ? 1 : -1));
}, { passive: true });


/* ---------------------------------------------------------------------
   9. FADE-IN ON SCROLL
   --------------------------------------------------------------------- */
const revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach(function (section) {
  revealObserver.observe(section);
});

/* =====================================================================
   EXTRA: INTERACTIVE EFFECTS (added at the end)
   ===================================================================== */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* 1. Number the cards in each grid so they pop in one after another */
  document.querySelectorAll('.services, .steps, .gallery, .team, .profiles, .timeline').forEach(function (group) {
    Array.from(group.children).forEach(function (child, i) {
      child.style.setProperty('--i', i);
    });
  });


  /* 2. Menu: highlight the link of the section you are viewing */
  const menu = document.querySelector('.menu');
  const menuLinks = menu ? Array.from(menu.querySelectorAll('a[href^="#"]')) : [];

  const spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      menuLinks.forEach(function (link) {
        const on = link.getAttribute('href') === '#' + entry.target.id;
        link.classList.toggle('is-active', on);
        if (on) {
          // keep the active link visible inside the sideways-scrolling menu
          const left = link.getBoundingClientRect().left - menu.getBoundingClientRect().left + menu.scrollLeft;
          menu.scrollTo({ left: left - menu.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' });
        }
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  menuLinks.forEach(function (link) {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) spy.observe(target);
  });


  /* 3. Scroll progress bar and a soft movement of the hero text */
  const progress = document.getElementById('progress');
  const hero = document.querySelector('.hero');
  const heroContent = document.querySelector('.hero__content');
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    if (progress) {
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }

    if (heroContent && hero && !reduceMotion) {
      const h = hero.offsetHeight;
      if (y < h) {
        heroContent.style.transform = 'translateY(' + (y * 0.18) + 'px)';
        heroContent.style.opacity = String(Math.max(0, 1 - y / (h * 0.85)));
      }
    }

    // at the very top, no menu link is highlighted
    if (y < 200) {
      menuLinks.forEach(function (link) { link.classList.remove('is-active'); });
    }

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  onScroll();


  /* 4. Gold glow that follows the finger or mouse on cards */
  document.querySelectorAll('.card, .service, .step, .member, .profile, .xp__card').forEach(function (el) {
    function move(e) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
  });


  /* 5. Touch glow on the new Profile and Experience cards (iPad and phone) */
  document.querySelectorAll('.profile, .xp__card').forEach(function (el) {
    el.addEventListener('touchstart', function () {
      el.classList.add('touched');
    }, { passive: true });

    ['touchend', 'touchcancel'].forEach(function (eventName) {
      el.addEventListener(eventName, function () {
        setTimeout(function () { el.classList.remove('touched'); }, 250);
      }, { passive: true });
    });
  });


  /* 6. Ripple on buttons when pressed */
  document.querySelectorAll('.btn, .cv-btn').forEach(function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      if (reduceMotion) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height);
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.left = (e.clientX - r.left - size / 2) + 'px';
      dot.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(dot);
      dot.addEventListener('animationend', function () { dot.remove(); });
    });
  });
})();
