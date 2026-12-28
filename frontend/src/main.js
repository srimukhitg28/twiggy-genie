import './style.css';

const API_URL = 'https://twiggy-genie-bfza.onrender.com/restaurants';

const photo = (id, width = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;
const FALLBACKS = [
  '1517248135467-4c7edcad34c4', '1555396273-367ea4eb4db5', '1504674900247-0877df9cc836',
  '1546069901-ba9599a7e63c', '1565299624946-b28f40a0ae38',
];

const state = { restaurants: [], status: 'loading', query: '', cuisine: 'All' };

const app = document.querySelector('#app') || document.body.appendChild(document.createElement('div'));

app.innerHTML = `
  <header class="nav wrap">
    <a class="brand" href="#top">Twiggy Genie</a>
    <button class="menu-btn" aria-expanded="false" aria-controls="links">Menu</button>
    <nav id="links">
      <a href="#cuisines">Cuisines</a>
      <a href="#featured">Featured</a>
      <a href="#top-rated">Top rated</a>
      <a href="#restaurants">All restaurants</a>
    </nav>
  </header>
  <main id="top">
    <section class="hero wrap">
      <div>
        <h1>Good food, worth going out of your way for.</h1>
        <p class="lede">Find your next table by restaurant, cuisine or neighbourhood.</p>
        <form class="search" role="search">
          <label class="sr-only" for="search">Search restaurants</label>
          <input id="search" type="search" placeholder="Try a dish style or area" autocomplete="off">
          <button class="btn" type="submit">Search</button>
        </form>
      </div>
      <figure class="hero-photo">
        <img src="${photo('1414235077428-338989a2e8c0', 1200)}" alt="A carefully plated dish on a restaurant table">
      </figure>
    </section>

    <section id="cuisines" class="section wrap">
      <h2>What are you in the mood for?</h2>
      <div class="cuisines" role="group" aria-label="Filter by cuisine"></div>
    </section>

    <section id="featured" class="featured"></section>

    <section id="top-rated" class="section wrap">
      <h2>Highest rated right now</h2>
      <ol class="ranking"></ol>
    </section>

    <section id="restaurants" class="section wrap">
      <div class="heading-row">
        <h2>All restaurants</h2>
        <p class="count" aria-live="polite"></p>
      </div>
      <div class="grid"></div>
    </section>
      <section id="genie-chat" class="section wrap">
      <div class="chat-heading">
        <p class="eyebrow">YOUR PERSONAL FOOD ASSISTANT</p>
        <h2>Ask Genie.</h2>
        <p>Tell Genie what you're craving. Let's find something delicious.</p>
      </div>

      <div class="genie-chat-box">
        <div class="chat-messages" id="chat-messages">
          <div class="genie-message">
            Hello! I'm Genie. What would you like to eat today?
          </div>
        </div>

        <form id="chat-form" class="chat-input-area">
          <input
            id="chat-input"
            type="text"
            placeholder="Ask Genie... e.g. Find veg biryani in Chennai"
            autocomplete="off"
            required
          >
          <button class="btn" type="submit">Send</button>
        </form>
      </div>
    </section>
    </main>
  <footer>
    <div class="wrap">
      <p class="brand">Twiggy Genie</p>
      <p>Restaurant discovery for people who care what’s for dinner.</p>
      <a href="#top">Back to top</a>
      <small>© ${new Date().getFullYear()} Twiggy Genie</small>
    </div>
  </footer>
  <dialog class="details" aria-labelledby="details-title"></dialog>
`;

const $ = (selector) => app.querySelector(selector);

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function formatPrice(raw) {
  const forTwo = raw.price_for_two ?? raw.cost_for_two ?? raw.average_cost_for_two;
  if (forTwo != null) return `₹${forTwo} for two`;
  const price = raw.price_range ?? raw.priceRange ?? raw.price;
  if (price == null || price === '') return 'Price not listed';
  if (typeof price === 'number') return price <= 4 ? '₹'.repeat(Math.max(1, Math.round(price))) : `₹${price}`;
  return String(price);
}

// Accepts the most common field names, so small schema differences don't break the page.
function normalise(raw, index) {
  const cuisineRaw = raw.cuisines ?? raw.cuisine ?? raw.cuisine_type ?? raw.category ?? 'Other';
  const cuisines = (Array.isArray(cuisineRaw) ? cuisineRaw : String(cuisineRaw).split(','))
    .map((c) => String(c.name ?? c).trim())
    .filter(Boolean);
  const fallback = photo(FALLBACKS[index % FALLBACKS.length]);
  return {
    id: String(raw.id ?? raw._id ?? raw.restaurant_id ?? index),
    name: raw.name ?? raw.restaurant_name ?? 'Unnamed restaurant',
    cuisines,
    location: raw.location ?? raw.area ?? raw.address ?? raw.city ?? 'Location not listed',
    rating: Number(raw.rating ?? raw.average_rating) || 0,
    price: formatPrice(raw),
    image: raw.image_url ?? raw.image ?? fallback,
    fallback,
    description: raw.description ?? '',
    featured: Boolean(raw.featured ?? raw.is_featured),
  };
}

const rating = (r) => (r.rating ? `★ ${r.rating.toFixed(1)}` : 'Not yet rated');
const image = (r) =>
  `<img src="${escapeHtml(r.image)}" data-fallback="${escapeHtml(r.fallback)}" alt="${escapeHtml(r.name)}" loading="lazy">`;
const detailsButton = (r, label = 'View details', className = 'link') =>
  `<button class="${className}" data-id="${escapeHtml(r.id)}" aria-label="${label}: ${escapeHtml(r.name)}">${label}</button>`;

const card = (r) => `
  <article class="card">
    <div class="frame">${image(r)}</div>
    <div class="card-title"><h3>${escapeHtml(r.name)}</h3><span class="rating">${rating(r)}</span></div>
    <p>${escapeHtml(r.cuisines.join(', '))}</p>
    <p class="muted">${escapeHtml(r.location)}</p>
    <div class="card-foot"><span>${escapeHtml(r.price)}</span>${detailsButton(r)}</div>
  </article>`;

function renderHighlights() {
  const ranked = [...state.restaurants].sort((a, b) => b.rating - a.rating);
  const pick = ranked.find((r) => r.featured) || ranked[0];
  const ready = state.status === 'ready' && pick;

  $('#featured').hidden = !ready;
  $('#top-rated').hidden = !ready;
  $('#cuisines').hidden = !ready;
  if (!ready) return;

  $('#featured').innerHTML = `
    <div class="wrap spread">
      <div class="frame">${image(pick)}</div>
      <div>
        <h2>${escapeHtml(pick.name)}</h2>
        <p class="lede">${escapeHtml(pick.description || `${pick.cuisines.join(', ')} in ${pick.location}.`)}</p>
        <p>${rating(pick)}<br>${escapeHtml(pick.price)}</p>
        ${detailsButton(pick, 'View restaurant', 'btn accent')}
      </div>
    </div>`;

  $('.ranking').innerHTML = ranked.slice(0, 5).map((r) => `
    <li>
      <div><h3>${escapeHtml(r.name)}</h3><p class="muted">${escapeHtml(r.cuisines.join(', '))}, ${escapeHtml(r.location)}</p></div>
      <span class="rating">${rating(r)}</span>
      ${detailsButton(r)}
    </li>`).join('');

  const names = ['All', ...new Set(state.restaurants.flatMap((r) => r.cuisines))];
  $('.cuisines').innerHTML = names.map((name) =>
    `<button data-cuisine="${escapeHtml(name)}" aria-pressed="${name === state.cuisine}">${escapeHtml(name)}</button>`).join('');
}

function renderGrid() {
  const grid = $('.grid');
  const count = $('.count');
  grid.setAttribute('aria-busy', String(state.status === 'loading'));
  count.textContent = '';

  if (state.status === 'loading') {
    count.textContent = 'Loading restaurants…';
    grid.innerHTML = '<div class="skeleton"></div>'.repeat(3);
    return;
  }
  if (state.status === 'error') {
    grid.innerHTML = `
      <div class="notice" role="alert">
        <h3>We couldn’t load restaurants</h3>
        <p>Check that the server is running and allows requests from this site, then try again.</p>
        <button class="btn" data-action="retry">Try again</button>
      </div>`;
    return;
  }

  const query = state.query.trim().toLowerCase();
  const matches = state.restaurants.filter((r) =>
    (state.cuisine === 'All' || r.cuisines.includes(state.cuisine)) &&
    [r.name, r.location, ...r.cuisines].join(' ').toLowerCase().includes(query));

  count.textContent = `${matches.length} ${matches.length === 1 ? 'place' : 'places'}`;
  grid.innerHTML = matches.length
    ? matches.map(card).join('')
    : `<div class="notice">
         <h3>${state.restaurants.length ? 'No restaurants match' : 'No restaurants listed yet'}</h3>
         <p>${state.restaurants.length ? 'Try another name, area or cuisine.' : 'Check back soon.'}</p>
         ${state.restaurants.length ? '<button class="btn" data-action="clear">Clear filters</button>' : ''}
       </div>`;
}

async function loadRestaurants() {
  state.status = 'loading';
  renderHighlights();
  renderGrid();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    const data = await response.json();
    const list = Array.isArray(data) ? data : data.restaurants ?? data.data;
    if (!Array.isArray(list)) throw new Error('Unexpected response format');
    state.restaurants = list.map(normalise);
    state.status = 'ready';
  } catch (error) {
    console.error(error);
    state.status = 'error';
  } finally {
    clearTimeout(timer);
  }
  renderHighlights();
  renderGrid();
}

