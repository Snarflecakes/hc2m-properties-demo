const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');
document.documentElement.classList.add('nav-ready');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  navigation.classList.toggle('open', open);
  if (!open) navigation.querySelector('.nav-group[open]')?.removeAttribute('open');
}

menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));

function dismissDropdown(target) {
  const group = navigation.querySelector('.nav-group[open]');
  if (group && !group.contains(target)) group.open = false;
}
document.addEventListener('click', event => {
  dismissDropdown(event.target);
  if (!navigation.contains(event.target) && !menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => dismissDropdown(event.target));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const group = navigation.querySelector('.nav-group[open]');
  if (group) {
    group.open = false;
    group.querySelector('summary').focus();
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});

const filterButtons = document.querySelectorAll('[data-filter]');
const cards = document.querySelectorAll('.card');
const locationFilter = document.querySelector('#location');
const bedsFilter = document.querySelector('#beds');
const postcodeFilter = document.querySelector('#search-postcode');
const priceFilter = document.querySelector('#search-price');
const budgetLabel = document.querySelector('.property-filters [data-budget-label]');
const count = document.querySelector('#matches');
const empty = document.querySelector('#empty');
let category = 'all';

function postcodeDistrict(value) {
  const compact = value.toUpperCase().replace(/\s/g, '');
  const fullPostcode = compact.match(/^([A-Z]{1,2}\d[A-Z\d]?)\d[A-Z]{2}$/);
  return fullPostcode ? fullPostcode[1] : compact;
}

function showBudgetLabel(label, kind) {
  if (label) label.textContent = kind === 'rent' ? 'Max monthly rent (£)' : 'Max price (£)';
}

function filterHomes() {
  let visible = 0;
  const district = postcodeDistrict(postcodeFilter?.value ?? '');
  const maxPrice = Number(priceFilter?.value) || Infinity;
  showBudgetLabel(budgetLabel, category);
  if (budgetLabel && category === 'all') budgetLabel.textContent = 'Max price or monthly rent (£)';
  for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  for (const card of cards) {
    const matchesCategory = category === 'all' || card.dataset.kind === category;
    const matchesArea = !locationFilter?.value || card.dataset.area === locationFilter.value;
    const matchesBeds = Number(card.dataset.beds) >= Number(bedsFilter?.value || 0);
    const matchesPostcode = !district || card.dataset.postcode === district;
    const matchesPrice = Number(card.dataset.price) <= maxPrice;
    card.hidden = !(matchesCategory && matchesArea && matchesBeds && matchesPostcode && matchesPrice);
    if (!card.hidden) visible++;
  }
  if (count) count.textContent = visible === 1 ? '1 property' : visible + ' properties';
  if (empty) empty.hidden = visible !== 0;
}
for (const button of filterButtons) {
  button.addEventListener('click', () => {
    category = button.dataset.filter;
    filterHomes();
  });
}
locationFilter?.addEventListener('change', filterHomes);
bedsFilter?.addEventListener('change', filterHomes);
postcodeFilter?.addEventListener('input', filterHomes);
priceFilter?.addEventListener('input', filterHomes);
document.querySelector('#reset')?.addEventListener('click', () => {
  category = 'all';
  locationFilter.value = '';
  bedsFilter.value = '0';
  postcodeFilter.value = '';
  priceFilter.value = '';
  filterHomes();
  filterButtons[0].focus();
});

const params = new URLSearchParams(window.location.search);
if (locationFilter && bedsFilter) {
  postcodeFilter.value = (params.get('postcode') ?? '').slice(0, 10);
  const searchPrice = Number(params.get('maxPrice'));
  if (Number.isFinite(searchPrice) && searchPrice > 0) priceFilter.value = searchPrice;
  category = ['sale', 'rent'].includes(params.get('kind')) ? params.get('kind') : 'all';
  for (const [field, key] of [[locationFilter, 'area'], [bedsFilter, 'beds']]) {
    const value = params.get(key);
    if (Array.from(field.options).some(option => option.value === value)) field.value = value;
  }
  filterHomes();
}
const dialog = document.querySelector('#detail');
if (dialog) {
  const details = JSON.parse(document.querySelector('#property-data').textContent);
  const requested = details.find(home => home.id === params.get('home'));
  let opener;
  function showDetails(home) {
    const content = document.querySelector('#detail-body');
    const template = document.querySelector('#property-detail');
    const fragment = template.content.cloneNode(true);
    const photo = fragment.querySelector('img');
    photo.src = 'assets/' + home.image + '.webp';
    photo.alt = home.alt;
    const sale = home.kind === 'sale';
    const badge = fragment.querySelector('.badge');
    badge.textContent = sale ? 'For sale' : 'To let';
    badge.classList.add(home.kind);
    fragment.querySelector('h2').textContent = home.name;
    fragment.querySelector('.area').textContent = home.area + ', ' + home.code + ' · ' + home.beds + ' bedrooms · ' + home.typ;
    fragment.querySelector('.price span').textContent = sale ? 'Offers over' : 'Per calendar month';
    fragment.querySelector('.price b').textContent = '£' + home.price.toLocaleString('en-GB');
    fragment.querySelector('.description').textContent = home.desc;
    for (const feature of home.features) {
      const item = document.createElement('li');
      item.textContent = feature;
      fragment.querySelector('ul').append(item);
    }
    fragment.querySelector('.btn').href = 'contact.html?' + new URLSearchParams({type:'viewing',home:home.name});
    content.replaceChildren(fragment);
    dialog.showModal();
  }
  function closeDetails() {
    dialog.close();
    const url = new URL(window.location.href);
    url.searchParams.delete('home');
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
    opener?.focus();
  }
  for (const card of cards) {
    const link = card.querySelector('a');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      const url = new URL(link.href);
      const home = details.find(item => item.id === url.searchParams.get('home'));
      if (!home) return;
      event.preventDefault();
      opener = link;
      if (location.protocol !== 'file:') history.replaceState(null, '', url);
      showDetails(home);
    });
  }
  document.querySelector('#close').addEventListener('click', closeDetails);
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDetails(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) closeDetails(); });
  if (requested) {
    opener = document.querySelector('.card a[href="properties.html?home=' + requested.id + '"]');
    showDetails(requested);
  }
}

