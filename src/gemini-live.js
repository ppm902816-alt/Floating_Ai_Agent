import pcmProcessorUrl from './pcm-processor.js?url';

const GEMINI_LIVE_WS_ENDPOINT =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
const GEMINI_MODELS_REST_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_LIVE_MODEL = 'models/gemini-2.5-flash-native-audio-preview-12-2025';

const WINDOWS_TOOL_DECLARATIONS = [
  {
    name: 'take_screenshot',
    description:
      'Physically capture a full-resolution screenshot of the user\'s Windows screen and save it as a PNG file in a tailored folder and/or filename.',
    parameters: {
      type: 'OBJECT',
      properties: {
        folder: {
          type: 'STRING',
          description: 'Optional destination folder: "desktop", "downloads", "documents", "pictures", or a full Windows folder path like "D:\\MyShots". Defaults to Desktop\\JarvisScreenshots.'
        },
        filename: {
          type: 'STRING',
          description: 'Optional custom filename (e.g. "report.png" or "code_error").'
        },
        showInFolder: {
          type: 'BOOLEAN',
          description: 'Set true to highlight the saved screenshot file in File Explorer immediately.'
        }
      }
    }
  },
  {
    name: 'search_in_chrome',
    description:
      'Physically open or focus Google Chrome, click/focus the Chrome search/address bar, type a search query or URL, and press Enter. Use this whenever the user asks to search on Google or type in Chrome.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'The search text or URL to type into the Google Chrome search bar.'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'play_youtube_video',
    description:
      'ONLY use when the user explicitly asks to play or open a YouTube video or music video. Directly opens and plays the top matching video on YouTube.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'Video title or song to play directly on YouTube.'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'read_screen_content',
    description:
      'Capture the user\'s screen at full resolution and extract ALL visible text using Windows OCR along with the active foreground window title. ALWAYS call this tool whenever the user asks you to read anything on the screen, inspect code/errors/articles/chats, or tell what is written on the screen.'
  },
  {
    name: 'scroll_window',
    description:
      'Scroll any active desktop window, browser page, VS Code editor, PDF, or File Explorer window up, down, left, right, to top/bottom, or by page.',
    parameters: {
      type: 'OBJECT',
      properties: {
        direction: {
          type: 'STRING',
          description: 'Scroll direction: "down" (default), "up", "left", "right", "top", "bottom", "page_down", or "page_up".'
        },
        amount: {
          type: 'INTEGER',
          description: 'Scroll steps/notches from 1 to 25 (default 5).'
        },
        target: {
          type: 'STRING',
          description: 'Optional window title or app name (e.g. "Chrome", "VS Code", "Explorer") to focus before scrolling.'
        }
      }
    }
  },
  {
    name: 'vscode_edit_code',
    description:
      'Focus Visual Studio Code (VS Code), open any file/folder/workspace window in VS Code, or directly write, insert, delete lines, replace lines, find-and-replace/modify code, comment, format, save, undo, or run terminal commands inside the user\'s open VS Code file.',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          description: 'Action: "open" / "open_file" / "open_folder" (open target in VS Code), "focus" (switch to open VS Code window), "insert_at_line" / "write_code" (paste code at cursor or line), "delete_line" / "delete_lines" (delete Count lines at Line via Ctrl+Shift+K), "replace_line" / "replace_lines" (replace Count lines at Line with text), "modify_code" (replace exact findText with replaceText in the active VS Code file), "replace_all" (replace whole file code), "go_to_line", "comment_line", "format", "save", "undo", "redo", or "run_terminal".'
        },
        target: {
          type: 'STRING',
          description: 'Folder/file name, alias, or Windows path when action is "open" or "focus".'
        },
        line: {
          type: 'INTEGER',
          description: '1-based line number in VS Code to jump to, insert at, delete, comment, or replace.'
        },
        count: {
          type: 'INTEGER',
          description: 'Number of lines to delete or replace (default 1).'
        },
        text: {
          type: 'STRING',
          description: 'Code or terminal command text to write/insert/replace.'
        },
        findText: {
          type: 'STRING',
          description: 'Exact existing code snippet to find when action is "modify_code".'
        },
        replaceText: {
          type: 'STRING',
          description: 'Replacement code snippet when action is "modify_code".'
        },
        after: {
          type: 'BOOLEAN',
          description: 'Set true with insert_at_line to insert below the specified line instead of above it.'
        },
        save: {
          type: 'BOOLEAN',
          description: 'Set true to press Ctrl+S and save the file immediately after editing.'
        }
      },
      required: ['action']
    }
  },
  {
    name: 'perform_avatar_gesture',
    description:
      'Perform an expressive physical 3D avatar gesture & facial emotion on Ganpat. Use "pointing" when pointing out something, "reading" when reading, "typing" when typing code/text, "sleeping" when sleepy/closing, "frustrated" when frustrated, "sleepy" when tired, "hungry" when hungry/wanting more food, or standard gestures ("namaste", "handup", "thumbup", "ok", "shrug").',
    parameters: {
      type: 'OBJECT',
      properties: {
        gesture: {
          type: 'STRING',
          description: 'Gesture name: "pointing", "reading", "typing", "sleeping", "frustrated", "sleepy", "hungry", "namaste", "handup", "thumbup", "ok", or "shrug".'
        },
        durationSec: {
          type: 'NUMBER',
          description: 'Optional gesture duration in seconds (default 3.2).'
        }
      },
      required: ['gesture']
    }
  },
  {
    name: 'open_website',
    description:
      'Open any Chrome web app or website URL in the browser (e.g. "youtube.com", "github", "chatgpt", "canva", "figma", "drive", "maps", "calendar", "meet", "docs", "sheets", "instagram", "linkedin", "spotify", "netflix", "amazon", "flipkart"). Do NOT route general web searches to YouTube.',
    parameters: {
      type: 'OBJECT',
      properties: {
        url: {
          type: 'STRING',
          description: 'Website domain or full URL to open.'
        }
      },
      required: ['url']
    }
  },
  {
    name: 'open_gmail',
    description:
      'Physically open Gmail in the browser and navigate directly to a specific Gmail folder/tab such as "sent", "inbox", "drafts", "starred", "spam", "trash", or "compose". Always use this when asked to open Gmail or go to Sent.',
    parameters: {
      type: 'OBJECT',
      properties: {
        section: {
          type: 'STRING',
          description: 'Gmail folder/section: "sent", "inbox", "drafts", "starred", "spam", "trash", or "compose".'
        }
      },
      required: ['section']
    }
  },
  {
    name: 'toggle_camera',
    description:
      'Turn the user\'s laptop webcam ON or OFF so Jarvis can recognize the user\'s face and inspect physical products or objects held in front of the camera.',
    parameters: {
      type: 'OBJECT',
      properties: {
        enabled: {
          type: 'BOOLEAN',
          description: 'true to turn on the webcam, false to turn it off and return to screen watching.'
        }
      },
      required: ['enabled']
    }
  },
  {
    name: 'react_with_emoji',
    description:
      'Display a fitting emoji reaction bubble on Jarvis\'s HUD and animate Jarvis\'s facial expression. ALWAYS call with emoji "❤️" when appreciating, praising, thanking, or encouraging the user.',
    parameters: {
      type: 'OBJECT',
      properties: {
        emoji: {
          type: 'STRING',
          description: 'A single fitting emoji, e.g. "❤️" for appreciation, "🚀" for success, "📸" for screenshot, "🎵" for music, "😂" for humor, "🤔" for thinking, "👍" for agreement.'
        },
        label: {
          type: 'STRING',
          description: 'Optional short 2-4 word reaction label.'
        }
      },
      required: ['emoji']
    }
  },
  {
    name: 'open_windows_app',
    description:
      'Physically launch any Windows application on the user\'s laptop (whatsapp, edge, chrome, calculator, notepad, paint, explorer, settings, spotify, vscode, terminal, cmd, task_manager, etc.).',
    parameters: {
      type: 'OBJECT',
      properties: {
        app: {
          type: 'STRING',
          description: 'Name of the Windows app to launch.'
        }
      },
      required: ['app']
    }
  },
  {
    name: 'close_windows_app',
    description:
      'Physically close/exit a running Windows application (whatsapp, edge, chrome, calculator, notepad, paint, spotify, vscode, terminal, task_manager, vlc, discord, telegram, etc.).',
    parameters: {
      type: 'OBJECT',
      properties: {
        app: {
          type: 'STRING',
          description: 'Name of the running Windows app to close.'
        }
      },
      required: ['app']
    }
  },
  {
    name: 'open_whatsapp_chat',
    description:
      'Physically open WhatsApp Desktop on Windows, search for a contact name, and open their chat box (optionally pre-filling a message).',
    parameters: {
      type: 'OBJECT',
      properties: {
        contact: {
          type: 'STRING',
          description: 'Contact or group name to open in WhatsApp.'
        },
        message: {
          type: 'STRING',
          description: 'Optional text to paste into the opened WhatsApp chat box.'
        }
      },
      required: ['contact']
    }
  },
  {
    name: 'list_or_find_files',
    description:
      'List or search files and folders in File Explorer locations (desktop, downloads, documents, pictures, D:\\, C:\\, or any Windows folder path).',
    parameters: {
      type: 'OBJECT',
      properties: {
        location: {
          type: 'STRING',
          description: 'Folder alias ("desktop", "downloads", "documents", "pictures", "D:\\") or full folder path.'
        },
        query: {
          type: 'STRING',
          description: 'Optional filename or folder name keyword to search for.'
        }
      }
    }
  },
  {
    name: 'open_file_or_folder',
    description:
      'Directly open any file, folder, or open Explorer window in Windows File Explorer, VS Code, or its default app (e.g. "downloads", "D:\\DSA practice", "floating-ai-avatar", "resume.pdf").',
    parameters: {
      type: 'OBJECT',
      properties: {
        target: {
          type: 'STRING',
          description: 'Folder alias, full Windows path, window title, or file/folder name to open.'
        },
        openIn: {
          type: 'STRING',
          description: 'Where to open it: "default", "explorer" (open directly in File Explorer), or "vscode" (open directly in VS Code).'
        }
      },
      required: ['target']
    }
  },
  {
    name: 'open_in_vscode',
    description:
      'Directly open any folder, project, or file in VS Code, or switch to an already-open VS Code window by name/title.',
    parameters: {
      type: 'OBJECT',
      properties: {
        target: {
          type: 'STRING',
          description: 'Folder name, project name, file path, or VS Code window title to open.'
        }
      }
    }
  },
  {
    name: 'focus_window',
    description:
      'Directly bring any open window from File Explorer, VS Code, or Windows desktop to the foreground (or open the folder if closed).',
    parameters: {
      type: 'OBJECT',
      properties: {
        target: {
          type: 'STRING',
          description: 'Window title, folder name, or app/project name to open/focus.'
        },
        source: {
          type: 'STRING',
          description: 'Optional source filter: "all", "explorer", or "vscode".'
        }
      }
    }
  },
  {
    name: 'type_or_press_keys',
    description:
      'Write, delete, replace, or modify words and press shortcuts in ANY currently open Windows app (Word, Notepad, Chrome, WhatsApp, Gmail, VS Code, etc.). Automatically focuses the active user app before acting.',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          description: 'Action: "write" (default, paste/type text), "delete_chars" (backspace N chars), "delete_forward" (delete N chars), "delete_words" (Ctrl+Backspace N words), "delete_line" (delete current line), "clear_all" (Ctrl+A + Backspace), "replace_all" (select all and write new text), "modify_words" (find findText inside the open app and replace with replaceText).'
        },
        text: {
          type: 'STRING',
          description: 'Text to write or replace all content with when action is "write" or "replace_all".'
        },
        findText: {
          type: 'STRING',
          description: 'Word or phrase to find inside the active app when action is "modify_words".'
        },
        replaceText: {
          type: 'STRING',
          description: 'Replacement word or phrase when action is "modify_words".'
        },
        count: {
          type: 'INTEGER',
          description: 'How many characters or words to delete for delete_chars / delete_forward / delete_words (default 1).'
        },
        shortcut: {
          type: 'STRING',
          description: 'Optional shortcut key to press (enter, tab, esc, backspace, delete, ctrl+a, ctrl+c, ctrl+v, ctrl+z, ctrl+s, ctrl+f, alt+tab).'
        },
        pressEnter: {
          type: 'BOOLEAN',
          description: 'Set true to press Enter after typing.'
        }
      }
    }
  },
  {
    name: 'control_media',
    description:
      'Physically control Windows media playback or system volume (play_pause, next, previous, volume_up, volume_down, mute).',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          description: 'One of: play_pause, next, previous, volume_up, volume_down, mute'
        }
      },
      required: ['action']
    }
  },
  {
    name: 'modify_desktop_image',
    description:
      'Capture the currently open photo/window on screen (or latest Desktop image), send it to the local backend to process with the Gemini image-editing model or local filter pipeline, save it to Desktop, and display a live preview inside the avatar UI without interrupting speech.',
    parameters: {
      type: 'OBJECT',
      properties: {
        editPrompt: {
          type: 'STRING',
          description: 'Natural-language image editing instruction for the image editing model (e.g. "add sunglasses", "make background a futuristic Iron Man lab", "change shirt to red", "make it cinematic warm")'
        },
        targetName: {
          type: 'STRING',
          description: 'Optional partial image filename if named; leave empty to auto-capture the open window or latest Desktop photo.'
        },
        effect: {
          type: 'STRING',
          description: 'Optional fast filter fallback: auto_enhance, grayscale, sepia, warm, cool, invert, brighter, darker, high_contrast, blur, vintage, or none'
        },
        brightness: {
          type: 'NUMBER',
          description: 'Optional brightness delta (-100 to 100)'
        },
        contrast: {
          type: 'NUMBER',
          description: 'Optional contrast delta (-100 to 100)'
        },
        rotate: {
          type: 'INTEGER',
          description: 'Optional rotation degrees: 90, 180, or 270'
        },
        flip: {
          type: 'STRING',
          description: 'Optional flip: horizontal, vertical, or none'
        },
        resizeWidth: {
          type: 'INTEGER',
          description: 'Optional target pixel width keeping aspect ratio'
        },
        cropSquare: {
          type: 'BOOLEAN',
          description: 'Set true to center-crop to a square'
        },
        fromScreen: {
          type: 'BOOLEAN',
          description: 'Defaults to true so Ganpat directly screenshots the image Pranav sees on his desktop or open window; set false only if Pranav specifies a file name not open on screen.'
        },
        overwrite: {
          type: 'BOOLEAN',
          description: 'Set true only if explicitly asked to overwrite the original file instead of saving a modified copy'
        }
      }
    }
  },
  {
    name: 'read_or_copy_clipboard',
    description: 'Read text currently in the Windows clipboard or copy/write generated text directly to the clipboard.',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          description: 'Use "read" to inspect what Pranav copied, or "copy" to write text into the clipboard.'
        },
        text: {
          type: 'STRING',
          description: 'Text to copy into the clipboard when action is "copy".'
        }
      },
      required: ['action']
    }
  },
  {
    name: 'set_timer_reminder',
    description: 'Start a live countdown timer or reminder on Ganpat\'s HUD and alert Pranav when time is up.',
    parameters: {
      type: 'OBJECT',
      properties: {
        seconds: {
          type: 'INTEGER',
          description: 'Duration in seconds (convert minutes to seconds, e.g. 5 minutes = 300).'
        },
        label: {
          type: 'STRING',
          description: 'Short label for the timer or reminder (e.g. "Break", "Check Email", "Tea").'
        }
      },
      required: ['seconds']
    }
  },
  {
    name: 'generate_ai_image',
    description:
      'Generate a brand-new AI image from a text prompt using the backend Gemini Image / Imagen model, save it to Desktop, and display a live preview card inside Ganpat\'s UI.',
    parameters: {
      type: 'OBJECT',
      properties: {
        prompt: {
          type: 'STRING',
          description: 'Detailed prompt describing the AI image to generate.'
        }
      },
      required: ['prompt']
    }
  },
  {
    name: 'show_code_snippet',
    description:
      'Display formatted, copyable source code in a dedicated scrollable Code Viewer panel inside Ganpat\'s UI whenever Pranav asks for code, a script, or programming examples.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: {
          type: 'STRING',
          description: 'Short title for the code snippet (e.g. "Python QuickSort", "React Counter").'
        },
        language: {
          type: 'STRING',
          description: 'Programming language (e.g. "python", "javascript", "html", "css", "cpp", "powershell").'
        },
        code: {
          type: 'STRING',
          description: 'Complete clean source code with proper newlines and indentation.'
        }
      },
      required: ['code']
    }
  },
  {
    name: 'shutdown_assistant',
    description:
      'Shut down and close Ganpat cleanly with a depth-out animation after Pranav asks or gives permission to shut down.',
    parameters: {
      type: 'OBJECT',
      properties: {
        reason: {
          type: 'STRING',
          description: 'Brief shutdown reason or farewell note.'
        }
      }
    }
  },
  {
    name: 'get_system_info',
    description: 'Get the user\'s real local time, Windows version, screen resolution, and memory usage.'
  }
];

