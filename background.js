// Read Meter service worker: shows the minutes left on the icon badge, per tab.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (!message || message.type !== 'read-meter-badge' || !sender.tab) return;
  const tabId = sender.tab.id;
  (async () => {
    try {
      const text = message.minutesLeft > 0 ? message.minutesLeft + 'm' : '';
      await chrome.action.setBadgeBackgroundColor({ tabId, color: '#b45309' });
      await chrome.action.setBadgeText({ tabId, text });
    } catch (err) {
      // The tab may have closed in the meantime.
      console.warn('Read Meter: could not set badge', err);
    }
  })();
});
