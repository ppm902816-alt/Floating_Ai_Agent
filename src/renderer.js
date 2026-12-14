import * as THREE from 'three';
import { TalkingHead } from '@met4citizen/talkinghead';
import { LipsyncEn } from '@met4citizen/talkinghead/modules/lipsync-en.mjs';
import { GeminiLiveClient } from './gemini-live.js';

const API_KEY_STORAGE_KEY = 'gemini_live_api_key';
const HIDE_MODEL_STORAGE_KEY = 'ganpat_hide_model';
const RGB_GLOW_STORAGE_KEY = 'ganpat_rgb_glow';
const CHAT_MEMORY_STORAGE_KEY = 'ganpat_chat_memory_v1';

const appEl = document.getElementById('app');
const avatarContainer = document.getElementById('avatar-container');
const fallbackBanner = document.getElementById('fallback-banner');
const statusToast = document.getElementById('status-toast');
const controlPill = document.getElementById('control-pill');
const statusDot = document.getElementById('status-dot');
const btnConnect = document.getElementById('btn-connect');
const btnConnectLabel = btnConnect.querySelector('.btn-label');
const btnMic = document.getElementById('btn-mic');
const iconMicOn = document.getElementById('icon-mic-on');
const iconMicOff = document.getElementById('icon-mic-off');
const screenIndicator = document.getElementById('screen-indicator');
const btnSettings = document.getElementById('btn-settings');

const timerPill = document.getElementById('timer-pill');
const timerTextEl = document.getElementById('timer-text');
const btnCancelTimer = document.getElementById('btn-cancel-timer');
const reactionBubble = document.getElementById('reaction-bubble');
const reactionEmojiEl = document.getElementById('reaction-emoji');
const reactionLabelEl = document.getElementById('reaction-label');
const fxBackdrop = document.getElementById('fx-backdrop');
const rocketLaunchEl = document.getElementById('rocket-launch');
const cameraPreview = document.getElementById('camera-preview');
const imagePreviewCard = document.getElementById('image-preview-card');
const imagePreviewImg = document.getElementById('image-preview-img');
const imagePreviewCaption = document.getElementById('image-preview-caption');
const btnClosePreview = document.getElementById('btn-close-preview');
const btnOpenPreview = document.getElementById('btn-open-preview');
const codePreviewCard = document.getElementById('code-preview-card');
const sleepZzzOverlay = document.getElementById('sleep-zzz-overlay');
const codePreviewTitle = document.getElementById('code-preview-title');
const codePreviewCode = document.getElementById('code-preview-code');
const btnCopyCode = document.getElementById('btn-copy-code');
const btnCloseCode = document.getElementById('btn-close-code');
const gestureBar = document.getElementById('gesture-bar');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const btnSendChat = document.getElementById('btn-send-chat');
const btnBarPlus = document.getElementById('btn-bar-plus');
const btnBarCamera = document.getElementById('btn-bar-camera');
const btnBarMic = document.getElementById('btn-bar-mic');
const barMicOn = document.getElementById('bar-mic-on');
const barMicOff = document.getElementById('bar-mic-off');
const btnBarClose = document.getElementById('btn-bar-close');
const barHomeHandle = document.getElementById('bar-home-handle');
const plusMenu = document.getElementById('plus-menu');
const btnMenuChat = document.getElementById('btn-menu-chat');
const btnMenuConnect = document.getElementById('btn-menu-connect');
const btnMenuConnectLabel = document.getElementById('btn-menu-connect-label');
const btnMenuFloat = document.getElementById('btn-menu-float');
const btnMenuStudio = document.getElementById('btn-menu-studio');
const btnBarHide = document.getElementById('btn-bar-hide');
const btnMenuHideLabel = document.getElementById('btn-menu-hide-label');
const btnBarSettings = document.getElementById('btn-bar-settings');
const btnMenuShutdown = document.getElementById('btn-menu-shutdown');
const chatDrawer = document.getElementById('chat-drawer');
const chatMessagesEl = document.getElementById('chat-messages');
const btnClearChatDrawer = document.getElementById('btn-clear-chat-drawer');
const btnCloseChatDrawer = document.getElementById('btn-close-chat-drawer');

const apiModalBackdrop = document.getElementById('api-modal-backdrop');
const apiForm = document.getElementById('api-form');
const apiKeyInput = document.getElementById('api-key-input');
const chkHideModel = document.getElementById('chk-hide-model');
const chkRgbGlow = document.getElementById('chk-rgb-glow');
const chkFloatMode = document.getElementById('chk-float-mode');
const chkGestureBar = document.getElementById('chk-gesture-bar');
const chkCameraMode = document.getElementById('chk-camera-mode');
const btnModalStudio = document.getElementById('btn-modal-studio');
const btnClearMemory = document.getElementById('btn-clear-memory');
const btnModalShutdown = document.getElementById('btn-modal-shutdown');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnClearKey = document.getElementById('btn-clear-key');

let head = null;
let hasRealAvatar = false;
let arcReactorGroup = null;
let arcReactorInner = null;
let arcReactorOuter = null;
let glossyDiscMat = null;
let rocket3DGroup = null;
let rocketFlameOuter = null;
let rocketFlameInner = null;
let rocketSparks = [];
let rocketActive = false;
let rocketElapsed = 0;
let glossyTargetGlow = 0.48;
let glossyCurrentGlow = 0.48;
let glossySweepProgress = 1.2;
let hasGreetedThisLaunch = false;
let isModelHidden = false;
localStorage.removeItem(HIDE_MODEL_STORAGE_KEY);
let isRgbEnabled = localStorage.getItem(RGB_GLOW_STORAGE_KEY) !== 'false';
const DEFAULT_MODEL_CONFIG = {
  ownerName: 'Pranav',
  glassesShape: 'round',
  glassesFrameColor: '#050507',
  glassesLensColor: '#05070c',
  glassesLensOpacity: 0.86,
  jacketColor: '#d6dde8',
  lapelColor: '#ebf0f7',
  innerColor: '#090a0f',
  pantsColor: '#1e293b',
  backColor: '#cbd5e1',
  backAccentColor: '#38bdf8',
  backDesign: 'arc',
  skinTone: '#d89d76',
  hairDarkness: 0.86,
  showChain: true,
  chainStyle: 'layered',
  chainColor: '#f1f5f9',
  pendantColor: '#fbbf24',
  showRgbAura: true,
  cameraDistance: 0.62,
  viewAngle: 0,
  autoRotate: false,
  searchBarTheme: 'aurora',
  avatarMood: 'happy'
};
let targetArmatureYawRad = 0;
let autoSpinYawRad = 0;
let lastAppliedModelConfigJson = '';
let modelSyncTimer = null;
let currentModelConfig = { ...DEFAULT_MODEL_CONFIG };
const avatarHeadMaterials = [];
const avatarBodyMaterials = [];
const avatarOutfitTopMaterials = [];
const avatarOutfitBottomMaterials = [];
let countdownInterval = null;
let countdownRemainingSec = 0;
let countdownLabel = '';
let lastListeningEmojiAt = 0;
let thinkingPauseTimer = null;
let isShuttingDown = false;
let sleepMoodTimer = null;
let depthPhase = 'idle'; // 'idle' | 'in' | 'out'
let depthStartMs = 0;
let arcReactorMid = null;
const rgbColorHelperA = new THREE.Color();
const rgbColorHelperB = new THREE.Color();
const rgbColorHelperC = new THREE.Color();
let fallbackGroup = null;
let fallbackMouthMesh = null;
let fallbackRingMesh = null;
let fallbackRafId = null;
let fallbackSpeechEnergy = 0;

let isConnected = false;
let isConnecting = false;
let isMuted = false;
let isCameraOn = false;
let isSpeaking = false;
let utteranceClockMs = 0;
let speechPeakRms = 0.08;
let toastTimer = null;
let reactionTimer = null;
let glossyTimer = null;
let rocketTimer = null;
let previewTimer = null;
let lastEditedImagePath = '';
let userSpeechBuffer = '';
let turnTranscriptBuffer = '';
let turnHadExplicitEmoji = false;
let lastTurnEmojiKey = '';
let pendingSpeechEmoji = null;
let speakingGestureTimer = null;
let speakingGestureIndex = 0;
let chatPromptHistory = [];
let chatHistoryCursor = -1;
let isListeningPulseTimer = null;
let isVoicePreviewInInput = false;
let voiceCommitTimer = null;

// Ultra-low-latency playback jitter buffer (12ms minimizes speech delay)
const INITIAL_JITTER_BUFFER_MS = 12;
let prebufferChunks = [];
let prebufferMs = 0;
let prebufferSampleRate = 24000;
let hasStartedUtteranceStream = false;

// Mouse pass-through & window drag state
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let currentIgnoreMouse = true;
let isDragging = false;
let dragToken = 0;
let dragStartScreenX = 0;
let dragStartScreenY = 0;
let dragStartBounds = null;
let dragCaptureEl = null;
let dragCapturePointerId = null;

// Autonomous desktop floating state
let isAutoFloating = false;
let floatRafId = null;
let floatBounds = null;
let floatWorkArea = null;
let floatVx = 0.75;
let floatVy = 0.5;
let floatPosX = 0;
let floatPosY = 0;
let lastFloatTimestamp = 0;
let lastFloatSentX = null;
let lastFloatSentY = null;
let hoverRafId = null;
let pendingHoverX = 0;
let pendingHoverY = 0;