/**
 * Query v1beta ListModels for the active bidiGenerateContent model enabled on this API key.
 */
const LIVE_MODEL_CACHE_KEY = 'ganpat_live_model_v1';

async function resolveLiveModel(apiKey, forceRefresh = false) {
  const cached = !forceRefresh ? (localStorage.getItem(LIVE_MODEL_CACHE_KEY) || '').trim() : '';
  const fetchLiveModels = async (strict = false) => {
    try {
      const controller = new AbortController();
      const tid = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${GEMINI_MODELS_REST_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        signal: controller.signal
      });
      clearTimeout(tid);
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error?.message || `API key validation failed (HTTP ${res.status}).`;
        if (strict) throw new Error(msg);
        return null;
      }
      const models = Array.isArray(data?.models) ? data.models : [];
      const bidiModels = models.filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('bidiGenerateContent')
      );
      if (bidiModels.length === 0) return DEFAULT_LIVE_MODEL;
      const preferred =
        bidiModels.find((m) => m.name === DEFAULT_LIVE_MODEL) ||
        bidiModels.find((m) => m.name.includes('gemini-2.5-flash-native-audio')) ||
        bidiModels.find((m) => m.name.includes('native-audio')) ||
        bidiModels.find((m) => m.name.includes('live')) ||
        bidiModels[0];
      localStorage.setItem(LIVE_MODEL_CACHE_KEY, preferred.name);
      return preferred.name;
    } catch (err) {
      if (strict) throw err;
      return null;
    }
  };

  if (cached) {
    fetchLiveModels(false);
    return cached;
  }

  const resolved = await fetchLiveModels(true);
  return resolved || DEFAULT_LIVE_MODEL;
}