const form = document.querySelector('#enquiry');
if (form) {
  const topic = document.querySelector('#topic');
  const postcode = document.querySelector('#postcode');
  const success = document.querySelector('#success');
  const titles = {
    general: 'Send an enquiry',
    valuation: 'Free sales valuation',
    rental: 'Free rental valuation',
    viewing: 'Arrange a viewing',
    mortgage: 'Free mortgage consultation',
    insurance: 'Insurance enquiry',
    alerts: 'Property alerts'
  };
  function changeTopic() {
    const needsAddress = topic.value === 'valuation' || topic.value === 'rental';
    document.querySelector('#postcode-label').hidden = !needsAddress;
    postcode.required = needsAddress;
    document.querySelector('#form-title').textContent = titles[topic.value];
  }
  const requestedTopic = params.get('type');
  if (Array.from(topic.options).some(option => option.value === requestedTopic)) topic.value = requestedTopic;
  const enquiryArea = params.get('place');
  if (topic.value === 'general' && enquiryArea) {
    document.querySelector('#message').value = 'I’d like to discuss a property in ' + enquiryArea.slice(0, 80) + '.';
  }
  if (topic.value === 'viewing' && params.get('home')) document.querySelector('#message').value = 'I’d like to arrange a viewing for ' + params.get('home') + '.';
  changeTopic();
  form.hidden = false;
  topic.addEventListener('change', changeTopic);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const name = new FormData(form).get('name');
    document.querySelector('#confirmation').textContent = name + ', this is how your ' + topic.selectedOptions[0].textContent.toLowerCase() + ' would be confirmed. No request has been sent.';
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });
  document.querySelector('#again').addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    changeTopic();
    form.querySelector('[name="name"]').focus();
  });
}

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const quickSearch = document.querySelector('.property-quick-search');
if (quickSearch) {
  const kind = quickSearch.elements.namedItem('kind');
  const label = quickSearch.querySelector('[data-budget-label]');
  kind.addEventListener('change', () => showBudgetLabel(label, kind.value));
}

for (const carousel of document.querySelectorAll('[data-carousel]')) {
  const track = carousel.querySelector('[data-carousel-track]');
  const controls = carousel.querySelector('.carousel-controls');
  const previous = controls.querySelector('[data-carousel-prev]');
  const next = controls.querySelector('[data-carousel-next]');

  function updateControls() {
    const scrollWidth = track.scrollWidth;
    const clientWidth = track.clientWidth;
    const scrollLeft = track.scrollLeft;
    const maximum = scrollWidth - clientWidth;
    controls.hidden = maximum <= 1;
    previous.disabled = scrollLeft <= 1;
    next.disabled = maximum - scrollLeft <= 1;
  }

  function move(direction) {
    const card = track.querySelector(':scope > :not([hidden])');
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: motionPreference.matches ? 'instant' : 'smooth'
    });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', updateControls, {passive: true});
  window.addEventListener('resize', updateControls);
  carousel.querySelector('.segments')?.addEventListener('click', () => {
    track.scrollLeft = 0;
    updateControls();
  });
  requestAnimationFrame(updateControls);
}

