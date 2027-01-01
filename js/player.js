// Inline film player. Keep the same controls in full screen and avoid
// opening a standalone file viewer, including on phones.
(() => {
  'use strict';
  const film = document.getElementById('film');
  const player = film.querySelector('.film-player');
  const video = player.querySelector('video');
  const control = name => player.querySelector('.film-' + name);
  const toggle = control('toggle'), seek = control('seek'), time = control('time');
  const mute = control('mute'), volume = control('volume'), cc = control('cc');
  const expand = control('expand'), message = control('message');
  const captions = video.querySelector('track');
  const label = (button, text) => {
    button.setAttribute('aria-label', text);
    button.title = text;
  };
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const report = text => {
    message.hidden = !text;
    message.textContent = text;
  };

  function syncPlay() {
    const playing = !video.paused && !video.ended;
    player.classList.toggle('playing', playing);
    // Let viewers pause and inspect the mechanism without covering the frame.
    control('surface').classList.toggle('show-play', !playing && (video.ended || video.currentTime === 0));
    label(toggle, playing ? 'Pause video' : video.ended ? 'Replay video' : 'Play video');
  }
  async function play() {
    report('');
    if (video.error) video.load();
    try {
      await video.play();
    } catch (error) {
      if (film.open && error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
        report('Could not play the video. Press play to try again.');
      }
      syncPlay();
    }
  }
  function playPause() {
    if (video.paused || video.ended) play();
    else video.pause();
  }
  function syncTime() {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    if (video.paused) syncPlay();
    seek.disabled = false;
    seek.max = duration;
    seek.value = video.currentTime;
    const position = video.ended ? Math.ceil(duration) : Math.floor(video.currentTime);
    const total = Math.ceil(duration);
    const display = clock(position) + ' / ' + clock(total);
    if (time.textContent !== display) {
      time.textContent = display;
      seek.setAttribute('aria-valuetext', clock(position) + ' of ' + clock(total));
    }
    seek.style.setProperty('--played', (100 * video.currentTime / duration) + '%');
  }
  function syncSound() {
    const quiet = video.muted || video.volume === 0;
    player.classList.toggle('muted', quiet);
    label(mute, quiet ? 'Unmute video' : 'Mute video');
    volume.value = video.muted ? 0 : video.volume;
  }
  function toggleMute() {
    if (video.volume === 0) {
      video.volume = 1;
      video.muted = false;
    } else video.muted = !video.muted;
    syncSound();
  }
  function syncCaptions() {
    cc.setAttribute('aria-pressed', String(captions.track.mode === 'showing'));
  }
  function toggleCaptions() {
    captions.track.mode = captions.track.mode === 'showing' ? 'disabled' : 'showing';
    syncCaptions();
  }

  // Request fullscreen on the whole player. Phones without element fullscreen
  // can expand the dialog to the viewport and keep its normal controls.
  const full = () => document.fullscreenElement === player;
  const expanded = () => full() || film.classList.contains('expanded');
  function syncSize() {
    player.classList.toggle('wide', expanded());
    label(expand, expanded() ? 'Exit full screen' : 'Full screen');
  }
  async function toggleSize() {
    if (full()) {
      await document.exitFullscreen().catch(() => {});
    } else if (film.classList.contains('expanded')) {
      film.classList.remove('expanded');
    } else {
      try {
        await player.requestFullscreen();
      } catch {
        if (film.open) film.classList.add('expanded');
      }
    }
    syncSize();
  }
  document.addEventListener('fullscreenchange', syncSize);
  film.addEventListener('cancel', event => {
    if (expanded()) {
      event.preventDefault();
      toggleSize();
    }
  });
  film.addEventListener('close', () => {
    video.pause();
    if (expanded()) toggleSize();
  });
  document.getElementById('watch-film').addEventListener('click', () => {
    film.showModal();
    if (video.ended) video.currentTime = 0;
    play();
  });
  control('surface').addEventListener('click', playPause);
  toggle.addEventListener('click', playPause);
  mute.addEventListener('click', toggleMute);
  expand.addEventListener('click', toggleSize);
  cc.addEventListener('click', toggleCaptions);
  cc.hidden = !captions.track;
  if (captions.track) {
    syncCaptions();
    video.textTracks.addEventListener('change', syncCaptions);
    captions.addEventListener('error', () => {
      cc.hidden = true;
      report('English captions are unavailable.');
    });
  }
  seek.addEventListener('input', () => {
    video.currentTime = Number(seek.value);
    syncTime();
  });
  volume.addEventListener('input', () => {
    video.volume = Number(volume.value);
    video.muted = false;
  });
  for (const event of ['loadedmetadata','durationchange','timeupdate','seeked','ended']) {
    video.addEventListener(event, syncTime);
  }
  for (const event of ['play','pause','ended']) video.addEventListener(event, syncPlay);
  video.addEventListener('volumechange', syncSound);
  video.addEventListener('error', () => report('Could not load the video. Press play to retry.'));
  film.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input')) return;
    switch (event.key.toLowerCase()) {
      case 'arrowleft': video.currentTime = Math.max(0, video.currentTime - 5); break;
      case 'arrowright': video.currentTime = Math.min(video.duration || 0, video.currentTime + 5); break;
      case 'k': playPause(); break;
      case 'm': toggleMute(); break;
      case 'f': toggleSize(); break;
      case 'c': if (!cc.hidden) toggleCaptions(); break;
      default: return;
    }
    event.preventDefault();
  });
  syncPlay();
  syncTime();
  syncSound();
  syncSize();
})();