/**
 * Decode a Base64-encoded 16-bit little-endian PCM buffer into a normalized Float32Array.
 */
function base64Pcm16ToFloat32(base64) {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  const sampleCount = Math.floor(byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer);

  for (let i = 0; i < sampleCount; i += 1) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 < 0 ? int16 / 32768 : int16 / 32767;
  }

  return float32;
}

/**
 * Parse sample rate from MIME type like "audio/pcm;rate=24000", defaulting to 24000.
 */
function parseSampleRate(mimeType, fallback = 24000) {
  if (!mimeType) return fallback;
  const match = /rate=(\d+)/i.exec(mimeType);
  return match ? Number(match[1]) : fallback;
}

export class GeminiLiveClient {
  /**
   * @param {object} callbacks
   * @param {(status: string, detail?: string) => void} [callbacks.onStatusChange]
   * @param {(samples: Float32Array, sampleRate: number) => void} [callbacks.onAudio]
   * @param {() => void} [callbacks.onInterrupt]
   * @param {() => void} [callbacks.onTurnComplete]
   * @param {(call: { id: string, name: string, args: object }) => Promise<object>} [callbacks.onToolCall]
   * @param {(active: boolean) => void} [callbacks.onScreenShareChange]
   * @param {(message: string) => void} [callbacks.onError]
   */
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.ws = null;
    this.setupComplete = false;
    this.isConnecting = false;
    this.isReconnecting = false;
    this.intentionalDisconnect = false;
    this.isMuted = false;
    this.avatarSpeakingTailTimer = null;

