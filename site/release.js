// The static links still open GitHub's latest release if the API is unavailable.
async function showLatestRelease(url) {
  const repo = 'Ztsdut/CarWithin-Leapmotor-Edition';
  const response = await fetch(url);
  if (!response.ok) throw new Error('Release unavailable');
  const {tag_name: tag, assets} = await response.json();
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) return;

  const name = 'CarWithin-Leapmotor-Edition-' + tag + '-unsigned.ipa';
  const asset = assets.find(item => item.name === name && item.state === 'uploaded');
  if (!asset) return;

  document.getElementById('version').textContent = tag;
  const button = document.getElementById('download');
  button.href = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name;
  button.textContent = '¡ý¡¡ÏÂÔØÎ´Ç©Ãû IPA';
  if (/^sha256:[a-f0-9]{64}$/.test(asset.digest)) {
    const checksum = document.getElementById('checksum');
    checksum.textContent = 'SHA-256 ¡¤ ' + asset.digest.slice(7);
    checksum.hidden = false;
  }
}

showLatestRelease('./latest.json').catch(() =>
  showLatestRelease('https://api.github.com/repos/Ztsdut/CarWithin-Leapmotor-Edition/releases/latest')
).catch(() => {
  // Keep the fallback links on network errors.
});
