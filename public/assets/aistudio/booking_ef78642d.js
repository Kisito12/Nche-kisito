/* =====================================================================
   JT STUDIOS: BOOKING PAGE SCRIPT
   CHANGE THIS: your WhatsApp number, country code + number, digits only.
   (It is the same number as in script.js.)
   ===================================================================== */
const WHATSAPP = '237650241568';

function whatsappReady() {
  return /^\d{8,15}$/.test(WHATSAPP);
}

// the floating green WhatsApp button
const waFloat = document.getElementById('waFloat');
if (waFloat) {
  if (whatsappReady()) {
    waFloat.href = 'https://wa.me/' + WHATSAPP + '?text=' +
      encodeURIComponent('Hello JT Studios, I would like to know more about your services.');
  } else {
    waFloat.addEventListener('click', function (e) {
      e.preventDefault();
      alert('The WhatsApp number is not set yet. Please try again later.');
    });
  }
}

// footer year and back-to-top button
document.getElementById('year').textContent = new Date().getFullYear();
const toTop = document.getElementById('toTop');
window.addEventListener('scroll', function () {
  toTop.classList.toggle('show', window.scrollY > 600);
}, { passive: true });
toTop.addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});


/* =====================================================================
   BOOKING: packages, prices and the booking form
   CHANGE THIS: every package and price is in the PACKAGES block below.
   The cards, the form choices and the WhatsApp message all follow it.
   ===================================================================== */