function openDetails(id) {
  const r = state.restaurants.find((item) => item.id === id);
  if (!r) return;

  const dialog = $('.details');

  dialog.innerHTML = `
    <div class="premium-details">

      <div class="details-image">
        ${image(r)}
        <button class="details-close" data-action="close">×</button>
      </div>

      <div class="details-content">

        <span class="details-label">RESTAURANT DISCOVERY</span>

        <h2 id="details-title">
          ${escapeHtml(r.name)}
        </h2>

        <p class="details-description">
          ${escapeHtml(r.description || 'A place worth discovering.')
          }
        </p>

        <div class="details-rating">
          <span>★ ${r.rating ? r.rating.toFixed(1) : 'N/A'}</span>
          <span>${escapeHtml(r.price)}</span>
        </div>

        <div class="details-divider"></div>

        <div class="details-info">
          <div>
            <span>Cuisine</span>
            <strong>${escapeHtml(r.cuisines.join(', '))}</strong>
          </div>

          <div>
            <span>Location</span>
            <strong>${escapeHtml(r.location)}</strong>
          </div>
        </div>

        <button class="btn details-done" data-action="close">
          Close details
        </button>

      </div>
    </div>
  `;

  dialog.showModal();
}

function setMenu(open) {
  $('#links').classList.toggle('open', open);
  $('.menu-btn').setAttribute('aria-expanded', String(open));
}