function loadChatMemory() {
  try {
    const raw = localStorage.getItem(CHAT_MEMORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendChatMemory(role, rawText) {
  const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  if (clean.startsWith('[STARTUP GREETING]') || clean.startsWith('[TIMER DONE]')) return;
  if (clean.includes('Hello Pranav, I am Ganpat, how I can help you?')) return;

  const list = loadChatMemory();
  const prev = list[list.length - 1];
  if (prev && prev.role === role && prev.text === clean) return;

  list.push({ role, text: clean.slice(0, 320), ts: Date.now() });

  // Keep up to 24 recent turns and cap total serialized memory cleanly
  while (list.length > 24) {
    list.shift();
  }
  try {
    localStorage.setItem(CHAT_MEMORY_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
  renderChatDrawer();
}

function renderChatDrawer() {
  if (!chatMessagesEl || !chatDrawer || chatDrawer.classList.contains('hidden')) return;
  const list = loadChatMemory();
  const liveUser = userSpeechBuffer.replace(/\s+/g, ' ').trim();
  const liveReply = turnTranscriptBuffer.replace(/\s+/g, ' ').trim();
  chatMessagesEl.textContent = '';
  if (list.length === 0 && !liveUser && !liveReply) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'chat-msg-empty';
    emptyEl.textContent = 'No messages yet. Ask Ganpat anything!';
    chatMessagesEl.appendChild(emptyEl);
    return;
  }
  for (const item of list) {
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${item.role === 'user' ? 'user' : 'assistant'}`;
    msgEl.textContent = item.text;
    chatMessagesEl.appendChild(msgEl);
  }
  if (liveUser) {
    const userLiveEl = document.createElement('div');
    userLiveEl.className = 'chat-msg user streaming';
    userLiveEl.textContent = liveUser;
    chatMessagesEl.appendChild(userLiveEl);
  }
  if (liveReply) {
    const liveEl = document.createElement('div');
    liveEl.className = 'chat-msg assistant streaming';
    liveEl.textContent = liveReply;
    chatMessagesEl.appendChild(liveEl);
  }
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function setPlusMenuOpen(open) {
  if (!plusMenu) return;
  const shouldOpen = Boolean(open);
  plusMenu.classList.toggle('hidden', !shouldOpen);
  btnBarPlus?.classList.toggle('active', shouldOpen);
  btnBarPlus?.setAttribute('aria-expanded', String(shouldOpen));
  if (shouldOpen) {
    setMousePassThrough(false);
  }
}

function setChatDrawerOpen(open) {
  if (!chatDrawer) return;
  const shouldOpen = Boolean(open);
  chatDrawer.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen) {
    renderChatDrawer();
    setMousePassThrough(false);
  }
}

function flushPendingMemoryTurns() {
  if (userSpeechBuffer.trim()) {
    appendChatMemory('user', userSpeechBuffer);
    userSpeechBuffer = '';
  }
  if (turnTranscriptBuffer.trim()) {
    appendChatMemory('assistant', turnTranscriptBuffer);
  }
}

function formatChatMemoryForPrompt() {
  const list = loadChatMemory();
  if (list.length === 0) return '';
  const lines = [];
  let totalChars = 0;
  // Walk newest backward so most recent context always fits under ~2600 chars
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const entry = list[i];
    const speaker = entry.role === 'user' ? 'Pranav' : 'Ganpat';
    const line = `- ${speaker}: ${entry.text}`;
    if (totalChars + line.length > 2600) break;
    lines.unshift(line);
    totalChars += line.length + 1;
  }
  return lines.join('\n');
}

function showCodePreview(title, language, code) {
  if (!codePreviewCard || !codePreviewCode || !code) return;
  const langTag = language ? ` (${language})` : '';
  codePreviewTitle.textContent = `${title || 'Code Snippet'}${langTag}`;
  codePreviewCode.textContent = code;
  codePreviewCard.classList.remove('hidden');
}

function showThinkingEmoji(durationMs = 4500) {
  if (isSpeaking || isShuttingDown) return;
  showReactionEmoji('🤔', 'Thinking...', durationMs);
}

function triggerDepthTransition(direction = 'in') {
  depthPhase = direction;
  depthStartMs = performance.now();
  appEl.classList.remove('is-depth-in', 'is-depth-out');
  void appEl.offsetWidth;
  appEl.classList.add(direction === 'out' ? 'is-depth-out' : 'is-depth-in');

  if (direction === 'in') {
    window.setTimeout(() => {
      appEl.classList.remove('is-depth-in');
      if (depthPhase === 'in') depthPhase = 'idle';
    }, 950);
  }
}

async function executeAppShutdown(farewellNote = '') {
  if (isShuttingDown) return;
  isShuttingDown = true;
  flushPendingMemoryTurns();
  if (thinkingPauseTimer) {
    clearTimeout(thinkingPauseTimer);
    thinkingPauseTimer = null;
  }
  if (sleepMoodTimer) {
    clearTimeout(sleepMoodTimer);
    sleepMoodTimer = null;
  }
  stopSpeakingGestures();
  resetAudioPlaybackBuffer();
  if (head?.isStreaming) {
    try {
      head.streamInterrupt();
    } catch {
      // Ignore stream interrupt error
    }
  }
  appEl.classList.remove('is-listening', 'is-speaking');
  appEl.classList.add('is-sleeping');
  sleepZzzOverlay?.classList.remove('hidden');

  if (hasRealAvatar && head) {
    try {
      head.setMood('sleeping');
      head.playGesture('sleeping', 4.5, false, 420);
    } catch {
      // Ignore pose error during shutdown
    }
  }

  showReactionEmoji('😴', 'Sleeping... Zzz', 3000);
  if (farewellNote) {
    showToast(farewellNote, 2600, true);
  }

  window.setTimeout(() => {
    triggerDepthTransition('out');
  }, 2100);

  window.setTimeout(() => {
    geminiClient.disconnect();
    window.electronAPI?.shutdownApp?.();
  }, 3000);
}

function showImagePreview(dataUrl, outputPath, caption = 'Edited ready') {
  if (!dataUrl || !imagePreviewCard || !imagePreviewImg) return;
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
  lastEditedImagePath = outputPath || '';
  imagePreviewImg.src = dataUrl;
  imagePreviewCaption.textContent = caption || 'Edited ready';
  imagePreviewCard.classList.remove('hidden');

  previewTimer = setTimeout(() => {
    imagePreviewCard.classList.add('hidden');
    previewTimer = null;
  }, 18000);
}

function showToast(message, durationMs = 4500, isInfo = false) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  statusToast.textContent = message;
  statusToast.classList.toggle('info', Boolean(isInfo));
  statusToast.classList.remove('hidden');
  toastTimer = setTimeout(() => {
    statusToast.classList.add('hidden');
    toastTimer = null;
  }, durationMs);
}

function showReactionEmoji(emoji, label = '', durationMs = 3600) {
  if (!emoji) return;
  if (reactionTimer) {
    clearTimeout(reactionTimer);
    reactionTimer = null;
  }

  const sameEmojiActive =
    !reactionBubble.classList.contains('hidden') && reactionEmojiEl.textContent === emoji;

  reactionEmojiEl.textContent = emoji;
  reactionLabelEl.textContent = label || '';
  reactionBubble.classList.toggle('is-heart', emoji.includes('❤️') || emoji.includes('❤'));
  reactionBubble.classList.remove('hidden');

  if (!sameEmojiActive) {
    // Restart pop animation only when the emoji actually changes (prevents mid-voice stutter/lag)
    reactionBubble.style.animation = 'none';
    void reactionBubble.offsetWidth;
    reactionBubble.style.animation = '';

    if (hasRealAvatar && head?.armature) {
      try {
        if (head.animEmojis && head.animEmojis[emoji]) {
          head.playGesture(emoji, 2.2, false, 350);
        } else if (emoji.includes('❤️') || emoji.includes('❤')) {
          head.playGesture('😍', 2.2, false, 350);
        }
      } catch {
        // Ignore unsupported emoji animation
      }
    }
  }

  reactionTimer = setTimeout(() => {
    reactionBubble.classList.add('hidden');
    reactionTimer = null;
  }, durationMs);
}

function triggerGlossyRocketFx(launchRocket = true, durationMs = 2200) {
  if (glossyTimer) {
    clearTimeout(glossyTimer);
    glossyTimer = null;
  }

  glossyTargetGlow = 1;
  glossySweepProgress = -0.25;

  appEl.classList.remove('is-glossy');
  if (fxBackdrop) void fxBackdrop.offsetWidth;
  appEl.classList.add('is-glossy');

  glossyTimer = setTimeout(() => {
    if (!isSpeaking) {
      appEl.classList.remove('is-glossy');
      glossyTargetGlow = 0;
    }
    glossyTimer = null;
  }, durationMs);

  if (launchRocket && !rocketActive) {
    rocketActive = true;
    rocketElapsed = 0;
    if (rocket3DGroup) {
      rocket3DGroup.visible = true;
    }
  }
}

function clearGlossyRocketFx() {
  if (glossyTimer) {
    clearTimeout(glossyTimer);
    glossyTimer = null;
  }
  if (rocketTimer) {
    clearTimeout(rocketTimer);
    rocketTimer = null;
  }
  glossyTargetGlow = 0;
  rocketActive = false;
  rocketElapsed = 0;
  if (rocket3DGroup) {
    rocket3DGroup.visible = false;
  }
  appEl.classList.remove('is-glossy', 'is-rocket-launching');
}

function detectContextualEmojiFromTranscript(text) {
  const lower = (text || '').toLowerCase();
  if (!lower) return null;

  // Appreciation / praise / warmth -> ❤️
  if (
    /\b(great job|well done|proud|awesome|amazing|brilliant|fantastic|love|appreciate|thank you|thanks|superb|nice work|shabaash|shabash|badhiya|kamaal|zabardast|wah|dhanyawad|khup chan|chhan|mast)\b/.test(
      lower
    )
  ) {
    return { emoji: '❤️', label: '' };
  }
  if (/\b(screenshot|captured|saved image)\b/.test(lower)) return { emoji: '📸', label: '' };
  if (/\b(gmail|email|sent|inbox)\b/.test(lower)) return { emoji: '📧', label: '' };
  if (/\b(whatsapp|chat|message)\b/.test(lower)) return { emoji: '💬', label: '' };
  if (/\b(youtube|video|playing|song|music)\b/.test(lower)) return { emoji: '🎬', label: '' };
  if (/\b(camera|holding|hand|recognize|pranav)\b/.test(lower)) return { emoji: '👀', label: '' };
  if (/\b(haha|funny|joke|lol)\b/.test(lower)) return { emoji: '😂', label: '' };
  if (/\b(file|folder|explorer|desktop|downloads)\b/.test(lower)) return { emoji: '📁', label: '' };
  if (/\b(opened|launched|chrome|edge|search|rocket)\b/.test(lower)) return { emoji: '🚀', label: '' };
  if (/\b(code|vs code|vscode|python|javascript|html|css|c\+\+|cpp|script|function|program|bug|loop|edited|deleted line)\b/.test(lower)) return { emoji: '💻', label: '' };
  if (/\b(idea|tip|hint|answer|solution|remember|concept)\b/.test(lower)) return { emoji: '💡', label: '' };
  if (/\b(fire|lit|epic|mindblown|killer|incredible)\b/.test(lower)) return { emoji: '🔥', label: '' };
  if (/\b(congrat|party|celebrate|winner|success|done|completed)\b/.test(lower)) return { emoji: '🎉', label: '' };
  if (/\b(warning|careful|error|failed|issue|problem)\b/.test(lower)) return { emoji: '⚠️', label: '' };
  if (/\b(tea|coffee|chai|break|rest)\b/.test(lower)) return { emoji: '☕', label: '' };
  if (/\b(weather|sunny|rain|temperature)\b/.test(lower)) return { emoji: '🌤️', label: '' };
  if (/\b(money|price|cost|salary|rupee|dollar)\b/.test(lower)) return { emoji: '💰', label: '' };
  if (/\b(bye|goodbye|shutdown|goodnight)\b/.test(lower)) return { emoji: '👋', label: '' };
  return null;
}

function setMousePassThrough(ignore) {
  if (currentIgnoreMouse === ignore) return;
  currentIgnoreMouse = ignore;
  if (window.electronAPI?.setIgnoreMouseEvents) {
    window.electronAPI.setIgnoreMouseEvents(ignore, ignore ? { forward: true } : undefined);
  }
}

function isPointInsideElement(clientX, clientY, el) {
  if (!el || el.classList.contains('hidden')) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

function getRaycastTarget() {
  if (hasRealAvatar && head?.armature) {
    return head.armature;
  }
  return fallbackGroup;
}

const hitBoneTemp = new THREE.Vector3();

function hitTestBoneRegion(clientX, clientY, rect, camera) {
  if (!hasRealAvatar || !head?.armature) return false;

  const boneNames = [
    { name: 'Head', radiusFactor: 0.19 },
    { name: 'Neck', radiusFactor: 0.14 },
    { name: 'Spine2', radiusFactor: 0.22 },
    { name: 'LeftArm', radiusFactor: 0.13 },
    { name: 'RightArm', radiusFactor: 0.13 }
  ];

  const baseScale = Math.min(rect.width, rect.height);
  for (const entry of boneNames) {
    const bone = head.armature.getObjectByName(entry.name);
    if (!bone) continue;
    bone.getWorldPosition(hitBoneTemp);
    hitBoneTemp.project(camera);
    if (hitBoneTemp.z < -1 || hitBoneTemp.z > 1) continue;

    const sx = ((hitBoneTemp.x + 1) * 0.5) * rect.width + rect.left;
    const sy = ((-hitBoneTemp.y + 1) * 0.5) * rect.height + rect.top;
    const dx = clientX - sx;
    const dy = clientY - sy;
    const r = baseScale * entry.radiusFactor;
    if (dx * dx + dy * dy <= r * r) {
      return true;
    }
  }
  return false;
}

function hitTestAvatar(clientX, clientY) {
  const camera = head?.camera;
  const canvas = head?.renderer?.domElement;
  if (!camera || !canvas) return false;

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  // Fast O(1) projected bone hit-test for skinned 3D avatars (avoids heavy CPU raycasting)
  if (hasRealAvatar && head?.armature) {
    return hitTestBoneRegion(clientX, clientY, rect, camera);
  }

  if (!fallbackGroup) return false;
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNdc, camera);
  return raycaster.intersectObject(fallbackGroup, true).length > 0;
}

function updateHoverState(clientX, clientY) {
  const modalOpen = !apiModalBackdrop.classList.contains('hidden');
  const gestureOpen = !gestureBar.classList.contains('hidden');
  const plusOpen = plusMenu && !plusMenu.classList.contains('hidden');
  const drawerOpen = chatDrawer && !chatDrawer.classList.contains('hidden');
  const chatFocused = document.activeElement === chatInput;
  if (modalOpen || gestureOpen || plusOpen || isDragging) {
    appEl.classList.add('is-hovered');
    setMousePassThrough(false);
    return;
  }

  const overPill = appEl.classList.contains('is-hovered') && isPointInsideElement(clientX, clientY, controlPill);
  const overChat = isPointInsideElement(clientX, clientY, chatForm);
  const overHandle = isPointInsideElement(clientX, clientY, barHomeHandle);
  const overDrawer = drawerOpen && isPointInsideElement(clientX, clientY, chatDrawer);
  const overBanner = isPointInsideElement(clientX, clientY, fallbackBanner);
  const overPreview = isPointInsideElement(clientX, clientY, imagePreviewCard);
  const overCode = isPointInsideElement(clientX, clientY, codePreviewCard);
  const overTimer = isPointInsideElement(clientX, clientY, timerPill);
  const overAvatar = !isModelHidden && hitTestAvatar(clientX, clientY);

  appEl.classList.toggle('is-avatar-hovered', overAvatar);

  if (overAvatar || overPill || overBanner || overPreview || overCode || overTimer) {
    appEl.classList.add('is-hovered');
    setMousePassThrough(false);
  } else {
    appEl.classList.remove('is-hovered');
    setMousePassThrough(!(overChat || overHandle || overDrawer || chatFocused || overPreview || overCode || overTimer));
  }
}

function scheduleHoverUpdate(clientX, clientY) {
  pendingHoverX = clientX;
  pendingHoverY = clientY;
  if (hoverRafId !== null) return;

  hoverRafId = requestAnimationFrame(() => {
    hoverRafId = null;
    updateHoverState(pendingHoverX, pendingHoverY);
  });
}

/**
 * Compute Oculus viseme segments from a 24kHz Float32Array PCM chunk
 * so TalkingHead stays lip-synced with Gemini Live's native audio output.
 */
function analyzeAudioToVisemes(samples, sampleRate, startOffsetMs) {
  const windowMs = 60;
  const maxMergedMs = 150;
  const windowSamples = Math.max(1, Math.round((sampleRate * windowMs) / 1000));
  const rawSegments = [];

  for (let offset = 0; offset < samples.length; offset += windowSamples) {
    const end = Math.min(samples.length, offset + windowSamples);
    const count = end - offset;
    if (count <= 0) break;

    let sumSq = 0;
    let diffSumSq = 0;
    let zeroCrossings = 0;
    let prev = samples[offset];

    for (let i = offset; i < end; i += 1) {
      const s = samples[i];
      sumSq += s * s;
      const diff = s - prev;
      diffSumSq += diff * diff;
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) {
        zeroCrossings += 1;
      }
      prev = s;
    }

    const rms = Math.sqrt(sumSq / count);
    const diffRms = Math.sqrt(diffSumSq / count);
    const zcr = zeroCrossings / count;
    const hfRatio = rms > 1e-5 ? diffRms / rms : 0;

    // Track rolling speech peak so quiet and loud voices both animate clearly
    if (rms > 0.015) {
      speechPeakRms = Math.max(0.05, speechPeakRms * 0.94 + rms * 0.06, rms * 0.85);
    }
    const normRms = rms / Math.max(0.05, speechPeakRms);

    let viseme = 'sil';
    if (rms < 0.008 || normRms < 0.08) {
      viseme = 'sil';
    } else if (zcr > 0.25) {
      viseme = 'SS';
    } else if (zcr > 0.16) {
      viseme = normRms > 0.38 ? 'CH' : 'FF';
    } else if (normRms > 0.62) {
      viseme = 'aa';
    } else if (normRms > 0.4) {
      viseme = hfRatio > 0.45 ? 'E' : 'O';
    } else if (normRms > 0.2) {
      viseme = hfRatio > 0.45 ? 'I' : 'U';
    } else {
      viseme = hfRatio > 0.42 ? 'DD' : 'PP';
    }

    const segStartMs = startOffsetMs + (offset / sampleRate) * 1000;
    const segDurMs = (count / sampleRate) * 1000;

    const prevSeg = rawSegments[rawSegments.length - 1];
    if (prevSeg && prevSeg.viseme === viseme && prevSeg.duration + segDurMs <= maxMergedMs) {
      prevSeg.duration += segDurMs;
    } else {
      rawSegments.push({ viseme, time: segStartMs, duration: segDurMs });
    }
  }

  const visemes = [];
  const vtimes = [];
  const vdurations = [];
  for (const seg of rawSegments) {
    visemes.push(seg.viseme);
    vtimes.push(seg.time);
    vdurations.push(seg.duration);
  }

  return { visemes, vtimes, vdurations };
}

function buildFallbackAvatar() {
  if (!head?.scene || !head?.camera || !head?.renderer) return;

  fallbackBanner.classList.remove('hidden');

  // Position camera comfortably in front of the stylized bust
  head.camera.position.set(0, 1.48, 2.35);
  if (head.controls) {
    head.controls.target.set(0, 1.45, 0);
    head.controls.update();
  } else {
    head.camera.lookAt(0, 1.45, 0);
  }

  const group = new THREE.Group();
  group.position.set(0, 1.42, 0);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.28,
    metalness: 0.35
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.15
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.2
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.2
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45
  });

  // Shoulders / torso
  const torsoGeo = new THREE.CapsuleGeometry(0.14, 0.14, 12, 24);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, -0.22, 0);
  torso.scale.set(1.15, 0.85, 0.72);
  group.add(torso);

  // Head
  const headGeo = new THREE.SphereGeometry(0.145, 32, 32);
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.set(0, 0.04, 0);
  headMesh.scale.set(0.92, 1.05, 0.95);
  group.add(headMesh);

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.018, 16, 16);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.046, 0.065, 0.128);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.046, 0.065, 0.128);
  group.add(leftEye, rightEye);

  // Mouth indicator bar that scales vertically with speech energy
  const mouthGeo = new THREE.CapsuleGeometry(0.012, 0.036, 8, 16);
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.015, 0.132);
  group.add(mouth);
  fallbackMouthMesh = mouth;

  // Ambient halo ring
  const ringGeo = new THREE.TorusGeometry(0.22, 0.006, 12, 48);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, 0.02, -0.04);
  group.add(ring);
  fallbackRingMesh = ring;

  head.scene.add(group);
  fallbackGroup = group;

  const startTime = performance.now();
  const renderFallback = (now) => {
    fallbackRafId = requestAnimationFrame(renderFallback);
    const t = (now - startTime) * 0.001;

    group.position.y = 1.42 + Math.sin(t * 1.8) * 0.012;
    group.rotation.y = Math.sin(t * 0.7) * 0.08;

    if (fallbackMouthMesh) {
      const openScale = 1 + fallbackSpeechEnergy * 2.6;
      fallbackMouthMesh.scale.set(openScale, 1 + fallbackSpeechEnergy * 0.4, 1);
      fallbackSpeechEnergy *= 0.84;
    }

    if (fallbackRingMesh) {
      fallbackRingMesh.rotation.z = t * 0.4;
      fallbackRingMesh.rotation.x = Math.sin(t * 0.9) * 0.18;
    }

    head.renderer.render(head.scene, head.camera);
  };

  fallbackRafId = requestAnimationFrame(renderFallback);
}

async function checkAssetExists(url) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function createArcReactorBackdrop() {
  if (!head?.scene) return;

  const group = new THREE.Group();
  // Position subtly behind Jarvis's chest/shoulders in upper-body framing
  group.position.set(0, 1.24, -0.28);

  const outerGeo = new THREE.RingGeometry(0.28, 0.305, 48);
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);

  const innerGeo = new THREE.RingGeometry(0.19, 0.21, 6);
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide
  });
  const innerRing = new THREE.Mesh(innerGeo, innerMat);

  const ticksGeo = new THREE.TorusGeometry(0.245, 0.004, 8, 36);
  const ticksMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.32
  });
  const midTorus = new THREE.Mesh(ticksGeo, ticksMat);

  group.add(outerRing, innerRing, midTorus);

  // 3D Glossy Holographic Disc + Sweep strictly BEHIND Jarvis (z = -0.39, depthTest: true)
  glossyDiscMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      uGlow: { value: 0.0 },
      uSweep: { value: 1.5 },
      uTime: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uGlow;
      uniform float uSweep;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float softEdge = smoothstep(1.0, 0.25, r);
        float rimGloss = smoothstep(0.62, 0.92, r) * smoothstep(1.0, 0.88, r);
        float diag = p.x * 0.72 + p.y * 0.72;
        float sweepBand = exp(-pow((diag - uSweep) * 5.2, 2.0));
        float angle = atan(p.y, p.x);

        vec3 rgbColor = 0.5 + 0.5 * cos(uTime * 1.6 + angle * 2.0 + vec3(0.0, 2.094, 4.188));
        vec3 color = rgbColor * (0.55 * softEdge + 0.95 * rimGloss) + vec3(0.95, 0.98, 1.0) * sweepBand * 1.05;
        float alpha = (0.34 * softEdge + 0.44 * rimGloss + 0.52 * sweepBand * softEdge) * clamp(uGlow, 0.45, 1.0);
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.9));
      }
    `
  });
  const glossyDisc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 48), glossyDiscMat);
  glossyDisc.position.set(0, 0.03, -0.11);
  glossyDisc.renderOrder = -12;
  group.add(glossyDisc);

  head.scene.add(group);

  // 3D Burning Rocket positioned strictly BEHIND Ganpat (z = -0.35, occluded cleanly by avatar)
  const rocket = new THREE.Group();
  rocket.name = 'JarvisRocket3D';
  rocket.visible = false;
  rocket.renderOrder = -10;

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.75
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.3,
    metalness: 0.35
  });
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.020, 0.072, 16), hullMat);
  const noseMesh = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.032, 16), redMat);
  noseMesh.position.y = 0.052;

  const porthole = new THREE.Mesh(
    new THREE.SphereGeometry(0.0085, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  );
  porthole.position.set(0, 0.012, 0.014);

  const finGeo = new THREE.BoxGeometry(0.022, 0.024, 0.004);
  const leftFin = new THREE.Mesh(finGeo, redMat);
  leftFin.position.set(-0.022, -0.024, 0);
  leftFin.rotation.z = 0.42;
  const rightFin = new THREE.Mesh(finGeo, redMat);
  rightFin.position.set(0.022, -0.024, 0);
  rightFin.rotation.z = -0.42;

  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.92
  });
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.068, 14), flameOuterMat);
  flameOuter.rotation.x = Math.PI;
  flameOuter.position.y = -0.068;

  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.98
  });
  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.044, 12), flameInnerMat);
  flameInner.rotation.x = Math.PI;
  flameInner.position.y = -0.058;

  rocketSparks = [];
  for (let i = 0; i < 6; i += 1) {
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.0045 + (i % 2) * 0.002, 8, 8),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfbbf24 : 0xfb7185,
        transparent: true,
        opacity: 0.85
      })
    );
    spark.position.set(((i % 3) - 1) * 0.008, -0.095 - i * 0.022, 0);
    rocketSparks.push(spark);
    rocket.add(spark);
  }

  rocket.add(bodyMesh, noseMesh, porthole, leftFin, rightFin, flameOuter, flameInner);
  head.scene.add(rocket);

  rocket3DGroup = rocket;
  rocketFlameOuter = flameOuter;
  rocketFlameInner = flameInner;
  arcReactorGroup = group;
  arcReactorOuter = outerRing;
  arcReactorInner = innerRing;
  arcReactorMid = midTorus;
}

