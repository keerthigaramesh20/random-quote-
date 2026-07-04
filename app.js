// ── State ──────────────────────────────────────────────────────
const STORAGE_KEY = 'quote-favorites';
let currentQuote = null;
let quoteCount   = 0;
let favorites    = loadFavorites();
let copyTimer    = null;

// ── DOM refs ───────────────────────────────────────────────────
const quoteText    = document.getElementById('quoteText');
const quoteAuthor  = document.getElementById('quoteAuthor');
const quoteMeta    = document.getElementById('quoteMeta');
const quoteCounter = document.getElementById('quoteCounter');
const quoteBox     = document.getElementById('quoteBox');
const newQuoteBtn  = document.getElementById('newQuoteBtn');
const favoriteBtn  = document.getElementById('favoriteBtn');
const copyBtn      = document.getElementById('copyBtn');
const tweetBtn     = document.getElementById('tweetBtn');
const favToggleBtn = document.getElementById('favToggleBtn');
const favBadge     = document.getElementById('favBadge');
const favPanel     = document.getElementById('favoritesPanel');
const panelBody    = document.getElementById('panelBody');
const closePanelBtn = document.getElementById('closePanelBtn');
const backdrop     = document.getElementById('backdrop');

// ── Boot ───────────────────────────────────────────────────────
fetchQuote();
renderFavBadge();

// ── Fetch quote ────────────────────────────────────────────────
async function fetchQuote() {
  // Fade out
  quoteBox.classList.add('fade-out');
  newQuoteBtn.disabled  = true;
  favoriteBtn.disabled  = true;
  copyBtn.disabled      = true;
  tweetBtn.disabled     = true;

  // Show skeleton after fade
  setTimeout(() => {
    quoteMeta.innerHTML    = '';
    quoteText.innerHTML    = `
      <div class="skeleton long"></div>
      <div class="skeleton long"></div>
      <div class="skeleton medium"></div>`;
    quoteAuthor.textContent = '';
    quoteCounter.textContent = '';
  }, 250);

  try {
    const res = await fetch('https://dummyjson.com/quotes/random');
    if (!res.ok) throw new Error('Bad response');
    const data = await res.json();

    currentQuote = { id: data.id, text: data.quote, author: data.author };
    quoteCount++;

    // Wait for fade-out, then update and fade in
    setTimeout(() => {
      quoteBox.classList.remove('fade-out');
      quoteText.textContent    = currentQuote.text;
      quoteAuthor.textContent  = `— ${currentQuote.author}`;
      quoteCounter.textContent = `Quote #${currentQuote.id}  ·  viewed ${quoteCount} this session`;

      // Tag badge (derived from id range as demo — replace with real tags if API supports)
      const tags = ['Motivation', 'Life', 'Wisdom', 'Success', 'Happiness', 'Courage', 'Love'];
      const tag  = tags[currentQuote.id % tags.length];
      quoteMeta.innerHTML = `<span class="tag-badge"><i class="fa-solid fa-tag"></i> ${tag}</span>`;

      updateBackground(currentQuote.id);
      updateFavoriteBtn();

      newQuoteBtn.disabled  = false;
      favoriteBtn.disabled  = false;
      copyBtn.disabled      = false;
      tweetBtn.disabled     = false;
    }, 300);

  } catch (err) {
    setTimeout(() => {
      quoteBox.classList.remove('fade-out');
      quoteText.innerHTML    = `<i class="fa-solid fa-circle-exclamation"></i> Couldn't load a quote. Check your connection.`;
      quoteAuthor.textContent = '';
      quoteMeta.innerHTML    = '';
      quoteCounter.textContent = '';
      newQuoteBtn.disabled  = false;
    }, 300);
  }
}

// Old onclick hook
function displayRandomQuote() { fetchQuote(); }

// ── Background shift ───────────────────────────────────────────
function updateBackground(id) {
  const hue = (id * 47) % 360;
  document.body.style.background =
    `linear-gradient(135deg, hsl(${hue},35%,12%), hsl(${(hue+30)%360},40%,18%), hsl(${(hue+60)%360},38%,22%))`;
}