const showResults = () => $('#restaurants').scrollIntoView({ behavior: 'smooth' });

$('.search').addEventListener('submit', (event) => {
  event.preventDefault();
  showResults();
});

$('#search').addEventListener('input', (event) => {
  state.query = event.target.value;
  if (state.status === 'ready') renderGrid();
});

app.addEventListener('click', (event) => {
  if (event.target.closest('#links a')) return setMenu(false);
  if (event.target === $('.details')) return $('.details').close();

  const button = event.target.closest('button');
  if (!button) return;
  const { id, cuisine, action } = button.dataset;

  if (button.matches('.menu-btn')) setMenu(button.getAttribute('aria-expanded') !== 'true');
  if (id !== undefined) openDetails(id);
  if (cuisine) {
    state.cuisine = cuisine;

    // Clear previous search
    state.query = '';
    $('#search').value = '';

    app.querySelectorAll('[data-cuisine]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button))
    );

    renderGrid();
    showResults();
}
  if (action === 'retry') loadRestaurants();
  if (action === 'close') $('.details').close();
  if (action === 'clear') {
    state.query = '';
    state.cuisine = 'All';
    $('#search').value = '';
    renderHighlights();
    renderGrid();
  }
});

// Image errors don't bubble, so listen during the capture phase.
app.addEventListener('error', (event) => {
  const img = event.target;
  if (img.tagName !== 'IMG') return;
  if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
  else img.style.visibility = 'hidden';
}, true);
// GENIE CHAT FUNCTIONALITY

const chatForm = $('#chat-form');
const chatInput = $('#chat-input');
const chatMessages = $('#chat-messages');

// Basic safe Markdown formatting
function formatMessage(text) {
  let safe = escapeHtml(text);

  safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');
  safe = safe.replace(/\n/g, '<br>');

  return safe;
}

function scrollChatToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const message = chatInput.value.trim();

  if (!message) return;

  // Display user message
  const userMessage = document.createElement('div');
  userMessage.className = 'user-message';
  userMessage.textContent = message;
  chatMessages.appendChild(userMessage);

  chatInput.value = '';
  chatInput.disabled = true;

  const sendButton = chatForm.querySelector('button');
  sendButton.disabled = true;
  sendButton.textContent = 'Sending...';

  // Loading indicator
  const loading = document.createElement('div');
  loading.className = 'genie-message';
  loading.textContent = 'Genie is thinking...';
  chatMessages.appendChild(loading);

  scrollChatToBottom();

  try {
    const response = await fetch('https://twiggy-genie-bfza.onrender.com/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: 'user1',
        message: message
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Something went wrong');
    }

    loading.innerHTML = formatMessage(
      data.reply || 'How can I help you?'
    );

  } catch (error) {
    console.error('Genie error:', error);

    loading.textContent =
      'Unable to connect to Genie. Please try again.';
  } finally {
    chatInput.disabled = false;
    sendButton.disabled = false;
    sendButton.textContent = 'Send';

    chatInput.focus();
    scrollChatToBottom();
  }
});

loadRestaurants();