// Content remains visible with JavaScript disabled or reduced motion enabled.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!motionPreference.matches) entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.1});
  document.querySelectorAll('.section-head, .card, .split, .editorial figure, .contact-layout aside, .move-card, .neighbourhood-grid .local-card').forEach(item => observer.observe(item));
}

const sceneLink = document.querySelector('#scene-link');
if (sceneLink) {
  const scenes = [
    ['landing-coatbridge', 'Explore Coatbridge', 'areas/coatbridge/'],
    ['villa', 'Tour Drumpellier Avenue', 'homes/drumpellier/'],
    ['sunnyside-office', 'Visit our Sunnyside office', 'contact.html#office']
  ];
  const sceneImage = document.querySelector('.brand-hero-image');
  for (const button of document.querySelectorAll('[data-scene]')) {
    button.addEventListener('click', () => {
      const [image, title, url] = scenes[Number(button.dataset.scene)];
      sceneImage.removeAttribute('srcset');
      sceneImage.removeAttribute('sizes');
      sceneImage.src = 'assets/' + image + '.webp';
      sceneLink.textContent = title;
      sceneLink.href = url;
      for (const tab of document.querySelectorAll('[data-scene]')) tab.setAttribute('aria-pressed', String(tab === button));
      if (!motionPreference.matches) sceneImage.animate([{opacity: .45}, {opacity: 1}], {duration: 420});
    });
  }
}

const areaChoice = document.querySelector('#area-choice');
if (areaChoice) {
  const areaDescriptions = {
    Drumpellier: 'Compare homes with gardens, garages and separate living space.',
    Whifflet: 'Explore flats with shared entrances and plan your walk to Whifflet station.',
    Townhead: 'Look at cottage flats, garden access and the scope for improvements.',
    Airdrie: 'Explore Airdrie and nearby villages, then see the sample rental home.'
  };
  areaChoice.addEventListener('change', () => {
    const place = areaChoice.value;
    const town = place === 'Airdrie' ? place : 'Coatbridge';
    const result = document.querySelector('#area-result');
    result.querySelector('h3').textContent = place;
    result.querySelector('p').textContent = areaDescriptions[place];
    const [guide, homes] = result.querySelectorAll('a');
    guide.href = place === 'Airdrie' ? 'areas/airdrie/' : 'areas/coatbridge/#' + place.toLowerCase();
    homes.href = 'properties.html?area=' + town + '#homes';
    homes.textContent = 'Browse ' + town + ' homes';
  });
}

const savedKey = 'hc2m-shortlist-v1';
let shortlist = new Set();
try {
  const stored = JSON.parse(sessionStorage.getItem(savedKey));
  if (Array.isArray(stored)) shortlist = new Set(stored);
} catch {}
function updateShortlist() {
  for (const button of document.querySelectorAll('[data-save]')) {
    const saved = shortlist.has(button.dataset.save);
    button.textContent = saved ? 'Saved · Remove' : 'Save home';
    button.setAttribute('aria-pressed', String(saved));
  }
  const grid = document.querySelector('#compare-grid');
  if (!grid) return;
  const homes = JSON.parse(document.querySelector('#property-data').textContent).filter(home => shortlist.has(home.id));
  document.querySelector('#compare-status').textContent = homes.length
    ? homes.length + (homes.length === 1 ? ' home saved. Save another to compare.' : ' homes saved for comparison.')
    : 'Save a home from the listings above to compare its price, space and features here.';
  grid.replaceChildren();
  for (const home of homes) {
    const column = document.createElement('article');
    column.innerHTML = '<img alt=""><div><h3><a></a></h3><p class="compare-area"></p><dl></dl><button class="btn outline">Remove home</button></div>';
    column.querySelector('img').src = 'assets/' + home.image + '.webp';
    const link = column.querySelector('a');
    link.href = 'homes/' + home.id + '/';
    link.textContent = home.name;
    column.querySelector('.compare-area').textContent = home.area + ' · ' + home.code;
    for (const [label, value] of [[home.kind === 'rent' ? 'Monthly rent' : 'Offers over', '£' + home.price.toLocaleString('en-GB')], ['Home', home.beds + '-bedroom ' + home.typ.toLowerCase()], ['Features', home.features.join(' · ')]]) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      column.querySelector('dl').append(dt, dd);
    }
    column.querySelector('button').addEventListener('click', () => {
      toggleSaved(home.id);
      (grid.querySelector('button') || document.querySelector('.compare-head a')).focus();
    });
    grid.append(column);
  }
}
function toggleSaved(id) {
  if (shortlist.has(id)) shortlist.delete(id);
  else shortlist.add(id);
  try { sessionStorage.setItem(savedKey, JSON.stringify([...shortlist])); } catch {}
  updateShortlist();
}
for (const button of document.querySelectorAll('[data-save]')) button.addEventListener('click', () => toggleSaved(button.dataset.save));
window.addEventListener('pageshow', () => {
  try {shortlist = new Set(JSON.parse(sessionStorage.getItem(savedKey)) || []);} catch {}
  updateShortlist();
});
updateShortlist();

