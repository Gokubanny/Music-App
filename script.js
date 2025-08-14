// DOM Elements
const musicContainer = document.getElementById("music-container");
const searchInput = document.getElementById("search");
const searchBtn = document.getElementById("search-btn");
const themeToggle = document.getElementById("theme-toggle");
const audioPlayer = document.getElementById("audio-player");
const playBtn = document.getElementById("play-btn");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const progressBar = document.getElementById("progress-bar");
const volumeControl = document.getElementById("volume");
const nowPlayingCover = document.getElementById("now-playing-cover");
const nowPlayingTitle = document.getElementById("now-playing-title");
const nowPlayingArtist = document.getElementById("now-playing-artist");
const playlistContainer = document.getElementById("playlist");
const genreFilter = document.getElementById("genre-filter");
const currentTimeDisplay = document.getElementById("current-time");
const durationDisplay = document.getElementById("duration");

// Global Variables
let currentTrackIndex = 0;
let tracks = [];
let playlist = JSON.parse(localStorage.getItem("playlist")) || [];

// CORS Proxy URL (replace with your own if needed)
const PROXY_URL = "https://cors-anywhere.herokuapp.com/";
const API_URL = "https://api.deezer.com";

// Format time (seconds to MM:SS)
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Fetch Trending Tracks with CORS proxy
async function fetchTrendingTracks(genre = "") {
  try {
    musicContainer.innerHTML = '<div class="loader">Loading music...</div>';
    
    let url;
    if (genre) {
      url = `${PROXY_URL}${API_URL}/search?q=genre:"${genre}"&limit=50`;
    } else {
      url = `${PROXY_URL}${API_URL}/chart/0/tracks`;
    }
    
    const response = await fetch(url, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest'
      }
    });
    
    if (!response.ok) throw new Error(`API request failed: ${response.status}`);
    
    const data = await response.json();
    tracks = data.data || data.tracks?.data || [];
    
    if (tracks.length === 0) {
      musicContainer.innerHTML = '<div class="loader">No tracks found. Try a different search.</div>';
    } else {
      displayMusic(tracks);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
    musicContainer.innerHTML = `<div class="loader">Error loading tracks. ${error.message}</div>`;
  }
}

// Display Music
function displayMusic(tracks) {
  musicContainer.innerHTML = "";
  
  tracks.forEach((track, index) => {
    const card = document.createElement("div");
    card.className = "music-card";
    card.innerHTML = `
      <img src="${track.album.cover_medium}" alt="${track.title}">
      <div class="music-info">
        <h3>${track.title}</h3>
        <p>${track.artist.name}</p>
        <button class="add-to-playlist" data-id="${track.id}">
          <i class="fas fa-plus"></i> Add to Playlist
        </button>
      </div>
    `;
    card.addEventListener("click", () => playTrack(index));
    musicContainer.appendChild(card);
  });

  // Add event listeners to playlist buttons
  document.querySelectorAll(".add-to-playlist").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const trackId = btn.getAttribute("data-id");
      const track = tracks.find(t => t.id == trackId);
      addToPlaylist(track);
    });
  });
}

// Play Track
function playTrack(index) {
  if (index < 0 || index >= tracks.length) return;
  
  currentTrackIndex = index;
  const track = tracks[index];
  
  if (!track.preview) {
    alert("No preview available for this track");
    return;
  }
  
  audioPlayer.src = track.preview;
  audioPlayer.play()
    .then(() => {
      playBtn.innerHTML = `<i class="fas fa-pause"></i>`;
      nowPlayingCover.src = track.album.cover_small;
      nowPlayingTitle.textContent = track.title;
      nowPlayingArtist.textContent = track.artist.name;
      
      // Set duration display (Deezer previews are 30s)
      durationDisplay.textContent = "0:30";
    })
    .catch(error => {
      console.error("Playback failed:", error);
      alert("Could not play the track preview");
    });
}

// Play/Pause
playBtn.addEventListener("click", () => {
  if (audioPlayer.paused) {
    if (audioPlayer.src) {
      audioPlayer.play()
        .then(() => {
          playBtn.innerHTML = `<i class="fas fa-pause"></i>`;
        })
        .catch(error => {
          console.error("Playback failed:", error);
        });
    } else if (tracks.length > 0) {
      playTrack(0); // Play first track if none is selected
    }
  } else {
    audioPlayer.pause();
    playBtn.innerHTML = `<i class="fas fa-play"></i>`;
  }
});

