import createEngineModule from "./caocao_core.js";
import {
  drawClassEditor,
  drawNativeDialog,
  drawNativeScene,
  drawNativeSettings,
  drawNativeTopMenu,
  loadNativeScene,
} from "./native-scene.js";

import {
  NativeSaveRepository,
  describeNativeSavePartitions,
  encodeD,
  encodeE,
  encodeS,
  importD,
  importE,
  importS,
} from './native-save.js';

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

const images = new Map();
const videos = new Map();
let activeVideo = null;
let activeVideoAsset = "";
let audioUnlocked = false;
let pendingMusic = null;
let music = null;

function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

async function loadStory(engine, asset, queued = false) {
  const path = `assets/native-scene/${asset}`;
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`Unable to load ${asset}: HTTP ${response.status}`);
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
  if (!videos.has(path)) {
    const video = document.createElement("video");
    video.preload = "auto";
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.src = assetUrl(path);
    video.addEventListener("ended", () => {
      if (activeVideo === video && activeVideoAsset === path) {
        engine._cc_engine_media_finished(mediaId, performance.now());
      }
    });
    video.addEventListener("loadeddata", () => {
      if (activeVideo === video) {
        canvas.dataset.videoReady = "1";
      }
    });
    videos.set(path, video);
  }
  return videos.get(path);
}

function beginVideo(engine, path) {
  if (activeVideoAsset === path) {
    return;
  }
  if (activeVideo) {
    activeVideo.pause();
  }
  activeVideoAsset = path;
  activeVideo = loadVideo(path, path.endsWith("Press.webm") ? 0 : 1, engine);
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

function playSound(path) {
  const sound = new Audio(assetUrl(path));
  sound.play().catch(() => {
    // A click that reaches this path has already unlocked the browser audio
    // context. A failed decode is recorded for diagnostics and never changes
    // shared game state.
    canvas.dataset.soundError = path;
  });
}

function pollAudio(engine) {
  while (engine._cc_engine_take_audio()) {
    const type = engine._cc_engine_audio_type();
    const path = engine.UTF8ToString(engine._cc_engine_audio_asset());
    const loop = engine._cc_engine_audio_loop() !== 0;
    if (type === 1) {
      startMusic(path, loop);
    } else if (type === 2) {
      stopMusic();
    } else if (type === 3) {
      playSound(path);
    }
    canvas.dataset.lastAudio = `${type}:${path}`;
  }
}

function drawWindowFrame(engine, topLabels) {
  const width = canvas.width;
  const height = canvas.height;
  const border = 3;
  const titleHeight = 24;
  const menuBarHeight = 19;
  const clientWidth = engine._cc_engine_client_width();
  const clientY = engine._cc_engine_client_origin_y();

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

  const titleX = border;
  const titleY = border;
  const titleWidth = clientWidth;
  const titleGradient = context.createLinearGradient(titleX, 0, titleX + titleWidth, 0);
  titleGradient.addColorStop(0, "#08246e");
  titleGradient.addColorStop(0.72, "#356ba8");
  titleGradient.addColorStop(1, "#8db4de");
  context.fillStyle = titleGradient;
  context.fillRect(titleX, titleY, titleWidth, titleHeight);

  context.fillStyle = "#fff";
  context.font = 'bold 12px "SimSun", "宋体", serif';
  context.textBaseline = "middle";
  context.fillText(engine.UTF8ToString(engine._cc_engine_window_title()), titleX + 5, titleY + 13);

  const buttonY = titleY + 4;
  const buttonSize = 16;
  const controlsSuspended = engine._cc_engine_presentation_suspended() !== 0;
  for (let index = 0; index < 3; index += 1) {
    const x = titleX + titleWidth - 20 - index * 18;
    const disabled = controlsSuspended && index !== 0;
    context.globalAlpha = disabled ? 0.5 : 1;
    context.fillStyle = "#d4d0c8";
    context.fillRect(x, buttonY, buttonSize, buttonSize);
    context.strokeStyle = "#111";
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, buttonY + 0.5, buttonSize - 1, buttonSize - 1);
    context.strokeStyle = "#fff";
    context.beginPath();
    if (index === 0) {
      context.moveTo(x + 4.5, buttonY + 4.5);
      context.lineTo(x + 11.5, buttonY + 11.5);
      context.moveTo(x + 11.5, buttonY + 4.5);
      context.lineTo(x + 4.5, buttonY + 11.5);
    } else if (index === 1) {
      context.rect(x + 4.5, buttonY + 4.5, 7, 7);
    } else {
      context.moveTo(x + 4.5, buttonY + 11.5);
      context.lineTo(x + 11.5, buttonY + 11.5);
    }
    context.stroke();
    context.globalAlpha = 1;
  }

  const menuY = titleY + titleHeight;
  context.fillStyle = "#d4d0c8";
  context.fillRect(titleX, menuY, clientWidth, menuBarHeight);
  context.fillStyle = "#000";
  context.font = '12px "SimSun", "宋体", serif';
  const menuWidths = [38, 38, 38, 38, 58];
  let labelX = titleX + 8;
  for (let index = 0; index < topLabels.length; index += 1) {
    const labelWidth = menuWidths[index] ?? 38;
    context.fillText(topLabels[index], labelX + 6, menuY + 10);
    labelX += labelWidth;
  }

  context.fillStyle = "#000";
  context.fillRect(titleX, clientY, clientWidth, engine._cc_engine_client_height());
}