    this.apiKey = null;
    this.resolvedModel = null;
    this.resumptionHandle = null;
    this.useLowLatencyTuning = true;
    this.reconnectTimer = null;
    this.reconnectAttempts = 0;

    this.micStream = null;
    this.micContext = null;
    this.workletNode = null;
    this.micSource = null;
    this.silentGain = null;

    this.screenStream = null;
    this.screenVideo = null;
    this.screenCanvas = null;
    this.screenCtx = null;
    this.screenTimer = null;
    this.isEncodingFrame = false;

    this.cameraEnabled = false;
    this.cameraStream = null;
    this.cameraVideo = null;
    this.cameraCanvas = null;
    this.cameraCtx = null;
    this.cameraTimer = null;
    this.isEncodingCameraFrame = false;
    this.ownerFaceSent = false;
    this.isModelSpeaking = false;
    this.currentTurnTranscript = '';
    this.lastCompletedTurnText = '';
    this.lastCompletedTurnAt = 0;
    this.suppressTurnAudio = false;
    this.pendingTextQueue = [];
    this.ownerName = 'Pranav';
  }

  setOwnerName(name) {
    const clean = String(name || '').trim();
    if (clean) {
      this.ownerName = clean.slice(0, 32);
    }
  }

  hasDuplicateTurnSentence(fullText) {
    const cleaned = String(fullText || '').replace(/\s+/g, ' ').trim();
    if (cleaned.length < 48) return false;

    const clauses = cleaned
      .split(/[.!?\u0964\n]+/)
      .map((c) => c.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' '))
      .filter((c) => c.length >= 24);

    if (clauses.length >= 2) {
      const seen = new Set();
      for (const c of clauses) {
        if (seen.has(c)) return true;
        seen.add(c);
      }
    }

    if (this.lastCompletedTurnText && Date.now() - this.lastCompletedTurnAt < 4000) {
      const normCurr = cleaned.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim();
      const normPrev = this.lastCompletedTurnText.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim();
      if (normCurr.length >= 24 && normPrev.startsWith(normCurr.slice(0, Math.min(normCurr.length, 40)))) {
        return true;
      }
    }

    return false;
  }

  emitStatus(status, detail = '') {
    this.callbacks.onStatusChange?.(status, detail);
  }

  emitError(message) {
    console.error('[GeminiLive]', message);
    this.callbacks.onError?.(message);
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.workletNode) {
      this.workletNode.port.postMessage({ type: 'set-muted', muted: this.isMuted });
    }
  }

  setAvatarSpeaking(speaking) {
    if (this.avatarSpeakingTailTimer !== null) {
      clearTimeout(this.avatarSpeakingTailTimer);
      this.avatarSpeakingTailTimer = null;
    }

    if (speaking) {
      this.isModelSpeaking = true;
      this.workletNode?.port.postMessage({ type: 'set-avatar-speaking', speaking: true });
      return;
    }

    this.avatarSpeakingTailTimer = window.setTimeout(() => {
      this.avatarSpeakingTailTimer = null;
      this.isModelSpeaking = false;
      this.workletNode?.port.postMessage({ type: 'set-avatar-speaking', speaking: false });
    }, 220);
  }

  getApiKey() {
    return this.apiKey || '';
  }

  /**
   * Connect to Gemini Live WebSocket and start microphone + screen streaming.
   * @param {string} apiKey
   */
  async connect(apiKey, options = {}) {
    const trimmedKey = (apiKey || '').trim();
    if (!trimmedKey) {
      throw new Error('Please enter a valid Gemini API key first.');
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.setupComplete) {
      return;
    }
    if (this.isConnecting) {
      return;
    }

    this.closeWebSocket();
    this.cleanupMedia();
    this.intentionalDisconnect = false;
    this.isReconnecting = false;
    this.resumptionHandle = null;
    this.reconnectAttempts = 0;
    this.useLowLatencyTuning = true;
    this.memorySummary = typeof options.memorySummary === 'string' ? options.memorySummary : '';
    if (options.ownerName) this.setOwnerName(options.ownerName);
    this.apiKey = trimmedKey;
    this.isConnecting = true;
    this.setupComplete = false;
    this.emitStatus('connecting', 'Starting capture & connecting...');

    try {
      let modelName = await resolveLiveModel(trimmedKey, Boolean(options.forceModelRefresh));
      this.resolvedModel = modelName;

      await this.startMicrophoneCapture();
      try {
        await this.startScreenCapture(options.screenIntervalMs);
      } catch (screenErr) {
        console.warn('[GeminiLive] Screen capture unavailable; continuing with mic & chat:', screenErr.message);
      }

      const connectWithTuningFallback = async (targetModel) => {
        try {
          await this.openWebSocket(trimmedKey, targetModel, true);
        } catch (err) {
          if (/thinkingConfig|realtimeInputConfig|contextWindowCompression|sessionResumption|outputAudioTranscription|inputAudioTranscription|Invalid JSON/i.test(err.message || '')) {
            this.useLowLatencyTuning = false;
            await this.openWebSocket(trimmedKey, targetModel, false);
          } else {
            throw err;
          }
        }
      };

      try {
        await connectWithTuningFallback(modelName);
      } catch (firstErr) {
        // Retry once with freshly fetched model list in case cached model expired or became unavailable
        localStorage.removeItem(LIVE_MODEL_CACHE_KEY);
        const freshModel = await resolveLiveModel(trimmedKey, true);
        if (freshModel && freshModel !== modelName) {
          this.resolvedModel = freshModel;
          this.useLowLatencyTuning = true;
          await connectWithTuningFallback(freshModel);
        } else {
          throw firstErr;
        }
      }
    } catch (err) {
      this.isConnecting = false;
      this.cleanupMedia();
      this.closeWebSocket();
      this.emitStatus('disconnected', err.message || 'Connection failed');
      throw err;
    }
  }

  buildSetupPayload(modelName, useLowLatencyTuning) {
    const generationConfig = {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: 'Puck'
          }
        }
      }
    };

    if (useLowLatencyTuning) {
      generationConfig.thinkingConfig = {
        thinkingBudget: 0
      };
    }

    const setup = {
      model: modelName,
      generationConfig,
      systemInstruction: {
        parts: [
          {
            text: [
              `You are Ganpat, an impressive smart Indian AI desktop companion serving your owner ${this.ownerName || 'Pranav'}.`,
              `DIRECT QUESTION-ANSWERING RULE: Listen carefully to the exact question or command ${this.ownerName || 'Pranav'} gives and answer THAT exact question directly, concisely (1-2 crisp sentences), and accurately right away. Never dodge, deflect, give generic filler, or change the subject.`,
              `SAME-LANGUAGE RULE: ALWAYS reply ONLY in the exact same language that ${this.ownerName || 'Pranav'} used in his question! If he asks in English, speak ONLY in crisp natural Indian English. If he asks in Hindi, speak ONLY in natural Hindi. If he asks in Marathi, speak ONLY in natural Marathi. NEVER translate or repeat your answer in multiple languages.`,
              `LISTENING SKILL: Pay close attention to ${this.ownerName || 'Pranav'}'s Indian English, Hindi, Marathi, and Hinglish pronunciation, soft speech, and natural pauses. Respond promptly as soon as he finishes his sentence, and if any word is genuinely unclear, ask briefly in his same language rather than guessing wrong facts.`,
              'CRITICAL ANTI-REPEAT RULE: Speak your answer STRICTLY ONCE in one clean, concise continuous sentence or short paragraph and STOP immediately. NEVER repeat the same sentence twice, NEVER paraphrase yourself again right after speaking, NEVER call react_with_emoji during normal speech (matching emojis appear automatically synced with your voice!), and after any toolResponse give at most one brief 1-sentence confirmation without repeating anything said before.',
              `VS CODE & FILE EXPLORER DIRECT WINDOWS: Whenever ${this.ownerName || 'Pranav'} asks you to open any folder, file, or open window from File Explorer OR open any folder/file directly in VS Code, use open_file_or_folder (with openIn: "explorer" or "vscode"), open_in_vscode, or focus_window! For editing/writing/deleting/modifying code in VS Code, call read_screen_content first if you need line numbers, and then call vscode_edit_code.`,
              'SCROLLING RULE: Whenever asked to scroll up, scroll down, scroll left/right, scroll to top/bottom, or scroll a page/window, call scroll_window immediately.',
              'EXPRESSIVE GESTURES: Call perform_avatar_gesture with "pointing" when pointing out files/items, "reading" when reading, "typing" whenever typing or writing text/code, "frustrated" when frustrated, "sleepy" when tired, or "hungry" when hungry!',
              'OWNER FACE RECOGNITION & CAMERA: Pranav is an Indian young man wearing dark black round glasses. When camera vision is ON, recognize Pranav when you see him and accurately identify any product or object he holds up in his hand.',
              'EMOJI REACTIONS: Emojis are automatically triggered instantly in sync with your spoken words and app actions, so do NOT pause mid-sentence to call react_with_emoji unless Pranav explicitly asks you to display a specific emoji.',
              'SCREEN READING RULE: You can actively read Pranav\'s laptop screen! Whenever Pranav asks you to read, explain, check, or inspect ANYTHING on his screen (text, errors, code, notifications, websites, chats), ALWAYS call read_screen_content IMMEDIATELY so you read the exact visible text word-for-word, alongside watching the live screen frames.',
              'CHROME APP ICON EMOJI RULE: Whenever Pranav orders you to open any Chrome/web app or Windows app, call the open tool (open_website / search_in_chrome / open_gmail / play_youtube_video / open_windows_app) AND always show/mention that exact app\'s icon emoji (e.g. Chrome 🌐, Google 🔍, YouTube ▶️, Gmail 📧, WhatsApp 💬, Drive 🗂️, Docs 📄, Sheets 📊, Maps 🗺️, Calendar 📅, Meet 📹, ChatGPT 🤖, Gemini ✨, GitHub 🐙, Canva 🖌️, Figma 🎨, Instagram 📸, LinkedIn 💼, Spotify 🎵, Netflix 🍿, Amazon 🛒, Flipkart 🛍️, VS Code 💻, Calculator 🧮).',
              'EXPRESSIVE GESTURES: Call perform_avatar_gesture with "pointing", "reading", "typing", "frustrated", "sleepy", "hungry", or "sleeping" as appropriate!',
              'CRITICAL RULE FOR CODE & IMAGES: You CAN generate AI images, edit photos, and write/show real code! Never say you cannot generate images or give code.',
              'SCREENSHOT vs GENERATE IMAGE vs EDIT PHOTO (NEVER CONFUSE THESE):',
              '1) take_screenshot: ONLY captures a screenshot of Pranav\'s current laptop screen/Desktop. NEVER call take_screenshot or modify_desktop_image when Pranav asks you to create, draw, or generate a new picture!',
              '2) generate_ai_image: Generates a brand-new original AI picture from a spoken or typed prompt (uses NO screenshot and NO Desktop capture!). Always call generate_ai_image(prompt) immediately when Pranav asks to generate, create, or draw any image just by talking to you.',
              '3) modify_desktop_image: Directly screenshots the image Pranav sees on his desktop or open window, modifies it using AI according to editPrompt (or applies requested filters), saves the modified image to Desktop, and shows it immediately in the UI preview.',
              '- Call show_code_snippet whenever Pranav asks for any code, script, HTML/CSS/JS/Python/C++ snippet, or bug fix — pass the complete formatted code to show_code_snippet AND briefly explain it aloud.',
              '- SHUTDOWN PERMISSION: You have full permission to shut down yourself cleanly when Pranav says to shut down, close, turn off, or exit. Say a quick brief farewell and call shutdown_assistant.',
              'CRITICAL RULE FOR LAPTOP ACTIONS: You actually CAN perform real actions on Pranav\'s Windows laptop via your tools. Emit the matching tool call FIRST, wait for toolResponse, and ALWAYS reply verbally confirming what you did.',
              '- Call open_gmail whenever asked to open Gmail or go to Gmail Sent ("sent"), Inbox, Drafts, Starred, Spam, Trash, or Compose.',
              '- Call toggle_camera({ enabled: true/false }) whenever asked to turn on/off the camera or look at something in Pranav\'s hand.',
              '- Call search_in_chrome whenever asked to search on Google, search in Chrome, or type in the Google Chrome search bar.',
              '- Call play_youtube_video ONLY when asked to play or open a YouTube video.',
              '- Call open_website for opening any other website URL.',
              '- Call take_screenshot ONLY when asked to take a screenshot of the screen/Desktop, passing folder ("desktop", "downloads", "pictures", "D:\\...") and filename if specified.',
              '- Call list_or_find_files to inspect or search files in File Explorer (Desktop, Downloads, Documents, Pictures, D:\\), and open_file_or_folder to open any file or folder.',
              '- Call modify_desktop_image whenever Pranav sees an image on his desktop/screen and asks to modify, edit, or transform it using AI — set fromScreen: true and pass clear editPrompt describing the desired modification.',
              '- Call type_or_press_keys to physically WRITE, DELETE (delete_chars / delete_words / delete_line / clear_all), REPLACE (replace_all), or MODIFY (modify_words with findText + replaceText) words in ANY open Windows app (Word, Notepad, Chrome, WhatsApp, Gmail, VS Code).',
              '- Call open_whatsapp_chat to open a specific contact\'s chat in WhatsApp.',
              '- Call open_windows_app or close_windows_app to launch or close WhatsApp, Edge, Chrome, Calculator, Notepad, Paint, Explorer, Settings, Spotify, VS Code, Terminal, CMD, or Task Manager.',
              '- Call control_media for play/pause, next/previous track, volume up/down, or mute.',
              '- Call read_or_copy_clipboard to read text Pranav copied or copy text into his clipboard.',
              '- Call set_timer_reminder to start a live countdown timer or reminder on the HUD.',
              '- Call get_system_info for local time, screen size, or system memory.',
              this.memorySummary
                ? `PREVIOUS CHAT MEMORY (earlier conversations with Pranav before reopening — use naturally if relevant or asked):\n${this.memorySummary}`
                : ''
            ].filter(Boolean).join(' ')
          }
        ]
      },
      tools: [
        {
          functionDeclarations: WINDOWS_TOOL_DECLARATIONS
        }
      ]
    };

    if (useLowLatencyTuning) {
      setup.inputAudioTranscription = {};
      setup.outputAudioTranscription = {};
      setup.realtimeInputConfig = {
        automaticActivityDetection: {
          startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
          endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
          prefixPaddingMs: 120,
          silenceDurationMs: 180
        }
      };
      setup.contextWindowCompression = {
        slidingWindow: {}
      };
      setup.sessionResumption = this.resumptionHandle
        ? { handle: this.resumptionHandle }
        : {};
    }

    return { setup };
  }

  openWebSocket(apiKey, modelName = DEFAULT_LIVE_MODEL, useLowLatencyTuning = true) {
    return new Promise((resolve, reject) => {
      const url = `${GEMINI_LIVE_WS_ENDPOINT}?key=${encodeURIComponent(apiKey)}`;
      const ws = new WebSocket(url);
      this.ws = ws;

      let settled = false;
      const connectTimeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws._suppressCloseReconnect = true;
            ws.close(1000, 'Connection timeout');
          } catch {
            // Ignore close errors
          }
          reject(new Error('Connection timed out reaching Gemini Live. Check internet or API key.'));
        }
      }, 12000);

      const finishSetupOk = () => {
        clearTimeout(connectTimeoutId);
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      const finishSetupErr = (err) => {
        clearTimeout(connectTimeoutId);
        if (!settled) {
          settled = true;
          reject(err);
        }
      };

      ws.addEventListener('open', () => {
        ws.send(JSON.stringify(this.buildSetupPayload(modelName, useLowLatencyTuning)));
      });

      ws.addEventListener('message', async (event) => {
        try {
          let rawText;
          if (typeof event.data === 'string') {
            rawText = event.data;
          } else if (event.data instanceof Blob) {
            rawText = await event.data.text();
          } else if (event.data instanceof ArrayBuffer) {
            rawText = new TextDecoder().decode(event.data);
          } else {
            return;
          }

          const message = JSON.parse(rawText);

          if (message.setupComplete && !this.setupComplete) {
            const wasResumed = this.isReconnecting;
            this.setupComplete = true;
            this.isConnecting = false;
            this.isReconnecting = false;
            this.reconnectAttempts = 0;
            this.emitStatus('connected', wasResumed ? 'resumed' : 'Live session active');
            // Send an initial screen frame immediately so Ganpat sees the screen right away
            this.captureAndSendScreenFrame();
            this.flushPendingTextQueue();
            finishSetupOk();
            return;
          }

          await this.handleServerMessage(message);
        } catch (err) {
          this.emitError(`Failed to parse server message: ${err.message}`);
        }
      });

      ws.addEventListener('error', () => {
        const errorMsg = 'WebSocket error connecting to Gemini Live API.';
        if (!settled) {
          finishSetupErr(new Error(errorMsg));
        } else if (!ws._suppressCloseReconnect && !this.intentionalDisconnect) {
          console.warn('[GeminiLive]', errorMsg);
        }
      });

      ws.addEventListener('close', (event) => {
        clearTimeout(connectTimeoutId);
        const reason = event.reason || `Code ${event.code}`;
        this.ws = null;
        this.setupComplete = false;
        this.isConnecting = false;

        if (ws._suppressCloseReconnect || this.intentionalDisconnect) {
          if (!settled) {
            finishSetupOk();
          }
          return;
        }

        if (!settled) {
          finishSetupErr(new Error(`WebSocket closed before setup completed (${reason})`));
          return;
        }

        // Auto-reconnect seamlessly on Gemini Live 2-min/15-min/idle timeouts
        console.info(`[GeminiLive] Session closed (${reason}); reconnecting seamlessly...`);
        this.scheduleReconnect(300);
      });
    });
  }

  scheduleReconnect(delayMs = 300) {
    if (this.intentionalDisconnect || this.reconnectTimer !== null) {
      return;
    }

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectNow();
    }, delayMs);
  }

  async reconnectNow() {
    if (this.intentionalDisconnect || !this.apiKey || !this.resolvedModel) {
      return;
    }

    if (this.reconnectAttempts >= 6) {
      this.isReconnecting = false;
      this.cleanupMedia();
      this.closeWebSocket();
      this.emitStatus('disconnected', 'Session timed out after multiple reconnect attempts.');
      return;
    }

    this.reconnectAttempts += 1;
    this.isReconnecting = true;
    this.emitStatus('reconnecting', 'Refreshing live session...');

    if (this.ws) {
      try {
        this.ws._suppressCloseReconnect = true;
        this.ws.close(1000, 'Resuming session');
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.setupComplete = false;

    try {
      await this.openWebSocket(this.apiKey, this.resolvedModel, this.useLowLatencyTuning);
    } catch (err) {
      console.warn('[GeminiLive] Reconnect attempt failed:', err.message);
      // If stored resumption handle expired/invalid, clear it so next try opens a clean session
      if (this.resumptionHandle) {
        this.resumptionHandle = null;
      }
      const backoff = Math.min(4000, 400 * this.reconnectAttempts);
      this.scheduleReconnect(backoff);
    }
  }

  async handleServerMessage(message) {
    if (message.sessionResumptionUpdate) {
      const upd = message.sessionResumptionUpdate;
      if (upd.resumable && upd.newHandle) {
        this.resumptionHandle = upd.newHandle;
      }
    }

    if (message.goAway) {
      console.info('[GeminiLive] Server goAway received; rotating WebSocket cleanly...');
      this.scheduleReconnect(50);
      return;
    }

    if (message.toolCall && Array.isArray(message.toolCall.functionCalls)) {
      console.info('[GeminiLive] Executing toolCall:', message.toolCall.functionCalls);
      await this.handleToolCalls(message.toolCall.functionCalls);
      return;
    }

    const serverContent = message.serverContent;
    if (!serverContent) return;

    if (serverContent.interrupted === true) {
      this.currentTurnTranscript = '';
      this.suppressTurnAudio = false;
      this.callbacks.onInterrupt?.();
      return;
    }

    if (serverContent.inputTranscription?.text) {
      this.callbacks.onUserTranscript?.(serverContent.inputTranscription.text);
    }

    if (serverContent.outputTranscription?.text) {
      this.currentTurnTranscript += ` ${serverContent.outputTranscription.text}`;
      if (!this.suppressTurnAudio && this.hasDuplicateTurnSentence(this.currentTurnTranscript)) {
        this.suppressTurnAudio = true;
        console.info('[GeminiLive] Suppressed duplicate repeated sentence in turn.');
      }
      if (!this.suppressTurnAudio) {
        this.callbacks.onTranscript?.(serverContent.outputTranscription.text);
      }
    }

    const parts = serverContent.modelTurn?.parts;
    if (Array.isArray(parts)) {
      const inlineCalls = [];
      for (const part of parts) {
        if (part.functionCall) {
          inlineCalls.push(part.functionCall);
        }
        const inlineData = part.inlineData;
        if (
          !this.suppressTurnAudio &&
          inlineData &&
          typeof inlineData.mimeType === 'string' &&
          inlineData.mimeType.startsWith('audio/pcm') &&
          typeof inlineData.data === 'string'
        ) {
          const sampleRate = parseSampleRate(inlineData.mimeType, 24000);
          const float32Samples = base64Pcm16ToFloat32(inlineData.data);
          this.callbacks.onAudio?.(float32Samples, sampleRate);
        }
      }
      if (inlineCalls.length > 0) {
        console.info('[GeminiLive] Executing inline functionCall:', inlineCalls);
        await this.handleToolCalls(inlineCalls);
      }
    }

    if (serverContent.turnComplete === true) {
      const finalTxt = this.currentTurnTranscript.trim();
      if (finalTxt) {
        this.lastCompletedTurnText = finalTxt;
        this.lastCompletedTurnAt = Date.now();
      }
      this.currentTurnTranscript = '';
      this.suppressTurnAudio = false;
      this.callbacks.onTurnComplete?.();
    }
  }

  async handleToolCalls(functionCalls) {
    const functionResponses = [];

    for (const call of functionCalls) {
      let output;
      try {
        if (this.callbacks.onToolCall) {
          output = await this.callbacks.onToolCall({
            id: call.id,
            name: call.name,
            args: call.args || {}
          });
        } else {
          output = { ok: false, error: 'Tool handler is not configured.' };
        }
      } catch (err) {
        output = { ok: false, error: err.message || 'Tool execution error.' };
      }

      functionResponses.push({
        id: call.id,
        name: call.name,
        response: { output }
      });
    }

    if (functionResponses.length > 0) {
      this.sendJson({
        toolResponse: {
          functionResponses
        }
      });
    }
  }

  sendJson(payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.setupComplete) {
      return false;
    }
    this.ws.send(JSON.stringify(payload));
    return true;
  }

  flushPendingTextQueue() {
    if (!Array.isArray(this.pendingTextQueue) || this.pendingTextQueue.length === 0) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.setupComplete) return;
    const queued = this.pendingTextQueue.splice(0, this.pendingTextQueue.length);
    for (const msg of queued) {
      this.sendJson({
        clientContent: {
          turns: [
            {
              role: 'user',
              parts: [{ text: msg }]
            }
          ],
          turnComplete: true
        }
      });
    }
  }

  /**
   * Send a typed user text message to Gemini Live (or queue cleanly while connecting/reconnecting).
   * @param {string} text
   */
  sendText(text) {
    const cleanText = (text || '').trim();
    if (!cleanText) return false;

    // Refresh screen snapshot right alongside typed queries
    this.captureAndSendScreenFrame();

    const sentNow = this.sendJson({
      clientContent: {
        turns: [
          {
            role: 'user',
            parts: [{ text: cleanText }]
          }
        ],
        turnComplete: true
      }
    });
    if (sentNow) return true;

    if (this.isConnecting || this.isReconnecting) {
      this.pendingTextQueue.push(cleanText);
      if (this.pendingTextQueue.length > 8) this.pendingTextQueue.shift();
      return 'queued';
    }
    return false;
  }

  async startMicrophoneCapture() {
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
    } catch {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.micContext = new AudioCtx();
    if (this.micContext.state === 'suspended') {
      await this.micContext.resume();
    }

    await this.micContext.audioWorklet.addModule(pcmProcessorUrl);

    this.micSource = this.micContext.createMediaStreamSource(this.micStream);

    // Gentle high-pass filter only (avoid compressor/gain after AEC so speaker echo stays suppressed)
    this.micFilter = this.micContext.createBiquadFilter();
    this.micFilter.type = 'highpass';
    this.micFilter.frequency.value = 85;

    this.workletNode = new AudioWorkletNode(this.micContext, 'pcm-processor');
    this.workletNode.port.postMessage({ type: 'set-muted', muted: this.isMuted });

    this.workletNode.port.onmessage = (event) => {
      if (event.data?.type === 'listening') {
        this.callbacks.onUserListening?.(event.data.rms);
        return;
      }
      if (event.data?.type === 'audio' && event.data.data) {
        this.sendJson({
          realtimeInput: {
            audio: {
              mimeType: 'audio/pcm;rate=16000',
              data: event.data.data
            }
          }
        });
      }
    };

    // Route through silent GainNode so Chromium keeps pulling the AudioWorklet
    this.silentGain = this.micContext.createGain();
    this.silentGain.gain.value = 0;

    this.micSource.connect(this.micFilter);
    this.micFilter.connect(this.workletNode);
    this.workletNode.connect(this.silentGain);
    this.silentGain.connect(this.micContext.destination);
  }

  async startScreenCapture(intervalMs = 3500) {
    const safeIntervalMs = Math.max(2000, Math.min(15000, Number(intervalMs) || 3500));
    this.screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 1, max: 1 },
        width: { max: 1280 },
        height: { max: 720 }
      },
      audio: false
    });

    const [videoTrack] = this.screenStream.getVideoTracks();
    if (videoTrack) {
      videoTrack.addEventListener('ended', () => {
        this.stopScreenCapture();
      });
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = this.screenStream;

    await new Promise((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Failed to load screen video stream.'));
    });

    await video.play();

    this.screenVideo = video;
    this.screenCanvas = document.createElement('canvas');
    this.screenCtx = this.screenCanvas.getContext('2d', { alpha: false });
    this.isEncodingFrame = false;

    this.callbacks.onScreenShareChange?.(true);

    // Balanced 768px JPEG frames every intervalMs (low CPU/WS lag; OCR tool reads full 1080p text)
    this.screenTimer = window.setInterval(() => {
      this.captureAndSendScreenFrame();
    }, safeIntervalMs);
  }

  captureAndSendScreenFrame() {
    if (
      this.cameraEnabled ||
      this.isModelSpeaking ||
      this.isEncodingFrame ||
      !this.setupComplete ||
      !this.ws ||
      this.ws.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    const video = this.screenVideo;
    const canvas = this.screenCanvas;
    const ctx = this.screenCtx;

    if (!video || !canvas || !ctx || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return;
    }

    const maxWidth = 768;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;

    let targetW = srcW;
    let targetH = srcH;
    if (srcW > maxWidth) {
      targetW = maxWidth;
      targetH = Math.round(srcH * (maxWidth / srcW));
    }

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.drawImage(video, 0, 0, targetW, targetH);

    this.isEncodingFrame = true;
    canvas.toBlob(
      (blob) => {
        this.isEncodingFrame = false;
        if (!blob || !this.setupComplete || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const base64Data = result.split(',')[1];
          if (!base64Data) return;

          this.sendJson({
            realtimeInput: {
              video: {
                mimeType: 'image/jpeg',
                data: base64Data
              }
            }
          });
        };
        reader.readAsDataURL(blob);
      },
      'image/jpeg',
      0.65
    );
  }

  async sendOwnerReferenceImage() {
    if (this.ownerFaceSent || !this.setupComplete) return;
    try {
      const res = await fetch('./owner-face.jpg');
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('text/html')) return;

      const blob = await res.blob();
      const base64Data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          resolve(result.split(',')[1] || '');
        };
        reader.readAsDataURL(blob);
      });

      if (!base64Data) return;
      this.ownerFaceSent = true;
      this.sendJson({
        clientContent: {
          turns: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Data
                  }
                },
                {
                  text: 'Reference photo of Pranav (your owner). Remember his face when recognizing him on camera; no spoken reply needed yet.'
                }
              ]
            }
          ],
          turnComplete: false
        }
      });
    } catch {
      // Ignore missing owner-face reference
    }
  }

  async setCameraEnabled(enabled) {
    const want = Boolean(enabled);
    if (want === this.cameraEnabled) return this.cameraEnabled;

    if (!want) {
      this.stopCameraCapture();
      return false;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user'
      },
      audio: false
    });

    const [track] = stream.getVideoTracks();
    if (track) {
      track.addEventListener('ended', () => {
        this.stopCameraCapture();
      });
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;

    await new Promise((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Failed to load webcam stream.'));
    });
    await video.play();

    this.cameraEnabled = true;
    this.cameraStream = stream;
    this.cameraVideo = video;
    this.cameraCanvas = document.createElement('canvas');
    this.cameraCtx = this.cameraCanvas.getContext('2d', { alpha: false });
    this.isEncodingCameraFrame = false;

    this.callbacks.onCameraChange?.(true, stream);
    await this.sendOwnerReferenceImage();
    this.captureAndSendCameraFrame();

    this.cameraTimer = window.setInterval(() => {
      this.captureAndSendCameraFrame();
    }, 1500);

    return true;
  }

  captureAndSendCameraFrame() {
    if (
      !this.cameraEnabled ||
      this.isEncodingCameraFrame ||
      !this.setupComplete ||
      !this.ws ||
      this.ws.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    const video = this.cameraVideo;
    const canvas = this.cameraCanvas;
    const ctx = this.cameraCtx;

    if (!video || !canvas || !ctx || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return;
    }

    const maxWidth = 480;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;

    let targetW = srcW;
    let targetH = srcH;
    if (srcW > maxWidth) {
      targetW = maxWidth;
      targetH = Math.round(srcH * (maxWidth / srcW));
    }

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.drawImage(video, 0, 0, targetW, targetH);

    this.isEncodingCameraFrame = true;
    canvas.toBlob(
      (blob) => {
        this.isEncodingCameraFrame = false;
        if (!blob || !this.cameraEnabled || !this.setupComplete || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const base64Data = result.split(',')[1];
          if (!base64Data) return;

          this.sendJson({
            realtimeInput: {
              video: {
                mimeType: 'image/jpeg',
                data: base64Data
              }
            }
          });
        };
        reader.readAsDataURL(blob);
      },
      'image/jpeg',
      0.6
    );
  }

  stopCameraCapture() {
    if (this.cameraTimer !== null) {
      clearInterval(this.cameraTimer);
      this.cameraTimer = null;
    }

    if (this.cameraStream) {
      for (const track of this.cameraStream.getTracks()) {
        track.stop();
      }
      this.cameraStream = null;
    }

    if (this.cameraVideo) {
      this.cameraVideo.srcObject = null;
      this.cameraVideo = null;
    }

    this.cameraCanvas = null;
    this.cameraCtx = null;
    this.isEncodingCameraFrame = false;
    const wasEnabled = this.cameraEnabled;
    this.cameraEnabled = false;
    if (wasEnabled) {
      this.callbacks.onCameraChange?.(false, null);
    }
  }

  stopScreenCapture() {
    if (this.screenTimer !== null) {
      clearInterval(this.screenTimer);
      this.screenTimer = null;
    }

    if (this.screenStream) {
      for (const track of this.screenStream.getTracks()) {
        track.stop();
      }
      this.screenStream = null;
    }

    if (this.screenVideo) {
      this.screenVideo.srcObject = null;
      this.screenVideo = null;
    }

    this.screenCanvas = null;
    this.screenCtx = null;
    this.isEncodingFrame = false;
    this.callbacks.onScreenShareChange?.(false);
  }

  stopMicrophoneCapture() {
    if (this.avatarSpeakingTailTimer !== null) {
      clearTimeout(this.avatarSpeakingTailTimer);
      this.avatarSpeakingTailTimer = null;
    }

    if (this.workletNode) {
      this.workletNode.port.onmessage = null;
      this.workletNode.disconnect();
      this.workletNode = null;
    }

    if (this.micFilter) {
      this.micFilter.disconnect();
      this.micFilter = null;
    }

    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }

    if (this.silentGain) {
      this.silentGain.disconnect();
      this.silentGain = null;
    }

    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }

    if (this.micContext) {
      this.micContext.close().catch(() => {});
      this.micContext = null;
    }
  }

  cleanupMedia() {
    this.stopMicrophoneCapture();
    this.stopScreenCapture();
    this.stopCameraCapture();
    this.ownerFaceSent = false;
  }

  closeWebSocket() {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws._suppressCloseReconnect = true;
        this.ws.close(1000, 'Client disconnected');
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.setupComplete = false;
    this.isConnecting = false;
    this.isReconnecting = false;
  }

  disconnect() {
    this.intentionalDisconnect = true;
    this.resumptionHandle = null;
    this.reconnectAttempts = 0;
    this.pendingTextQueue = [];
    this.cleanupMedia();
    this.closeWebSocket();
    this.emitStatus('disconnected', 'Disconnected');
  }
}