function applyBlackHairToHeadMaterial(mat, config = currentModelConfig) {
  mat.color.set(config.skinTone || DEFAULT_MODEL_CONFIG.skinTone);
  if (mat.userData?.ganpatHairUniforms) {
    mat.userData.ganpatHairUniforms.uHairDarkness.value = Number(config.hairDarkness ?? 0.86);
    return;
  }
  const uniforms = {
    uHairDarkness: { value: Number(config.hairDarkness ?? 0.86) }
  };
  mat.userData = mat.userData || {};
  mat.userData.ganpatHairUniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHairDarkness = uniforms.uHairDarkness;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vHeadRestPos;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvHeadRestPos = position;'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uHairDarkness;\nvarying vec3 vHeadRestPos;'
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Clean 3D crown/scalp + chroma skin protection so forehead & hairline have zero black spots
        float topCrownMask = smoothstep(1.695, 1.742, vHeadRestPos.y);
        float backSideMask = smoothstep(0.032, -0.015, vHeadRestPos.z) * smoothstep(1.52, 1.59, vHeadRestPos.y);
        float scalpZone = clamp(max(topCrownMask, backSideMask), 0.0, 1.0);
        if (scalpZone > 0.005) {
          float skinWarmth = diffuseColor.r - diffuseColor.b;
          float nonSkinMask = smoothstep(0.105, 0.035, skinWarmth);
          float darkHairLuma = smoothstep(0.56, 0.24, diffuseColor.g);
          float hairWeight = scalpZone * nonSkinMask * darkHairLuma;
          float darkenFactor = clamp(1.0 - uHairDarkness, 0.06, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * darkenFactor, hairWeight);
        }`
      );
  };
  mat.customProgramCacheKey = () => 'jarvis-black-hair-3d-clean-v4';
  mat.needsUpdate = true;
}

function disposeGroupMeshes(group) {
  if (!group) return;
  group.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose?.();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m?.dispose?.());
      } else {
        child.material?.dispose?.();
      }
    }
  });
}

function attachOwnerGlassesToHead(config = currentModelConfig) {
  if (!head?.armature) return;
  const headBone = head.armature.getObjectByName('Head');
  const leftEye = head.armature.getObjectByName('LeftEye');
  const rightEye = head.armature.getObjectByName('RightEye');
  if (!headBone || !leftEye || !rightEye) return;

  const existing = headBone.getObjectByName('OwnerGlasses');
  if (existing) {
    headBone.remove(existing);
    disposeGroupMeshes(existing);
  }

  const shape = config.glassesShape || 'round';
  if (shape === 'none') return;

  head.armature.updateMatrixWorld(true);
  const lWorld = new THREE.Vector3();
  const rWorld = new THREE.Vector3();
  leftEye.getWorldPosition(lWorld);
  rightEye.getWorldPosition(rWorld);

  const lLocal = headBone.worldToLocal(lWorld.clone());
  const rLocal = headBone.worldToLocal(rWorld.clone());
  const eyeDist = Math.max(0.04, lLocal.distanceTo(rLocal));
  const mid = new THREE.Vector3().addVectors(lLocal, rLocal).multiplyScalar(0.5);

  const glasses = new THREE.Group();
  glasses.name = 'OwnerGlasses';
  glasses.position.set(mid.x, mid.y - eyeDist * 0.015, mid.z + eyeDist * 0.55);

  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.glassesFrameColor || '#050507'),
    roughness: 0.20,
    metalness: 0.48
  });
  const lensOpacity = Math.max(0.15, Math.min(0.96, Number(config.glassesLensOpacity ?? 0.86)));
  const lensMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.glassesLensColor || '#05070c'),
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: lensOpacity,
    side: THREE.DoubleSide
  });

  const rimRadius = eyeDist * 0.40;
  const tubeT = eyeDist * 0.042;
  const halfSep = eyeDist * 0.54;

  const makeRim = (cx) => {
    const rim = new THREE.Group();
    rim.position.set(cx, 0, 0);

    if (shape === 'square') {
      const rw = eyeDist * 0.80;
      const rh = eyeDist * 0.56;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(rw, tubeT * 1.45, tubeT * 1.3), frameMat);
      topBar.position.set(0, rh * 0.5, 0);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(rw, tubeT * 1.25, tubeT * 1.3), frameMat);
      botBar.position.set(0, -rh * 0.5, 0);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(tubeT * 1.3, rh, tubeT * 1.3), frameMat);
      leftBar.position.set(-rw * 0.5, 0, 0);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(tubeT * 1.3, rh, tubeT * 1.3), frameMat);
      rightBar.position.set(rw * 0.5, 0, 0);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(rw - tubeT, rh - tubeT, tubeT * 0.45), lensMat);
      rim.add(topBar, botBar, leftBar, rightBar, lens);
    } else {
      const frameRing = new THREE.Mesh(new THREE.TorusGeometry(rimRadius, tubeT, 12, 36), frameMat);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(rimRadius - tubeT * 0.35, rimRadius - tubeT * 0.35, tubeT * 0.45, 32),
        lensMat
      );
      lens.rotation.x = Math.PI * 0.5;
      rim.add(frameRing, lens);
    }
    return rim;
  };

  const bridgeLen = Math.max(0.008, (halfSep - rimRadius) * 2 + tubeT * 0.8);
  const bridge = new THREE.Mesh(
    new THREE.CylinderGeometry(tubeT * 0.72, tubeT * 0.72, bridgeLen, 10),
    frameMat
  );
  bridge.rotation.z = Math.PI * 0.5;
  bridge.position.set(0, rimRadius * 0.22, 0);

  const templeLen = eyeDist * 1.48;
  const leftTemple = new THREE.Mesh(
    new THREE.BoxGeometry(tubeT * 1.15, tubeT * 1.25, templeLen),
    frameMat
  );
  leftTemple.position.set(-halfSep - rimRadius, rimRadius * 0.25, -templeLen * 0.5);

  const rightTemple = new THREE.Mesh(
    new THREE.BoxGeometry(tubeT * 1.15, tubeT * 1.25, templeLen),
    frameMat
  );
  rightTemple.position.set(halfSep + rimRadius, rimRadius * 0.25, -templeLen * 0.5);

  glasses.add(makeRim(-halfSep), makeRim(halfSep), bridge, leftTemple, rightTemple);
  headBone.add(glasses);
}

function applyOpenJacketToOutfitMaterial(mat, config = currentModelConfig) {
  mat.color.setHex(0xffffff);
  mat.roughness = 0.64;
  mat.metalness = 0.08;
  const jacketCol = new THREE.Color(config.jacketColor || '#d6dde8');
  const lapelCol = new THREE.Color(config.lapelColor || '#ebf0f7');
  const innerCol = new THREE.Color(config.innerColor || '#090a0f');
  const backCol = new THREE.Color(config.backColor || config.jacketColor || '#cbd5e1');
  const backAccentCol = new THREE.Color(config.backAccentColor || '#38bdf8');
  const backDesignMap = { none: 0, arc: 1, stripes: 2, cyber: 3, crest: 4 };
  const backDesignVal = backDesignMap[config.backDesign || 'arc'] ?? 1;

  if (mat.userData?.ganpatOutfitUniforms) {
    mat.userData.ganpatOutfitUniforms.uJacketColor.value.copy(jacketCol);
    mat.userData.ganpatOutfitUniforms.uLapelColor.value.copy(lapelCol);
    mat.userData.ganpatOutfitUniforms.uInnerColor.value.copy(innerCol);
    mat.userData.ganpatOutfitUniforms.uBackColor.value.copy(backCol);
    mat.userData.ganpatOutfitUniforms.uBackAccentColor.value.copy(backAccentCol);
    mat.userData.ganpatOutfitUniforms.uBackDesign.value = backDesignVal;
    return;
  }

  const uniforms = {
    uJacketColor: { value: jacketCol },
    uLapelColor: { value: lapelCol },
    uInnerColor: { value: innerCol },
    uBackColor: { value: backCol },
    uBackAccentColor: { value: backAccentCol },
    uBackDesign: { value: backDesignVal }
  };
  mat.userData = mat.userData || {};
  mat.userData.ganpatOutfitUniforms = uniforms;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uJacketColor = uniforms.uJacketColor;
    shader.uniforms.uLapelColor = uniforms.uLapelColor;
    shader.uniforms.uInnerColor = uniforms.uInnerColor;
    shader.uniforms.uBackColor = uniforms.uBackColor;
    shader.uniforms.uBackAccentColor = uniforms.uBackAccentColor;
    shader.uniforms.uBackDesign = uniforms.uBackDesign;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vJacketRestPos;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvJacketRestPos = position;'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uJacketColor;\nuniform vec3 uLapelColor;\nuniform vec3 uInnerColor;\nuniform vec3 uBackColor;\nuniform vec3 uBackAccentColor;\nuniform float uBackDesign;\nvarying vec3 vJacketRestPos;'
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Contoured front open jacket + full customizable back graphics
        float yNorm = clamp((vJacketRestPos.y - 1.15) / 0.34, 0.0, 1.0);
        float openHalfW = mix(0.044, 0.082, smoothstep(0.0, 0.95, yNorm));
        float lapelW = mix(0.010, 0.044, smoothstep(0.15, 0.95, yNorm));
        float absX = abs(vJacketRestPos.x);

        bool isFront = vJacketRestPos.z > 0.015;
        bool inBlackInner = isFront && (absX < openHalfW);
        bool onLapel = isFront && (absX >= openHalfW) && (absX < openHalfW + lapelW);
        bool onSeam = isFront && ((abs(absX - openHalfW) < 0.005) || (abs(absX - (openHalfW + lapelW)) < 0.004));

        if (inBlackInner) {
          float neckShadow = smoothstep(1.46, 1.51, vJacketRestPos.y) * 0.012;
          diffuseColor.rgb = max(vec3(0.0), uInnerColor - vec3(neckShadow));
        } else if (onSeam) {
          diffuseColor.rgb = uJacketColor * 0.52;
        } else if (onLapel) {
          diffuseColor.rgb = uLapelColor;
        } else if (isFront) {
          diffuseColor.rgb = uJacketColor;
        } else {
          // Customizable Backside
          vec3 backBase = uBackColor;
          bool inBackTorso = (vJacketRestPos.z < -0.025) && (absX < 0.165) && (vJacketRestPos.y > 1.02) && (vJacketRestPos.y < 1.50);
          float accentMask = 0.0;
          if (inBackTorso) {
            float bx = vJacketRestPos.x;
            float by = vJacketRestPos.y - 1.31;
            float r = length(vec2(bx, by));
            if (uBackDesign > 0.5 && uBackDesign < 1.5) {
              // 1: Arc Core Reactor Ring
              float ring1 = smoothstep(0.008, 0.002, abs(r - 0.068));
              float ring2 = smoothstep(0.006, 0.002, abs(r - 0.036));
              float coreDot = smoothstep(0.016, 0.008, r);
              accentMask = max(max(ring1, ring2), coreDot);
            } else if (uBackDesign >= 1.5 && uBackDesign < 2.5) {
              // 2: Racing Stripes
              float twinSpine = smoothstep(0.009, 0.003, abs(absX - 0.024)) * step(-0.22, by) * step(by, 0.16);
              float shoulderBar = smoothstep(0.010, 0.004, abs(by - 0.115)) * step(absX, 0.14);
              accentMask = max(twinSpine, shoulderBar);
            } else if (uBackDesign >= 2.5 && uBackDesign < 3.5) {
              // 3: Cyber Chevron Wings
              float v1 = smoothstep(0.008, 0.003, abs(by + 0.03 - absX * 0.85)) * step(absX, 0.12);
              float v2 = smoothstep(0.008, 0.003, abs(by - 0.045 - absX * 0.85)) * step(absX, 0.13);
              accentMask = max(v1, v2);
            } else if (uBackDesign >= 3.5) {
              // 4: Diamond Crest
              float d = abs(bx) + abs(by);
              float outerD = smoothstep(0.008, 0.002, abs(d - 0.082));
              float innerD = smoothstep(0.024, 0.016, d);
              accentMask = max(outerD, innerD);
            }
          }
          // Subtle back collar piping
          bool onBackCollar = (vJacketRestPos.z < -0.02) && (absX < 0.095) && (vJacketRestPos.y > 1.475);
          if (onBackCollar) accentMask = max(accentMask, 0.55);
          diffuseColor.rgb = mix(backBase, uBackAccentColor, clamp(accentMask, 0.0, 1.0));
        }`
      );
  };
  mat.customProgramCacheKey = () => 'ganpat-custom-jacket-back-v3';
  mat.needsUpdate = true;
}

function attachNecklaceToNeck(config = currentModelConfig) {
  if (!head?.armature) return;
  const spine2 = head.armature.getObjectByName('Spine2');
  const neck = head.armature.getObjectByName('Neck');
  if (!spine2 || !neck) return;

  const existing = spine2.getObjectByName('NecklaceChain');
  if (existing) {
    spine2.remove(existing);
    disposeGroupMeshes(existing);
  }

  if (config.showChain === false) return;

  head.armature.updateMatrixWorld(true);
  const neckWorld = new THREE.Vector3();
  neck.getWorldPosition(neckWorld);
  const neckLocal = spine2.worldToLocal(neckWorld.clone());

  const chainGroup = new THREE.Group();
  chainGroup.name = 'NecklaceChain';

  const chainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.chainColor || '#f1f5f9'),
    roughness: 0.14,
    metalness: 0.96
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.pendantColor || '#fbbf24'),
    roughness: 0.16,
    metalness: 0.94
  });

  const makeStrand = ({ rx, rz, dropY, frontZ, tubeR, addBeads = false, beadR = 0.0048 }) => {
    const pts = [];
    const sampleCount = 28;
    for (let i = 0; i < sampleCount; i += 1) {
      const theta = (i / sampleCount) * Math.PI * 2;
      const frontFactor = Math.max(0, Math.sin(theta));
      const lx = neckLocal.x + Math.cos(theta) * rx;
      const lz = neckLocal.z + 0.021 + Math.sin(theta) * rz + frontFactor * frontZ;
      const ly = neckLocal.y - 0.014 - frontFactor * dropY;
      pts.push(new THREE.Vector3(lx, ly, lz));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, tubeR, 8, true), chainMat);
    chainGroup.add(mesh);

    if (addBeads) {
      const linkCount = 13;
      const linkGeo = new THREE.SphereGeometry(beadR, 8, 8);
      for (let i = 0; i < linkCount; i += 1) {
        const tFrac = 0.08 + (i / (linkCount - 1)) * 0.34;
        const pos = curve.getPointAt(tFrac);
        const bead = new THREE.Mesh(linkGeo, i % 3 === 1 ? accentMat : chainMat);
        bead.position.copy(pos);
        bead.scale.set(1.25, 0.9, 1.0);
        chainGroup.add(bead);
      }
    }
  };

  const style = config.chainStyle || 'layered';
  if (style === 'single') {
    makeStrand({ rx: 0.068, rz: 0.066, dropY: 0.038, frontZ: 0.012, tubeR: 0.0038, addBeads: false });
    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.0032, 16), accentMat);
    pendant.rotation.x = Math.PI * 0.5 - 0.25;
    pendant.position.set(neckLocal.x, neckLocal.y - 0.056, neckLocal.z + 0.101);
    chainGroup.add(pendant);
  } else if (style === 'cuban') {
    makeStrand({ rx: 0.064, rz: 0.063, dropY: 0.024, frontZ: 0.010, tubeR: 0.0055, addBeads: true, beadR: 0.0066 });
    makeStrand({ rx: 0.072, rz: 0.068, dropY: 0.048, frontZ: 0.014, tubeR: 0.0062, addBeads: true, beadR: 0.0072 });
    const pendant = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.0045), accentMat);
    pendant.rotation.x = -0.25;
    pendant.rotation.z = Math.PI * 0.25;
    pendant.position.set(neckLocal.x, neckLocal.y - 0.066, neckLocal.z + 0.106);
    chainGroup.add(pendant);
  } else {
    // Rich 4-chain layered bunch around neck & chest
    makeStrand({ rx: 0.062, rz: 0.061, dropY: 0.018, frontZ: 0.008, tubeR: 0.0038, addBeads: false });
    makeStrand({ rx: 0.067, rz: 0.065, dropY: 0.034, frontZ: 0.011, tubeR: 0.0046, addBeads: true, beadR: 0.0054 });
    makeStrand({ rx: 0.072, rz: 0.068, dropY: 0.052, frontZ: 0.014, tubeR: 0.0040, addBeads: false });
    makeStrand({ rx: 0.077, rz: 0.070, dropY: 0.070, frontZ: 0.016, tubeR: 0.0034, addBeads: true, beadR: 0.0044 });

    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0036, 16), accentMat);
    pendant.rotation.x = Math.PI * 0.5 - 0.25;
    pendant.position.set(neckLocal.x, neckLocal.y - 0.070, neckLocal.z + 0.105);
    chainGroup.add(pendant);
  }

  spine2.add(chainGroup);
}