// Next/Previous Track
nextBtn.addEventListener("click", () => {
  if (tracks.length === 0) return;
  currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
  playTrack(currentTrackIndex);
});

prevBtn.addEventListener("click", () => {
  if (tracks.length === 0) return;
  currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
  playTrack(currentTrackIndex);
});

// Progress Bar
audioPlayer.addEventListener("timeupdate", () => {
  const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
  progressBar.value = progress;
  currentTimeDisplay.textContent = formatTime(audioPlayer.currentTime);
});

progressBar.addEventListener("input", () => {
  const seekTime = (progressBar.value / 100) * audioPlayer.duration;
  audioPlayer.currentTime = seekTime;
});

audioPlayer.addEventListener("ended", () => {
  playBtn.innerHTML = `<i class="fas fa-play"></i>`;
});

// Volume Control
volumeControl.addEventListener("input", () => {
  audioPlayer.volume = volumeControl.value;
});

// Search
searchBtn.addEventListener("click", searchMusic);
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchMusic();
});

function searchMusic() {
  const query = searchInput.value.trim();
  if (query) {
    fetch(`${PROXY_URL}${API_URL}/search?q=${encodeURIComponent(query)}`, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest'
      }
    })
      .then(res => {
        if (!res.ok) throw new Error(`Search failed: ${res.status}`);
        return res.json();
      })
      .then(data => displayMusic(data.data))
      .catch(error => {
        console.error("Search error:", error);
        musicContainer.innerHTML = `<div class="loader">Search failed. ${error.message}</div>`;
      });
  }
}

// Genre Filter
genreFilter.addEventListener("change", (e) => {
  fetchTrendingTracks(e.target.value);
});

// Dark/Light Mode Toggle
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  document.body.classList.toggle("light-mode");
  const icon = themeToggle.querySelector("i");
  if (document.body.classList.contains("dark-mode")) {
    icon.className = "fas fa-moon";
    localStorage.setItem("theme", "dark");
  } else {
    icon.className = "fas fa-sun";
    localStorage.setItem("theme", "light");
  }
});

// Playlist Functions
function addToPlaylist(track) {
  if (!playlist.some(t => t.id === track.id)) {
    playlist.push(track);
    localStorage.setItem("playlist", JSON.stringify(playlist));
    updatePlaylistUI();
    alert(`${track.title} added to playlist!`);
  } else {
    alert(`${track.title} is already in your playlist!`);
  }
}

function updatePlaylistUI() {
  playlistContainer.innerHTML = "";
  
  if (playlist.length === 0) {
    playlistContainer.innerHTML = "<li>Your playlist is empty</li>";
    return;
  }
  
  playlist.forEach((track, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${track.title} - ${track.artist.name}</span>
      <button class="remove-from-playlist" data-id="${track.id}">
        <i class="fas fa-times"></i>
      </button>
    `;
    
    li.addEventListener("click", (e) => {
      // Don't play if clicking the remove button
      if (!e.target.closest(".remove-from-playlist")) {
        tracks = [...playlist]; // Create a copy
        playTrack(index);
      }
    });
    
    // Add remove button functionality
    const removeBtn = li.querySelector(".remove-from-playlist");
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeFromPlaylist(track.id);
    });
    
    playlistContainer.appendChild(li);
  });
}

function removeFromPlaylist(trackId) {
  playlist = playlist.filter(track => track.id !== trackId);
  localStorage.setItem("playlist", JSON.stringify(playlist));
  updatePlaylistUI();
}

// Initialize
function init() {
  // Load saved theme
  const savedTheme = localStorage.getItem("theme") || "dark";
  document.body.classList.add(savedTheme + "-mode");
  const icon = themeToggle.querySelector("i");
  icon.className = savedTheme === "dark" ? "fas fa-moon" : "fas fa-sun";
  
  // Set initial volume
  audioPlayer.volume = volumeControl.value;
  
  // Load playlist
  updatePlaylistUI();
  
  // Load initial tracks
  fetchTrendingTracks();
}

init();