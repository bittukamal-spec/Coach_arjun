// Which "add to home screen" steps the Download-the-app pop-up shows.
export function detectInstallPlatform(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : ''), touchPoints = (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0)) {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}