function applyModelCustomization(config = {}) {
  const next = { ...DEFAULT_MODEL_CONFIG, ...config };
  const nextJson = JSON.stringify(next);
  currentModelConfig = next;
  lastAppliedModelConfigJson = nextJson;

  if (typeof next.showRgbAura === 'boolean') {
    setRgbEnabled(next.showRgbAura, false);
  }
  if (next.searchBarTheme) {
    appEl.dataset.searchTheme = next.searchBarTheme;
  }
  if (next.ownerName) {
    geminiClient.setOwnerName?.(next.ownerName);
  }

  const yawDeg = Number(currentModelConfig.viewAngle ?? 0);
  targetArmatureYawRad = (yawDeg * Math.PI) / 180;

  for (const mat of avatarHeadMaterials) {
    applyBlackHairToHeadMaterial(mat, currentModelConfig);
  }
  for (const mat of avatarBodyMaterials) {
    mat.color.set(currentModelConfig.skinTone);
  }
  for (const mat of avatarOutfitTopMaterials) {
    applyOpenJacketToOutfitMaterial(mat, currentModelConfig);
  }
  for (const mat of avatarOutfitBottomMaterials) {
    mat.color.set(currentModelConfig.pantsColor);
  }

  if (hasRealAvatar && head) {
    attachOwnerGlassesToHead(currentModelConfig);
    attachNecklaceToNeck(currentModelConfig);

    if (typeof currentModelConfig.cameraDistance === 'number') {
      try {
        head.setView('upper', { cameraDistance: currentModelConfig.cameraDistance });
      } catch {
        // Ignore view error
      }
    }
    if (currentModelConfig.avatarMood && !isShuttingDown) {
      try {
        head.setMood(currentModelConfig.avatarMood);
      } catch {
        // Ignore mood error
      }
    }
  }
}

function registerCustomGestures() {
  if (!head?.gestureTemplates || !head?.animMoods) return;

  const openLeftFingers = {
    'LeftHandThumb1.rotation': { x: 0.45, y: -0.25, z: 0.48 },
    'LeftHandThumb2.rotation': { x: -0.08, y: 0, z: -0.18 },
    'LeftHandThumb3.rotation': { x: 0, y: 0, z: 0 },
    'LeftHandIndex1.rotation': { x: 0.08, y: -0.02, z: -0.06 },
    'LeftHandIndex2.rotation': { x: 0.15, y: 0, z: -0.04 },
    'LeftHandIndex3.rotation': { x: 0.05, y: 0, z: 0 },
    'LeftHandMiddle1.rotation': { x: 0.08, y: -0.06, z: -0.05 },
    'LeftHandMiddle2.rotation': { x: 0.16, y: 0, z: -0.04 },
    'LeftHandMiddle3.rotation': { x: 0.05, y: 0, z: 0 },
    'LeftHandRing1.rotation': { x: 0.12, y: -0.12, z: -0.08 },
    'LeftHandRing2.rotation': { x: 0.18, y: 0, z: -0.05 },
    'LeftHandRing3.rotation': { x: 0.05, y: 0, z: 0 },
    'LeftHandPinky1.rotation': { x: 0.16, y: -0.18, z: -0.12 },
    'LeftHandPinky2.rotation': { x: 0.18, y: 0, z: -0.05 },
    'LeftHandPinky3.rotation': { x: 0.05, y: 0, z: 0 }
  };

  const openRightFingers = {
    'RightHandThumb1.rotation': { x: 0.45, y: 0.25, z: -0.48 },
    'RightHandThumb2.rotation': { x: -0.08, y: 0, z: 0.18 },
    'RightHandThumb3.rotation': { x: 0, y: 0, z: 0 },
    'RightHandIndex1.rotation': { x: 0.08, y: 0.02, z: 0.06 },
    'RightHandIndex2.rotation': { x: 0.15, y: 0, z: 0.04 },
    'RightHandIndex3.rotation': { x: 0.05, y: 0, z: 0 },
    'RightHandMiddle1.rotation': { x: 0.08, y: 0.06, z: 0.05 },
    'RightHandMiddle2.rotation': { x: 0.16, y: 0, z: 0.04 },
    'RightHandMiddle3.rotation': { x: 0.05, y: 0, z: 0 },
    'RightHandRing1.rotation': { x: 0.12, y: 0.12, z: 0.08 },
    'RightHandRing2.rotation': { x: 0.18, y: 0, z: 0.05 },
    'RightHandRing3.rotation': { x: 0.05, y: 0, z: 0 },
    'RightHandPinky1.rotation': { x: 0.16, y: 0.18, z: 0.12 },
    'RightHandPinky2.rotation': { x: 0.18, y: 0, z: 0.05 },
    'RightHandPinky3.rotation': { x: 0.05, y: 0, z: 0 }
  };

  const curledRightFingers = {
    'RightHandThumb1.rotation': { x: 0.36, y: 0.12, z: -0.58 },
    'RightHandThumb2.rotation': { x: 0.05, y: 0.12, z: 0.18 },
    'RightHandThumb3.rotation': { x: 0, y: 0, z: 0 },
    'RightHandIndex1.rotation': { x: 1.35, y: 0.08, z: 0.12 },
    'RightHandIndex2.rotation': { x: 1.55, y: 0.1, z: 0.08 },
    'RightHandIndex3.rotation': { x: 0.45, y: 0, z: 0 },
    'RightHandMiddle1.rotation': { x: 1.4, y: 0.08, z: 0.1 },
    'RightHandMiddle2.rotation': { x: 1.55, y: 0.1, z: 0.08 },
    'RightHandMiddle3.rotation': { x: 0.45, y: 0, z: 0 },
    'RightHandRing1.rotation': { x: 1.48, y: 0.1, z: 0.06 },
    'RightHandRing2.rotation': { x: 1.55, y: 0.1, z: 0.08 },
    'RightHandRing3.rotation': { x: 0.45, y: 0, z: 0 },
    'RightHandPinky1.rotation': { x: 1.52, y: 0.12, z: 0.04 },
    'RightHandPinky2.rotation': { x: 1.45, y: 0.08, z: 0.08 },
    'RightHandPinky3.rotation': { x: 0.45, y: 0, z: 0 }
  };

  head.gestureTemplates.frustrated = {
    'Neck.rotation': { x: 0.08, y: [-0.20, 0.20, 1, 2], z: [-0.10, 0.10, 1, 2] },
    'Head.rotation': { x: 0.10, y: [-0.26, 0.26, 1, 2], z: [-0.12, 0.12, 1, 2] },
    'LeftShoulder.rotation': { x: 1.55, y: 0.14, z: -1.48 },
    'LeftArm.rotation': { x: 1.28, y: 0.42, z: [0.68, 0.88, 1, 2] },
    'LeftForeArm.rotation': { x: -0.35, y: 0.15, z: [1.72, 1.98, 1, 2] },
    'LeftHand.rotation': { x: -0.32, y: -0.35, z: 0.08 },
    ...openLeftFingers,
    'RightShoulder.rotation': { x: 1.55, y: -0.14, z: 1.48 },
    'RightArm.rotation': { x: 1.28, y: -0.42, z: [-0.88, -0.68, 1, 2] },
    'RightForeArm.rotation': { x: -0.35, y: -0.15, z: [-1.98, -1.72, 1, 2] },
    'RightHand.rotation': { x: -0.32, y: 0.35, z: -0.08 },
    ...curledRightFingers
  };

  head.gestureTemplates.sleepy = {
    'Neck.rotation': { x: 0.22, y: [-0.06, 0.06, 1, 2], z: [0.10, 0.18, 1, 2] },
    'Head.rotation': { x: [0.24, 0.36, 1, 2], y: [-0.08, 0.08, 1, 2], z: [0.16, 0.26, 1, 2] },
    'LeftShoulder.rotation': { x: 1.72, y: -0.05, z: -1.78 },
    'RightShoulder.rotation': { x: 1.58, y: 0.12, z: 1.62 },
    'RightArm.rotation': { x: 1.22, y: -0.32, z: -0.68 },
    'RightForeArm.rotation': { x: -0.45, y: -0.25, z: [-1.72, -1.92, 1, 2] },
    'RightHand.rotation': { x: -0.25, y: 0.22, z: 0.15 },
    ...openRightFingers
  };

  head.gestureTemplates.hungry = {
    'Neck.rotation': { x: 0.06, y: [-0.12, 0.12, 1, 2], z: -0.05 },
    'Head.rotation': { x: [-0.06, 0.10, 1, 2], y: [-0.14, 0.14, 1, 2], z: -0.08 },
    'LeftShoulder.rotation': { x: 1.66, y: 0.06, z: -1.60 },
    'LeftArm.rotation': { x: 0.88, y: 0.42, z: 0.55 },
    'LeftForeArm.rotation': { x: -0.25, y: 0.35, z: [1.35, 1.65, 1, 2] },
    'LeftHand.rotation': { x: 0.18, y: 0.25, z: [-0.18, 0.18, 1, 2] },
    ...openLeftFingers,
    'RightShoulder.rotation': { x: 1.56, y: 0.14, z: 1.56 },
    'RightArm.rotation': { x: 1.28, y: -0.35, z: -0.65 },
    'RightForeArm.rotation': { x: -0.52, y: -0.22, z: [-1.62, -1.96, 1, 2] },
    'RightHand.rotation': { x: -0.45, y: 0.15, z: -0.1 },
    ...openRightFingers
  };

  head.gestureTemplates.pointing = {
    'Neck.rotation': { x: 0.02, y: 0.10, z: -0.03 },
    'Head.rotation': { x: 0.02, y: 0.14, z: -0.04 },
    'LeftShoulder.rotation': { x: 1.56, y: 0.24, z: -1.42 },
    'LeftArm.rotation': { x: 1.48, y: -0.45, z: 0.98 },
    'LeftForeArm.rotation': { x: -0.55, y: -0.12, z: 1.25 },
    'LeftHand.rotation': { x: -0.28, y: -0.48, z: -0.18 },
    'LeftHandThumb1.rotation': { x: 0.58, y: 0.22, z: 0.36 },
    'LeftHandThumb2.rotation': { x: -0.03, y: -0.04, z: -0.65 },
    'LeftHandThumb3.rotation': { x: 0, y: 0, z: 0 },
    'LeftHandIndex1.rotation': { x: -0.02, y: -0.08, z: 0.18 },
    'LeftHandIndex2.rotation': { x: 0.12, y: -0.05, z: -0.12 },
    'LeftHandIndex3.rotation': { x: 0, y: 0, z: 0 },
    'LeftHandMiddle1.rotation': { x: 1.45, y: 0.07, z: 0.02 },
    'LeftHandMiddle2.rotation': { x: 1.58, y: 0.06, z: 0.07 },
    'LeftHandMiddle3.rotation': { x: 0.4, y: 0, z: 0 },
    'LeftHandRing1.rotation': { x: 1.52, y: -0.07, z: 0.05 },
    'LeftHandRing2.rotation': { x: 1.38, y: 0.04, z: 0.05 },
    'LeftHandRing3.rotation': { x: 0.4, y: 0, z: 0 },
    'LeftHandPinky1.rotation': { x: 1.65, y: -0.20, z: 0.03 },
    'LeftHandPinky2.rotation': { x: 1.30, y: 0.07, z: 0.08 },
    'LeftHandPinky3.rotation': { x: 0.4, y: 0, z: 0 }
  };

  head.gestureTemplates.reading = {
    'Neck.rotation': { x: 0.14, y: [-0.08, 0.08, 1, 2], z: 0 },
    'Head.rotation': { x: [0.16, 0.22, 1, 2], y: [-0.10, 0.10, 1, 2], z: 0 },
    'LeftShoulder.rotation': { x: 1.62, y: 0.08, z: -1.56 },
    'LeftArm.rotation': { x: 1.15, y: 0.34, z: 0.72 },
    'LeftForeArm.rotation': { x: -0.22, y: 0.22, z: 1.68 },
    'LeftHand.rotation': { x: -0.36, y: 0.45, z: 0.12 },
    ...openLeftFingers,
    'RightShoulder.rotation': { x: 1.62, y: -0.08, z: 1.56 },
    'RightArm.rotation': { x: 1.15, y: -0.34, z: -0.72 },
    'RightForeArm.rotation': { x: -0.22, y: -0.22, z: -1.68 },
    'RightHand.rotation': { x: -0.36, y: -0.45, z: -0.12 },
    ...openRightFingers
  };

  head.gestureTemplates.typing = {
    'Neck.rotation': { x: 0.12, y: [-0.05, 0.05, 1, 2], z: 0 },
    'Head.rotation': { x: 0.14, y: [-0.06, 0.06, 1, 2], z: 0 },
    'LeftShoulder.rotation': { x: 1.64, y: 0.06, z: -1.56 },
    'LeftArm.rotation': { x: 1.12, y: 0.28, z: 0.56 },
    'LeftForeArm.rotation': { x: -0.18, y: 0.1, z: 1.54 },
    'LeftHand.rotation': { x: [-0.32, -0.12, 1, 2], y: -0.08, z: 0.12 },
    ...openLeftFingers,
    'LeftHandIndex1.rotation': { x: [0.15, 0.65, 1, 2], y: 0, z: 0 },
    'LeftHandMiddle1.rotation': { x: [0.62, 0.15, 1, 2], y: 0, z: 0 },
    'RightShoulder.rotation': { x: 1.64, y: -0.06, z: 1.56 },
    'RightArm.rotation': { x: 1.12, y: -0.28, z: -0.56 },
    'RightForeArm.rotation': { x: -0.18, y: -0.1, z: -1.54 },
    'RightHand.rotation': { x: [-0.12, -0.32, 1, 2], y: 0.08, z: -0.12 },
    ...openRightFingers,
    'RightHandIndex1.rotation': { x: [0.65, 0.15, 1, 2], y: 0, z: 0 },
    'RightHandMiddle1.rotation': { x: [0.15, 0.62, 1, 2], y: 0, z: 0 }
  };

  head.gestureTemplates.sleeping = {
    'Spine2.rotation': { x: 0.12, y: 0, z: 0.06 },
    'Neck.rotation': { x: 0.24, y: 0.06, z: 0.22 },
    'Head.rotation': { x: 0.32, y: -0.08, z: 0.40 },
    'LeftShoulder.rotation': { x: 1.72, y: -0.06, z: -1.78 },
    'RightShoulder.rotation': { x: 1.56, y: 0.10, z: 1.52 },
    'RightArm.rotation': { x: 1.38, y: -0.36, z: -0.78 },
    'RightForeArm.rotation': { x: -0.45, y: -0.22, z: -2.02 },
    'RightHand.rotation': { x: -0.30, y: 0.22, z: 0.14 },
    ...openRightFingers
  };

  const baseNeutral = head.animMoods.neutral;
  head.animMoods.reading = {
    baseline: { eyesLookDown: 0.36, browInnerUp: 0.14, mouthSmile: 0.08 },
    speech: { deltaRate: 0, deltaPitch: 0, deltaVolume: 0 },
    anims: baseNeutral?.anims || []
  };
  head.animMoods.sleepy = {
    baseline: { eyeBlinkLeft: 0.72, eyeBlinkRight: 0.72, eyesLookDown: 0.45, browInnerUp: 0.3, mouthOpen: 0.16 },
    speech: { deltaRate: -0.25, deltaPitch: -0.15, deltaVolume: 0 },
    anims: baseNeutral?.anims || []
  };
  head.animMoods.hungry = {
    baseline: { browInnerUp: 0.58, mouthOpen: 0.24, mouthSmile: 0.36, eyesLookDown: 0.15 },
    speech: { deltaRate: 0.05, deltaPitch: 0.05, deltaVolume: 0 },
    anims: baseNeutral?.anims || []
  };
  head.animMoods.sleeping = {
    baseline: { eyeBlinkLeft: 1.0, eyeBlinkRight: 1.0, eyesClosed: 1.0, mouthSmile: 0.12 },
    speech: { deltaRate: -0.3, deltaPitch: -0.2, deltaVolume: 0 },
    anims: baseNeutral?.anims ? [baseNeutral.anims[0]] : []
  };
}

