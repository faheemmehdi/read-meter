// Read Meter popup: asks the page for its numbers and shows them.
function formatMinutes(n) {
  return n + ' min';
}

async function init() {
  const statsEl = document.getElementById('stats');
  const emptyEl = document.getElementById('empty');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const stats = await chrome.tabs.sendMessage(tab.id, { type: 'read-meter-stats' });
    if (!stats) throw new Error('No stats');
    document.getElementById('words').textContent = stats.wordCount.toLocaleString();
    document.getElementById('total').textContent = formatMinutes(stats.totalMinutes);
    document.getElementById('left').textContent = formatMinutes(stats.minutesLeft);
    statsEl.hidden = false;
  } catch (err) {
    // No content script on this page (chrome:// pages, short pages, or tabs opened before install).
    emptyEl.hidden = false;
  }
}

init();