function drawPresentation(engine, loadedImages, nativeScene) {
  const clientX = engine._cc_engine_client_origin_x();
  const clientY = engine._cc_engine_client_origin_y();
  const clientWidth = engine._cc_engine_client_width();
  const clientHeight = engine._cc_engine_client_height();
  const stage = engine._cc_engine_stage();
  const presentationPath = engine.UTF8ToString(engine._cc_engine_presentation_asset());

  context.save();
  context.beginPath();
  context.rect(clientX, clientY, clientWidth, clientHeight);
  context.clip();

  if (presentationPath && loadedImages.has(presentationPath)) {
    const image = loadedImages.get(presentationPath);
    if (stage === 1) {
      context.drawImage(image, clientX, clientY, image.naturalWidth, image.naturalHeight);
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
  }
  context.restore();
}

function drawApplicationMenu(engine, loadedImages, hovered, pressed) {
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
  context.drawImage(menu, x, y, engine._cc_engine_menu_width(), engine._cc_engine_menu_height());

  if (pressed >= 0) {
    const buttonX = clientX + engine._cc_engine_menu_button_x(pressed);
    const buttonY = clientY + engine._cc_engine_menu_button_y(pressed);
    const buttonWidth = engine._cc_engine_menu_button_width(pressed);
    const buttonHeight = engine._cc_engine_menu_button_height(pressed);
    context.strokeStyle = "#000000";
    context.lineWidth = 1;
    context.strokeRect(buttonX + 0.5, buttonY + 0.5, buttonWidth - 1, buttonHeight - 1);
  }
}

function canvasPointToClient(engine, event) {
  const bounds = canvas.getBoundingClientRect();
  const windowPixelX = Math.floor((event.clientX - bounds.left) * (canvas.width / bounds.width));
  const windowPixelY = Math.floor((event.clientY - bounds.top) * (canvas.height / bounds.height));
  return {
    x: windowPixelX - engine._cc_engine_client_origin_x(),
    y: windowPixelY - engine._cc_engine_client_origin_y(),
  };
}

function withUtf8CString(engine, value, callback) {
  const bytes = new TextEncoder().encode(value ?? "");
  const pointer = engine._malloc(bytes.length + 1);
  try {
    engine.HEAPU8.set(bytes, pointer);
    engine.HEAPU8[pointer + bytes.length] = 0;
    return callback(pointer);
  } finally {
    engine._free(pointer);
  }
}

async function installNativeSaveHeaders(engine) {
  try {
    const response = await fetch(assetUrl("assets/native-scene/native-save-headers.json"));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const manifest = JSON.parse(await response.text());
    const headers = new Map((manifest.slots ?? []).map((slot) => [slot.slot, slot]));
    for (let slot = 0; slot < 10; slot += 1) {
      const header = headers.get(slot);
      if (!header) continue;
      withUtf8CString(engine, header.title, (title) => {
        withUtf8CString(engine, header.battleName, (battleName) => {
          engine._cc_engine_set_native_save_slot(
            slot, header.version, header.level, header.mode, header.turn,
            title, battleName,
          );
        });
      });
    }
    canvas.dataset.nativeSaveHeaders = String(headers.size);
  } catch (error) {
    canvas.dataset.nativeSaveHeadersError = String(error);
  }
}

function installNativeSaveHeader(engine, slot, header) {
  withUtf8CString(engine, header.title, (title) => {
    withUtf8CString(engine, header.battleName, (battleName) => {
      engine._cc_engine_set_native_save_slot(
        slot, header.version, header.level, header.mode, header.turn,
        title, battleName,
      );
    });
  });
}

async function loadNativeSaveManifest() {
  const path = 'assets/native-scene/native-save-headers.json';
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return JSON.parse(await response.text());
}

async function installSavedNativeHeaders(engine, repository, manifest) {
  let installed = 0;
  for (let slot = 0; slot < 10; slot += 1) {
    try {
      const partitions = await repository.read(slot);
      installNativeSaveHeader(engine, slot, describeNativeSavePartitions(
        partitions.data, partitions.battle, manifest.textRanges,
      ));
      installed += 1;
    } catch (error) {
      canvas.dataset[`nativeSaveSlot${slot}Error`] = String(error);
    }
  }
  canvas.dataset.nativeSaveHeaders = String(installed);
}

async function saveNativeStorage(repository, engine, slot) {
  const current = await repository.read(slot);
  const mode = engine._cc_engine_story_scene_mode() === 3
    ? 3
    : current.data[2];
  const data = encodeD(current.data, engine, {
    level: engine._cc_engine_story_save_level(),
    mode,
    mapId: engine._cc_engine_story_save_map_id(),
  });
  const battle = encodeS(current.battle, engine);
  const events = encodeE(current.events, engine);
  return repository.write({ slot, data, battle, events });
}

function loadNativeStorage(engine, partitions) {
  importD(engine, partitions.data);
  importS(engine, partitions.battle);
  importE(engine, partitions.events);
}

let nativeStorageInFlight = false;

async function drainNativeStorageRequest(engine, repository, manifest) {
  if (nativeStorageInFlight) return;
  const request = engine._cc_engine_take_native_storage_request();
  if (request === 0) return;
  const slot = engine._cc_engine_native_storage_request_slot();
  canvas.dataset.nativeStorageRequest = `${request}:${slot}`;
  nativeStorageInFlight = true;
  try {
    let partitions;
    if (request === 1) {
      partitions = await saveNativeStorage(repository, engine, slot);
    } else if (request === 2) {
      partitions = await repository.read(slot);
      loadNativeStorage(engine, partitions);
    } else {
      throw new RangeError(`Unknown native storage request ${request}`);
    }
    const header = describeNativeSavePartitions(
      partitions.data, partitions.battle, manifest.textRanges,
    );
    installNativeSaveHeader(engine, slot, header);
    canvas.dataset.nativeStorageResult = `${request}:${slot}:${partitions.source}`;
    engine._cc_engine_finish_native_storage_request(1);
  } catch (error) {
    console.error(error);
    canvas.dataset.nativeStorageError = error?.stack ?? String(error);
    engine._cc_engine_finish_native_storage_request(0);
  } finally {
    nativeStorageInFlight = false;
  }
}

async function start() {
  const engine = await createEngineModule({
    locateFile: (path) => assetUrl(path),
  });
  engine._cc_engine_reset(performance.now());
  const saveManifest = await loadNativeSaveManifest();
  const saveRepository = new NativeSaveRepository({ assetUrl });
  await saveRepository.open();
  await installSavedNativeHeaders(engine, saveRepository, saveManifest);
  await loadStory(engine, "R_00.eex");
  const nativeScene = await loadNativeScene(engine);

  const topLabels = [];
  for (let index = 0; index < engine._cc_engine_top_menu_count(); index += 1) {
    topLabels.push(engine.UTF8ToString(engine._cc_engine_top_menu_label(index)));
  }

  const imagePaths = [
    "assets/native/logo12.png",
    "assets/native/native-startup-client.png",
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
  let applicationClosed = false;
  let queuedStoryLoad = null;
  const syncStoryQueue = () => {
    const selector = engine._cc_engine_queued_story_selector();
    if (selector < 0 || queuedStoryLoad !== null) return;
    const asset = engine.UTF8ToString(engine._cc_engine_queued_story_asset());
    canvas.dataset.queuedStory = `${selector}:${asset}`;
    queuedStoryLoad = loadStory(engine, asset, true)
      .catch((error) => {
        canvas.dataset.storyQueueError = String(error);
      })
      .finally(() => {
        queuedStoryLoad = null;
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
      if (activeVideo) {
        activeVideo.playbackRate = engine._cc_engine_speed_multiplier();
      }
    } else {
      stopVideo();
    }
  };

  const render = () => {
    syncCanvasGeometry();
    syncVideo();
    pollAudio(engine);
    drawWindowFrame(engine, topLabels);
    drawPresentation(engine, loadedImages, nativeScene);
    drawApplicationMenu(
      engine,
      loadedImages,
      engine._cc_engine_hovered_menu(),
      engine._cc_engine_pressed_menu(),
    );
    drawNativeTopMenu(
      context,
      engine,
      nativeScene,
      engine._cc_engine_client_origin_x(),
      engine._cc_engine_client_origin_y(),
    );
    drawNativeDialog(
      context,
      engine,
      nativeScene,
      engine._cc_engine_client_origin_x(),
      engine._cc_engine_client_origin_y(),
    );
    drawNativeSettings(
      context,
      engine,
      nativeScene,
      engine._cc_engine_client_origin_x(),
      engine._cc_engine_client_origin_y(),
    );
    drawClassEditor(
      context,
      engine,
      nativeScene,
      engine._cc_engine_client_origin_x(),
      engine._cc_engine_client_origin_y(),
    );
    canvas.dataset.stage = STAGE_NAMES[engine._cc_engine_stage()] ?? "unknown";
    canvas.dataset.storyDialogue = String(engine._cc_engine_story_dialogue_visible());
    canvas.dataset.storyOpcode = String(engine._cc_engine_story_unsupported_opcode());
    canvas.dataset.windowWidth = String(canvas.width);
    canvas.dataset.windowHeight = String(canvas.height);
    canvas.dataset.battleSelectedSlot = String(
      engine._cc_engine_story_battle_selected_slot(),
    );
    canvas.dataset.topMenuRoot = String(engine._cc_engine_top_menu_root());
    canvas.dataset.topMenuHoveredRoot = String(
      engine._cc_engine_top_menu_hovered_root(),
    );
    canvas.dataset.topMenuHoveredItem = String(
      engine._cc_engine_top_menu_hovered_item(),
    );
    canvas.dataset.speed = String(engine._cc_engine_speed_multiplier());
    canvas.dataset.presentationSuspended = String(
      engine._cc_engine_presentation_suspended(),
    );
    canvas.dataset.mainWindowMode = String(engine._cc_engine_main_window_mode());
  };

  const frame = (time) => {
    if (engine._cc_engine_take_close_request() !== 0) {
      applicationClosed = true;
      activeVideo?.pause();
      music?.pause();
      canvas.dataset.applicationClosed = "1";
      context.fillStyle = "#000000";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (applicationClosed) return;
    engine._cc_engine_update(time);
    void drainNativeStorageRequest(engine, saveRepository, saveManifest);
    syncStoryQueue();
    render();
    requestAnimationFrame(frame);
  };

  canvas.addEventListener("pointermove", (event) => {
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    canvas.dataset.clientX = String(point.x);
    canvas.dataset.clientY = String(point.y);
    canvas.dataset.hover = String(engine._cc_engine_hovered_menu());
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    unlockAudio();
    canvas.setPointerCapture(event.pointerId);
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_pointer_down();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (event.button !== 0) {
      return;
    }
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_pointer_up();
    const pointerConsumed = engine._cc_engine_take_pointer_consumed() !== 0;
    const command = engine._cc_engine_take_command();
    if (command !== 0) {
      canvas.dataset.command = String(command);
    }
    if (!pointerConsumed && command === 0 && engine._cc_engine_stage() === 4) {
      engine._cc_engine_story_advance();
    }
  });
  canvas.addEventListener("pointercancel", () => engine._cc_engine_cancel_pointer());
  canvas.addEventListener("pointerleave", () => {
    if (engine._cc_engine_pressed_menu() < 0) {
      engine._cc_engine_set_pointer(-1, -1);
    }
  });
  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const point = canvasPointToClient(engine, event);
    engine._cc_engine_set_pointer(point.x, point.y);
    engine._cc_engine_story_pointer_secondary();
    canvas.dataset.secondaryAction = "cancel";
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (engine._cc_engine_class_editor_visible()) {
      const point = canvasPointToClient(engine, event);
      const direction = Math.sign(event.deltaY);
      if (direction !== 0) {
        engine._cc_engine_scroll_class_editor(direction);
        engine._cc_engine_set_pointer(point.x, point.y);
      }
      return;
    }
    if (engine._cc_engine_native_dialog_resource() === 0) {
      return;
    }
    const point = canvasPointToClient(engine, event);
    const direction = Math.sign(event.deltaY);
    if (direction !== 0) {
      engine._cc_engine_scroll_native_dialog_list(direction);
      engine._cc_engine_set_pointer(point.x, point.y);
    }
  }, { passive: false });
  window.addEventListener("blur", () => engine._cc_engine_set_focus(0));
  window.addEventListener("focus", () => engine._cc_engine_set_focus(1));
  window.addEventListener("resize", fitCanvas);
  document.addEventListener("pointerdown", unlockAudio, { once: true, capture: true });

  // A test/debug handle is intentionally read-only for product state. It lets
  // parity tests advance native media boundaries without adding URL switches or
  // user-visible controls to the game surface.
  Object.defineProperty(window, "caocaoWebTarget", {
    value: Object.freeze({ engine, render }),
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