let localPerfConfig = {
  liteMode: false,
  modelPixelRatio: 1,
  modelFPS: 24,
  screenIntervalMs: 3500
};

async function loadLocalPerfConfig() {
  try {
    const res = await fetch('./local-perf.json', { cache: 'no-store' });
    if (!res.ok) return;
    const raw = await res.json();
    if (raw && typeof raw === 'object') {
      const mpr = Number(raw.modelPixelRatio);
      const fps = Number(raw.modelFPS);
      const scr = Number(raw.screenIntervalMs);
      localPerfConfig = {
        liteMode: Boolean(raw.liteMode),
        modelPixelRatio: Number.isFinite(mpr) ? Math.min(1.5, Math.max(0.45, mpr)) : 1,
        modelFPS: Number.isFinite(fps) ? Math.min(30, Math.max(10, Math.round(fps))) : 24,
        screenIntervalMs: Number.isFinite(scr) ? Math.min(15000, Math.max(2500, Math.round(scr))) : 3500
      };
    }
  } catch {
    // No local performance override; use default settings
  }
}

async function initAvatar() {
  await loadLocalPerfConfig();
  head = new TalkingHead(avatarContainer, {
    lipsyncModules: [],
    cameraView: 'upper',
    cameraDistance: 0.62,
    cameraY: 0.02,
    cameraRotateEnable: false,
    cameraPanEnable: false,
    cameraZoomEnable: false,
    modelPixelRatio: localPerfConfig.modelPixelRatio,
    modelFPS: localPerfConfig.modelFPS,
    avatarMood: 'happy',
    avatarIdleEyeContact: localPerfConfig.liteMode ? 0.25 : 0.45,
    avatarSpeakingEyeContact: localPerfConfig.liteMode ? 0.55 : 0.75,
    lightAmbientColor: 0xffffff,
    lightAmbientIntensity: 1.9,
    lightDirectColor: 0xfef3c7,
    lightDirectIntensity: 14,
    lightSpotColor: 0x22d3ee,
    lightSpotIntensity: 0,
    update: (dt) => {
      const step = dt * 0.001;
      const now = performance.now();

      if (arcReactorGroup) {
        arcReactorGroup.visible = isRgbEnabled;
        const tSec = now * 0.001;
        if (arcReactorOuter) {
          arcReactorOuter.rotation.z += step * (isSpeaking ? 1.4 : 0.45);
          rgbColorHelperA.setHSL((tSec * 0.18) % 1, 0.9, 0.58);
          arcReactorOuter.material.color.copy(rgbColorHelperA);
        }
        if (arcReactorInner) {
          arcReactorInner.rotation.z -= step * (isSpeaking ? 1.9 : 0.7);
          rgbColorHelperB.setHSL(((tSec * 0.18) + 0.33) % 1, 0.9, 0.58);
          arcReactorInner.material.color.copy(rgbColorHelperB);
        }
        if (arcReactorMid) {
          rgbColorHelperC.setHSL(((tSec * 0.18) + 0.66) % 1, 0.9, 0.62);
          arcReactorMid.material.color.copy(rgbColorHelperC);
        }
        const pulse = isSpeaking ? 1.05 + Math.sin(now * 0.01) * 0.05 : 1.0;
        arcReactorGroup.scale.setScalar(pulse);
      }

      if (head?.armature) {
        if (currentModelConfig.autoRotate) {
          autoSpinYawRad = (autoSpinYawRad + step * 0.72) % (Math.PI * 2);
          head.armature.rotation.y = autoSpinYawRad;
        } else {
          autoSpinYawRad = targetArmatureYawRad;
          head.armature.rotation.y += (targetArmatureYawRad - head.armature.rotation.y) * Math.min(1, step * 8.0);
        }
      }

      if (head?.armature && depthPhase !== 'idle') {
        if (depthPhase === 'in') {
          const p = Math.min(1, (now - depthStartMs) / 900);
          const eased = 1 - Math.pow(1 - p, 3);
          head.armature.position.z = -0.62 + eased * 0.62;
        } else if (depthPhase === 'out') {
          const p = Math.min(1, (now - depthStartMs) / 850);
          const eased = p * p;
          head.armature.position.z = -eased * 0.75;
        }
      } else if (head?.armature && head.armature.position.z !== 0) {
        head.armature.position.z = 0;
      }

      if (glossyDiscMat) {
        const target = isSpeaking ? 1.0 : Math.max(0.48, glossyTargetGlow);
        glossyCurrentGlow += (target - glossyCurrentGlow) * Math.min(1, step * 7.5);
        if (glossySweepProgress < 1.35) {
          glossySweepProgress += step * 1.65;
        }
        glossyDiscMat.uniforms.uGlow.value = glossyCurrentGlow;
        glossyDiscMat.uniforms.uSweep.value = glossySweepProgress;
        glossyDiscMat.uniforms.uTime.value = now * 0.001;
      }

      if (rocket3DGroup && rocketActive) {
        rocketElapsed += step;
        const duration = 1.65;
        const t = Math.min(1, rocketElapsed / duration);
        const eased = 1 - Math.pow(1 - t, 2.2);

        // Arc smoothly BEHIND Jarvis from lower chest/flank up past his shoulder/head
        const rx = -0.15 + eased * 0.31;
        const ry = 0.94 + eased * 0.68;
        rocket3DGroup.position.set(rx, ry, -0.35);
        rocket3DGroup.rotation.z = -0.26 + eased * 0.06;

        const flicker = 0.85 + Math.sin(now * 0.065) * 0.25;
        if (rocketFlameOuter) {
          rocketFlameOuter.scale.set(0.95 + Math.cos(now * 0.08) * 0.14, flicker, 1);
        }
        if (rocketFlameInner) {
          rocketFlameInner.scale.set(1, 0.9 + Math.sin(now * 0.09) * 0.22, 1);
        }
        for (let i = 0; i < rocketSparks.length; i += 1) {
          const sp = rocketSparks[i];
          const phase = ((now * 0.008) + i * 0.31) % 1;
          sp.position.y = -0.075 - phase * 0.14;
          sp.position.x = Math.sin(now * 0.02 + i * 2.1) * 0.012;
          sp.material.opacity = (1 - phase) * (1 - t * 0.5);
        }

        if (t >= 1) {
          rocketActive = false;
          rocket3DGroup.visible = false;
        }
      }
    }
  });

  // Ensure WebGL clear alpha is fully transparent and pre-load bundled English lipsync
  head.lipsync = head.lipsync || {};
  head.lipsync.en = new LipsyncEn();
  head.renderer.setClearColor(0x000000, 0);

  const tryLoadGlbAvatar = async (url) => {
    await head.showAvatar({
      url,
      body: 'M',
      avatarMood: 'happy',
      lipsyncLang: 'en',
      retarget: {
        Neck: { z: -0.01, rx: -0.15 },
        Neck1: { z: -0.01, rx: -0.15 },
        Neck2: { z: -0.01, rx: -0.15 },
        LeftShoulder: { rz: -0.3 },
        RightShoulder: { rz: 0.3 },
        scaleToEyesLevel: 1.0,
        origin: { y: -0.1 }
      },
      baseline: {
        headRotateX: -0.04,
        eyeBlinkLeft: 0.05,
        eyeBlinkRight: 0.05
      }
    });
    hasRealAvatar = true;
    registerCustomGestures();
    avatarHeadMaterials.length = 0;
    avatarBodyMaterials.length = 0;
    avatarOutfitTopMaterials.length = 0;
    avatarOutfitBottomMaterials.length = 0;
    head.armature?.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat.name === 'AvatarHead') {
          avatarHeadMaterials.push(mat);
        } else if (mat.name === 'AvatarBody') {
          avatarBodyMaterials.push(mat);
        } else if (mat.name === 'outfit_top') {
          avatarOutfitTopMaterials.push(mat);
        } else if (mat.name === 'outfit_bottom') {
          avatarOutfitBottomMaterials.push(mat);
        }
      }
    });
    applyModelCustomization(currentModelConfig);
    if (localPerfConfig.liteMode) {
      if (head.scene) head.scene.environment = null;
      if (head.lightAmbient) head.lightAmbient.intensity = 2.6;
    } else {
      createArcReactorBackdrop();
    }
    fallbackBanner.classList.add('hidden');
    head.start();
  };

  const hasCustomAvatar = await checkAssetExists('./avatar.glb');
  if (hasCustomAvatar) {
    try {
      await tryLoadGlbAvatar('./avatar.glb');
      return;
    } catch (err) {
      console.warn('[Renderer] Could not load ./avatar.glb:', err);
    }
  }

  const hasBoyDefault = await checkAssetExists('./boy-default.glb');
  if (hasBoyDefault) {
    try {
      await tryLoadGlbAvatar('./boy-default.glb');
      return;
    } catch (err) {
      console.warn('[Renderer] Could not load ./boy-default.glb:', err);
    }
  }

  buildFallbackAvatar();
}

function updateUiState() {
  statusDot.classList.remove('connecting', 'connected', 'speaking');
  btnConnect.classList.remove('connected');

  if (isConnecting) {
    statusDot.classList.add('connecting');
    statusDot.title = 'Connecting...';
    btnConnectLabel.textContent = 'Connecting...';
    btnConnect.disabled = true;
    btnMic.disabled = true;
  } else if (isConnected) {
    statusDot.classList.add(isSpeaking ? 'speaking' : 'connected');
    statusDot.title = isSpeaking ? 'Speaking' : 'Connected';
    btnConnectLabel.textContent = 'Disconnect';
    btnConnect.classList.add('connected');
    btnConnect.disabled = false;
    btnMic.disabled = false;
  } else {
    statusDot.title = 'Disconnected';
    btnConnectLabel.textContent = 'Connect';
    btnConnect.disabled = false;
    btnMic.disabled = true;
  }

  btnMic.classList.toggle('muted', isMuted);
  btnMic.setAttribute('aria-pressed', String(isMuted));
  btnMic.title = isMuted ? 'Unmute Microphone (Ctrl+Shift+M)' : 'Mute Microphone (Ctrl+Shift+M)';
  iconMicOn.classList.toggle('hidden', isMuted);
  iconMicOff.classList.toggle('hidden', !isMuted);

  if (btnBarMic) {
    btnBarMic.classList.toggle('muted', isMuted);
    btnBarMic.setAttribute('aria-pressed', String(isMuted));
    btnBarMic.title = isMuted ? 'Unmute Microphone (Ctrl+Shift+M)' : 'Mute Microphone (Ctrl+Shift+M)';
    barMicOn?.classList.toggle('hidden', isMuted);
    barMicOff?.classList.toggle('hidden', !isMuted);
  }

  appEl.classList.toggle('is-speaking', isSpeaking);
  appEl.classList.toggle('is-model-hidden', isModelHidden);
  appEl.classList.toggle('is-rgb-off', !isRgbEnabled);
  btnBarHide?.classList.toggle('active', isModelHidden);
  btnBarHide?.setAttribute('aria-pressed', String(isModelHidden));
  btnBarClose?.classList.toggle('active', isModelHidden);
  btnBarClose?.setAttribute('aria-pressed', String(isModelHidden));
  if (btnBarClose) {
    btnBarClose.title = isModelHidden ? 'Show 3D Model' : 'Clear text or Hide 3D Model';
  }
  if (btnBarCamera) {
    btnBarCamera.classList.toggle('active', isCameraOn);
    btnBarCamera.setAttribute('aria-pressed', String(isCameraOn));
    btnBarCamera.title = isCameraOn ? 'Turn Camera Off' : 'Toggle Camera Vision';
  }
  if (btnMenuHideLabel) {
    btnMenuHideLabel.textContent = isModelHidden ? 'Show 3D Model' : 'Hide 3D Model';
  }
  if (btnMenuConnectLabel) {
    btnMenuConnectLabel.textContent = isConnecting
      ? 'Connecting...'
      : isConnected
        ? 'Disconnect Live'
        : 'Connect Live';
  }
  if (chkHideModel) {
    chkHideModel.checked = isModelHidden;
  }
  if (chkRgbGlow) {
    chkRgbGlow.checked = isRgbEnabled;
  }
  if (chkFloatMode) {
    chkFloatMode.checked = isAutoFloating;
  }
  if (chkGestureBar) {
    chkGestureBar.checked = gestureBar ? !gestureBar.classList.contains('hidden') : false;
  }
  if (chkCameraMode) {
    chkCameraMode.checked = isCameraOn;
    chkCameraMode.disabled = !isConnected;
  }
}

function setRgbEnabled(enabled, persistToModelConfig = true) {
  isRgbEnabled = Boolean(enabled);
  localStorage.setItem(RGB_GLOW_STORAGE_KEY, String(isRgbEnabled));
  currentModelConfig.showRgbAura = isRgbEnabled;
  if (persistToModelConfig) {
    window.electronAPI?.saveModelConfig?.({ showRgbAura: isRgbEnabled });
  }
  updateUiState();
}

function toggleMuteState(fromShortcut = false) {
  isMuted = !isMuted;
  geminiClient.setMuted(isMuted);
  if (isMuted) {
    showReactionEmoji('🔇', 'Muted', 2000);
  } else {
    showReactionEmoji('🎙️', 'Mic On', 2000);
  }
  if (fromShortcut === true) {
    showToast(isMuted ? 'Mic Muted (Ctrl+Shift+M)' : 'Mic Unmuted (Ctrl+Shift+M)', 2000, true);
  }
  updateUiState();
}

function setModelHidden(hidden) {
  isModelHidden = Boolean(hidden);
  localStorage.setItem(HIDE_MODEL_STORAGE_KEY, String(isModelHidden));
  updateUiState();
}

function formatTimerClock(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function clearCountdownTimer() {
  if (countdownInterval !== null) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  countdownRemainingSec = 0;
  timerPill?.classList.add('hidden');
}

function startCountdownTimer(seconds, label = 'Timer') {
  clearCountdownTimer();
  const clamped = Math.max(1, Math.min(86400, Math.round(Number(seconds) || 0)));
  countdownRemainingSec = clamped;
  countdownLabel = (label || 'Timer').trim();

  const renderTick = () => {
    if (timerTextEl) {
      timerTextEl.textContent = `${countdownLabel}: ${formatTimerClock(countdownRemainingSec)}`;
    }
  };

  renderTick();
  timerPill?.classList.remove('hidden');

  countdownInterval = window.setInterval(() => {
    countdownRemainingSec -= 1;
    if (countdownRemainingSec <= 0) {
      clearCountdownTimer();
      showReactionEmoji('⏰', `${countdownLabel} done!`, 4500);
      triggerGlossyRocketFx(true, 2600);
      showToast(`⏰ ${countdownLabel} finished!`, 5000, true);
      if (isConnected) {
        geminiClient.sendText(`[TIMER DONE]: Briefly alert Pranav once that the "${countdownLabel}" timer has finished.`);
      }
      return;
    }
    renderTick();
  }, 1000);
}

/**
 * Resample Float32 PCM from Gemini's 24kHz stream to the AudioContext's native
 * hardware sample rate and convert to signed 16-bit PCM for TalkingHead's worklet.
 */
function resampleFloat32ToInt16(samples, srcRate, dstRate) {
  if (!dstRate || srcRate === dstRate) {
    const out = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i += 1) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    }
    return out;
  }

  const ratio = srcRate / dstRate;
  const outLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Int16Array(outLength);
  const lastIndex = samples.length - 1;

  for (let i = 0; i < outLength; i += 1) {
    const srcPos = i * ratio;
    const idx = Math.floor(srcPos);
    const frac = srcPos - idx;
    const s0 = samples[Math.min(idx, lastIndex)];
    const s1 = samples[Math.min(idx + 1, lastIndex)];
    const interp = s0 + (s1 - s0) * frac;
    const clamped = Math.max(-1, Math.min(1, interp));
    out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
  }

  return out;
}

function resetAudioPlaybackBuffer() {
  prebufferChunks = [];
  prebufferMs = 0;
  hasStartedUtteranceStream = false;
}

