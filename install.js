// "Add to Home Screen" steps for phone and tablet browsers.
// Hidden when launched from the Home Screen icon, inside another app, on a computer, or once "I've added it" was tapped.
{
const ua = navigator.userAgent, KEY = 'vinyl-home-added', box = document.getElementById('add');
const ipad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, ios = /iPhone|iPad|iPod/.test(ua) || ipad, android = /Android/.test(ua);
// iPhone browsers put "Safari/" in their name; an app opened from its Home Screen icon does not.
// This matters because that app can't see what was saved in Safari.
const browser = ios ? /Safari\//.test(ua) : android && !/; wv\)/.test(ua);
const launched = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
let added = false; try { added = localStorage.getItem(KEY) === '1'; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
if (launched) save();
if (browser && !launched && !added) {
  const icon = d => '<span><svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg></span>';
  const share = icon('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'), plus = icon('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'), tick = icon('<path d="M5 13l4 4L19 7"/>'), dots = icon('<path d="M12 5v.01M12 12v.01M12 19v.01"/>');
  const steps = ios
    ? [[share, 'Tap <b>Share</b>', 'Don’t see it? Tap the ••• button first.'], [plus, 'Choose <b>Add to Home Screen</b>', 'You may need to scroll down, or tap View More.'], [tick, 'Tap <b>Add</b>', 'Name it “The Blue Room” if it isn’t already.']]
    : [[dots, 'Tap the browser’s <b>menu</b>', 'Usually three dots at the top or bottom.'], [plus, 'Choose <b>Add to Home screen</b>', 'It may say Install instead.'], [tick, 'Tap <b>Add</b>', 'Name it “The Blue Room” if it isn’t already.']];
  document.getElementById('add-steps').innerHTML = steps.map(([i, t, n]) => '<li>' + i + '<div>' + t + '<small>' + n + '</small></div></li>').join('');
  const close = () => { box.hidden = true; removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') close(); };
  document.getElementById('add-done').onclick = () => { save(); close(); };
  document.getElementById('add-later').onclick = close; addEventListener('keydown', esc);
  box.hidden = false; box.firstElementChild.focus({ preventScroll: true });
}
}
