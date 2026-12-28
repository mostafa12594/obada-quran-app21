/* إشعار التشغيل (Media Session) وزر الرجوع في Android.
   بدون أي إضافات خارجية أو خدمات في الخلفية، لتفادي إغلاق التطبيق عند تشغيل الصوت. */
(function () {
  const audio = document.getElementById('audio');
  const titleEl = document.getElementById('fName');
  const iconUrl = new URL('./icon.webp', location.href).href;

  function setMetadata() {
    if (!('mediaSession' in navigator)) return;
    const title = (titleEl && titleEl.textContent.trim()) || 'القرآن الكريم';
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: 'القارئ محمد عبادة',
      album: 'تلاوات القرآن الكريم',
      artwork: [{ src: iconUrl, sizes: '1024x1024', type: 'image/webp' }]
    });
  }

  function setHandler(action, fn) {
    if (!('mediaSession' in navigator)) return;
    try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) {}
  }

  if (audio) {
    audio.addEventListener('play', () => {
      setMetadata();
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    });
    audio.addEventListener('pause', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    });
    audio.addEventListener('loadedmetadata', setMetadata);
  }

  setHandler('play', () => audio && audio.play());
  setHandler('pause', () => audio && audio.pause());
  setHandler('previoustrack', () => document.getElementById('prev')?.click());
  setHandler('nexttrack', () => document.getElementById('next')?.click());
  setHandler('seekbackward', d => { if (audio) audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 10)); });
  setHandler('seekforward', d => { if (audio) audio.currentTime = Math.min(audio.duration || Infinity, audio.currentTime + (d.seekOffset || 10)); });

  // زر الرجوع في Android: خطوة واحدة في كل مرة، ولو مفيش خطوات يقفل التطبيق
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (App && App.addListener) {
    App.addListener('backButton', ({ canGoBack }) => {
      const st = history.state;
      if (st && st.obadaNav && (st.depth || 0) > 0) history.back();
      else if (canGoBack) history.back();
      else App.exitApp();
    });
  }
})();
