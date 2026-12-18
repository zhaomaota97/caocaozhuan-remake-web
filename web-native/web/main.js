import createEngineModule from "./caocao_core.js";
import {
  NATIVE_PLAYBACK_RATES,
  cycleNativePlaybackRate,
  nativePlaybackNowMs,
  nativePlaybackRate,
  setNativePlaybackRate,
  subscribeNativePlaybackRate,
} from "./playback-clock.js";
import {
  drawNativeApplicationMenu,
  drawNativeDialog,
  drawSmallMapWindow,
  nativePartySetupHitTest,
  drawNativeScene,
  loadNativeScene,
} from "./native-scene.js";
import {
  applyNativePaletteFade,
  createNativePaletteIndexContext,
} from "./native-palette-index.js";

const STAGE_NAMES = [
  "press_video",
  "third_wave_still",
  "logo_video",
  "application_menu",
  "opening_scene",
];

const canvas = document.querySelector("#game-window");
const context = canvas.getContext("2d", { alpha: false });
context.imageSmoothingEnabled = false;
const queryParameters = new URLSearchParams(window.location.search);
const requestedScenario = queryParameters.get('scenario');
const directScenario = requestedScenario === null ? null : Number(requestedScenario);
let skipDirectStory = queryParameters.get('skipStory') === '1';
let directScenarioPlayerHold = false;
let directScenarioReadyCandidate = false;
let directScenarioReadySince = 0;
const directStoryAsset = directScenario === null
  ? null
  : `S_${String(directScenario).padStart(2, '0')}.eex`;

const images = new Map();
const videos = new Map();
const activeSounds = new Set();
let activeVideo = null;
let activeVideoAsset = "";
let audioUnlocked = false;
let pendingMusic = null;
let music = null;
let playbackControlHovered = false;
let playbackControlPressed = false;
let windowFocused = document.hasFocus();
let windowChromeHovered = false;
let battlePhaseTransition = null;
let battleEntryTransition = null;
let battleEntrySound = null;
let previousBattlePresentation = null;
let engineModule = null;
let smallMapPointerActive = false;

window.addEventListener("focus", () => {
  windowFocused = true;
});
window.addEventListener("blur", () => {
  windowFocused = false;
  playbackControlHovered = false;
  playbackControlPressed = false;
});

function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

function buildNativeCursorStyles(manifest) {
  const resources = new Map(manifest.cursors.map((cursor) => [cursor.resourceId, cursor]));
  const styles = new Map();
  for (const mode of manifest.modes) {
    if (mode.systemCursor) {
      const fallback = mode.systemCursor === "up-arrow" ? "default" : mode.systemCursor;
      styles.set(mode.mode, fallback);
      continue;
    }
    const resource = resources.get(mode.resourceId);
    if (!resource) continue;
    const hotspot = resource.hotspot ?? [0, 0];
    const asset = resource.asset ?? resource.png?.split("/").at(-1);
    if (!asset) continue;
    const url = assetUrl(`assets/native-cursors/${asset}`);
    styles.set(mode.mode, `url("${url}") ${hotspot[0]} ${hotspot[1]}, default`);
  }
  return styles;
}