const viewingPack = document.querySelector('.view-pack');
viewingPack?.addEventListener('change', () => {
  viewingPack.querySelector('output').textContent = viewingPack.querySelectorAll(':checked').length + ' of 2 checked';
});

const wizard = document.querySelector('#valuation-wizard');
if (wizard) {
  let step = 0;
  const stages = [...wizard.querySelectorAll('fieldset')];
  const back = wizard.querySelector('[data-back]');
  const success = document.querySelector('#success');
  function displayStage(moveFocus) {
    stages.forEach((stage, index) => {
      stage.hidden = stage.disabled = index !== step;
    });
    wizard.querySelector('.step-count').textContent = 'Step ' + (step + 1) + ' of 3';
    wizard.querySelector('progress').value = step + 1;
    wizard.querySelector('[type=submit]').textContent = step === 2 ? 'Preview valuation request' : 'Continue';
    back.hidden = step === 0;
    const fields = wizard.elements;
    const summary = fields.type.value + ' · ' + fields.postcode.value.toUpperCase() + ' · ' + fields.timing.value;
    wizard.querySelector('.request-summary').textContent = summary + (fields.notes.value.trim() ? ' · ' + fields.notes.value.trim() : '');
    if (moveFocus) stages[step].querySelector('input,select').focus();
  }
  back.addEventListener('click', () => {step--; displayStage(true);});
  wizard.addEventListener('submit', event => {
    event.preventDefault();
    if (step < 2) {step++; displayStage(true); return;}
    document.querySelector('#confirmation').textContent = wizard.elements.namedItem('name').value + ', your example request is ready for a ' + wizard.elements.type.value.toLowerCase() + ' in ' + wizard.elements.postcode.value.toUpperCase() + '. No booking has been sent.';
    wizard.hidden = true;
    success.hidden = false;
    success.focus();
  });
  document.querySelector('#again').addEventListener('click', () => {
    wizard.reset(); step = 0; success.hidden = true; wizard.hidden = false; displayStage(true);
  });
  wizard.hidden = false;
  displayStage(false);
}

for (const frame of document.querySelectorAll('.video-frame')) {
  const video = frame.querySelector('video');
  if (!video) continue;
  const playButton = document.createElement('button');
  playButton.type = 'button';
  playButton.className = 'video-play';
  const label = video.getAttribute('aria-label');
  playButton.setAttribute('aria-label', label ? 'Play: ' + label : 'Play video');
  playButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  frame.append(playButton);

  const clearStatus = () => {
    const existing = frame.nextElementSibling;
    if (existing?.classList.contains('video-status')) existing.remove();
  };
  const showStatus = text => {
    let note = frame.nextElementSibling;
    if (!note?.classList.contains('video-status')) {
      note = document.createElement('p');
      note.className = 'video-status';
      note.setAttribute('role', 'status');
      frame.after(note);
    }
    note.textContent = text;
  };

  video.addEventListener('play', () => {
    frame.classList.add('is-playing');
    clearStatus();
  });
  video.addEventListener('playing', () => {
    frame.classList.add('is-playing');
    clearStatus();
  });
  video.addEventListener('pause', () => frame.classList.remove('is-playing'));
  video.addEventListener('ended', () => frame.classList.remove('is-playing'));

  playButton.addEventListener('click', async () => {
    try {
      await video.play();
    } catch {
      showStatus('This preview pane blocked video playback. Open the page in Chrome or Edge to watch.');
    }
  });
}
