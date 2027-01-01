// Im Server-Modus laeuft die Oberflaeche ueber http://<Server>. Browser sperren dort die Zwischenablage und randomUUID -
// beides wird hier mit erlaubten Mitteln nachgebaut. Auf dem eigenen PC (127.0.0.1) aendert sich nichts.
(function () {
  if (!navigator.clipboard) {
    const writeText = (t) => new Promise((ok, no) => {
      const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0';
      (document.querySelector('dialog[open]') || document.body).appendChild(a); a.select();
      const r = document.execCommand('copy'); a.remove(); r ? ok() : no(new Error('Kopieren nicht möglich'));
    });
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true }); } catch { }
  }
  if (window.crypto && !crypto.randomUUID) crypto.randomUUID = () => {
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return [...b].map((x, i) => (/^(4|6|8|10)$/.test(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
  };
})();