function pushAudioAndVisemes(float32Samples, sampleRate) {
  if (!head?.isStreaming) return;

  // Keep viseme timestamps aligned with TalkingHead's live playback clock
  if (head.isSpeaking && head.streamAudioStartTime !== null) {
    const liveElapsedMs = Math.max(0, head.animClock - head.streamAudioStartTime);
    if (utteranceClockMs < liveElapsedMs) {
      utteranceClockMs = liveElapsedMs;
    }
  }

  const { visemes, vtimes, vdurations } = analyzeAudioToVisemes(
    float32Samples,
    sampleRate,
    utteranceClockMs
  );

  utteranceClockMs += (float32Samples.length / sampleRate) * 1000;

  const targetRate = head.audioCtx?.sampleRate || sampleRate;
  const pcm16Audio = resampleFloat32ToInt16(float32Samples, sampleRate, targetRate);

  head.streamAudio({
    audio: pcm16Audio,
    visemes,
    vtimes,
    vdurations
  });
}

function flushPrebuffer() {
  if (prebufferChunks.length === 0) return;
  let totalSamples = 0;
  for (const chunk of prebufferChunks) {
    totalSamples += chunk.length;
  }

  const merged = new Float32Array(totalSamples);
  let offset = 0;
  for (const chunk of prebufferChunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  const sr = prebufferSampleRate;
  prebufferChunks = [];
  prebufferMs = 0;
  hasStartedUtteranceStream = true;

  pushAudioAndVisemes(merged, sr);
}

function triggerHandGesture(name, durSec = 2.6, mirror = false) {
  if (!hasRealAvatar || !head?.armature) return;
  try {
    if (name === 'frustrated' || name === 'sleepy' || name === 'hungry' || name === 'sleeping' || name === 'reading') {
      if (sleepMoodTimer) {
        clearTimeout(sleepMoodTimer);
        sleepMoodTimer = null;
      }
      const moodMap = {
        frustrated: 'angry',
        sleepy: 'sleepy',
        hungry: 'hungry',
        sleeping: 'sleeping',
        reading: 'reading'
      };
      const emojiMap = {
        frustrated: { emoji: '😤', label: 'Frustrated!' },
        sleepy: { emoji: '😴', label: 'Need Sleep...' },
        hungry: { emoji: '🍔', label: 'Want More Food!' },
        sleeping: { emoji: '😴', label: 'Sleeping... Zzz' }
      };
      head.setMood(moodMap[name]);
      const fx = emojiMap[name];
      if (fx) {
        showReactionEmoji(fx.emoji, fx.label, Math.max(2200, Math.round(durSec * 1000)));
      }
      if (!isShuttingDown && name !== 'sleeping') {
        sleepMoodTimer = window.setTimeout(() => {
          sleepMoodTimer = null;
          if (!isShuttingDown) {
            try {
              head.setMood(currentModelConfig.avatarMood || 'happy');
            } catch {
              // Ignore mood reset error
            }
          }
        }, Math.round(durSec * 1000));
      }
    }
    head.playGesture(name, durSec, mirror, 520);
  } catch (err) {
    console.warn('[Renderer] Gesture error:', err);
  }
}

const APP_ICON_ENTRIES = [
  { match: ['youtube music', 'yt music', 'music.youtube'], emoji: '🎧', label: 'YouTube Music' },
  { match: ['youtube', 'youtu.be'], emoji: '▶️', label: 'YouTube' },
  { match: ['gmail', 'mail.google'], emoji: '📧', label: 'Gmail' },
  { match: ['google drive', 'drive.google', 'drive'], emoji: '🗂️', label: 'Google Drive' },
  { match: ['google docs', 'docs.google', 'docs'], emoji: '📄', label: 'Google Docs' },
  { match: ['google sheets', 'sheets.google', 'sheets'], emoji: '📊', label: 'Google Sheets' },
  { match: ['google slides', 'slides.google', 'slides'], emoji: '📽️', label: 'Google Slides' },
  { match: ['google maps', 'maps.google', 'maps'], emoji: '🗺️', label: 'Google Maps' },
  { match: ['google calendar', 'calendar.google', 'calendar'], emoji: '📅', label: 'Google Calendar' },
  { match: ['google meet', 'meet.google', 'meet'], emoji: '📹', label: 'Google Meet' },
  { match: ['google photos', 'photos.google', 'photos'], emoji: '🖼️', label: 'Google Photos' },
  { match: ['translate.google', 'translate'], emoji: '🌍', label: 'Google Translate' },
  { match: ['gemini.google', 'gemini'], emoji: '✨', label: 'Gemini' },
  { match: ['classroom.google', 'classroom'], emoji: '🎓', label: 'Classroom' },
  { match: ['keep.google', 'keep'], emoji: '📝', label: 'Google Keep' },
  { match: ['colab', 'jupyter'], emoji: '📓', label: 'Google Colab' },
  { match: ['chatgpt', 'openai'], emoji: '🤖', label: 'ChatGPT' },
  { match: ['claude.ai', 'claude'], emoji: '🧠', label: 'Claude' },
  { match: ['perplexity'], emoji: '🔎', label: 'Perplexity' },
  { match: ['github'], emoji: '🐙', label: 'GitHub' },
  { match: ['gitlab'], emoji: '🦊', label: 'GitLab' },
  { match: ['stackoverflow'], emoji: '📚', label: 'Stack Overflow' },
  { match: ['leetcode'], emoji: '⚡', label: 'LeetCode' },
  { match: ['codepen'], emoji: '🖋️', label: 'CodePen' },
  { match: ['replit'], emoji: '🌀', label: 'Replit' },
  { match: ['vercel'], emoji: '▲', label: 'Vercel' },
  { match: ['netlify'], emoji: '💠', label: 'Netlify' },
  { match: ['figma'], emoji: '🎨', label: 'Figma' },
  { match: ['canva'], emoji: '🖌️', label: 'Canva' },
  { match: ['notion'], emoji: '📓', label: 'Notion' },
  { match: ['trello'], emoji: '📋', label: 'Trello' },
  { match: ['jira'], emoji: '🧩', label: 'Jira' },
  { match: ['whatsapp'], emoji: '💬', label: 'WhatsApp' },
  { match: ['instagram'], emoji: '📸', label: 'Instagram' },
  { match: ['facebook'], emoji: '📘', label: 'Facebook' },
  { match: ['twitter', 'x.com'], emoji: '🐦', label: 'X / Twitter' },
  { match: ['linkedin'], emoji: '💼', label: 'LinkedIn' },
  { match: ['reddit'], emoji: '👽', label: 'Reddit' },
  { match: ['snapchat'], emoji: '👻', label: 'Snapchat' },
  { match: ['telegram'], emoji: '✈️', label: 'Telegram' },
  { match: ['discord'], emoji: '👾', label: 'Discord' },
  { match: ['zoom'], emoji: '🎥', label: 'Zoom' },
  { match: ['teams'], emoji: '👥', label: 'Teams' },
  { match: ['slack'], emoji: '🏷️', label: 'Slack' },
  { match: ['spotify'], emoji: '🎵', label: 'Spotify' },
  { match: ['netflix'], emoji: '🍿', label: 'Netflix' },
  { match: ['primevideo', 'prime video'], emoji: '🎞️', label: 'Prime Video' },
  { match: ['hotstar', 'disney'], emoji: '⭐', label: 'Hotstar' },
  { match: ['twitch'], emoji: '🟣', label: 'Twitch' },
  { match: ['amazon'], emoji: '🛒', label: 'Amazon' },
  { match: ['flipkart'], emoji: '🛍️', label: 'Flipkart' },
  { match: ['myntra'], emoji: '👕', label: 'Myntra' },
  { match: ['swiggy'], emoji: '🍔', label: 'Swiggy' },
  { match: ['zomato'], emoji: '🍕', label: 'Zomato' },
  { match: ['wikipedia'], emoji: '📖', label: 'Wikipedia' },
  { match: ['pinterest'], emoji: '📌', label: 'Pinterest' },
  { match: ['quora'], emoji: '❓', label: 'Quora' },
  { match: ['paytm', 'gpay', 'phonepe'], emoji: '💳', label: 'Payments' },
  { match: ['vscode', 'vs code', 'code'], emoji: '💻', label: 'VS Code' },
  { match: ['chrome', 'google.com', 'google'], emoji: '🌐', label: 'Chrome' },
  { match: ['edge', 'msedge'], emoji: '🌀', label: 'Edge' },
  { match: ['calculator', 'calc'], emoji: '🧮', label: 'Calculator' },
  { match: ['notepad'], emoji: '🗒️', label: 'Notepad' },
  { match: ['paint'], emoji: '🎨', label: 'Paint' },
  { match: ['explorer', 'files', 'folder'], emoji: '📁', label: 'Files' },
  { match: ['settings'], emoji: '⚙️', label: 'Settings' },
  { match: ['terminal', 'cmd', 'powershell'], emoji: '⌨️', label: 'Terminal' },
  { match: ['vlc'], emoji: '🟠', label: 'VLC' }
];

function resolveAppIconEmoji(callName, args = {}, result = {}) {
  if (callName === 'open_gmail') return { emoji: '📧', label: 'Gmail' };
  if (callName === 'open_whatsapp_chat') return { emoji: '💬', label: 'WhatsApp' };
  if (callName === 'play_youtube_video') return { emoji: '▶️', label: 'YouTube' };
  if (callName === 'read_screen_content') return { emoji: '👁️', label: 'Reading Screen' };
  if (callName === 'scroll_window') return { emoji: '🖱️', label: 'Scrolling' };
  if (callName === 'open_in_vscode') return { emoji: '💻', label: 'VS Code' };
  if (callName === 'focus_window') return { emoji: '🪟', label: 'Window Open' };

  const haystack = `${args?.url || ''} ${args?.query || ''} ${args?.app || ''} ${result?.opened || ''} ${result?.message || ''}`.toLowerCase();
  for (const entry of APP_ICON_ENTRIES) {
    if (entry.match.some((kw) => haystack.includes(kw))) {
      return { emoji: entry.emoji, label: entry.label };
    }
  }
  if (callName === 'search_in_chrome') return { emoji: '🌐', label: 'Chrome Search' };
  if (callName === 'open_website') return { emoji: '🌐', label: 'Browser' };
  if (callName === 'open_windows_app') return { emoji: '🚀', label: args?.app || 'App' };
  return null;
}

function startSpeakingGestures() {
  stopSpeakingGestures();
  if (!hasRealAvatar || !head?.armature) return;

  const gestureSequence = ['side', 'index', 'ok', 'handup', 'thumbup'];
  const playNext = () => {
    if (!isSpeaking) return;
    const gesture = gestureSequence[speakingGestureIndex % gestureSequence.length];
    const mirror = speakingGestureIndex % 2 === 1;
    speakingGestureIndex += 1;
    triggerHandGesture(gesture, 2.2, mirror);
    speakingGestureTimer = window.setTimeout(playNext, 2600);
  };

  // Start a subtle conversational gesture shortly after speech begins
  speakingGestureTimer = window.setTimeout(playNext, 350);
}

function stopSpeakingGestures() {
  if (speakingGestureTimer !== null) {
    clearTimeout(speakingGestureTimer);
    speakingGestureTimer = null;
  }
  if (hasRealAvatar && head?.armature) {
    try {
      head.stopGesture(650);
    } catch {
      // Ignore stop errors
    }
  }
}

const geminiClient = new GeminiLiveClient({
  onStatusChange: (status, detail) => {
    console.info('[Renderer] Live status:', status, detail || '');
    if (status === 'connecting') {
      isConnecting = true;
      isConnected = false;
    } else if (status === 'reconnecting') {
      // Keep stream & UI active during seamless background session resumption
      isConnecting = false;
      isConnected = true;
      statusDot.classList.remove('connected', 'speaking');
      statusDot.classList.add('connecting');
      statusDot.title = 'Refreshing live session...';
      return;
    } else if (status === 'connected') {
      isConnecting = false;
      isConnected = true;
      if (detail !== 'resumed' && !hasGreetedThisLaunch) {
        hasGreetedThisLaunch = true;
        const owner = (currentModelConfig.ownerName || 'Pranav').trim() || 'Pranav';
        // Friendly greeting whenever Ganpat opens
        triggerHandGesture('handup', 2.4, false);
        showReactionEmoji('👋', `Hello ${owner}`, 3200);
        triggerGlossyRocketFx(true, 2400);
        window.setTimeout(() => {
          if (isConnected) {
            geminiClient.sendText(
              `[STARTUP GREETING]: Greet ${owner} immediately on opening by saying ONLY this exact sentence once warmly: "Hello ${owner}, I am Ganpat, how I can help you?"`
            );
          }
        }, 80);
      }
    } else {
      isConnecting = false;
      isConnected = false;
      isSpeaking = false;
      isCameraOn = false;
      clearGlossyRocketFx();
      cameraPreview.srcObject = null;
      cameraPreview.classList.add('hidden');
      utteranceClockMs = 0;
      stopSpeakingGestures();
      resetAudioPlaybackBuffer();
      if (head?.isStreaming) {
        head.streamStop();
      }
      if (detail && detail !== 'Disconnected') {
        showToast(detail);
      }
    }
    updateUiState();
  },
  onAudio: (float32Samples, sampleRate) => {
    // Update fallback placeholder speech energy
    let sumSq = 0;
    for (let i = 0; i < float32Samples.length; i += 8) {
      const s = float32Samples[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, Math.ceil(float32Samples.length / 8)));
    fallbackSpeechEnergy = Math.min(1, Math.max(fallbackSpeechEnergy, rms * 3.5));

    if (!head?.isStreaming) return;

    // Immediately engage speaker mic gate on first chunk before playback starts to prevent voice echo
    geminiClient.setAvatarSpeaking(true);

    if (!hasStartedUtteranceStream) {
      prebufferChunks.push(float32Samples);
      prebufferSampleRate = sampleRate;
      prebufferMs += (float32Samples.length / sampleRate) * 1000;
      if (prebufferMs >= INITIAL_JITTER_BUFFER_MS) {
        flushPrebuffer();
      }
      return;
    }

    pushAudioAndVisemes(float32Samples, sampleRate);
  },
  onInterrupt: () => {
    flushPendingMemoryTurns();
    utteranceClockMs = 0;
    speechPeakRms = 0.08;
    fallbackSpeechEnergy = 0;
    turnTranscriptBuffer = '';
    turnHadExplicitEmoji = false;
    lastTurnEmojiKey = '';
    pendingSpeechEmoji = null;
    isSpeaking = false;
    clearGlossyRocketFx();
    stopSpeakingGestures();
    resetAudioPlaybackBuffer();
    geminiClient.setAvatarSpeaking(false);
    if (head?.isStreaming) {
      head.streamInterrupt();
    }
    updateUiState();
  },
  onUserListening: () => {
    if (isSpeaking || isMuted) return;
    appEl.classList.add('is-listening');
    if (isListeningPulseTimer) clearTimeout(isListeningPulseTimer);
    isListeningPulseTimer = window.setTimeout(() => {
      appEl.classList.remove('is-listening');
      isListeningPulseTimer = null;
    }, 950);
    const now = performance.now();
    if (now - lastListeningEmojiAt > 1400) {
      lastListeningEmojiAt = now;
      showReactionEmoji('👂', 'Listening...', 1300);
    }
    if (thinkingPauseTimer) {
      clearTimeout(thinkingPauseTimer);
    }
    thinkingPauseTimer = window.setTimeout(() => {
      thinkingPauseTimer = null;
      if (!isSpeaking && !isMuted && isConnected) {
        showThinkingEmoji(3200);
      }
    }, 450);
  },
  onUserTranscript: (chunkText) => {
    userSpeechBuffer += ` ${chunkText}`;
    const cleanVoice = userSpeechBuffer.replace(/\s+/g, ' ').trim();
    if (cleanVoice && document.activeElement !== chatInput) {
      chatInput.value = cleanVoice;
      isVoicePreviewInInput = true;
      chatForm.classList.add('has-voice-echo');
    }
    renderChatDrawer();
    if (voiceCommitTimer) clearTimeout(voiceCommitTimer);
    voiceCommitTimer = window.setTimeout(() => {
      voiceCommitTimer = null;
      if (userSpeechBuffer.trim()) {
        appendChatMemory('user', userSpeechBuffer);
        userSpeechBuffer = '';
        if (isVoicePreviewInInput) {
          chatInput.value = '';
          isVoicePreviewInInput = false;
          chatForm.classList.remove('has-voice-echo');
        }
      }
    }, 950);
  },
  onTranscript: (chunkText) => {
    appEl.classList.remove('is-listening');
    if (voiceCommitTimer) {
      clearTimeout(voiceCommitTimer);
      voiceCommitTimer = null;
    }
    if (userSpeechBuffer.trim()) {
      appendChatMemory('user', userSpeechBuffer);
      userSpeechBuffer = '';
      if (isVoicePreviewInInput) {
        chatInput.value = '';
        isVoicePreviewInInput = false;
        chatForm.classList.remove('has-voice-echo');
      }
    }
    turnTranscriptBuffer += ` ${chunkText}`;
    renderChatDrawer();
    if (!turnHadExplicitEmoji) {
      const recentWindow = turnTranscriptBuffer.slice(-80);
      const match = detectContextualEmojiFromTranscript(recentWindow);
      if (match && lastTurnEmojiKey !== match.emoji) {
        lastTurnEmojiKey = match.emoji;
        if (isSpeaking) {
          showReactionEmoji(match.emoji, match.label, 3000);
        } else {
          pendingSpeechEmoji = match;
        }
      }
    }
  },
  onTurnComplete: () => {
    flushPendingMemoryTurns();
    turnTranscriptBuffer = '';
    turnHadExplicitEmoji = false;
    lastTurnEmojiKey = '';
    pendingSpeechEmoji = null;
    flushPrebuffer();
    hasStartedUtteranceStream = false;
    if (head?.isStreaming) {
      head.streamNotifyEnd();
    }
  },
  onToolCall: async (call) => {
    if (call.name === 'perform_avatar_gesture') {
      const gesture = String(call.args?.gesture || 'handup').trim().toLowerCase();
      const durSec = Number(call.args?.durationSec) || 3.2;
      triggerHandGesture(gesture, durSec, false);
      return { ok: true, gesture, message: `Performed ${gesture} gesture.` };
    }

    if (call.name === 'shutdown_assistant') {
      executeAppShutdown(call.args?.reason || 'Goodbye Pranav!');
      return { ok: true, shuttingDown: true, message: 'Ganpat is going to sleep and closing cleanly.' };
    }

    if (call.name === 'show_code_snippet') {
      const title = call.args?.title || 'Code Snippet';
      const language = call.args?.language || '';
      const code = call.args?.code || '';
      if (!code) return { ok: false, error: 'Code content was empty.' };
      showCodePreview(title, language, code);
      showReactionEmoji('💻', title, 3400);
      triggerGlossyRocketFx(true, 2600);
      return { ok: true, displayed: true, title, message: `Displayed code "${title}" on screen.` };
    }

    if (call.name === 'generate_ai_image') {
      showThinkingEmoji(8000);
      try {
        const apiKey = geminiClient.getApiKey() || (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
        const backendUrl = window.electronAPI?.getBackendUrl ? await window.electronAPI.getBackendUrl() : '';
        let generated = null;
        if (backendUrl) {
          const resp = await fetch(`${backendUrl}/api/generate-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: call.args?.prompt, apiKey })
          });
          generated = await resp.json();
        } else {
          generated = await window.electronAPI.runWindowsTask('generate_ai_image', {
            prompt: call.args?.prompt,
            apiKey
          });
        }

        if (generated?.ok) {
          triggerGlossyRocketFx(true, 2800);
          showReactionEmoji('🖼️', 'Generated!', 3200);
          if (generated.previewDataUrl) {
            showImagePreview(generated.previewDataUrl, generated.outputPath, 'AI Generated');
          }
          if (generated.message) showToast(generated.message, 3600, true);
          return {
            ok: true,
            outputPath: generated.outputPath,
            modelUsed: generated.modelUsed,
            message: generated.message
          };
        }
        showReactionEmoji('⚠️', 'Image Error', 3000);
        if (generated?.error) showToast(generated.error, 5500, false);
        return generated || { ok: false, error: 'AI image generation failed.' };
      } catch (err) {
        showToast(err.message || 'AI image generation failed.', 5000, false);
        return { ok: false, error: err.message || 'AI image generation failed.' };
      }
    }

    if (call.name === 'set_timer_reminder') {
      const secs = Number(call.args?.seconds) || 60;
      const lbl = call.args?.label || 'Timer';
      startCountdownTimer(secs, lbl);
      showReactionEmoji('⏰', `${lbl} set`, 2800);
      triggerGlossyRocketFx(true, 2400);
      return { ok: true, seconds: secs, label: lbl, message: `Timer "${lbl}" started for ${secs} seconds.` };
    }

    if (call.name === 'react_with_emoji') {
      const emoji = call.args?.emoji || '✨';
      const label = call.args?.label || '';
      turnHadExplicitEmoji = true;
      showReactionEmoji(emoji, label, 3800);
      return { ok: true, shown: emoji };
    }

    if (call.name === 'toggle_camera') {
      try {
        const active = await geminiClient.setCameraEnabled(Boolean(call.args?.enabled));
        showReactionEmoji(active ? '📷' : '🖥️', active ? 'Camera ON' : 'Screen ON', 2600);
        return {
          ok: true,
          cameraEnabled: active,
          message: active ? 'Camera turned on.' : 'Camera turned off.'
        };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not toggle camera.' };
      }
    }

    if (call.name === 'modify_desktop_image') {
      showThinkingEmoji(8000);
      try {
        const apiKey = geminiClient.getApiKey() || (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
        const backendUrl = window.electronAPI?.getBackendUrl ? await window.electronAPI.getBackendUrl() : '';

        // 1. Directly screenshot the image/window Pranav is viewing (or named target file)
        const captured = await window.electronAPI.runWindowsTask('capture_open_window', {
          targetName: call.args?.targetName,
          fromScreen: call.args?.targetName ? call.args?.fromScreen : true
        });
        if (!captured?.ok) {
          return { ok: false, error: captured?.error || 'Could not capture open window.' };
        }

        // 2. Send captured image + edit instruction to local backend HTTP service
        let edited = null;
        if (backendUrl) {
          const resp = await fetch(`${backendUrl}/api/edit-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...call.args,
              inputPath: captured.inputPath,
              imageBase64: captured.imageBase64,
              mimeType: captured.mimeType || 'image/png',
              apiKey
            })
          });
          edited = await resp.json();
        } else {
          edited = await window.electronAPI.runWindowsTask('modify_desktop_image', {
            ...call.args,
            inputPath: captured.inputPath,
            imageBase64: captured.imageBase64,
            mimeType: captured.mimeType || 'image/png',
            apiKey
          });
        }

        if (edited?.ok) {
          // 3. Display UI preview immediately without interrupting Ganpat's live audio stream
          triggerGlossyRocketFx(true, 2600);
          showReactionEmoji('🎨', edited.modelUsed === 'local-image-processor' ? 'Filtered!' : 'AI Edited!', 3000);
          if (edited.previewDataUrl) {
            showImagePreview(
              edited.previewDataUrl,
              edited.outputPath,
              edited.modelUsed === 'local-image-processor' ? 'Local filter' : 'AI Edited'
            );
          }
          if (edited.message) {
            showToast(edited.message, edited.aiError ? 5200 : 3200, !edited.aiError);
          }
          // Omit giant base64 previewDataUrl when replying to Gemini Live WebSocket
          return {
            ok: true,
            inputPath: edited.inputPath,
            outputPath: edited.outputPath,
            modelUsed: edited.modelUsed,
            aiError: edited.aiError || undefined,
            effectsApplied: edited.effectsApplied,
            message: edited.message
          };
        }

        if (edited?.error) showToast(edited.error, 4000, false);
        return edited || { ok: false, error: 'Image edit failed.' };
      } catch (err) {
        showToast(err.message || 'Image edit failed.', 4000, false);
        return { ok: false, error: err.message || 'Image edit failed.' };
      }
    }

    if (!window.electronAPI?.runWindowsTask) {
      return { ok: false, error: 'Windows task bridge unavailable.' };
    }
    showThinkingEmoji(4000);
    if (call.name === 'read_screen_content') {
      triggerHandGesture('reading', 3.4, false);
    } else if (call.name === 'type_or_press_keys' || (call.name === 'vscode_edit_code' && !['open', 'open_file', 'open_folder', 'focus'].includes(String(call.args?.action || '').toLowerCase()))) {
      triggerHandGesture('typing', 3.2, false);
    } else if (call.name === 'open_file_or_folder' || call.name === 'open_in_vscode' || call.name === 'focus_window' || call.name === 'scroll_window') {
      triggerHandGesture('pointing', 2.4, false);
    }
    const result = await window.electronAPI.runWindowsTask(call.name, call.args);
    if (result?.ok) {
      triggerGlossyRocketFx(true, 2600);
      if (
        call.name !== 'read_screen_content' &&
        call.name !== 'type_or_press_keys' &&
        call.name !== 'vscode_edit_code' &&
        call.name !== 'open_file_or_folder' &&
        call.name !== 'open_in_vscode' &&
        call.name !== 'focus_window' &&
        call.name !== 'scroll_window'
      ) {
        triggerHandGesture('thumbup', 2.0, false);
      }
      const appIcon = resolveAppIconEmoji(call.name, call.args, result);
      if (appIcon) {
        turnHadExplicitEmoji = true;
        showReactionEmoji(appIcon.emoji, appIcon.label, 3400);
        result.appEmoji = appIcon.emoji;
        result.appLabel = appIcon.label;
      } else if (call.name === 'vscode_edit_code') {
        turnHadExplicitEmoji = true;
        showReactionEmoji('💻', 'VS Code Edited', 2800);
      } else if (call.name === 'take_screenshot') {
        showReactionEmoji('📸', 'Captured', 2800);
      }
      else if (call.name === 'list_or_find_files' || call.name === 'open_file_or_folder') {
        showReactionEmoji('🔍', 'Found!', 2600);
      } else if (call.name === 'read_or_copy_clipboard') {
        showReactionEmoji('📋', 'Clipboard', 2600);
      }

      if (result.message) {
        showToast(appIcon ? `${appIcon.emoji} ${result.message}` : result.message, 3200, true);
      }
    } else if (result?.error) {
      showToast(result.error, 4000, false);
    }
    return result;
  },
  onCameraChange: (active, stream) => {
    isCameraOn = Boolean(active);
    if (active && stream) {
      cameraPreview.srcObject = stream;
      cameraPreview.classList.remove('hidden');
    } else {
      cameraPreview.srcObject = null;
      cameraPreview.classList.add('hidden');
    }
    updateUiState();
  },
  onScreenShareChange: (active) => {
    screenIndicator.classList.toggle('active', active);
    screenIndicator.title = active ? 'Screen sharing active' : 'Screen sharing inactive';
  },
  onError: (message) => {
    showToast(message);
  }
});