// ── Favorites ──────────────────────────────────────────────────
function loadFavorites() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
}

function isFavorited(id) {
  return favorites.some(q => q.id === id);
}

function toggleFavorite() {
  if (!currentQuote) return;
  if (isFavorited(currentQuote.id)) {
    favorites = favorites.filter(q => q.id !== currentQuote.id);
  } else {
    favorites = [currentQuote, ...favorites];
  }
  saveFavorites();
  updateFavoriteBtn();
  renderFavBadge();
  if (favPanel.classList.contains('open')) renderFavPanel();
}

function removeFavorite(id) {
  favorites = favorites.filter(q => q.id !== id);
  saveFavorites();
  renderFavBadge();
  renderFavPanel();
  if (currentQuote) updateFavoriteBtn();
}

function updateFavoriteBtn() {
  if (!currentQuote) return;
  const active = isFavorited(currentQuote.id);
  favoriteBtn.innerHTML = active
    ? `<i class="fa-solid fa-heart"></i> Favorited`
    : `<i class="fa-regular fa-heart"></i> Favorite`;
  favoriteBtn.classList.toggle('favorited', active);
  favoriteBtn.setAttribute('aria-pressed', String(active));
}

function renderFavBadge() {
  if (favorites.length > 0) {
    favBadge.textContent    = favorites.length;
    favBadge.style.display  = 'inline-block';
  } else {
    favBadge.style.display  = 'none';
  }
}

// ── Favorites panel ────────────────────────────────────────────
function openPanel() {
  favPanel.classList.add('open');
  backdrop.classList.add('open');
  favPanel.setAttribute('aria-hidden', 'false');
  renderFavPanel();
  closePanelBtn.focus();
  document.addEventListener('keydown', handleEscape);
}

function closePanel() {
  favPanel.classList.remove('open');
  backdrop.classList.remove('open');
  favPanel.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', handleEscape);
  favToggleBtn.focus();
}

function handleEscape(e) {
  if (e.key === 'Escape') closePanel();
}

function renderFavPanel() {
  if (favorites.length === 0) {
    panelBody.innerHTML = `
      <p class="empty-state">
        No favorites yet.<br>
        Hit <i class="fa-solid fa-heart" style="color:#e94560"></i> to save a quote.
      </p>`;
    return;
  }
  panelBody.innerHTML = favorites.map(q => `
    <div class="fav-item">
      <p class="fav-item-text">"${escapeHtml(q.text)}"</p>
      <p class="fav-item-author">— ${escapeHtml(q.author)}</p>
      <div class="fav-item-footer">
        <button class="remove-btn" onclick="removeFavorite(${q.id})" aria-label="Remove quote">
          <i class="fa-solid fa-trash-can"></i> Remove
        </button>
      </div>
    </div>
  `).join('');
}

// ── Copy to clipboard ──────────────────────────────────────────
async function copyQuote() {
  if (!currentQuote) return;
  const text = `"${currentQuote.text}" — ${currentQuote.author}`;
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
    copyBtn.classList.add('copied');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.innerHTML = `<i class="fa-regular fa-copy"></i> Copy`;
      copyBtn.classList.remove('copied');
    }, 2000);
  } catch {
    copyBtn.innerHTML = `<i class="fa-solid fa-xmark"></i> Failed`;
    setTimeout(() => {
      copyBtn.innerHTML = `<i class="fa-regular fa-copy"></i> Copy`;
    }, 2000);
  }
}

// ── Tweet ──────────────────────────────────────────────────────
function tweetQuote() {
  if (!currentQuote) return;
  const text = encodeURIComponent(`"${currentQuote.text}" — ${currentQuote.author}`);
  window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank', 'noopener');
}

// ── Utility ────────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

// ── Event listeners ────────────────────────────────────────────
newQuoteBtn.addEventListener('click', fetchQuote);
favoriteBtn.addEventListener('click', toggleFavorite);
copyBtn.addEventListener('click', copyQuote);
tweetBtn.addEventListener('click', tweetQuote);
favToggleBtn.addEventListener('click', openPanel);
closePanelBtn.addEventListener('click', closePanel);
backdrop.addEventListener('click', closePanel);

