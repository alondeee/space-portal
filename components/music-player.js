function initMusicPlayer() {
  // console.log("Initializing music player...");

  const audio = document.getElementById("background-music");
  const playBtn = document.getElementById("play-music");
  const pauseBtn = document.getElementById("pause-music");
  const muteBtn = document.getElementById("mute-music");
  const volumeSlider = document.getElementById("volume-slider");

  if (!audio) return;
  makeMusicPlayerDraggable();

  const playlist = [
    "/space-portal/assets/audio/space-ambient.mp3",
    "/space-portal/assets/audio/space-ambient-2.mp3",
    "/space-portal/assets/audio/space-ambient-1.mp3"
  ];
  let currentTrackIndex =
    parseInt(localStorage.getItem("musicTrackIndex")) || 0;

  audio.src = playlist[currentTrackIndex];

  let savedVolume = parseFloat(localStorage.getItem("musicVolume"));
  if (isNaN(savedVolume) || savedVolume < 0 || savedVolume > 1) {
    savedVolume = 0.5;
  }

  audio.volume = savedVolume;
  if (volumeSlider) {
    volumeSlider.value = volumeSlider.max > 1 ? savedVolume * 100 : savedVolume;
  }

  const savedMuted = localStorage.getItem("musicMuted");
  if (savedMuted === "true") {
    audio.muted = true;
    if (muteBtn) muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
  }

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      audio
        .play()
        .then(() => {
          // console.log("Music playing");
          playBtn.style.display = "none";
          if (pauseBtn) pauseBtn.style.display = "inline-block";
          localStorage.setItem("musicPlaying", "true");
        })
        .catch((error) => console.log("Playback failed:", error));
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", function () {
      audio.pause();
      // console.log("Music paused");
      if (playBtn) playBtn.style.display = "inline-block";
      pauseBtn.style.display = "none";
      localStorage.setItem("musicPlaying", "false");
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener("click", function () {
      audio.muted = !audio.muted;
      this.innerHTML = audio.muted
        ? '<i class="fas fa-volume-mute"></i>'
        : '<i class="fas fa-volume-up"></i>';
      localStorage.setItem("musicMuted", audio.muted.toString());
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", function () {
      const maxVal = parseFloat(this.max) || 1;
      const parsedVal = parseFloat(this.value);

      const normalizedVolume = maxVal > 1 ? parsedVal / 100 : parsedVal;

      audio.volume = normalizedVolume;
      localStorage.setItem("musicVolume", normalizedVolume);

      if (normalizedVolume > 0 && audio.muted) {
        audio.muted = false;
        if (muteBtn) muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
      }
    });
  }

  audio.addEventListener("ended", function () {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    localStorage.setItem("musicTrackIndex", currentTrackIndex);
    audio.src = playlist[currentTrackIndex];

    audio.play()
      .then(() => console.log("Now playing:", playlist[currentTrackIndex]))
      .catch((err) => console.log("Track advance failed:", err));
  });

  if (localStorage.getItem("musicPlaying") === "true") {
    document.body.addEventListener(
      "click",
      function startMusicOnce() {
        audio.play().catch(() => console.log("Auto-play blocked"));
      },
      { once: true },
    );
  }


  function makeMusicPlayerDraggable() {
    const player = document.getElementById("music-player");
    if (!player || player.dataset.draggableReady === "true") return;
    player.dataset.draggableReady = "true";

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    function startDrag(clientX, clientY, target) {
      // Don't hijack clicks on buttons, sliders, or links inside the player
      if (target.closest("button, input, a, select")) return;

      isDragging = true;
      const rect = player.getBoundingClientRect();
      offsetX = clientX - rect.left;
      offsetY = clientY - rect.top;

      // Switch from bottom/right anchoring to top/left so it moves freely
      player.style.bottom = "auto";
      player.style.right = "auto";
      player.style.left = rect.left + "px";
      player.style.top = rect.top + "px";
    }

    function onDrag(clientX, clientY) {
      if (!isDragging) return;

      // Keep the player inside the visible browser window
      const maxX = window.innerWidth - player.offsetWidth;
      const maxY = window.innerHeight - player.offsetHeight;
      const newLeft = Math.max(0, Math.min(clientX - offsetX, maxX));
      const newTop = Math.max(0, Math.min(clientY - offsetY, maxY));

      player.style.left = newLeft + "px";
      player.style.top = newTop + "px";
    }

    function endDrag() {
      isDragging = false;
    }

    // Mouse events (Desktop)
    player.addEventListener("mousedown", (e) => startDrag(e.clientX, e.clientY, e.target));
    document.addEventListener("mousemove", (e) => onDrag(e.clientX, e.clientY));
    document.addEventListener("mouseup", endDrag);

    // Touch events (Mobile / Tablet)
    player.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      startDrag(t.clientX, t.clientY, e.target);
    }, { passive: true });

    document.addEventListener("touchmove", (e) => {
      if (!isDragging) return;
      const t = e.touches[0];
      onDrag(t.clientX, t.clientY);
    }, { passive: true });

    document.addEventListener("touchend", endDrag);
  }

  console.log("Music player ready");
}