async function handleConnectToggle() {
  if (isConnected || isConnecting) {
    stopSpeakingGestures();
    resetAudioPlaybackBuffer();
    geminiClient.setAvatarSpeaking(false);
    geminiClient.disconnect();
    if (head?.isStreaming) {
      head.streamStop();
    }
    isConnected = false;
    isConnecting = false;
    isSpeaking = false;
    isCameraOn = false;
    cameraPreview.srcObject = null;
    cameraPreview.classList.add('hidden');
    utteranceClockMs = 0;
    updateUiState();
    return;
  }

  const savedKey = (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
  if (!savedKey) {
    openApiModal();
    showToast('Enter your Gemini API key to connect.');
    return;
  }

  try {
    utteranceClockMs = 0;
    resetAudioPlaybackBuffer();
    if (head) {
      await head.streamStart(
        {
          lipsyncType: 'visemes',
          waitForAudioChunks: true
        },
        () => {
          isSpeaking = true;
          if (thinkingPauseTimer) {
            clearTimeout(thinkingPauseTimer);
            thinkingPauseTimer = null;
          }
          geminiClient.setAvatarSpeaking(true);
          if (pendingSpeechEmoji) {
            const nextEmoji = pendingSpeechEmoji;
            pendingSpeechEmoji = null;
            showReactionEmoji(nextEmoji.emoji, nextEmoji.label, 3000);
          }
          triggerGlossyRocketFx(true, 2600);
          startSpeakingGestures();
          updateUiState();
        },
        () => {
          isSpeaking = false;
          utteranceClockMs = 0;
          speechPeakRms = 0.08;
          if (!glossyTimer) {
            appEl.classList.remove('is-glossy');
          }
          stopSpeakingGestures();
          resetAudioPlaybackBuffer();
          geminiClient.setAvatarSpeaking(false);
          updateUiState();
        }
      );
    }

    await geminiClient.connect(savedKey, {
      memorySummary: formatChatMemoryForPrompt(),
      ownerName: currentModelConfig.ownerName || 'Pranav',
      screenIntervalMs: localPerfConfig.screenIntervalMs
    });
  } catch (err) {
    console.warn('[Renderer] Connect failed:', err?.message || err);
    resetAudioPlaybackBuffer();
    geminiClient.setAvatarSpeaking(false);
    if (head?.isStreaming) {
      head.streamStop();
    }
    isConnected = false;
    isConnecting = false;
    isSpeaking = false;
    updateUiState();
    showToast(err.message || 'Unable to connect to Gemini Live.');
  }
}

function openApiModal() {
  setPlusMenuOpen(false);
  apiKeyInput.value = localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  apiModalBackdrop.classList.remove('hidden');
  appEl.classList.add('is-modal-open');
  setMousePassThrough(false);
  setTimeout(() => apiKeyInput.focus(), 20);
}

function closeApiModal() {
  apiModalBackdrop.classList.add('hidden');
  appEl.classList.remove('is-modal-open');
}

async function startDragSession(event, captureTarget) {
  if (event.button !== 0) return;
  if (!apiModalBackdrop.classList.contains('hidden')) return;

  const myToken = ++dragToken;
  isDragging = true;
  dragStartScreenX = event.screenX;
  dragStartScreenY = event.screenY;
  dragStartBounds = null;
  dragCaptureEl = captureTarget;
  dragCapturePointerId = event.pointerId;
  appEl.classList.add('is-dragging');
  setMousePassThrough(false);

  try {
    captureTarget.setPointerCapture(event.pointerId);
  } catch {
    // Ignore capture errors
  }

  if (window.electronAPI?.getWindowBounds) {
    const bounds = await window.electronAPI.getWindowBounds();
    if (myToken === dragToken && isDragging && bounds) {
      dragStartBounds = bounds;
    }
  }
}

function setGestureBarOpen(open) {
  const shouldOpen = Boolean(open);
  gestureBar.classList.toggle('hidden', !shouldOpen);
  appEl.classList.toggle('is-gesture-open', shouldOpen);
  if (chkGestureBar) {
    chkGestureBar.checked = shouldOpen;
  }
  if (shouldOpen) {
    setMousePassThrough(false);
  }
}

async function handleChatSubmit(event) {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;

  isVoicePreviewInInput = false;
  chatForm.classList.remove('has-voice-echo');

  // Interrupt current speech if user sends a new typed prompt
  if (isSpeaking && head?.isStreaming) {
    utteranceClockMs = 0;
    speechPeakRms = 0.08;
    head.streamInterrupt();
  }

  chatPromptHistory.push(text);
  if (chatPromptHistory.length > 30) chatPromptHistory.shift();
  chatHistoryCursor = -1;
  appendChatMemory('user', text);
  chatInput.value = '';
  chatForm.classList.remove('has-text');
  setChatDrawerOpen(true);

  if (!isConnected) {
    const savedKey = (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
    if (!savedKey) {
      openApiModal();
      showToast('Enter your Gemini API key first.');
      return;
    }
    const queued = geminiClient.sendText(text);
    if (!isConnecting) {
      handleConnectToggle();
    }
    showToast('Connecting and sending your message...', 2400, true);
    showThinkingEmoji(5000);
    if (queued === false) {
      // Queue directly right after connect starts
      geminiClient.pendingTextQueue.push(text);
    }
    return;
  }

  const sent = geminiClient.sendText(text);
  if (sent) {
    showThinkingEmoji(5000);
  } else {
    showToast('Could not send message. Checking connection...');
  }
}

async function stepAutoFloat(now) {
  if (!isAutoFloating) return;

  const modalOpen = !apiModalBackdrop.classList.contains('hidden');
  const chatFocused = document.activeElement === chatInput;
  const hovered = appEl.classList.contains('is-hovered');

  if (!isDragging && !modalOpen && !chatFocused && !hovered && floatBounds && floatWorkArea) {
    const dt = lastFloatTimestamp ? Math.min(60, now - lastFloatTimestamp) : 40;
    if (dt >= 38) {
      const speedScale = dt / 16.67;

      floatPosX += floatVx * speedScale;
      floatPosY += floatVy * speedScale;

      const minX = floatWorkArea.x;
      const maxX = Math.max(minX, floatWorkArea.x + floatWorkArea.width - floatBounds.width);
      const minY = floatWorkArea.y;
      const maxY = Math.max(minY, floatWorkArea.y + floatWorkArea.height - floatBounds.height);

      if (floatPosX <= minX) {
        floatPosX = minX;
        floatVx = Math.abs(floatVx);
      } else if (floatPosX >= maxX) {
        floatPosX = maxX;
        floatVx = -Math.abs(floatVx);
      }

      if (floatPosY <= minY) {
        floatPosY = minY;
        floatVy = Math.abs(floatVy);
      } else if (floatPosY >= maxY) {
        floatPosY = maxY;
        floatVy = -Math.abs(floatVy);
      }

      const rx = Math.round(floatPosX);
      const ry = Math.round(floatPosY);
      if (rx !== lastFloatSentX || ry !== lastFloatSentY) {
        lastFloatSentX = rx;
        lastFloatSentY = ry;
        window.electronAPI?.setWindowPosition({
          x: rx,
          y: ry,
          width: floatBounds.width,
          height: floatBounds.height
        });
      }
      lastFloatTimestamp = now;
    }
  } else {
    lastFloatTimestamp = now;
  }

  floatRafId = requestAnimationFrame(stepAutoFloat);
}

async function setAutoFloating(enabled) {
  isAutoFloating = Boolean(enabled);
  if (chkFloatMode) {
    chkFloatMode.checked = isAutoFloating;
  }

  if (floatRafId !== null) {
    cancelAnimationFrame(floatRafId);
    floatRafId = null;
  }

  if (!isAutoFloating) return;

  const [bounds, workArea] = await Promise.all([
    window.electronAPI?.getWindowBounds?.(),
    window.electronAPI?.getScreenWorkArea?.()
  ]);

  if (!isAutoFloating || !bounds || !workArea) return;

  floatBounds = bounds;
  floatWorkArea = workArea;
  floatPosX = bounds.x;
  floatPosY = bounds.y;
  lastFloatTimestamp = performance.now();
  floatRafId = requestAnimationFrame(stepAutoFloat);
}

function registerEventListeners() {
  window.addEventListener('mousemove', (event) => {
    scheduleHoverUpdate(event.clientX, event.clientY);
  });

  document.addEventListener('mouseleave', () => {
    const plusOpen = plusMenu && !plusMenu.classList.contains('hidden');
    const drawerOpen = chatDrawer && !chatDrawer.classList.contains('hidden');
    if (
      !isDragging &&
      apiModalBackdrop.classList.contains('hidden') &&
      gestureBar.classList.contains('hidden') &&
      !plusOpen
    ) {
      appEl.classList.remove('is-hovered', 'is-avatar-hovered');
      setMousePassThrough(!drawerOpen && document.activeElement !== chatInput);
    }
  });

  // Drag window by clicking and dragging on the 3D avatar
  avatarContainer.addEventListener('pointerdown', (event) => {
    if (isPointInsideElement(event.clientX, event.clientY, controlPill)) return;
    if (!hitTestAvatar(event.clientX, event.clientY)) return;
    startDragSession(event, avatarContainer);
  });

  // Also allow dragging from empty space / status dot on the control pill
  controlPill.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    startDragSession(event, controlPill);
  });

  window.addEventListener('pointermove', (event) => {
    if (!isDragging || !dragStartBounds) return;
    const dx = event.screenX - dragStartScreenX;
    const dy = event.screenY - dragStartScreenY;
    const nextX = dragStartBounds.x + dx;
    const nextY = dragStartBounds.y + dy;

    floatPosX = nextX;
    floatPosY = nextY;

    window.electronAPI?.setWindowPosition({
      x: nextX,
      y: nextY,
      width: dragStartBounds.width,
      height: dragStartBounds.height
    });
  });

  const endDrag = async (event) => {
    if (!isDragging) return;
    dragToken += 1;
    isDragging = false;
    dragStartBounds = null;
    appEl.classList.remove('is-dragging');

    if (dragCaptureEl && dragCapturePointerId !== null) {
      try {
        dragCaptureEl.releasePointerCapture(dragCapturePointerId);
      } catch {
        // Ignore release errors
      }
    }
    dragCaptureEl = null;
    dragCapturePointerId = null;

    if (isAutoFloating && window.electronAPI?.getWindowBounds) {
      const bounds = await window.electronAPI.getWindowBounds();
      if (bounds) {
        floatBounds = bounds;
        floatPosX = bounds.x;
        floatPosY = bounds.y;
      }
    }

    if (event) {
      updateHoverState(event.clientX, event.clientY);
    }
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  btnConnect.addEventListener('click', handleConnectToggle);

  btnMic.addEventListener('click', () => toggleMuteState(false));
  btnBarMic?.addEventListener('click', () => toggleMuteState(false));

  let lastShortcutMuteMs = 0;
  const triggerShortcutMute = () => {
    const now = Date.now();
    if (now - lastShortcutMuteMs < 180) return;
    lastShortcutMuteMs = now;
    toggleMuteState(true);
  };

  const unsubscribeMicShortcut = window.electronAPI?.onToggleMicShortcut?.(() => {
    triggerShortcutMute();
  });

  const unsubscribeSleepShutdown = window.electronAPI?.onRequestSleepShutdown?.(() => {
    executeAppShutdown('Goodnight Pranav!');
  });

  const unsubscribeModelConfig = window.electronAPI?.onModelConfigUpdated?.((config) => {
    applyModelCustomization(config);
  });

  const syncModelConfigFromStore = async () => {
    try {
      const cfg = await window.electronAPI?.getModelConfig?.();
      if (!cfg) return;
      const mergedJson = JSON.stringify({ ...DEFAULT_MODEL_CONFIG, ...cfg });
      if (mergedJson !== lastAppliedModelConfigJson) {
        applyModelCustomization(cfg);
      }
    } catch {
      // Ignore sync error
    }
  };
  window.addEventListener('focus', syncModelConfigFromStore);
  modelSyncTimer = window.setInterval(syncModelConfigFromStore, 1100);

  const unsubscribeModelAction = window.electronAPI?.onModelAction?.((payload) => {
    if (payload?.gesture && hasRealAvatar) {
      triggerHandGesture(payload.gesture, 3.0, false);
    }
    if (payload?.action === 'greet') {
      const owner = (currentModelConfig.ownerName || 'Pranav').trim() || 'Pranav';
      triggerHandGesture('handup', 2.4, false);
      showReactionEmoji('👋', `Hello ${owner}`, 3200);
      triggerGlossyRocketFx(true, 2400);
      if (isConnected) {
        geminiClient.sendText(
          `[STARTUP GREETING]: Greet ${owner} immediately by saying ONLY this exact sentence once warmly: "Hello ${owner}, I am Ganpat, how I can help you?"`
        );
      } else {
        showToast(`Greeting preview: "Hello ${owner}, I am Ganpat, how I can help you?"`, 3200, true);
      }
    }
  });

  const handleShortcutKeydown = (event) => {
    const key = (event.key || '').toLowerCase();
    const hasModifier = event.ctrlKey || event.metaKey;
    if (!hasModifier || key !== 'm') return;

    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
    if (event.shiftKey || !isTyping) {
      event.preventDefault();
      triggerShortcutMute();
    }
  };
  window.addEventListener('keydown', handleShortcutKeydown);

  btnBarHide?.addEventListener('click', () => {
    setPlusMenuOpen(false);
    setModelHidden(!isModelHidden);
  });
  btnBarPlus?.addEventListener('click', (event) => {
    event.stopPropagation();
    setPlusMenuOpen(plusMenu?.classList.contains('hidden'));
  });
  btnMenuChat?.addEventListener('click', () => {
    setPlusMenuOpen(false);
    setChatDrawerOpen(chatDrawer?.classList.contains('hidden'));
  });
  btnCloseChatDrawer?.addEventListener('click', () => {
    setChatDrawerOpen(false);
  });
  btnClearChatDrawer?.addEventListener('click', () => {
    localStorage.removeItem(CHAT_MEMORY_STORAGE_KEY);
    userSpeechBuffer = '';
    turnTranscriptBuffer = '';
    renderChatDrawer();
    showToast('Chat cleared.', 1800, true);
  });
  btnMenuConnect?.addEventListener('click', () => {
    setPlusMenuOpen(false);
    handleConnectToggle();
  });
  btnMenuFloat?.addEventListener('click', () => {
    setPlusMenuOpen(false);
    setAutoFloating(!isAutoFloating);
  });
  btnMenuStudio?.addEventListener('click', async () => {
    setPlusMenuOpen(false);
    const res = await window.electronAPI?.openModelStudio?.();
    if (res?.ok) {
      showToast('Opened Model Studio web page in browser.', 2600, true);
    } else if (res?.error) {
      showToast(res.error);
    }
  });
  btnMenuShutdown?.addEventListener('click', () => {
    setPlusMenuOpen(false);
    executeAppShutdown('Goodbye Pranav!');
  });
  btnBarClose?.addEventListener('click', () => {
    if (chatInput.value.trim()) {
      chatInput.value = '';
      chatForm.classList.remove('has-text');
      chatInput.focus();
      return;
    }
    if (chatDrawer && !chatDrawer.classList.contains('hidden')) {
      setChatDrawerOpen(false);
      return;
    }
    setModelHidden(!isModelHidden);
  });
  barHomeHandle?.addEventListener('pointerdown', (event) => {
    startDragSession(event, barHomeHandle);
  });
  window.addEventListener('pointerdown', (event) => {
    if (
      plusMenu &&
      !plusMenu.classList.contains('hidden') &&
      !plusMenu.contains(event.target) &&
      !btnBarPlus?.contains(event.target)
    ) {
      setPlusMenuOpen(false);
    }
  });
  chkHideModel?.addEventListener('change', (e) => setModelHidden(e.target.checked));
  chkRgbGlow?.addEventListener('change', (e) => setRgbEnabled(e.target.checked));
  chkFloatMode?.addEventListener('change', (e) => setAutoFloating(e.target.checked));
  chkGestureBar?.addEventListener('change', (e) => {
    setGestureBarOpen(e.target.checked);
    if (e.target.checked) closeApiModal();
  });
  btnModalStudio?.addEventListener('click', async () => {
    closeApiModal();
    const res = await window.electronAPI?.openModelStudio?.();
    if (res?.ok) {
      showToast('Opened Model Studio web page in browser.', 2600, true);
    } else if (res?.error) {
      showToast(res.error);
    }
  });
  btnModalShutdown?.addEventListener('click', () => {
    closeApiModal();
    executeAppShutdown('Goodbye Pranav!');
  });
  btnCancelTimer?.addEventListener('click', clearCountdownTimer);

  const toggleCameraVision = async () => {
    if (!isConnected) {
      if (chkCameraMode) chkCameraMode.checked = false;
      showToast('Connect to Gemini Live first to use camera.', 2400);
      return;
    }
    try {
      const next = !isCameraOn;
      await geminiClient.setCameraEnabled(next);
      showReactionEmoji(next ? '📷' : '🖥️', next ? 'Camera ON' : 'Screen ON', 2400);
    } catch (err) {
      if (chkCameraMode) chkCameraMode.checked = isCameraOn;
      showToast(err.message || 'Could not access webcam.');
    }
  };
  btnBarCamera?.addEventListener('click', toggleCameraVision);
  chkCameraMode?.addEventListener('change', toggleCameraVision);

  gestureBar.addEventListener('click', (event) => {
    const button = event.target.closest('.gesture-btn');
    if (!button) return;
    const gestureName = button.dataset.gesture;
    if (!gestureName) return;

    if (!hasRealAvatar) {
      showToast('Hand gestures require a 3D rigged GLB avatar.', 2500);
      return;
    }

    triggerHandGesture(gestureName, 2.8, false);
    setGestureBarOpen(false);
  });

  chatForm.addEventListener('submit', handleChatSubmit);
  btnSendChat?.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    setMousePassThrough(false);
  });
  chatInput.addEventListener('input', () => {
    isVoicePreviewInInput = false;
    chatForm.classList.remove('has-voice-echo');
    chatForm.classList.toggle('has-text', chatInput.value.trim().length > 0);
  });

  chatInput.addEventListener('focus', () => {
    setMousePassThrough(false);
  });

  chatInput.addEventListener('blur', () => {
    if (!isDragging && apiModalBackdrop.classList.contains('hidden')) {
      setMousePassThrough(!appEl.classList.contains('is-hovered'));
    }
  });

  chatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      chatInput.blur();
      return;
    }
    if (event.key === 'ArrowUp' && chatPromptHistory.length > 0) {
      event.preventDefault();
      if (chatHistoryCursor === -1) {
        chatHistoryCursor = chatPromptHistory.length - 1;
      } else if (chatHistoryCursor > 0) {
        chatHistoryCursor -= 1;
      }
      chatInput.value = chatPromptHistory[chatHistoryCursor] || '';
      chatForm.classList.toggle('has-text', chatInput.value.trim().length > 0);
      return;
    }
    if (event.key === 'ArrowDown' && chatHistoryCursor !== -1) {
      event.preventDefault();
      if (chatHistoryCursor < chatPromptHistory.length - 1) {
        chatHistoryCursor += 1;
        chatInput.value = chatPromptHistory[chatHistoryCursor] || '';
      } else {
        chatHistoryCursor = -1;
        chatInput.value = '';
      }
      chatForm.classList.toggle('has-text', chatInput.value.trim().length > 0);
    }
  });

  btnClosePreview?.addEventListener('click', () => {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    imagePreviewCard?.classList.add('hidden');
  });

  btnOpenPreview?.addEventListener('click', () => {
    if (lastEditedImagePath && window.electronAPI?.runWindowsTask) {
      window.electronAPI.runWindowsTask('open_file_or_folder', { target: lastEditedImagePath });
    }
  });

  btnCloseCode?.addEventListener('click', () => {
    codePreviewCard?.classList.add('hidden');
  });

  btnCopyCode?.addEventListener('click', async () => {
    const codeText = codePreviewCode?.textContent || '';
    if (!codeText) return;
    try {
      if (window.electronAPI?.runWindowsTask) {
        await window.electronAPI.runWindowsTask('read_or_copy_clipboard', { action: 'copy', text: codeText });
      } else {
        await navigator.clipboard.writeText(codeText);
      }
      showToast('Code copied to clipboard!', 2200, true);
      showReactionEmoji('📋', 'Copied!', 2000);
    } catch {
      showToast('Failed to copy code.');
    }
  });

  btnSettings.addEventListener('click', openApiModal);
  btnBarSettings?.addEventListener('click', openApiModal);
  btnCloseModal.addEventListener('click', closeApiModal);

  apiModalBackdrop.addEventListener('click', (event) => {
    if (event.target === apiModalBackdrop) {
      closeApiModal();
    }
  });

  apiForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const key = apiKeyInput.value.trim();
    const prevKey = (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
    if (key) {
      localStorage.setItem(API_KEY_STORAGE_KEY, key);
      localStorage.removeItem('ganpat_live_model_v1');
    }
    closeApiModal();
    if (!key) {
      showToast('Settings updated.', 2000, true);
      return;
    }

    if (isConnected || isConnecting) {
      if (key !== prevKey) {
        await handleConnectToggle();
        await handleConnectToggle();
        showToast('Reconnected with updated API key!', 2600, true);
      } else {
        showToast('Settings saved.', 2000, true);
      }
    } else {
      showToast('API key saved! Connecting Ganpat...', 2600, true);
      await handleConnectToggle();
    }
  });

  btnClearKey.addEventListener('click', () => {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
    apiKeyInput.value = '';
    showToast('Saved API key cleared.', 2500);
  });

  btnClearMemory?.addEventListener('click', () => {
    localStorage.removeItem(CHAT_MEMORY_STORAGE_KEY);
    userSpeechBuffer = '';
    turnTranscriptBuffer = '';
    renderChatDrawer();
    showToast('Saved chat memory cleared.', 2500, true);
  });

  window.addEventListener('beforeunload', () => {
    unsubscribeMicShortcut?.();
    unsubscribeSleepShutdown?.();
    unsubscribeModelConfig?.();
    unsubscribeModelAction?.();
    window.removeEventListener('focus', syncModelConfigFromStore);
    if (modelSyncTimer !== null) {
      clearInterval(modelSyncTimer);
      modelSyncTimer = null;
    }
    window.removeEventListener('keydown', handleShortcutKeydown);
    flushPendingMemoryTurns();
    stopSpeakingGestures();
    if (hoverRafId !== null) {
      cancelAnimationFrame(hoverRafId);
    }
    if (fallbackRafId !== null) {
      cancelAnimationFrame(fallbackRafId);
    }
    if (floatRafId !== null) {
      cancelAnimationFrame(floatRafId);
    }
    geminiClient.disconnect();
    if (head) {
      head.dispose();
    }
  });
}

async function autoConnectOnStartup() {
  const savedKey = (localStorage.getItem(API_KEY_STORAGE_KEY) || '').trim();
  if (!savedKey) {
    showToast('Enter your Gemini API key in Settings to start J.A.R.V.I.S.', 4500, true);
    return;
  }

  // Wait up to ~15s across retries in case laptop Wi-Fi is still connecting at Windows startup
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    if (isConnected || isConnecting) return;
    await handleConnectToggle();
    if (isConnected) return;
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 3500));
    }
  }
}

async function bootstrap() {
  try {
    const savedModelCfg = await window.electronAPI?.getModelConfig?.();
    if (savedModelCfg) {
      currentModelConfig = { ...DEFAULT_MODEL_CONFIG, ...savedModelCfg };
      isRgbEnabled = Boolean(currentModelConfig.showRgbAura);
    }
  } catch {
    // Ignore model config load error
  }
  updateUiState();
  registerEventListeners();
  await initAvatar();
  applyModelCustomization(currentModelConfig);
  triggerDepthTransition('in');
  await autoConnectOnStartup();
}

bootstrap();