(function () {
  const form = document.getElementById('bookingForm');
  if (!form) return;

  const OTHER_SERVICES = ['Video editing', 'Logo design', 'Flyer design', 'Website', 'The full package', 'Something else'];
  // CHANGE THIS: dates you are already booked, written like '2026-12-24'. Clients cannot book these days.
  const BUSY_DATES = [];
  // CHANGE THIS: how clients pay and your booking rules, one line each. While both lists are empty the box stays hidden.
  // Example: methods: ['MTN MoMo: 6XX XXX XXX (name)'], rules: ['The deposit is not refunded after 48 hours.']
  const PAYMENT = { methods: [], rules: [] };
  // CHANGE THIS: your prices for logos, flyers and websites. While this list is empty there is no Design tab.
  // Example: { name: 'Logo design', price: 15000, items: ['2 concepts', 'Free corrections', 'PNG and PDF files'] }
  const DESIGN = [];
  // CHANGE THIS: real reviews from your clients. While this list is empty the reviews box stays hidden.
  // Example: { name: 'Marie N.', service: 'Birthday coverage', text: 'The photos were beautiful.' }
  const REVIEWS = [];
  const DELIVERY = 'Edited photos and videos are delivered within 7–14 calendar days, depending on the package.';

  const PACKAGES = {
    photo: {
      label: 'Photo shoot',
      intro: 'Portraits in our studio or at a place you choose. A studio shoot starts from 25,000 FCFA and an outdoor shoot from 35,000 FCFA.',
      places: ['In the studio', 'Outdoor, at my preferred location', 'Studio and outdoor'],
      plans: [
        { name: 'Essential', tag: 'Studio only', price: 25000, places: [0],
          items: ['7 professionally edited pictures', 'Studio session (indoor)', 'Up to 1 hour', 'Digital delivery'] },
        { name: 'Elegance', tag: 'Studio or outdoor', price: 70000, places: [0, 1],
          items: ['20 professionally edited pictures', 'Up to 2 hours', '2 outfit changes', 'Digital delivery'] },
        { name: 'Signature', tag: 'Premium', price: 120000, places: [2], top: true,
          items: ['30 professionally edited pictures', 'Full session (studio and outdoor)', 'Up to 3 hours', 'Multiple outfit changes', 'Creative concept and direction', 'Digital delivery'] }
      ],
      chips: { title: 'Ideal for', list: ['Personal portraits', 'Family portraits', 'Professional profiles (CV, LinkedIn)', 'Fashion and modelling', 'Special occasions'] },
      compare: [
        ['Price', '25,000 FCFA', '70,000 FCFA', '120,000 FCFA'],
        ['Edited pictures', '7', '20', '30'],
        ['Time', 'Up to 1 hour', 'Up to 2 hours', 'Up to 3 hours'],
        ['Setting', 'Studio only', 'Studio or outdoor', 'Studio and outdoor'],
        ['Outfit changes', '–', '2', 'Multiple'],
        ['Creative concept and direction', '–', '–', 'Included']
      ],
      links: [['See our photo work', 'index.html#photo']],
      notes: []
    },
    event: {
      label: 'Event coverage',
      intro: 'Photo and video coverage for the events below. Packages start from 35,000 FCFA.',
      plans: [
        { name: 'Essential', tag: 'Affordable', price: 35000,
          items: ['1 photographer', 'Up to 2 hours of coverage', 'Key event moments', '20–30 edited photos', 'Digital delivery'] },
        { name: 'Elegance', tag: 'Standard', price: 75000,
          items: ['1 photographer and 1 videographer', 'Up to 4 hours of coverage', 'Full event coverage', '60–80 edited photos', '2–3 minute highlight video', 'Digital delivery'] },
        { name: 'Signature', tag: 'Premium', price: 150000, top: true,
          items: ['2 photographers and 1 videographer', 'Up to 6 hours of coverage', 'Extended event coverage', '120+ edited photos', '5–10 minute cinematic video', 'Social media teaser (30–60 seconds)', 'Digital and USB delivery'] }
      ],
      chips: { title: 'Events we cover (from 35,000 FCFA each)', list: ['Baptism and child dedication', 'Graduation and school events', 'Church programs and conferences', 'Corporate events and seminars', 'Engagement and traditional ceremonies', 'Baby showers and gender reveals', 'Concerts and live performances', 'Funerals and memorial services'] },
      compare: [
        ['Price', '35,000 FCFA', '75,000 FCFA', '150,000 FCFA'],
        ['Team', '1 photographer', '1 photographer and 1 videographer', '2 photographers and 1 videographer'],
        ['Coverage', 'Up to 2 hours', 'Up to 4 hours', 'Up to 6 hours'],
        ['Edited photos', '20–30', '60–80', '120+'],
        ['Video', '–', '2–3 minute highlight', '5–10 minute cinematic'],
        ['Social media teaser', '–', '–', '30–60 seconds'],
        ['Delivery', 'Digital', 'Digital', 'Digital and USB']
      ],
      links: [['See our photo work', 'index.html#photo'], ['See our video work', 'index.html#video']],
      notes: [DELIVERY]
    },
    birthday: {
      label: 'Birthday coverage',
      intro: 'Capture your special day and create lasting memories, with photos, video or both.',
      plans: [
        { name: 'Essential', tag: 'Affordable', price: 35000, blurb: 'Perfect for simple and memorable birthday celebrations.',
          items: ['1 photographer', 'Up to 2 hours of birthday coverage', 'Cake cutting and birthday portraits', 'Family and friends group pictures', '30 professionally edited photos', 'Digital delivery'] },
        { name: 'Elegance', tag: 'Standard', price: 75000, blurb: 'A more complete coverage of your special day.',
          items: ['1 photographer and 1 videographer', 'Up to 4 hours of coverage', 'Birthday preparation and decoration shots', 'Cake cutting, speeches and celebration', '70 professionally edited photos', '2–3 minute birthday highlight video', 'Digital delivery'] },
        { name: 'Signature', tag: 'Premium', price: 150000, top: true, blurb: 'The complete, cinematic birthday experience.',
          items: ['1 photographer and 1 videographer', 'Up to 6 hours of coverage', 'Pre-birthday portrait session', 'Full party coverage (arrival, activities, cake cutting, speeches, dancing and more)', '120 professionally edited photos', '3–5 minute cinematic birthday highlight', '15–25 minute birthday film', '30-second social media teaser', 'Digital and USB delivery'] }
      ],
      extras: [
        { name: 'Pre-birthday photoshoot', price: 25000 },
        { name: 'Extra photographer', price: 25000 },
        { name: 'Extra videographer', price: 35000 },
        { name: 'Birthday photo album', price: 25000, from: true },
        { name: 'Additional coverage hour', price: 10000 }
      ],
      compare: [
        ['Price', '35,000 FCFA', '75,000 FCFA', '150,000 FCFA'],
        ['Team', '1 photographer', '1 photographer and 1 videographer', '1 photographer and 1 videographer'],
        ['Coverage', 'Up to 2 hours', 'Up to 4 hours', 'Up to 6 hours'],
        ['Edited photos', '30', '70', '120'],
        ['Video', '–', '2–3 minute highlight', '3–5 minute highlight and 15–25 minute film'],
        ['Pre-birthday portrait session', '–', '–', 'Included'],
        ['Social media teaser', '–', '–', '30 seconds'],
        ['Delivery', 'Digital', 'Digital', 'Digital and USB']
      ],
      links: [['See our photo work', 'index.html#photo'], ['See our video work', 'index.html#video']],
      notes: ['Payment: 50% booking deposit to confirm your date, and 50% balance before or on the event day.', DELIVERY]
    }
  };

  if (DESIGN.length) {
    PACKAGES.design = {
      label: 'Design and web',
      intro: 'Logos, flyers and websites. Prices start from the amounts below.',
      plans: DESIGN.map(function (d) { return { name: d.name, tag: d.tag || 'Design', price: d.price, items: d.items || [] }; }),
      links: [['See our design work', 'index.html#design']],
      notes: []
    };
    OTHER_SERVICES.splice(1, 3);   // logo, flyer and website are now in the Design tab
  }

  const $ = function (id) { return document.getElementById(id); };
  const t = function (s) { return window.JT_t ? window.JT_t(s) : s; };   // French or English, set by lang.js
  const LOCALE = function () { return document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-GB'; };
  const svc = $('bservice'), pkg = $('bpkg'), place = $('bplace'), eventSel = $('bevent');
  const extrasBox = $('bextras'), summary = $('bsummary'), dateInput = $('bdate'), note = $('bookingNote');
  const dateLabel = document.querySelector('label[for="bdate"]');
  const tabsBox = $('pkgTabs'), panel = $('pkgPanel');

  function money(n) { return n.toLocaleString('en-US') + ' FCFA'; }
  function key() { return PACKAGES[svc.value] ? svc.value : 'other'; }
  function fill(select, pairs) {
    select.innerHTML = '';
    pairs.forEach(function (o) { select.add(new Option(o[1], o[0])); });
  }


  /* ---------- the package cards ---------- */
  function panelHTML(k) {
    const p = PACKAGES[k];
    let h = '<p class="pkg-intro">' + p.intro + '</p><div class="pkgs">';
    p.plans.forEach(function (plan, i) {
      h += '<article class="pkg' + (plan.top ? ' pkg--top' : '') + '">' +
        '<span class="pkg__tag">' + plan.tag + '</span>' +
        '<h3>' + plan.name + '</h3>' +
        '<p class="pkg__price">' + plan.price.toLocaleString('en-US') + ' <small>FCFA</small></p>' +
        (plan.blurb ? '<p class="pkg__blurb">' + plan.blurb + '</p>' : '') +
        '<ul>' + plan.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn btn--gold" data-pick="' + k + '" data-i="' + i + '">Choose ' + plan.name + '</button>' +
        '</article>';
    });
    h += '</div>';
    if (p.compare) h += '<div class="table-wrap"><table class="cmp"><thead><tr><th></th>' +
      p.plans.map(function (pl) { return '<th>' + pl.name + '</th>'; }).join('') + '</tr></thead><tbody>' +
      p.compare.map(function (r) {
        return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    if (p.chips) {
      h += '<div class="pkg-extra"><h4>' + p.chips.title + '</h4><div class="tags tags--left">' +
        p.chips.list.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') + '</div></div>';
    }
    if (p.extras) {
      h += '<div class="pkg-extra"><h4>Additional services (optional)</h4><ul>' +
        p.extras.map(function (x) {
          return '<li><span>' + x.name + '</span><strong>' + (x.from ? 'From ' : '') + money(x.price) + '</strong></li>';
        }).join('') + '</ul></div>';
    }
    p.notes.forEach(function (n) { h += '<p class="pkg-note">' + n + '</p>'; });
    if (p.links) h += '<p class="pkg-links">' + p.links.map(function (l) {
      return '<a class="cv-btn" href="' + l[1] + '">' + l[0] + '</a>';
    }).join('') + '</p>';
    return h;
  }

  function showPanel(k) {
    tabsBox.querySelectorAll('.tab').forEach(function (t) {
      t.setAttribute('aria-selected', String(t.dataset.tab === k));
    });
    panel.innerHTML = panelHTML(k);
  }


  /* ---------- the form follows the chosen service ---------- */
  function updatePlaces() {
    if (key() !== 'photo') return;
    const p = PACKAGES.photo;
    fill(place, p.plans[Number(pkg.value)].places.map(function (j) { return [p.places[j], p.places[j]]; }));
  }

  function chosen() {
    const k = key(), p = PACKAGES[k], plan = p.plans[Number(pkg.value)];
    const extras = k === 'birthday'
      ? Array.from(extrasBox.querySelectorAll('input:checked')).map(function (i) { return p.extras[Number(i.value)]; })
      : [];
    let total = plan.price, from = false;
    extras.forEach(function (x) { total += x.price; if (x.from) from = true; });
    return { k: k, p: p, plan: plan, extras: extras, total: total, from: from };
  }

  function updateSummary() {
    if (!PACKAGES[key()]) {
      summary.textContent = 'We will send you a price on WhatsApp after we talk about your project.';
      return;
    }
    const c = chosen();
    let html = '<strong>' + (c.from ? 'From ' : '') + money(c.total) + '</strong><br>' + c.p.label + ': ' + c.plan.name;
    if (c.extras.length) html += ' + ' + c.extras.length + (c.extras.length === 1 ? ' extra' : ' extras');
    if (c.k === 'birthday') html += '<br>Deposit to confirm your date (50%): ' + (c.from ? 'from ' : '') + money(Math.round(c.total / 2));
    summary.innerHTML = html;
  }

  function setCategory() {
    const k = key(), p = PACKAGES[k];
    form.querySelectorAll('[data-for]').forEach(function (el) {
      el.hidden = el.dataset.for.split(' ').indexOf(k) < 0;
    });
    dateLabel.textContent = p ? 'Preferred date' : 'Needed by (date)';
    if (p) {
      fill(pkg, p.plans.map(function (pl, i) { return [String(i), pl.name + ' – ' + money(pl.price)]; }));
      showPanel(k);
      updatePlaces();
    }
    updateSummary();
  }

  function pick(k, i) {
    svc.value = k;
    setCategory();
    pkg.value = String(i);
    updatePlaces();
    updateSummary();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }


  /* ---------- set everything up ---------- */
  fill(svc, Object.keys(PACKAGES).map(function (k) { return [k, PACKAGES[k].label]; })
    .concat(OTHER_SERVICES.map(function (s) { return [s, s]; })));
  fill(eventSel, PACKAGES.event.chips.list.map(function (t) { return [t, t]; }));
  extrasBox.innerHTML = PACKAGES.birthday.extras.map(function (x, i) {
    return '<label class="check"><input type="checkbox" value="' + i + '"> <span>' + x.name + '</span> <em>' +
      (x.from ? 'from ' : '') + money(x.price) + '</em></label>';
  }).join('');
  tabsBox.innerHTML = Object.keys(PACKAGES).map(function (k) {
    return '<button type="button" class="tab" role="tab" data-tab="' + k + '">' + PACKAGES[k].label + '</button>';
  }).join('');

  tabsBox.addEventListener('click', function (e) {
    const t = e.target.closest('[data-tab]');
    if (t) showPanel(t.dataset.tab);
  });
  panel.addEventListener('click', function (e) {
    const b = e.target.closest('[data-pick]');
    if (b) pick(b.dataset.pick, Number(b.dataset.i));
  });
  svc.addEventListener('change', setCategory);
  pkg.addEventListener('change', function () { updatePlaces(); updateSummary(); });
  extrasBox.addEventListener('change', updateSummary);

  // no booking in the past
  function todayString() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  dateInput.min = todayString();
  setCategory();
  window.JT_BOOKING = 4;   // tells index.html that this booking code started


  /* ---------- dates you are already booked ---------- */
  function isBusy(v) { return BUSY_DATES.indexOf(v) !== -1; }
  function niceShort(v) {
    const s = v.split('-');
    return new Date(Number(s[0]), Number(s[1]) - 1, Number(s[2])).toLocaleDateString(LOCALE(), {
      weekday: 'short', day: 'numeric', month: 'short'
    });
  }
  const upcomingBusy = BUSY_DATES.filter(function (d) { return d >= todayString(); }).sort();
  if (upcomingBusy.length) {
    $('busyNote').hidden = false;
    $('busyNote').textContent = 'Already booked: ' + upcomingBusy.map(niceShort).join(', ');
  }
  dateInput.addEventListener('change', function () {
    if (isBusy(dateInput.value)) {
      showNote('We are already booked on ' + niceDate(dateInput.value) + '. Please choose another date.', true);
      dateInput.value = '';
    } else {
      showNote('', false);
    }
  });


  /* ---------- how to pay (shown only when you fill in PAYMENT) ---------- */
  if (PAYMENT.methods.length || PAYMENT.rules.length) {
    const payBox = $('payInfo').querySelector('.info__text');
    PAYMENT.methods.concat(PAYMENT.rules).forEach(function (line) {
      const row = document.createElement('span');
      row.textContent = line;
      payBox.appendChild(row);
    });
    $('payInfo').hidden = false;
  }

  /* ---------- client reviews (shown only when you fill in REVIEWS) ---------- */
  if (REVIEWS.length) {
    REVIEWS.forEach(function (r) {
      const item = document.createElement('div');
      item.className = 'review';
      const text = document.createElement('p');
      text.textContent = '“' + r.text + '”';
      const who = document.createElement('strong');
      who.textContent = r.name + (r.service ? ' – ' + r.service : '');
      item.appendChild(text);
      item.appendChild(who);
      $('reviewList').appendChild(item);
    });
    $('reviewsBox').hidden = false;
  }

  function showNote(text, isError) {
    note.textContent = text;
    note.classList.toggle('is-error', Boolean(isError));
  }

  // "2026-12-05" becomes "Saturday 5 December 2026"
  function niceDate(value) {
    const s = value.split('-');
    return new Date(Number(s[0]), Number(s[1]) - 1, Number(s[2])).toLocaleDateString(LOCALE(), {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }


  /* ---------- send the request to WhatsApp ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!whatsappReady()) {
      showNote('The WhatsApp number is not set yet. Please try again later.', true);
      return;
    }

    const date = dateInput.value;
    if (!date || date < todayString()) {
      showNote('Please choose a date from today onwards.', true);
      dateInput.focus();
      return;
    }
    if (isBusy(date)) {
      showNote('We are already booked on that date. Please choose another date.', true);
      dateInput.focus();
      return;
    }

    const k = key();
    const lines = [t('Hello JT Studios, I would like to book a session.'), '', t('Name') + ': ' + $('bname').value.trim()];

    if (PACKAGES[k]) {
      const c = chosen();
      lines.push(t('Service') + ': ' + t(c.p.label), t('Package') + ': ' + t(c.plan.name) + ' (' + money(c.plan.price) + ')');
      if (k === 'event') lines.push(t('Event') + ': ' + t(eventSel.value));
      if (k === 'photo') lines.push(t('Where') + ': ' + t(place.value));
      else if (k === 'event' || k === 'birthday') lines.push(t('Venue or town') + ': ' + ($('bvenue').value.trim() || t('to be confirmed')));
      if (c.extras.length) {
        lines.push(t('Extras') + ': ' + c.extras.map(function (x) {
          return t(x.name) + ' (' + (x.from ? t('from') + ' ' : '') + money(x.price) + ')';
        }).join(', '));
      }
      lines.push(t('Estimated total') + ': ' + (c.from ? t('from') + ' ' : '') + money(c.total));
      lines.push(t('Date') + ': ' + niceDate(date));
      if (k !== 'design') lines.push(t('Best time') + ': ' + t($('btime').value));
    } else {
      lines.push(t('Service') + ': ' + t(svc.value), t('Needed by') + ': ' + niceDate(date));
    }

    const details = $('bmsg').value.trim();
    if (details) lines.push('', t('Details') + ': ' + details);

    const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
    const opened = window.open(url, '_blank');
    if (!opened) {
      window.location.href = url;
    }

    form.reset();
    dateInput.min = todayString();
    setCategory();
    showNote('WhatsApp is opening. Press send there. Your date is only booked once we confirm it.', false);
  });
})();
