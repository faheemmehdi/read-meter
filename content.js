// Read Meter content script: progress bar, word count and minutes left.
(() => {
  const WORDS_PER_MINUTE = 230;
  const MIN_ARTICLE_WORDS = 200; // pages with less text are not treated as articles
  const WATCH_TIMEOUT_MS = 30000; // how long to wait for an article that loads late

  let article = null;
  let wordCount = 0;
  let totalMinutes = 0;
  let bar = null;

  // Pick the element that holds the article text.
  function findArticle() {
    const candidates = document.querySelectorAll('article, [role="article"], main, [role="main"]');
    let best = null;
    let bestWords = 0;
    for (const el of candidates) {
      const words = countWords(el.innerText || '');
      if (words > bestWords) {
        best = el;
        bestWords = words;
      }
    }
    return best || document.body;
  }

  function countWords(text) {
    const matches = text.trim().match(/\S+/g);
    return matches ? matches.length : 0;
  }

  // Look for the article and measure it. Returns true once a real article is found.
  function detect() {
    if (!document.body) return false;
    const el = findArticle();
    const words = countWords(el.innerText || '');
    if (words < MIN_ARTICLE_WORDS) return false;
    article = el;
    wordCount = words;
    totalMinutes = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
    return true;
  }

  function createBar() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'read-meter-progress';
    Object.assign(bar.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      height: '3px',
      width: '0%',
      background: '#f59e0b',
      zIndex: '2147483647',
      pointerEvents: 'none',
      transition: 'width 0.1s linear'
    });
    document.documentElement.appendChild(bar);
  }

  // Progress through the article (0 to 1), based on how far its bottom has scrolled into view.
  function getProgress() {
    const rect = article.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const scrollable = rect.height - window.innerHeight;
    if (scrollable <= 0) return window.scrollY > top ? 1 : 0;
    const p = (window.scrollY - top) / scrollable;
    return Math.min(1, Math.max(0, p));
  }

  function getStats() {
    const progress = getProgress();
    const minutesLeft = Math.ceil((wordCount * (1 - progress)) / WORDS_PER_MINUTE);
    return { wordCount, totalMinutes, minutesLeft, progress };
  }

  let lastSentMinutes = null;
  let ticking = false;

  async function update() {
    ticking = false;
    if (!article) return;
    // If the site swapped the article element out, measure the new one.
    if (!article.isConnected && !detect()) return;
    const stats = getStats();
    bar.style.width = (stats.progress * 100).toFixed(2) + '%';
    if (stats.minutesLeft !== lastSentMinutes) {
      lastSentMinutes = stats.minutesLeft;
      try {
        await chrome.runtime.sendMessage({ type: 'read-meter-badge', minutesLeft: stats.minutesLeft });
      } catch (err) {
        // Extension was reloaded or the service worker is unavailable; ignore.
      }
    }
  }

  function scheduleUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function start() {
    createBar();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    // Re-send the badge when the tab becomes visible again (the badge is per tab).
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        lastSentMinutes = null;
        scheduleUpdate();
      }
    });
    scheduleUpdate();
  }

  // The popup asks for the current numbers. Registered up front so it works
  // as soon as a late-loading article appears.
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'read-meter-stats') {
      if (!article && detect()) {
        stopWatching();
        start();
      }
      sendResponse(article ? getStats() : null);
    }
  });

  if (detect()) {
    start();
    return;
  }

  // The article is not there yet (for example the page shows "Loading..." first).
  // Watch the page for new content and check again, a few times per second at most.
  let checkTimer = null;
  const observer = new MutationObserver(() => {
    if (checkTimer) return;
    checkTimer = setTimeout(() => {
      checkTimer = null;
      if (detect()) {
        stopWatching();
        start();
      }
    }, 300);
  });

  function stopWatching() {
    observer.disconnect();
    clearTimeout(checkTimer);
    clearTimeout(giveUpTimer);
  }

  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  const giveUpTimer = setTimeout(stopWatching, WATCH_TIMEOUT_MS);
})();