async function loadScenarioTargets(engine, scenario) {
  if (scenario < 0 || scenario > 9) return;
  const suffix = String(scenario).padStart(2, '0');
  const name = 'Sv' + suffix + 'e.e5s';
  const response = await fetch(assetUrl('assets/native-scene/' + name));
  if (!response.ok) {
    throw new Error('Unable to load ' + name + ': HTTP ' + response.status);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const pointer = engine._malloc(bytes.length);
  try {
    engine.HEAPU8.set(bytes, pointer);
    if (engine._cc_engine_story_load_scenario_targets(pointer, bytes.length) === 0) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  } finally {
    engine._free(pointer);
  }
}

async function loadStory(engine, asset, queued = false, selector = -1) {
  // The native selector renders the extension as `.EEX`, while the extracted
  // files keep the DOS-era lowercase suffix. Normalize only the transport path
  // so Linux/static deployments remain case-sensitive and portable.
  const normalizedAsset = asset.replace(/\.eex$/i, ".eex");
  const path = `assets/native-scene/${normalizedAsset}`;
  const response = await fetch(assetUrl(path));
  if (!response.ok) {
    throw new Error(`Unable to load ${normalizedAsset}: HTTP ${response.status}`);
  }
  canvas.dataset.storyAsset = normalizedAsset;
  const bytes = new Uint8Array(await response.arrayBuffer());
  const pointer = engine._malloc(bytes.length);
  try {
    engine.HEAPU8.set(bytes, pointer);
    const loaded = queued
      ? engine._cc_engine_story_load_queued(pointer, bytes.length)
      : engine._cc_engine_story_load(pointer, bytes.length);
    if (loaded === 0) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
    if (queued && selector >= 0 && selector % 2 === 1) {
      await loadScenarioTargets(engine, Math.floor(selector / 2));
    }
  } finally {
    engine._free(pointer);
  }
}

function loadImage(path) {
  if (!images.has(path)) {
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to load image: ${path}`));
      image.src = assetUrl(path);
    });
    images.set(path, promise);
  }
  return images.get(path);
}

function loadVideo(path, mediaId, engine) {
  const key = `${mediaId}:${path}`;
  if (!videos.has(key)) {
    const video = document.createElement("video");
    video.preload = "auto";
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.src = assetUrl(path);
    video.addEventListener("ended", () => {
      if (activeVideo === video && activeVideoAsset === path) {
        engine._cc_engine_media_finished(mediaId, nativePlaybackNowMs());
      }
    });
    video.addEventListener("loadeddata", () => {
      if (activeVideo === video) {
        canvas.dataset.videoReady = "1";
      }
    });
    videos.set(key, video);
  }
  return videos.get(key);
}

function storyVideoMediaId(engine, path) {
  const stage = engine._cc_engine_stage();
  if (stage === 0 && path.endsWith("Press.webm")) {
    return 0;
  }
  if (stage === 2 && path.endsWith("Logo.webm")) {
    return 1;
  }
  const completionId = engine._cc_engine_story_ui_media_completion_id();
  if (completionId >= 2 && completionId <= 5) {
    // 0x42F754 maps story UI modes 0..3 to completion ids 2..5. The shared
    // core owns this mapping so both desktop and Web hosts report the same id.
    return completionId;
  }
  return 0;
}

function beginVideo(engine, path) {
  if (activeVideoAsset === path) {
    return;
  }
  if (activeVideo) {
    activeVideo.pause();
  }
  activeVideoAsset = path;
  const mediaId = storyVideoMediaId(engine, path);
  activeVideo = loadVideo(path, mediaId, engine);
  activeVideo.playbackRate = nativePlaybackRate();
  activeVideo.currentTime = 0;
  canvas.dataset.video = path;
  const start = () => {
    const video = activeVideo;
    const result = video.play();
    if (result) {
      result.catch(() => {
        video.muted = true;
        canvas.dataset.videoAudioBlocked = "1";
        video.play().catch((error) => {
          canvas.dataset.videoError = error.message;
        });
      });
    }
  };
  start();
}

function stopVideo() {
  if (activeVideo) {
    activeVideo.pause();
  }
  activeVideo = null;
  activeVideoAsset = "";
}

function unlockAudio() {
  audioUnlocked = true;
  if (activeVideo && activeVideo.muted) {
    activeVideo.muted = false;
    activeVideo.play().catch(() => {});
  }
  if (pendingMusic) {
    const pending = pendingMusic;
    pendingMusic = null;
    pending.play().catch(() => {
      pendingMusic = pending;
    });
  }
}

function startMusic(path, loop) {
  if (!music) {
    music = new Audio();
  } else {
    music.pause();
  }
  music.src = assetUrl(path);
  music.loop = loop;
  music.playbackRate = nativePlaybackRate();
  const play = music.play();
  if (play) {
    play.catch(() => {
      pendingMusic = music;
      canvas.dataset.audioBlocked = "1";
    });
  }
}

function stopMusic() {
  if (music) {
    music.pause();
    music.currentTime = 0;
  }
  pendingMusic = null;
}

function playSound(path, loop = false) {
  const sound = new Audio(assetUrl(path));
  sound.playbackRate = nativePlaybackRate();
  sound.loop = loop;
  activeSounds.add(sound);
  sound.addEventListener("ended", () => activeSounds.delete(sound), { once: true });
  sound.addEventListener("error", () => activeSounds.delete(sound), { once: true });
  sound.play().catch(() => {
    activeSounds.delete(sound);
    // A click that reaches this path has already unlocked the browser audio
    // context. A failed decode is recorded for diagnostics and never changes
    // shared game state.
    canvas.dataset.soundError = path;
  });
}

function stopSounds() {
  for (const sound of activeSounds) {
    sound.pause();
    sound.currentTime = 0;
  }
  activeSounds.clear();
}

subscribeNativePlaybackRate((rate) => {
  if (activeVideo) activeVideo.playbackRate = rate;
  if (music) music.playbackRate = rate;
  for (const sound of activeSounds) sound.playbackRate = rate;
  if (engineModule?._cc_engine_set_playback_rate) {
    engineModule._cc_engine_set_playback_rate(rate);
  }
});

const SAVE_DATABASE = "caocao-remake-web";
const SAVE_STORE = "native-saves";

function openSaveDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SAVE_DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(SAVE_STORE)) {
        request.result.createObjectStore(SAVE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readSaveSlot(database, slot) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SAVE_STORE, "readonly");
    const request = transaction.objectStore(SAVE_STORE).get(slot);
    request.onsuccess = () => resolve(request.result?.bytes ?? null);
    request.onerror = () => reject(request.error);
  });
}

async function writeSaveSlot(database, slot, bytes) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SAVE_STORE, "readwrite");
    transaction.objectStore(SAVE_STORE).put({
      bytes,
      savedAt: Date.now(),
    }, slot);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

function decodeSaveHeader(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 18 ||
      bytes[0] !== 0x43 || bytes[1] !== 0x43 ||
      bytes[2] !== 0x57 || bytes[3] !== 0x53) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint16(4, true);
  // Keep every supported native core state version readable. The save header is
  // stable across every supported version; only the payload grows as later
  // story opcodes are ported into the shared core.
  // The slot browser reads only the stable save header. The native core owns
  // version validation when a slot is loaded, so newer compatible core
  // revisions must remain visible instead of being rejected by a stale UI cap.
  if (version < 1) return null;
  const titleLength = view.getUint16(14, true);
  const battleNameLength = view.getUint16(16, true);
  const battleNameOffset = 18 + titleLength;
  if (battleNameOffset + battleNameLength > bytes.length) return null;
  return {
    version,
    mode: bytes[6],
    level: bytes[7],
    mapId: bytes[8],
    turn: view.getUint32(10, true),
    title: bytes.slice(18, 18 + titleLength),
    battleName: bytes.slice(battleNameOffset, battleNameOffset + battleNameLength),
  };
}

function pollAudio(engine) {
  while (engine._cc_engine_take_audio()) {
    const type = engine._cc_engine_audio_type();
    const path = engine.UTF8ToString(engine._cc_engine_audio_asset());
    const loop = engine._cc_engine_audio_loop() !== 0;
    if (type === 1) {
      if (engine._cc_engine_environment_music_enabled() !== 0) {
        startMusic(path, loop);
      }
    } else if (type === 2) {
      stopMusic();
    } else if (type === 3) {
      if (engine._cc_engine_environment_sound_enabled() !== 0) {
        playSound(path, loop);
      }
    } else if (type === 4) {
      stopSounds();
    }
    canvas.dataset.lastAudio = `${type}:${path}`;
  }
}

let lastBattleAttackSoundSerial = 0;
let lastBattleStrategyInvalidSoundSerial = 0;
let lastBattleRemovalSoundSerial = 0;
let lastBattleTerrainSoundSerial = 0;
let lastBattleVictoryRewardSerial = 0;
let lastPartySelectionSoundSerial = 0;
let lastBattleWeatherEffectSerial = 0;
let battleWeatherTransitionActive = false;
let lastMcallRequestSerial = 0;
let mcallPresentationActive = false;
let mcallPresentationTask = null;

function pollPartySelectionSound(engine) {
  const serial = engine._cc_engine_story_party_sound_serial();
  if (serial <= lastPartySelectionSoundSerial) return;
  lastPartySelectionSoundSerial = serial;
  const id = engine._cc_engine_story_party_sound_id();
  if (id < 0) return;
  if (engine._cc_engine_environment_sound_enabled() === 0) return;
  const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
  playSound(path);
  canvas.dataset.lastPartySelectionSound = `${id}:${path}`;
}

function pollBattleAttackSound(engine) {
  const serial = engine._cc_engine_story_battle_attack_sound_serial();
  if (serial <= lastBattleAttackSoundSerial) return;
  lastBattleAttackSoundSerial = serial;
  const id = engine._cc_engine_story_battle_attack_sound_id();
  if (id < 0) return;
  if (engine._cc_engine_environment_sound_enabled() === 0) return;
  const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
  playSound(path);
  canvas.dataset.lastBattleAttackSound = `${id}:${path}`;
}

function pollBattleStrategyInvalidSound(engine) {
  const serial = engine._cc_engine_story_battle_strategy_invalid_serial();
  if (serial <= lastBattleStrategyInvalidSoundSerial) return;
  lastBattleStrategyInvalidSoundSerial = serial;
  const id = engine._cc_engine_story_battle_strategy_invalid_sound_id();
  if (id < 0) return;
  if (engine._cc_engine_environment_sound_enabled() === 0) return;
  const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
  playSound(path);
  canvas.dataset.lastBattleStrategyInvalidSound = `${id}:${path}`;
}

function pollBattleRemovalSound(engine) {
  const serial = engine._cc_engine_story_battle_removal_sound_serial();
  if (serial <= lastBattleRemovalSoundSerial) return;
  lastBattleRemovalSoundSerial = serial;
  const id = engine._cc_engine_story_battle_removal_sound_id();
  if (id < 0) return;
  if (engine._cc_engine_environment_sound_enabled() === 0) return;
  const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
  playSound(path);
  canvas.dataset.lastBattleRemovalSound = `${id}:${path}`;
}

function pollBattleTerrainSound(engine) {
  const serial = engine._cc_engine_story_battle_terrain_sound_serial();
  if (serial <= lastBattleTerrainSoundSerial) return;
  lastBattleTerrainSoundSerial = serial;
  const id = engine._cc_engine_story_battle_terrain_sound_id();
  if (id < 0) return;
  if (engine._cc_engine_environment_sound_enabled() === 0) return;
  const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
  playSound(path);
  canvas.dataset.lastBattleTerrainSound = `${id}:${path}`;
}

function pollBattleVictoryRewardMusic(engine) {
  const serial = engine._cc_engine_story_victory_reward_serial();
  if (serial <= lastBattleVictoryRewardSerial) return;
  lastBattleVictoryRewardSerial = serial;
  if (engine._cc_engine_story_victory_reward_visible() === 0) return;
  if (engine._cc_engine_environment_music_enabled() === 0) return;
  // 0x44B5A8 -> 0x4745FE selects playlist track 9 before the result title.
  startMusic('assets/audio/bgm/09-AudioTrack 09.mp3', true);
  canvas.dataset.lastBattleVictoryRewardMusic = '9';
}

function pollBattleWeatherEffect(engine, scene) {
  const serial = engine._cc_engine_story_battle_weather_effect_serial();
  if (serial <= lastBattleWeatherEffectSerial) return;
  lastBattleWeatherEffectSerial = serial;
  const entry = engine._cc_engine_story_battle_weather_transition_entry();
  if (entry < 0 || engine._cc_engine_story_scene_mode() !== 3) return;
  battleWeatherTransitionActive = true;
  canvas.dataset.battleWeatherTransition = String(entry);
  scene.playBattleMeffClipAtViewportCenter(entry).catch((error) => {
    canvas.dataset.battleWeatherError = String(error);
  }).finally(() => {
    battleWeatherTransitionActive = false;
    delete canvas.dataset.battleWeatherTransition;
  });
}

function pollMcallPresentation(engine, scene) {
  const serial = engine._cc_engine_story_mcall_request_serial();
  if (serial <= lastMcallRequestSerial) return;
  const kind = engine._cc_engine_story_mcall_request_kind();
  const index = engine._cc_engine_story_mcall_request_index();
  lastMcallRequestSerial = serial;
  mcallPresentationActive = true;
  canvas.dataset.mcallRequestSerial = String(serial);
  canvas.dataset.mcallRequestKind = String(kind);
  canvas.dataset.mcallRequestIndex = String(index);
  const request = {
    serial,
    kind,
    index,
    x: engine._cc_engine_story_mcall_request_x(),
    y: engine._cc_engine_story_mcall_request_y(),
    focus: engine._cc_engine_story_mcall_request_focus() !== 0,
  };
  mcallPresentationTask = scene.playBattleMcallRequest(request, (id) => {
    if (engine._cc_engine_environment_sound_enabled() === 0) return;
    const path = `assets/audio/native/se${String(id).padStart(2, '0')}.wav`;
    playSound(path);
    canvas.dataset.lastBattleMcallSound = `${id}:${path}`;
  }).catch((error) => {
    canvas.dataset.mcallPresentationError = String(error);
    return false;
  }).finally(() => {
    if (engine._cc_engine_story_acknowledge_mcall_request(serial) !== 0) {
      canvas.dataset.mcallAcknowledgedSerial = String(serial);
    }
    mcallPresentationActive = false;
    mcallPresentationTask = null;
  });
}

function playbackControlRect() {
  return {
    x: canvas.width - 164,
    y: 9,
    width: 46,
    height: 18,
  };
}

function pointInRect(point, rect) {
  return point.x >= rect.x && point.x < rect.x + rect.width &&
    point.y >= rect.y && point.y < rect.y + rect.height;
}

function pointInPlaybackControl(point, engine) {
  return pointInRect({
    x: point.x + engine._cc_engine_client_origin_x(),
    y: point.y + engine._cc_engine_client_origin_y(),
  }, playbackControlRect());
}

function drawPlaybackControl(engine) {
  const rect = playbackControlRect();
  const pressed = playbackControlPressed && playbackControlHovered;
  context.fillStyle = pressed ? "#b8b4ac" : "#d4d0c8";
  context.fillRect(rect.x, rect.y, rect.width, rect.height);
  context.fillStyle = pressed ? "#808080" : "#ffffff";
  context.fillRect(rect.x, rect.y, rect.width - 1, 1);
  context.fillRect(rect.x, rect.y, 1, rect.height - 1);
  context.fillStyle = pressed ? "#ffffff" : "#808080";
  context.fillRect(rect.x + 1, rect.y + rect.height - 1, rect.width - 1, 1);
  context.fillRect(rect.x + rect.width - 1, rect.y + 1, 1, rect.height - 1);
  context.strokeStyle = "#000000";
  context.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
  context.fillStyle = "#000000";
  context.font = '11px "MS Sans Serif", "Tahoma", "SimSun", serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    `${nativePlaybackRate()}x`,
    rect.x + rect.width / 2,
    rect.y + rect.height / 2 + 0.5,
  );
  context.textAlign = "start";
}

function drawNativeWindowCaption(loadedImages, width) {
  const path = windowFocused
    ? "assets/native/native-window-caption-active.png"
    : "assets/native/native-window-caption-inactive.png";
  const caption = loadedImages.get(path);
  if (!caption) {
    context.fillStyle = "#9eb9d7";
    context.fillRect(0, 0, width, 27);
    return;
  }
  const sourceWidth = 646;
  const height = Math.min(28, caption.naturalHeight);
  if (width === sourceWidth && caption.naturalWidth === sourceWidth) {
    context.drawImage(caption, 0, 0, sourceWidth, height, 0, 0, width, height);
    return;
  }
  // Captured native captions use a vertical palette ramp. Extending one center
  // column preserves that ramp while the left title and right button groups
  // remain exact native pixels at every logical window width.
  const leftWidth = 200;
  const rightWidth = 142;
  const centerX = 320;
  const centerWidth = Math.max(0, width - leftWidth - rightWidth);
  context.drawImage(caption, 0, 0, leftWidth, height, 0, 0, leftWidth, height);
  if (centerWidth > 0) {
    context.drawImage(
      caption, centerX, 0, 1, height,
      leftWidth, 0, centerWidth, height,
    );
  }
  context.drawImage(
    caption, sourceWidth - rightWidth, 0, rightWidth, height,
    width - rightWidth, 0, rightWidth, height,
  );
}

function drawWindowFrame(engine, loadedImages) {
  const border = 3;
  const clientWidth = engine._cc_engine_client_width();
  const clientHeight = engine._cc_engine_client_height();
  const clientY = engine._cc_engine_client_origin_y();
  // SmallMap is a separate owned popup. The Web canvas is the composite of
  // both native windows, so the main non-client frame must stop at its own
  // 646-pixel width instead of stretching around the auxiliary popup.
  const width = clientWidth + border * 2;
  const height = clientY + clientHeight + border;

  context.fillStyle = "#111";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#d4d0c8";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, 1);
  context.fillRect(0, height - 1, width, 1);
  context.fillRect(0, 0, 1, height);
  context.fillRect(width - 1, 0, 1, height);

  context.fillStyle = "#fff";
  context.fillRect(1, 1, width - 2, 1);
  context.fillRect(1, 1, 1, height - 2);
  context.fillStyle = "#808080";
  context.fillRect(1, height - 2, width - 2, 1);
  context.fillRect(width - 2, 1, 1, height - 2);

  drawNativeWindowCaption(loadedImages, width);
  drawPlaybackControl(engine);

  const menuY = 27;
  const menuBarHeight = Math.max(0, clientY - menuY);
  context.fillStyle = "#f0f0f0";
  context.fillRect(border, menuY, clientWidth, menuBarHeight);
  context.fillStyle = "#a0a0a0";
  context.fillRect(border, menuY + menuBarHeight - 1, clientWidth, 1);
  context.fillRect(border, clientY, clientWidth, clientHeight);
}

function drawPresentation(engine, loadedImages, nativeScene) {
  const clientX = engine._cc_engine_client_origin_x();
  const clientY = engine._cc_engine_client_origin_y();
  const clientWidth = engine._cc_engine_client_width();
  const clientHeight = engine._cc_engine_client_height();
  const stage = engine._cc_engine_stage();
  const presentationPath = engine.UTF8ToString(engine._cc_engine_presentation_asset());
  const paletteBrightness = engine._cc_engine_story_palette_brightness();
  let paletteIndexRecorder = null;

  context.save();
  context.beginPath();
  context.rect(clientX, clientY, clientWidth, clientHeight);
  context.clip();

  if (presentationPath && loadedImages.has(presentationPath)) {
    const image = loadedImages.get(presentationPath);
    if (stage === 1) {
      // 0x42B6B2 calls 0x47E09B(0, 0x28, 0x280, 400), which copies the
      // leading 640x400 pixels of LOGO.E5 entry 12 into the client surface.
      // This is not a scale-to-fit operation: the source is explicitly cropped
      // to the native rectangle before the Win32 blitter applies its bounds.
      context.drawImage(
        image,
        0,
        0,
        640,
        400,
        clientX,
        clientY + 40,
        640,
        400,
      );
    } else {
      context.drawImage(image, clientX, clientY, clientWidth, clientHeight);
    }
  }

  const videoPath = engine.UTF8ToString(engine._cc_engine_active_video_asset());
  if (videoPath && activeVideo && activeVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    context.drawImage(
      activeVideo,
      clientX + engine._cc_engine_active_video_x(),
      clientY + engine._cc_engine_active_video_y(),
      engine._cc_engine_active_video_width(),
      engine._cc_engine_active_video_height(),
    );
  }
  if (stage === 4 && nativeScene) {
    drawNativeScene(context, engine, nativeScene, clientX, clientY);
    if (paletteBrightness < 100) {
      paletteIndexRecorder = createNativePaletteIndexContext(
        context, nativeScene.palette,
      );
      drawNativeScene(
        paletteIndexRecorder.context, engine, nativeScene, clientX, clientY,
      );
    }
  }
  context.restore();

  // 0x41E405/0x41E231 scale only palette entries 10..245. Fixed Windows
  // system entries below and above that range stay at full intensity.
  if (paletteBrightness < 100) {
    if (paletteIndexRecorder) {
      applyNativePaletteFade(
        context,
        paletteIndexRecorder.indices(),
        clientX,
        clientY,
        clientWidth,
        clientHeight,
        paletteBrightness,
      );
    } else {
      context.fillStyle = `rgba(0, 0, 0, ${Math.max(0, 100 - paletteBrightness) / 100})`;
      context.fillRect(clientX, clientY, clientWidth, clientHeight);
    }
  }
}

function drawApplicationMenu(engine, loadedImages, pressed) {
  if (!engine._cc_engine_menu_visible()) {
    return;
  }
  const menuPath = engine.UTF8ToString(engine._cc_engine_menu_asset());
  const menu = loadedImages.get(menuPath);
  if (!menu) {
    return;
  }
  const clientX = engine._cc_engine_client_origin_x();
  const clientY = engine._cc_engine_client_origin_y();
  const x = clientX + engine._cc_engine_menu_x();
  const y = clientY + engine._cc_engine_menu_y();
  const menuWidth = engine._cc_engine_menu_width();
  const menuHeight = engine._cc_engine_menu_height();
  if (menu.naturalWidth === menuWidth + 10 && menu.naturalHeight === menuHeight + 10) {
    // The inactive PrintWindow capture includes a five-pixel shadow on every
    // side. Native paints the 209x172 window, not a scaled 219x182 capture.
    context.drawImage(menu, 5, 5, menuWidth, menuHeight, x, y, menuWidth, menuHeight);
  } else {
    context.drawImage(menu, x, y, menuWidth, menuHeight);
  }

  if (pressed >= 0) {
    drawNativePressedMenuButton(
      context,
      clientX + engine._cc_engine_menu_button_x(pressed),
      clientY + engine._cc_engine_menu_button_y(pressed),
      engine._cc_engine_menu_button_width(pressed),
      engine._cc_engine_menu_button_height(pressed),
      pressed === 0,
    );
  }
}

// 0x4719B4 -> 0x4710C8 -> 0x40AD27 paints a native push-button press by
// redrawing only its bevel. Resource 193's first command is the runtime
// default button, so it also retains the one-pixel #646464 outer frame.
function drawNativePressedMenuButton(context, x, y, width, height, defaultButton) {
  const dark = "#696969";
  const shadow = "#a0a0a0";
  const light = "#e3e3e3";
  const white = "#ffffff";

  context.fillStyle = dark;
  context.fillRect(x, y, width - 1, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y, 1, 1);
  context.fillStyle = dark;
  context.fillRect(x, y + 1, 1, 1);
  context.fillStyle = shadow;
  context.fillRect(x + 1, y + 1, width - 3, 1);
  context.fillStyle = light;
  context.fillRect(x + width - 2, y + 1, 1, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + 1, 1, 1);
  context.fillStyle = dark;
  context.fillRect(x, y + 2, 1, height - 4);
  context.fillStyle = shadow;
  context.fillRect(x + 1, y + 2, 1, height - 4);
  context.fillStyle = light;
  context.fillRect(x + width - 2, y + 2, 1, height - 4);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + 2, 1, height - 4);
  context.fillStyle = dark;
  context.fillRect(x, y + height - 2, 1, 1);
  context.fillStyle = light;
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + height - 2, 1, 1);
  context.fillStyle = white;
  context.fillRect(x, y + height - 1, width, 1);

  if (!defaultButton) return;
  context.fillStyle = shadow;
  context.fillRect(x + 2, y + height - 3, width - 4, 1);
  context.fillRect(x + width - 3, y + 2, 1, height - 4);
  context.fillStyle = dark;
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);
  context.fillStyle = "#646464";
  context.fillRect(x, y, width, 1);
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x, y, 1, height);
  context.fillRect(x + width - 1, y, 1, height);
}

function canvasPointToClient(engine, event) {
  const bounds = canvas.getBoundingClientRect();
  const windowPixelX = Math.floor((event.clientX - bounds.left) * (canvas.width / bounds.width));
  const windowPixelY = Math.floor((event.clientY - bounds.top) * (canvas.height / bounds.height));
  // Resource 167 positions its floating details from desktop/window geometry,
  // not from a fixed center. Keep the physical pointer separate from the
  // scaled game-client coordinate supplied to hit testing.
  engine._cc_engine_set_screen_metrics(
    window.innerWidth, window.innerHeight, bounds.left, bounds.top,
  );
  engine._cc_engine_set_screen_pointer(
    event.clientX, event.clientY,
  );
  if (engine._cc_engine_small_map_visible() !== 0) {
    const mapX = engine._cc_engine_small_map_window_x();
    const mapY = engine._cc_engine_small_map_window_y();
    const mapWidth = engine._cc_engine_small_map_window_width();
    const mapHeight = engine._cc_engine_small_map_window_height();
    if (windowPixelX >= mapX && windowPixelX < mapX + mapWidth &&
        windowPixelY >= mapY && windowPixelY < mapY + mapHeight) {
      engine._cc_engine_set_small_map_pointer(windowPixelX, windowPixelY);
      smallMapPointerActive = true;
      return {
        x: windowPixelX,
        y: windowPixelY,
        windowX: windowPixelX,
        windowY: windowPixelY,
        smallMap: true,
      };
    }
    if (engine._cc_engine_small_map_dragging() === 0) {
      engine._cc_engine_set_small_map_pointer(-1, -1);
    }
  }
  smallMapPointerActive = false;
  return {
    x: windowPixelX - engine._cc_engine_client_origin_x(),
    y: windowPixelY - engine._cc_engine_client_origin_y(),
    windowX: windowPixelX,
    windowY: windowPixelY,
    smallMap: false,
  };
}

function pointInNativeTitlebar(point, engine) {
  const windowY = point.y + engine._cc_engine_client_origin_y();
  return windowY >= 0 && windowY < 27;
}

async function start() {
  const engine = await createEngineModule({
    locateFile: (path) => assetUrl(path),
  });
  engineModule = engine;
  engine._cc_engine_reset(nativePlaybackNowMs());
  if (directScenario !== null &&
      (!Number.isInteger(directScenario) || directScenario < 0 || directScenario > 57)) {
    throw new RangeError(`scenario must be an integer from 0 to 57: ${requestedScenario}`);
  }
  await loadStory(engine, "R_00.eex");
  const cursorManifest = await fetch(assetUrl("assets/native-cursors/manifest.json"))
    .then((response) => {
      if (!response.ok) throw new Error(`Unable to load native cursor table: HTTP ${response.status}`);
      return response.json();
    });
  const nativeCursorStyles = buildNativeCursorStyles(cursorManifest);
  if (directStoryAsset !== null) await loadStory(engine, directStoryAsset);
  const edgeScrollModes = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
  let edgeScrollPoint = null;
  let edgeScrollTimer = null;
  const stopEdgeScroll = () => {
    if (edgeScrollTimer !== null) {
      window.clearInterval(edgeScrollTimer);
      edgeScrollTimer = null;
    }
    edgeScrollPoint = null;
  };
  const syncEdgeScroll = (point) => {
    // 0x454709 starts a two-tick edge transaction after pointer movement, then
    // keeps invoking it while the native direction cursor remains active.
    edgeScrollPoint = point;
    if (!edgeScrollModes.has(engine._cc_engine_story_cursor_mode())) {
      stopEdgeScroll();
      return;
    }
    if (edgeScrollTimer !== null) return;
    edgeScrollTimer = window.setInterval(() => {
      if (!edgeScrollPoint) {
        stopEdgeScroll();
        return;
      }
      engine._cc_engine_set_pointer(edgeScrollPoint.x, edgeScrollPoint.y);
      if (!edgeScrollModes.has(engine._cc_engine_story_cursor_mode())) {
        stopEdgeScroll();
      }
    }, 100);
  };
  const nativeScene = await loadNativeScene(engine);
  let observedBattleSessionTransitionSerial =
    engine._cc_engine_story_battle_session_transition_serial();
  const saveDatabase = await openSaveDatabase();
  let saveRows = Array(10).fill(null);
  const refreshSaveRows = async () => {
    saveRows = await Promise.all(Array.from({ length: 10 }, async (_, slot) => {
      try {
        return decodeSaveHeader(await readSaveSlot(saveDatabase, slot));
      } catch {
        return null;
      }
    }));
    canvas.dataset.saveSlots = saveRows.map((row) => row ? "1" : "0").join("");
  };
  await refreshSaveRows();

  const captureSaveState = () => {
    if (engine._cc_engine_story_save_state() === 0) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
    const pointer = engine._cc_engine_story_save_state_data();
    const size = engine._cc_engine_story_save_state_size();
    if (!pointer || size <= 0) throw new Error("empty save state");
    return engine.HEAPU8.slice(pointer, pointer + size);
  };

  const restoreSaveState = (bytes) => {
    const pointer = engine._malloc(bytes.length);
    try {
      engine.HEAPU8.set(bytes, pointer);
      if (engine._cc_engine_story_load_state(pointer, bytes.length) === 0) {
        throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
      }
      // A restored snapshot may carry the historic effect serial. It does not
      // represent a newly requested transition and must not replay an old clip.
      lastBattleWeatherEffectSerial =
        engine._cc_engine_story_battle_weather_effect_serial();
      lastMcallRequestSerial = engine._cc_engine_story_mcall_request_serial();
    } finally {
      engine._free(pointer);
    }
  };

  const handleCommand = (command) => {
    if (command === 0) return Promise.resolve(false);
    canvas.dataset.command = String(command);
    if (command >= 0x7e80 && command <= 0x7e83) {
      setNativePlaybackRate({ 0x7e80: 1, 0x7e81: 2, 0x7e82: 3, 0x7e83: 5 }[command]);
      return Promise.resolve(true);
    }
    if (command !== 101 && command !== 102) return Promise.resolve(true);
    const slot = engine._cc_engine_pending_save_slot();
    if (slot < 0 || slot >= 10) {
      canvas.dataset.saveError = "invalid-slot";
      return Promise.resolve(true);
    }
    return (async () => {
      try {
        if (command === 101) {
          await writeSaveSlot(saveDatabase, slot, captureSaveState());
          engine._cc_engine_complete_save(1);
          canvas.dataset.saveResult = `saved:${slot}`;
        } else {
          const bytes = await readSaveSlot(saveDatabase, slot);
          if (!bytes) throw new Error("保存槽为空");
          restoreSaveState(bytes);
          canvas.dataset.saveResult = `loaded:${slot}`;
        }
        await refreshSaveRows();
      } catch (error) {
        canvas.dataset.saveError = String(error);
        engine._cc_engine_complete_save(0);
      }
      return true;
    })();
  };

  const imagePaths = [
    "assets/native/logo12.png",
    "assets/native/native-startup-client.png",
    "assets/native/native-window-caption-active.png",
    "assets/native/native-window-caption-inactive.png",
    "assets/native/native-main-menu-window.png",
    "assets/native/native-main-menu-inactive.png",
  ];
  const loadedImages = new Map();
  for (const path of imagePaths) {
    try {
      loadedImages.set(path, await loadImage(path));
    } catch (error) {
      canvas.dataset.imageError = String(error);
    }
  }

  let renderedWindowWidth = 0;
  let renderedWindowHeight = 0;
  let queuedStoryLoad = null;
  let partySetupAssetLoad = null;
  let partySetupAssetError = false;
  const syncStoryQueue = () => {
    const selector = engine._cc_engine_queued_story_selector();
    if (selector < 0 || queuedStoryLoad !== null) return;
    const asset = engine.UTF8ToString(engine._cc_engine_queued_story_asset());
    canvas.dataset.queuedStory = `${selector}:${asset}`;
    queuedStoryLoad = loadStory(engine, asset, true, selector)
      .catch((error) => {
        canvas.dataset.storyQueueError = String(error);
      })
      .finally(() => {
        queuedStoryLoad = null;
      });
  };
  const syncPartySetupAssets = () => {
    const pending = engine._cc_engine_story_party_selection_pending() !== 0 ||
      engine._cc_engine_native_dialog_resource() === 166;
    if (!pending) {
      partySetupAssetError = false;
      return;
    }
    if (nativeScene.partySetup.ready() || partySetupAssetLoad || partySetupAssetError) {
      return;
    }
    canvas.dataset.partySetupAssets = 'loading';
    partySetupAssetLoad = nativeScene.partySetup.ensure()
      .then(() => {
        canvas.dataset.partySetupAssets = '1';
      })
      .catch((error) => {
        partySetupAssetError = true;
        canvas.dataset.partySetupAssets = 'error';
        canvas.dataset.partySetupAssetError = String(error);
      })
      .finally(() => {
        partySetupAssetLoad = null;
      });
  };
  const fitCanvas = () => {
    const scale = Math.min(
      window.innerWidth / canvas.width,
      window.innerHeight / canvas.height,
    );
    canvas.style.width = `${Math.max(1, Math.floor(canvas.width * scale))}px`;
    canvas.style.height = `${Math.max(1, Math.floor(canvas.height * scale))}px`;
  };
  const syncCanvasGeometry = () => {
    const width = engine._cc_engine_window_width();
    const height = engine._cc_engine_window_height();
    if (width !== renderedWindowWidth || height !== renderedWindowHeight) {
      renderedWindowWidth = width;
      renderedWindowHeight = height;
      canvas.width = width;
      canvas.height = height;
      context.imageSmoothingEnabled = false;
      fitCanvas();
    }
  };

  const syncVideo = () => {
    const path = engine.UTF8ToString(engine._cc_engine_active_video_asset());
    if (path) {
      beginVideo(engine, path);
    } else {
      stopVideo();
    }
  };

  const render = () => {
    engine._cc_engine_set_host_viewport(window.innerWidth, window.innerHeight);
    syncCanvasGeometry();
    syncVideo();
    pollAudio(engine);
    pollBattleAttackSound(engine);
    pollBattleStrategyInvalidSound(engine);
    pollBattleRemovalSound(engine);
    pollBattleTerrainSound(engine);
    pollBattleVictoryRewardMusic(engine);
    pollPartySelectionSound(engine);
    pollBattleWeatherEffect(engine, nativeScene);
    pollMcallPresentation(engine, nativeScene);
    drawWindowFrame(engine, loadedImages);
    drawPresentation(engine, loadedImages, nativeScene);
    drawNativeApplicationMenu(
      context,
      engine,
      nativeScene,
      engine._cc_engine_client_origin_x(),
    );
    drawApplicationMenu(
      engine,
      loadedImages,
      engine._cc_engine_pressed_menu(),
    );
    drawNativeDialog(context, engine, nativeScene, saveRows);
    drawSmallMapWindow(context, engine, nativeScene);
    canvas.dataset.stage = STAGE_NAMES[engine._cc_engine_stage()] ?? "unknown";
    canvas.dataset.storyDialogue = String(engine._cc_engine_story_dialogue_visible());
    canvas.dataset.storyOpcode = String(engine._cc_engine_story_unsupported_opcode());
    canvas.dataset.pressed = String(engine._cc_engine_pressed_menu());
    canvas.dataset.windowWidth = String(canvas.width);
    canvas.dataset.windowHeight = String(canvas.height);
    canvas.dataset.topMenuOpenRoot = String(
      engine._cc_engine_top_menu_open_root(),
    );
    canvas.dataset.topMenuHoveredRoot = String(
      engine._cc_engine_top_menu_hovered_root(),
    );
    canvas.dataset.partySetupSortRow = String(
      engine._cc_engine_story_party_sort_row(),
    );
    canvas.dataset.partySetupSortCaptured = String(
      engine._cc_engine_story_party_sort_captured(),
    );
    canvas.dataset.topMenuHoveredItem = String(
      engine._cc_engine_top_menu_hovered_item(),
    );
    canvas.dataset.battleSelectedSlot = String(
      engine._cc_engine_story_battle_selected_slot(),
    );
    canvas.dataset.playbackRate = String(nativePlaybackRate());
    canvas.dataset.playbackControl = playbackControlPressed
      ? "pressed"
      : playbackControlHovered ? "hover" : "idle";
    canvas.dataset.windowChromeHovered = windowChromeHovered ? "1" : "0";
    const cursorMode = engine._cc_engine_story_cursor_mode();
    const itemDetailDragging =
      engine._cc_engine_native_item_detail_dragging() !== 0;
    canvas.dataset.cursorMode = String(cursorMode);
    canvas.dataset.itemDetailDragging = itemDetailDragging ? '1' : '0';
    canvas.style.cursor = itemDetailDragging
      ? 'move'
      : smallMapPointerActive
      ? 'default'
      : engine._cc_engine_native_dialog_visible() !== 0 ||
      engine._cc_engine_story_party_selection_pending() !== 0
      ? "default"
      : windowChromeHovered
      ? "default"
      : nativeCursorStyles.get(cursorMode) ?? "default";
  };

  const battlePresentationState = () => ({
    sceneMode: engine._cc_engine_story_scene_mode(),
    storySelector: engine._cc_engine_story_selector(),
    aiActive: engine._cc_engine_story_battle_ai_active() === 1,
    side: engine._cc_engine_story_battle_turn_side(),
    round: engine._cc_engine_story_battle_round(),
    mapId: Math.max(0, engine._cc_engine_story_pmap_resource()),
    opening: engine._cc_engine_story_scenario_opening_active() === 1,
    playerReady: engine._cc_engine_story_player_command_ready() === 1,
  });

  const battlePresentationBlocked = () =>
    battleEntryTransition !== null || battlePhaseTransition !== null ||
    battleWeatherTransitionActive || mcallPresentationActive ||
    mcallPresentationTask !== null;

  let partySetupPointerDown = null;
  const partySetupHit = (point) =>
    nativePartySetupHitTest(engine, point, nativeScene.partySetup.template);
  const partySetupCandidateForIdentity = (identity) => {
    if (identity < 0 || identity === 0xffff) return -1;
    const count = engine._cc_engine_story_party_candidate_count();
    for (let index = 0; index < count; index += 1) {
      if (engine._cc_engine_story_party_candidate_identity(index) === identity) return index;
    }
    return -1;
  };
  const syncPartySetupHover = (point) => {
    const hit = partySetupHit(point);
    engine._cc_engine_set_pointer(-1, -1);
    engine._cc_engine_story_party_set_hovered(hit.candidate);
    engine._cc_engine_story_party_hover_sort_row(hit.sort);
    canvas.dataset.partySetupHoverHit = String(hit.candidate);
    canvas.dataset.partySetupSortHit = String(hit.sort);
    return hit;
  };

  const stopBattleEntrySound = () => {
    if (!battleEntrySound) return;
    battleEntrySound.pause();
    battleEntrySound.currentTime = 0;
    battleEntrySound = null;
  };

  const beginBattleEntryTransition = (state, now, scenarioOverride = null) => {
    stopEdgeScroll();
    stopMusic();
    for (const sound of activeSounds) sound.pause();
    activeSounds.clear();
    const scenario = scenarioOverride ?? Math.max(0, state.mapId);
    const name = nativeScene.battleMapNames[scenario]
      ?? `S_${String(scenario).padStart(2, '0')}`;
    const transition = {
      mapId: state.mapId,
      name,
      startedAt: now,
      latestNow: now,
      readyAt: null,
    };
    battleEntryTransition = transition;
    nativeScene.setBattleEntryTitle(null);
    nativeScene.setBattleEntryTitlePending(true);
    stopBattleEntrySound();
    battleEntrySound = new Audio(assetUrl('assets/native-scene/runtime-game/Se04.wav'));
    battleEntrySound.loop = true;
    battleEntrySound.playbackRate = nativePlaybackRate();
    battleEntrySound.play().catch(() => {
      canvas.dataset.battleEntrySoundBlocked = '1';
    });
    nativeScene.prepareBattleEntryTitle(state.mapId, name).then((title) => {
      if (battleEntryTransition !== transition) return;
      transition.readyAt = transition.latestNow;
      nativeScene.setBattleEntryTitle(title);
      nativeScene.setBattleEntryTitlePending(false);
      render();
    }).catch((error) => {
      canvas.dataset.battleEntryTitleError = String(error);
    });
  };

  const enterDirectScenario = async (scenario, now) => {
    await nativeScene.ensureBattleResources(scenario);
    if (engine._cc_engine_prepare_direct_scenario(scenario) !== 1) {
      throw new RangeError(`Unable to prepare scenario ${scenario}`);
    }
    // These are the same host media boundaries and application-menu command
    // used by normal play. The direct entry only removes the requirement for a
    // human to click through startup; the shared native lifecycle remains.
    engine._cc_engine_media_finished(0, now);
    engine._cc_engine_update(now + 3100);
    engine._cc_engine_media_finished(1, now + 3200);
    engine._cc_engine_set_pointer(
      engine._cc_engine_menu_button_x(0) + 1,
      engine._cc_engine_menu_button_y(0) + 1,
    );
    engine._cc_engine_pointer_down();
    engine._cc_engine_pointer_up();
    if (engine._cc_engine_take_command() !== 1027) {
      throw new Error('Direct scenario did not reach the native new-game command');
    }
    // StoryRuntime::start owns the native execution reset. Reinstall the
    // scenario selector exactly as load_queued_story does for campaign
    // continuations.
    engine._cc_engine_story_set_combat_scenario(scenario);
    const state = battlePresentationState();
    previousBattlePresentation = state;
    beginBattleEntryTransition(state, now + 3300, scenario);
  };

  const advanceBattleEntryTransition = (now) => {
    const transition = battleEntryTransition;
    if (!transition) return false;
    transition.latestNow = now;
    if (transition.readyAt === null) return true;
    if (now - transition.readyAt < 2150) return true;
    stopBattleEntrySound();
    nativeScene.setBattleEntryTitle(null);
    nativeScene.setBattleEntryTitlePending(false);
    battleEntryTransition = null;
    delete canvas.dataset.battleEntryTransition;
    return false;
  };

  const syncBattlePhaseTransition = () => {
    nativeScene.setBattlePhaseTransition(battlePhaseTransition);
    if (!battlePhaseTransition) {
      delete canvas.dataset.battlePhaseTransition;
      delete canvas.dataset.battlePhaseTransitionColumns;
      delete canvas.dataset.battlePhaseTransitionSide;
    }
  };

  // 0x44AC28 selects the phase/turn font from the battlefield pixel width:
  // maps narrower than 15 tiles use 48px, all wider maps use 64px.
  const battlePhaseTextSize = () => {
    const widthPixels = Math.max(
      0,
      Math.trunc(engine._cc_engine_story_battle_width()),
    ) * 48;
    return widthPixels < 0x2d0 ? 48 : 64;
  };

  const beginBattlePhaseTransition = (side, round, now) => {
    stopEdgeScroll();
    battlePhaseTransition = {
      side: side === 1 ? 1 : 0,
      round: Math.max(1, Math.trunc(round)),
      columns: 13,
      rows: 8,
      hatchColor: side === 1 ? 0x12 : 0x2d,
      phaseTextSize: battlePhaseTextSize(),
      clientHeight: engine._cc_engine_client_height(),
      revealed: new Set(),
      stage: 'reveal',
      cleared: 0,
      showPhaseText: false,
      showTurnText: false,
      clearing: false,
      holdUntil: now,
      finalTurn: false,
    };
    syncBattlePhaseTransition();
  };

  const observeBattlePresentation = (now) => {
    const current = battlePresentationState();
    if (previousBattlePresentation) {
      const previous = previousBattlePresentation;
      if (current.sceneMode === 3 && previous.sceneMode === 3) {
        if (current.aiActive && !previous.aiActive) {
          beginBattlePhaseTransition(current.side, current.round, now);
        } else if (!current.aiActive && previous.aiActive &&
                   !current.opening && current.playerReady) {
          beginBattlePhaseTransition(0, current.round, now);
        }
      }
      if (current.sceneMode === 3 &&
          (previous.sceneMode !== 3 ||
           previous.storySelector !== current.storySelector)) {
        beginBattleEntryTransition(current, now);
      }
    }
    previousBattlePresentation = current;
  };

  const observeNativeBattleSessionTransition = (now) => {
    const serial = engine._cc_engine_story_battle_session_transition_serial();
    if (serial === observedBattleSessionTransitionSerial) return;
    observedBattleSessionTransitionSerial = serial;
    canvas.dataset.battleSessionTransitionSerial = String(serial);
    if (serial <= 0 || battleEntryTransition) return;
    const current = battlePresentationState();
    if (current.sceneMode === 3) beginBattleEntryTransition(current, now);
  };

  const advanceBattlePhaseTransition = (now) => {
    const transition = battlePhaseTransition;
    if (!transition) return false;
    if (transition.stage === 'reveal') {
      const column = transition.side === 1
        ? transition.columns - 1 - transition.revealed.size
        : transition.revealed.size;
      if (column >= 0) transition.revealed.add(column);
      if (transition.revealed.size >= transition.columns) {
        transition.showPhaseText = true;
        transition.stage = 'phase-hold';
        transition.holdUntil = now + 10;
      }
    } else if (transition.stage === 'phase-hold' && now >= transition.holdUntil) {
      if (transition.side === 0) {
        transition.showTurnText = true;
        transition.stage = 'text-hold';
        transition.holdUntil = now + 20;
      } else {
        transition.stage = 'clear';
        transition.clearing = true;
      }
    } else if (transition.stage === 'text-hold' && now >= transition.holdUntil) {
      transition.stage = 'clear';
      transition.clearing = true;
    } else if (transition.stage === 'clear') {
      const column = transition.side === 1
        ? transition.columns - 1 - transition.cleared
        : transition.cleared;
      if (column >= 0) transition.revealed.delete(column);
      transition.cleared += 1;
      if (transition.revealed.size === 0) {
        battlePhaseTransition = null;
        syncBattlePhaseTransition();
        return false;
      }
    }
    syncBattlePhaseTransition();
    return true;
  };

  const skipPendingDirectStory = () => {
    if (!skipDirectStory || directScenario === null || battleEntryTransition) return false;
    if (directScenarioPlayerHold) return true;
    const ready = engine._cc_engine_story_player_command_ready() === 1 &&
      engine._cc_engine_story_scene_mode() === 3 &&
      engine._cc_engine_story_scenario_opening_active() === 0 &&
      engine._cc_engine_story_battle_ai_active() === 0 &&
      engine._cc_engine_story_dialogue_visible() === 0 &&
      engine._cc_engine_story_choice_visible() === 0 &&
      engine._cc_engine_story_party_selection_pending() === 0;
    if (ready) {
      // The first ready frame can still be followed by a post-entry story
      // opcode. Keep the core advancing for a short stable interval before
      // handing control back, otherwise the skip flag is cleared while
      // dialogue is opening.
      if (directScenarioReadyCandidate) {
        if (performance.now() - directScenarioReadySince >= 750) {
          skipDirectStory = false;
          directScenarioPlayerHold = true;
          canvas.dataset.directStorySkipped = '1';
          return true;
        }
        return false;
      }
      directScenarioReadyCandidate = true;
      directScenarioReadySince = performance.now();
      return false;
    }
    directScenarioReadyCandidate = false;
    directScenarioReadySince = 0;
    if (engine._cc_engine_story_choice_visible() === 1) {
      engine._cc_engine_set_pointer(220, 204);
      engine._cc_engine_pointer_down();
      engine._cc_engine_pointer_up();
      return false;
    }
    if (engine._cc_engine_story_party_selection_pending() === 1) {
      const required = engine._cc_engine_story_party_selection_required();
      for (let index = 0;
        index < engine._cc_engine_story_party_candidate_count() &&
          engine._cc_engine_story_party_selected_count() < required;
        index += 1) {
        if (engine._cc_engine_story_party_candidate_selected(index) === 0) {
          engine._cc_engine_story_party_toggle(index);
        }
      }
      if (engine._cc_engine_story_party_confirm_enabled() === 1) {
        engine._cc_engine_story_party_confirm();
      }
      return false;
    }
    if (engine._cc_engine_story_dialogue_visible() === 1) {
      engine._cc_engine_story_advance();
    }
    return false;
  };

  const frame = (time) => {
    engine._cc_engine_set_host_viewport(window.innerWidth, window.innerHeight);
    const now = nativePlaybackNowMs(time);
    if (battleEntryTransition) {
      canvas.dataset.battleEntryTransition = '1';
      advanceBattleEntryTransition(now);
    } else if (battlePhaseTransition) {
      advanceBattlePhaseTransition(now);
    } else {
      observeBattlePresentation(now);
      if (!battlePhaseTransition) {
        if (skipPendingDirectStory()) {
          render();
          requestAnimationFrame(frame);
          return;
        }
        engine._cc_engine_update(now);
        observeNativeBattleSessionTransition(now);
        observeBattlePresentation(now);
      }
    }
    syncStoryQueue();
    syncPartySetupAssets();
    render();
    requestAnimationFrame(frame);
  };

  canvas.addEventListener("pointermove", (event) => {
    if (engine._cc_engine_small_map_visible() !== 0 ||
        engine._cc_engine_small_map_dragging() !== 0) {
      const mapPoint = canvasPointToClient(engine, event);
      if (mapPoint.smallMap || engine._cc_engine_small_map_dragging() !== 0) {
        if (!mapPoint.smallMap) {
          engine._cc_engine_set_small_map_pointer(
            mapPoint.windowX, mapPoint.windowY,
          );
        }
        stopEdgeScroll();
        canvas.dataset.clientX = String(mapPoint.x);
        canvas.dataset.clientY = String(mapPoint.y);
        render();
        return;
      }
    }
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      const point = canvasPointToClient(engine, event);
      stopEdgeScroll();
      syncPartySetupHover(point);
      canvas.dataset.clientX = String(point.x);
      canvas.dataset.clientY = String(point.y);
      render();
      return;
    }
    if (engine._cc_engine_native_dialog_visible() !== 0) {
      const point = canvasPointToClient(engine, event);
      stopEdgeScroll();
      engine._cc_engine_set_pointer(point.x, point.y);
      canvas.dataset.clientX = String(point.x);
      canvas.dataset.clientY = String(point.y);
      render();
      return;
    }
    if (battlePresentationBlocked()) return;
    const point = canvasPointToClient(engine, event);
    const titlebar = pointInNativeTitlebar(point, engine);
    playbackControlHovered = pointInPlaybackControl(point, engine);
    windowChromeHovered = titlebar;
    if (titlebar && !playbackControlHovered) {
      stopEdgeScroll();
      engine._cc_engine_set_pointer(-1, -1);
      canvas.dataset.clientX = String(point.x);
      canvas.dataset.clientY = String(point.y);
      render();
      return;
    }
    if (playbackControlHovered) {
      engine._cc_engine_set_pointer(-1, -1);
      canvas.dataset.clientX = String(point.x);
      canvas.dataset.clientY = String(point.y);
      canvas.dataset.playbackControl = playbackControlPressed ? "pressed" : "hover";
      return;
    }
    engine._cc_engine_set_pointer(point.x, point.y);
    syncEdgeScroll(point);
    canvas.dataset.clientX = String(point.x);
    canvas.dataset.clientY = String(point.y);
    canvas.dataset.hover = String(engine._cc_engine_hovered_menu());
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    if (engine._cc_engine_small_map_visible() !== 0 ||
        engine._cc_engine_small_map_dragging() !== 0 ||
        engine._cc_engine_small_map_close_pressed() !== 0) {
      const mapPoint = canvasPointToClient(engine, event);
      if (mapPoint.smallMap ||
          engine._cc_engine_small_map_dragging() !== 0 ||
          engine._cc_engine_small_map_close_pressed() !== 0) {
        engine._cc_engine_set_small_map_pointer(
          mapPoint.windowX, mapPoint.windowY,
        );
        event.preventDefault();
        unlockAudio();
        canvas.setPointerCapture(event.pointerId);
        engine._cc_engine_pointer_down();
        render();
        return;
      }
    }
    if (engine._cc_engine_native_item_detail_visible() !== 0) {
      event.preventDefault();
      unlockAudio();
      const point = canvasPointToClient(engine, event);
      canvas.setPointerCapture(event.pointerId);
      engine._cc_engine_set_pointer(point.x, point.y);
      engine._cc_engine_pointer_down();
      render();
      return;
    }
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      event.preventDefault();
      unlockAudio();
      const point = canvasPointToClient(engine, event);
      const hit = syncPartySetupHover(point);
      const candidate = hit.candidate >= 0
        ? hit.candidate
        : partySetupCandidateForIdentity(hit.selectedCandidate);
      partySetupPointerDown = {
        candidate, confirm: hit.confirm, cancel: hit.cancel, sort: hit.sort,
      };
      if (hit.sort >= 0) {
        engine._cc_engine_story_party_press_sort_row(hit.sort);
        engine._cc_engine_story_party_set_pressed(-1);
      } else {
        engine._cc_engine_story_party_set_pressed(candidate);
      }
      canvas.setPointerCapture(event.pointerId);
      render();
      return;
    }
    if (battlePresentationBlocked()) {
      event.preventDefault();
      return;
    }
    unlockAudio();
    const point = canvasPointToClient(engine, event);
    if (pointInPlaybackControl(point, engine)) {
      playbackControlPressed = true;
      playbackControlHovered = true;
      canvas.setPointerCapture(event.pointerId);
      render();
      return;
    }
    if (pointInNativeTitlebar(point, engine)) {
      windowChromeHovered = true;
      engine._cc_engine_set_pointer(-1, -1);
      event.preventDefault();
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_pointer_down();
  });
  canvas.addEventListener("pointerup", async (event) => {
    if (event.button !== 0) {
      return;
    }
    if (engine._cc_engine_small_map_visible() !== 0 ||
        engine._cc_engine_small_map_dragging() !== 0 ||
        engine._cc_engine_small_map_close_pressed() !== 0) {
      const mapPoint = canvasPointToClient(engine, event);
      if (mapPoint.smallMap ||
          engine._cc_engine_small_map_dragging() !== 0 ||
          engine._cc_engine_small_map_close_pressed() !== 0) {
        engine._cc_engine_set_small_map_pointer(
          mapPoint.windowX, mapPoint.windowY,
        );
        event.preventDefault();
        engine._cc_engine_pointer_up();
        engine._cc_engine_take_command();
        render();
        return;
      }
    }
    if (engine._cc_engine_native_item_detail_visible() !== 0) {
      event.preventDefault();
      const point = canvasPointToClient(engine, event);
      engine._cc_engine_set_pointer(point.x, point.y);
      engine._cc_engine_pointer_up();
      render();
      return;
    }
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      event.preventDefault();
      const point = canvasPointToClient(engine, event);
      const hit = syncPartySetupHover(point);
      const pressed = partySetupPointerDown ?? {};
      let changed = false;
      if (pressed.sort >= 0) {
        changed = engine._cc_engine_story_party_release_sort_row(hit.sort) !== 0;
      } else if (hit.candidate >= 0 && pressed.candidate === hit.candidate) {
        changed = engine._cc_engine_story_party_toggle(hit.candidate) !== 0;
      } else if (hit.selectedCandidate >= 0) {
        const candidate = partySetupCandidateForIdentity(hit.selectedCandidate);
        if (candidate >= 0) changed = engine._cc_engine_story_party_toggle(candidate) !== 0;
      } else if (hit.confirm && pressed.confirm &&
                 engine._cc_engine_story_party_confirm_enabled() !== 0) {
        changed = engine._cc_engine_story_party_confirm() !== 0;
      } else if (hit.cancel && pressed.cancel) {
        changed = engine._cc_engine_story_party_cancel() !== 0;
      }
      engine._cc_engine_story_party_set_pressed(-1);
      partySetupPointerDown = null;
      if (changed) canvas.dataset.partySetupAction = 'changed';
      render();
      return;
    }
    if (battlePresentationBlocked()) {
      event.preventDefault();
      return;
    }
    const point = canvasPointToClient(engine, event);
    if (playbackControlPressed) {
      const activate = pointInPlaybackControl(point, engine);
      playbackControlPressed = false;
      playbackControlHovered = activate;
      if (activate) cycleNativePlaybackRate();
      render();
      return;
    }
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_pointer_up();
    const command = engine._cc_engine_take_command();
    if (command !== 0) {
      await handleCommand(command);
    } else if (engine._cc_engine_stage() === 4 &&
               engine._cc_engine_native_dialog_visible() === 0) {
      engine._cc_engine_story_advance();
    }
  });
  canvas.addEventListener('dblclick', (event) => {
    if (event.button !== 0 || battlePresentationBlocked()) {
      return;
    }
    if (engine._cc_engine_native_dialog_resource() !== 186) {
      return;
    }
    event.preventDefault();
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_pointer_double_click();
    render();
  });
  const cancelActivePointerState = () => {
    playbackControlPressed = false;
    playbackControlHovered = false;
    smallMapPointerActive = false;
    partySetupPointerDown = null;
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      engine._cc_engine_story_party_set_pressed(-1);
      engine._cc_engine_story_party_cancel_sort_capture();
    }
    engine._cc_engine_cancel_pointer();
  };
  canvas.addEventListener("pointercancel", cancelActivePointerState);
  canvas.addEventListener("lostpointercapture", () => {
    // A native captured detail window cannot keep an interaction alive after
    // Windows releases mouse capture. Browser capture can be lost independently
    // of pointerup, so mirror that cancellation only while the detail is moving.
    if (engine._cc_engine_native_item_detail_dragging() !== 0) {
      cancelActivePointerState();
    }
  });
  canvas.addEventListener("pointerleave", () => {
    windowChromeHovered = false;
    playbackControlHovered = false;
    stopEdgeScroll();
    if (engine._cc_engine_small_map_visible() !== 0 &&
        engine._cc_engine_small_map_dragging() === 0) {
      engine._cc_engine_set_small_map_pointer(-1, -1);
      smallMapPointerActive = false;
    }
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      engine._cc_engine_story_party_set_hovered(-1);
      engine._cc_engine_story_party_set_pressed(-1);
      engine._cc_engine_story_party_hover_sort_row(-1);
      if (engine._cc_engine_story_party_sort_captured() === 0) {
        partySetupPointerDown = null;
      }
    }
    if (engine._cc_engine_pressed_menu() < 0) {
      engine._cc_engine_set_pointer(-1, -1);
    }
  });
  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (engine._cc_engine_small_map_visible() !== 0) {
      const mapPoint = canvasPointToClient(engine, event);
      if (mapPoint.smallMap) return;
    }
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      engine._cc_engine_story_party_cancel_sort_capture();
      engine._cc_engine_story_party_cancel();
      render();
      return;
    }
    if (engine._cc_engine_native_dialog_visible() !== 0) {
      const point = canvasPointToClient(engine, event);
      engine._cc_engine_set_pointer(point.x, point.y);
      engine._cc_engine_native_dialog_pointer_secondary();
      render();
      return;
    }
    if (battlePresentationBlocked()) return;
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_story_pointer_secondary();
    canvas.dataset.secondaryAction =
      engine._cc_engine_story_battle_strategy_detail_visible() !== 0
        ? "detail"
        : "cancel";
    render();
  });
  window.addEventListener("keydown", (event) => {
    if (engine._cc_engine_story_party_selection_pending() !== 0) {
      if (event.key === 'Escape') {
        event.preventDefault();
        engine._cc_engine_story_party_cancel();
        render();
        return;
      }
      if (event.key === 'Enter' &&
          engine._cc_engine_story_party_confirm_enabled() !== 0) {
        event.preventDefault();
        engine._cc_engine_story_party_confirm();
        render();
        return;
      }
    }
    if (battlePresentationBlocked()) {
      event.preventDefault();
      return;
    }
    const virtualKeys = {
      Escape: 0x1b,
      ArrowLeft: 0x25,
      ArrowUp: 0x26,
      ArrowRight: 0x27,
      ArrowDown: 0x28,
      Home: 0x24,
      End: 0x23,
      Enter: 0x0d,
      " ": 0x20,
      F10: 0x79,
    };
    const virtualKey = virtualKeys[event.key];
    if (virtualKey === undefined) return;
    if (engine._cc_engine_key_down(virtualKey)) {
      event.preventDefault();
      const command = engine._cc_engine_take_command();
      if (command !== 0) void handleCommand(command);
    }
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const point = canvasPointToClient(engine, event);
    if (engine._cc_engine_story_party_selection_pending() !== 0) return;
    if (nativeScene.scrollUnitInfoPage(Math.sign(event.deltaY))) {
      engine._cc_engine_set_pointer(point.x, point.y);
      render();
      return;
    }
    if (engine._cc_engine_scroll_native_dialog(Math.sign(event.deltaY)) !== 0) {
      engine._cc_engine_set_pointer(point.x, point.y);
      render();
      return;
    }
    if (engine._cc_engine_story_battle_item_menu_visible() !== 0) {
      engine._cc_engine_story_battle_item_menu_scroll(Math.sign(event.deltaY));
      engine._cc_engine_set_pointer(point.x, point.y);
      return;
    }
    if (engine._cc_engine_story_battle_strategy_menu_visible() !== 0) {
      engine._cc_engine_story_battle_strategy_menu_scroll(Math.sign(event.deltaY));
      engine._cc_engine_set_pointer(point.x, point.y);
      return;
    }
    if (battlePresentationBlocked()) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      ? Math.sign(event.deltaX)
      : 0;
    const vertical = horizontal === 0 ? Math.sign(event.deltaY) : 0;
    engine._cc_engine_story_scroll_battlefield(horizontal, vertical);
    engine._cc_engine_set_pointer(point.x, point.y);
    syncEdgeScroll(point);
  }, { passive: false });
  window.addEventListener("blur", () => {
    stopEdgeScroll();
    // WM_KILLFOCUS cannot retain the detail window's mouse capture. Leaving the
    // JS drag flag set would move the window on the next pointer delivery after
    // the browser regains focus.
    cancelActivePointerState();
    engine._cc_engine_set_focus(0);
  });
  window.addEventListener("focus", () => engine._cc_engine_set_focus(1));
  window.addEventListener("resize", fitCanvas);
  document.addEventListener("pointerdown", unlockAudio, { once: true, capture: true });

  if (directScenario !== null) {
    await enterDirectScenario(directScenario, nativePlaybackNowMs());
  }
  window.addEventListener('pointerdown', () => {
    directScenarioPlayerHold = false;
  }, { capture: true });
  window.addEventListener('keydown', () => {
    directScenarioPlayerHold = false;
  }, { capture: true });
  window.addEventListener('wheel', () => {
    directScenarioPlayerHold = false;
  }, { capture: true, passive: true });

  // A test/debug handle is intentionally read-only for product state. It lets
  // parity tests advance native media boundaries without adding URL switches or
  // user-visible controls to the game surface.
  Object.defineProperty(window, "caocaoWebTarget", {
    value: Object.freeze({
      engine,
      render,
      loadStory,
      scene: nativeScene,
      playback: Object.freeze({
        rates: NATIVE_PLAYBACK_RATES,
        rate: nativePlaybackRate,
        now: nativePlaybackNowMs,
        cycle: cycleNativePlaybackRate,
      }),
    }),
    enumerable: false,
  });

  render();
  requestAnimationFrame(frame);
}

start().catch((error) => {
  console.error(error);
  canvas.dataset.startupError = String(error);
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#fff";
  context.font = "14px monospace";
  context.fillText("WebAssembly startup failed", 12, 24);
});
