// "Enter cat café": opens our 3D walking game (the app route /walk) in a full-screen frame on top of
// the error page. The game tells us when it is closed (postMessage), and its links go to the top window.
const btn = document.querySelector('#step-out');
if (btn) {
  btn.hidden = false;
  let frame = null;

  const close = () => {
    if (!frame) return;
    frame.remove();
    frame = null;
    document.documentElement.classList.remove('kk-walking');
    document.body.style.overflow = '';
    btn.focus();
  };

  const open = () => {
    if (frame) return;
    const q = new URLSearchParams(location.search);
    const extra = (q.has('visit') ? '&visit=' + encodeURIComponent(q.get('visit')) : '') + '&lang=' + encodeURIComponent(document.documentElement.lang || 'en'); // the walk speaks the language chosen here
    frame = document.createElement('iframe');
    frame.id = 'kk-walk';
    frame.title = 'The neighbourhood behind the café (3D walk)';
    frame.allow = 'microphone; autoplay; fullscreen';
    frame.src = '/walk?p=' + encodeURIComponent(location.pathname) + extra;
    Object.assign(frame.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: '1000', background: '#fff1cb' });
    document.documentElement.classList.add('kk-walking'); // the page behind rests while the walk is open
    document.body.style.overflow = 'hidden';
    document.body.appendChild(frame);
    frame.addEventListener('load', () => frame && frame.contentWindow && frame.contentWindow.focus());
  };

  btn.addEventListener('click', open);
  window.addEventListener('message', e => {
    if (e.origin === location.origin && e.data && e.data.kk === 'close') close();
  });
}
