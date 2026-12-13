console.log('[Demo] Importing Three & TalkingHead...');
      import * as THREE from 'three';
      import { TalkingHead } from '@met4citizen/talkinghead';

      const W = 1280;
      const H = 720;
      const FPS = 24;
      const DURATION = 45.0;
      const TOTAL_FRAMES = Math.round(DURATION * FPS);

      const outCanvas = document.getElementById('stage-out');
      const ctx = outCanvas.getContext('2d', { alpha: false });
      const avatarEl = document.getElementById('avatar-stage');

      let head = null;
      let glassesGroup = null;
      let chainGroup = null;
      let headUniforms = null;
      let outfitUniforms = null;
      let bodyMats = [];
      let pantsMats = [];

      const CHAPTERS = [
        {
          id: '01',
          start: 0.0,
          end: 5.5,
          title: 'G.A.N.P.A.T. 3D AI Desktop Companion',
          subtitle: 'Always-on-top transparent 3D assistant powered by Gemini Live & TalkingHead',
          badge: 'LIVE INTERACTIVE DESKTOP AVATAR',
          emoji: '👋',
          speech: 'Hello Pranav, I am Ganpat, how I can help you?',
          gesture: 'handup',
          mood: 'happy',
          yaw: 0,
          searchTheme: 'aurora',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#38bdf8',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Real-time bidirectional voice + lip-synced Oculus visemes',
            'Seamless transparent floating overlay over any Windows app',
            'Custom look: round dark shades, layered neck chains & RGB aura',
            'Editable greeting name ("Hello <Your Name>") via Model Studio'
          ],
          commands: [
            'Voice: "Hello Ganpat, what can you do?"',
            'Shortcut: Ctrl + Shift + M (Global Mute / Unmute)',
            'Drag avatar anywhere or toggle Float Mode'
          ]
        },
        {
          id: '02',
          start: 5.5,
          end: 11.5,
          title: 'Multilingual Voice + Aurora Chat Bar',
          subtitle: 'Speaks naturally in English, Hindi, or Marathi matching your language',
          badge: 'FAST LOW-LATENCY VOICE & CHAT',
          emoji: '🎙️',
          speech: 'Ask in English, Hindi, or Marathi — spoken commands echo right in chat!',
          gesture: 'ok',
          mood: 'happy',
          yaw: -14,
          searchTheme: 'aurora',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#38bdf8',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Continuous 20ms PCM capture + autoGainControl for crisp ASR',
            'Spoken voice commands return live into the Aurora chat bar & drawer',
            'Prompt recall (Up/Down arrows), message queue & auto-reconnect',
            'Contextual emoji reactions & glossy RGB FX synced to speech'
          ],
          commands: [
            '"Explain recursion in Hindi / Marathi"',
            '"Set a timer for 5 minutes"',
            '"Show me Python QuickSort code"',
            '"Copy this text to clipboard"'
          ]
        },
        {
          id: '03',
          start: 11.5,
          end: 18.5,
          title: 'VS Code & File Explorer Control',
          subtitle: 'Open folders/windows directly, jump to lines, edit, comment, format & save',
          badge: 'LIVE DEVELOPER WORKFLOW',
          emoji: '💻',
          speech: 'Opening D:\\DSA practice in VS Code and editing line 42!',
          gesture: 'typing',
          mood: 'happy',
          yaw: 12,
          searchTheme: 'cyber',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#38bdf8',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Open any folder/file directly in VS Code or Windows File Explorer',
            'Switch between open Explorer & VS Code windows by title',
            'Insert, delete lines, find-and-replace code, format & Ctrl+S save',
            'Animated typing & pointing gestures auto-trigger while working'
          ],
          commands: [
            '"Open floating-ai-avatar in VS Code"',
            '"Open Downloads window from File Explorer"',
            '"Go to line 42, delete 2 lines and save"',
            '"Write a binary search function in VS Code"'
          ]
        },
        {
          id: '04',
          start: 18.5,
          end: 25.5,
          title: 'Screen Reading (OCR), Scrolling & Apps',
          subtitle: 'Reads text word-for-word from screen, scrolls windows & opens apps with icons',
          badge: 'SCREEN OCR + WINDOW SCROLLING',
          emoji: '👁️',
          speech: 'Reading your screen cleanly and scrolling the browser window down.',
          gesture: 'reading',
          mood: 'neutral',
          yaw: -10,
          searchTheme: 'emerald',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#34d399',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Full-screen Windows WinRT OCR reads errors, code, chats & web pages',
            'Scroll any active window: up, down, left, right, top, bottom, page',
            'Search Chrome, open Gmail tabs (Sent/Inbox), play YouTube videos',
            'Launch/close Windows apps & control media volume/playback'
          ],
          commands: [
            '"Read what error is shown on my screen"',
            '"Scroll down" / "Scroll to top in Chrome"',
            '"Open Gmail Sent" / "Open WhatsApp Pranav"',
            '"Play lofi beats on YouTube"'
          ]
        },
        {
          id: '05',
          start: 25.5,
          end: 31.5,
          title: 'Camera Vision & AI Desktop Image Studio',
          subtitle: 'Recognizes owner/products on webcam and edits desktop photos live via AI',
          badge: 'VISION + AI IMAGE EDITING',
          emoji: '🎨',
          speech: 'Screenshotting the desktop photo and transforming it with AI!',
          gesture: 'thumbup',
          mood: 'happy',
          yaw: 15,
          searchTheme: 'sunset',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#f97316',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Webcam toggle recognizes Pranav & inspects physical items held up',
            'Modify any open desktop photo using AI without breaking voice flow',
            'Generate brand-new AI images directly from spoken prompts',
            'Shows live floating image & copyable code preview cards'
          ],
          commands: [
            '"Turn on camera and check this product"',
            '"Modify this desktop photo: add cyber neon glow"',
            '"Generate an AI image of a futuristic lab"',
            '"Take a screenshot to Desktop"'
          ]
        },
        {
          id: '06',
          start: 31.5,
          end: 39.5,
          title: '3D Model Studio Web Page & Themes',
          subtitle: 'Customize glasses, 4-chain stack, backside emblem, gestures & search bar themes live',
          badge: 'LIVE WEB CUSTOMIZER + BACKSIDE VIEW',
          emoji: '✨',
          speech: 'Rotating 360° to show Cyber Neon theme, backside arc emblem & search bar styles!',
          gesture: 'pointing',
          mood: 'happy',
          yaw: 185,
          searchTheme: 'gold',
          theme: {
            jacket: '#0f172a',
            lapel: '#22d3ee',
            inner: '#020617',
            back: '#1e1b4b',
            accent: '#fbbf24',
            frame: '#eab308',
            lens: '#082f49',
            chain: '#fbbf24',
            pendant: '#22d3ee'
          },
          highlights: [
            '8 Full Model Themes + 6 Search Bar Themes (Aurora, Cyber, Gold...)',
            'Backside customization: Arc Core, Racing Stripes, Cyber Wings, Crest',
            '4-Chain Stack / Cuban / Single neck chains + Round/Square/No glasses',
            'Expressive gestures: pointing, reading, typing, frustrated, sleepy, hungry'
          ],
          commands: [
            'Open "+ -> Model Studio (Web)" or Settings button',
            'Edit Owner Greeting Name ("Hello <Name>") live',
            'Test all 3D gestures & 360° Backside rotation live'
          ]
        },
        {
          id: '07',
          start: 39.5,
          end: 45.0,
          title: 'Sleeping Shutdown & Ready for GitHub',
          subtitle: 'Clone, configure your Gemini API key, and launch Ganpat on Windows',
          badge: 'PPM902816-ALT / FLOATING_AI_AGENT',
          emoji: '😴',
          speech: 'Goodnight Pranav... Going to sleep cleanly. Zzz...',
          gesture: 'sleeping',
          mood: 'sleeping',
          yaw: 0,
          searchTheme: 'aurora',
          theme: {
            jacket: '#d6dde8',
            lapel: '#ebf0f7',
            inner: '#090a0f',
            back: '#cbd5e1',
            accent: '#38bdf8',
            frame: '#050507',
            lens: '#05070c',
            chain: '#f1f5f9',
            pendant: '#fbbf24'
          },
          highlights: [
            'Graceful Sleeping Ganpat closing animation with floating Zzz',
            'Zero secrets committed — API key stored locally in your app',
            'Built with Electron + Three.js + TalkingHead + Gemini Live',
            'Run locally: npm install && npm run build && npm start'
          ],
          commands: [
            '"Shut down Ganpat" (Triggers sleep animation & clean exit)',
            'git clone https://github.com/ppm902816-alt/Floating_Ai_Agent.git'
          ]
        }
      ];

      function setupMaterialsAndAccessories() {
        head.armature.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (mat.name === 'AvatarHead') {
              mat.color.set('#d89d76');
              headUniforms = { uHairDarkness: { value: 0.86 } };
              mat.onBeforeCompile = (shader) => {
                shader.uniforms.uHairDarkness = headUniforms.uHairDarkness;
                shader.vertexShader = shader.vertexShader
                  .replace('#include <common>', '#include <common>\nvarying vec3 vHeadRestPos;')
                  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeadRestPos = position;');
                shader.fragmentShader = shader.fragmentShader
                  .replace('#include <common>', '#include <common>\nuniform float uHairDarkness;\nvarying vec3 vHeadRestPos;')
                  .replace(
                    '#include <map_fragment>',
                    `#include <map_fragment>
                    float topCrownMask = smoothstep(1.695, 1.742, vHeadRestPos.y);
                    float backSideMask = smoothstep(0.032, -0.015, vHeadRestPos.z) * smoothstep(1.52, 1.59, vHeadRestPos.y);
                    float scalpZone = clamp(max(topCrownMask, backSideMask), 0.0, 1.0);
                    if (scalpZone > 0.005) {
                      float skinWarmth = diffuseColor.r - diffuseColor.b;
                      float nonSkinMask = smoothstep(0.105, 0.035, skinWarmth);
                      float darkHairLuma = smoothstep(0.56, 0.24, diffuseColor.g);
                      float hairWeight = scalpZone * nonSkinMask * darkHairLuma;
                      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.14, hairWeight);
                    }`
                  );
              };
              mat.customProgramCacheKey = () => 'demo-clean-hair-v1';
              mat.needsUpdate = true;
            } else if (mat.name === 'AvatarBody') {
              mat.color.set('#d89d76');
              bodyMats.push(mat);
            } else if (mat.name === 'outfit_top') {
              mat.color.setHex(0xffffff);
              outfitUniforms = {
                uJacketColor: { value: new THREE.Color('#d6dde8') },
                uLapelColor: { value: new THREE.Color('#ebf0f7') },
                uInnerColor: { value: new THREE.Color('#090a0f') },
                uBackColor: { value: new THREE.Color('#cbd5e1') },
                uBackAccentColor: { value: new THREE.Color('#38bdf8') }
              };
              mat.onBeforeCompile = (shader) => {
                Object.assign(shader.uniforms, outfitUniforms);
                shader.vertexShader = shader.vertexShader
                  .replace('#include <common>', '#include <common>\nvarying vec3 vJacketRestPos;')
                  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvJacketRestPos = position;');
                shader.fragmentShader = shader.fragmentShader
                  .replace('#include <common>', '#include <common>\nuniform vec3 uJacketColor;\nuniform vec3 uLapelColor;\nuniform vec3 uInnerColor;\nuniform vec3 uBackColor;\nuniform vec3 uBackAccentColor;\nvarying vec3 vJacketRestPos;')
                  .replace(
                    '#include <map_fragment>',
                    `#include <map_fragment>
                    float yNorm = clamp((vJacketRestPos.y - 1.15) / 0.34, 0.0, 1.0);
                    float openHalfW = mix(0.044, 0.082, smoothstep(0.0, 0.95, yNorm));
                    float lapelW = mix(0.010, 0.044, smoothstep(0.15, 0.95, yNorm));
                    float absX = abs(vJacketRestPos.x);
                    bool isFront = vJacketRestPos.z > 0.015;
                    if (isFront && absX < openHalfW) {
                      diffuseColor.rgb = uInnerColor;
                    } else if (isFront && absX < openHalfW + lapelW) {
                      diffuseColor.rgb = uLapelColor;
                    } else if (isFront) {
                      diffuseColor.rgb = uJacketColor;
                    } else {
                      float r = length(vec2(vJacketRestPos.x, vJacketRestPos.y - 1.31));
                      float ring = max(smoothstep(0.008, 0.002, abs(r - 0.068)), smoothstep(0.016, 0.008, r));
                      float inBack = (vJacketRestPos.z < -0.025 && absX < 0.16 && vJacketRestPos.y > 1.05 && vJacketRestPos.y < 1.48) ? 1.0 : 0.0;
                      diffuseColor.rgb = mix(uBackColor, uBackAccentColor, ring * inBack);
                    }`
                  );
              };
              mat.customProgramCacheKey = () => 'demo-outfit-v1';
              mat.needsUpdate = true;
            } else if (mat.name === 'outfit_bottom') {
              mat.color.set('#1e293b');
              pantsMats.push(mat);
            }
          }
        });

        // Attach round glasses + 4-chain neck stack
        const headBone = head.armature.getObjectByName('Head');
        const leftEye = head.armature.getObjectByName('LeftEye');
        const rightEye = head.armature.getObjectByName('RightEye');
        if (headBone && leftEye && rightEye) {
          head.armature.updateMatrixWorld(true);
          const lW = new THREE.Vector3();
          const rW = new THREE.Vector3();
          leftEye.getWorldPosition(lW);
          rightEye.getWorldPosition(rW);
          const lL = headBone.worldToLocal(lW);
          const rL = headBone.worldToLocal(rW);
          const eyeDist = Math.max(0.04, lL.distanceTo(rL));
          const mid = new THREE.Vector3().addVectors(lL, rL).multiplyScalar(0.5);
          const g = new THREE.Group();
          g.position.set(mid.x, mid.y - eyeDist * 0.015, mid.z + eyeDist * 0.55);
          const fMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.2, metalness: 0.5 });
          const lMat = new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
          const rimR = eyeDist * 0.40;
          const tubeT = eyeDist * 0.042;
          const halfSep = eyeDist * 0.54;
          [-halfSep, halfSep].forEach((cx) => {
            const rim = new THREE.Group();
            rim.position.set(cx, 0, 0);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(rimR, tubeT, 12, 32), fMat);
            const lens = new THREE.Mesh(new THREE.CylinderGeometry(rimR - tubeT * 0.35, rimR - tubeT * 0.35, tubeT * 0.45, 28), lMat);
            lens.rotation.x = Math.PI * 0.5;
            rim.add(ring, lens);
            g.add(rim);
          });
          const bridge = new THREE.Mesh(new THREE.CylinderGeometry(tubeT * 0.72, tubeT * 0.72, (halfSep - rimR) * 2 + tubeT, 10), fMat);
          bridge.rotation.z = Math.PI * 0.5;
          bridge.position.set(0, rimR * 0.22, 0);
          g.add(bridge);
          glassesGroup = { group: g, fMat, lMat };
          headBone.add(g);
        }

        const spine2 = head.armature.getObjectByName('Spine2');
        const neck = head.armature.getObjectByName('Neck');
        if (spine2 && neck) {
          head.armature.updateMatrixWorld(true);
          const nW = new THREE.Vector3();
          neck.getWorldPosition(nW);
          const nL = spine2.worldToLocal(nW);
          const cg = new THREE.Group();
          const cMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.96 });
          const pMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.16, metalness: 0.94 });
          [
            { rx: 0.062, rz: 0.061, dropY: 0.018, frontZ: 0.008, tubeR: 0.0038 },
            { rx: 0.067, rz: 0.065, dropY: 0.034, frontZ: 0.011, tubeR: 0.0046 },
            { rx: 0.072, rz: 0.068, dropY: 0.052, frontZ: 0.014, tubeR: 0.0040 },
            { rx: 0.077, rz: 0.070, dropY: 0.070, frontZ: 0.016, tubeR: 0.0034 }
          ].forEach((s) => {
            const pts = [];
            for (let i = 0; i < 24; i += 1) {
              const th = (i / 24) * Math.PI * 2;
              const ff = Math.max(0, Math.sin(th));
              pts.push(new THREE.Vector3(nL.x + Math.cos(th) * s.rx, nL.y - 0.014 - ff * s.dropY, nL.z + 0.021 + Math.sin(th) * s.rz + ff * s.frontZ));
            }
            const curve = new THREE.CatmullRomCurve3(pts, true);
            cg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, s.tubeR, 8, true), cMat));
          });
          const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0036, 16), pMat);
          pendant.rotation.x = Math.PI * 0.5 - 0.25;
          pendant.position.set(nL.x, nL.y - 0.070, nL.z + 0.105);
          cg.add(pendant);
          chainGroup = { cMat, pMat };
          spine2.add(cg);
        }

        // Register custom gestures on TalkingHead
        const openLeft = {
          'LeftHandThumb1.rotation': { x: 0.45, y: -0.25, z: 0.48 },
          'LeftHandIndex1.rotation': { x: 0.08, y: -0.02, z: -0.06 },
          'LeftHandMiddle1.rotation': { x: 0.08, y: -0.06, z: -0.05 },
          'LeftHandRing1.rotation': { x: 0.12, y: -0.12, z: -0.08 },
          'LeftHandPinky1.rotation': { x: 0.16, y: -0.18, z: -0.12 }
        };
        const openRight = {
          'RightHandThumb1.rotation': { x: 0.45, y: 0.25, z: -0.48 },
          'RightHandIndex1.rotation': { x: 0.08, y: 0.02, z: 0.06 },
          'RightHandMiddle1.rotation': { x: 0.08, y: 0.06, z: 0.05 },
          'RightHandRing1.rotation': { x: 0.12, y: 0.12, z: 0.08 },
          'RightHandPinky1.rotation': { x: 0.16, y: 0.18, z: 0.12 }
        };
        head.gestureTemplates.pointing = {
          'Neck.rotation': { x: 0.02, y: 0.10, z: -0.03 },
          'Head.rotation': { x: 0.02, y: 0.14, z: -0.04 },
          'LeftShoulder.rotation': { x: 1.56, y: 0.24, z: -1.42 },
          'LeftArm.rotation': { x: 1.48, y: -0.45, z: 0.98 },
          'LeftForeArm.rotation': { x: -0.55, y: -0.12, z: 1.25 },
          'LeftHand.rotation': { x: -0.28, y: -0.48, z: -0.18 },
          'LeftHandIndex1.rotation': { x: -0.02, y: -0.08, z: 0.18 },
          'LeftHandMiddle1.rotation': { x: 1.45, y: 0.07, z: 0.02 },
          'LeftHandRing1.rotation': { x: 1.52, y: -0.07, z: 0.05 },
          'LeftHandPinky1.rotation': { x: 1.65, y: -0.20, z: 0.03 }
        };
        head.gestureTemplates.reading = {
          'Neck.rotation': { x: 0.14, y: [-0.08, 0.08, 1, 2], z: 0 },
          'Head.rotation': { x: [0.16, 0.22, 1, 2], y: [-0.10, 0.10, 1, 2], z: 0 },
          'LeftShoulder.rotation': { x: 1.62, y: 0.08, z: -1.56 },
          'LeftArm.rotation': { x: 1.15, y: 0.34, z: 0.72 },
          'LeftForeArm.rotation': { x: -0.22, y: 0.22, z: 1.68 },
          'LeftHand.rotation': { x: -0.36, y: 0.45, z: 0.12 },
          ...openLeft,
          'RightShoulder.rotation': { x: 1.62, y: -0.08, z: 1.56 },
          'RightArm.rotation': { x: 1.15, y: -0.34, z: -0.72 },
          'RightForeArm.rotation': { x: -0.22, y: -0.22, z: -1.68 },
          'RightHand.rotation': { x: -0.36, y: -0.45, z: -0.12 },
          ...openRight
        };
        head.gestureTemplates.typing = {
          'Neck.rotation': { x: 0.12, y: [-0.05, 0.05, 1, 2], z: 0 },
          'Head.rotation': { x: 0.14, y: [-0.06, 0.06, 1, 2], z: 0 },
          'LeftShoulder.rotation': { x: 1.64, y: 0.06, z: -1.56 },
          'LeftArm.rotation': { x: 1.12, y: 0.28, z: 0.56 },
          'LeftForeArm.rotation': { x: -0.18, y: 0.1, z: 1.54 },
          'LeftHand.rotation': { x: [-0.32, -0.12, 1, 2], y: -0.08, z: 0.12 },
          ...openLeft,
          'RightShoulder.rotation': { x: 1.64, y: -0.06, z: 1.56 },
          'RightArm.rotation': { x: 1.12, y: -0.28, z: -0.56 },
          'RightForeArm.rotation': { x: -0.18, y: -0.1, z: -1.54 },
          'RightHand.rotation': { x: [-0.12, -0.32, 1, 2], y: 0.08, z: -0.12 },
          ...openRight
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
          ...openRight
        };
        head.animMoods.sleeping = {
          baseline: { eyeBlinkLeft: 1.0, eyeBlinkRight: 1.0, eyesClosed: 1.0, mouthSmile: 0.12 },
          speech: { deltaRate: 0, deltaPitch: 0, deltaVolume: 0 },
          anims: head.animMoods.neutral?.anims ? [head.animMoods.neutral.anims[0]] : []
        };
      }

      function applyTheme(t) {
        if (!t || !outfitUniforms) return;
        outfitUniforms.uJacketColor.value.set(t.jacket);
        outfitUniforms.uLapelColor.value.set(t.lapel);
        outfitUniforms.uInnerColor.value.set(t.inner);
        outfitUniforms.uBackColor.value.set(t.back);
        outfitUniforms.uBackAccentColor.value.set(t.accent);
        if (glassesGroup) {
          glassesGroup.fMat.color.set(t.frame);
          glassesGroup.lMat.color.set(t.lens);
        }
        if (chainGroup) {
          chainGroup.cMat.color.set(t.chain);
          chainGroup.pMat.color.set(t.pendant);
        }
      }

      function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
      }

      function drawWrappedText(text, x, y, maxW, lineH) {
        const words = text.split(' ');
        let line = '';
        let cy = y;
        for (let i = 0; i < words.length; i += 1) {
          const test = line ? `${line} ${words[i]}` : words[i];
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, cy);
            line = words[i];
            cy += lineH;
          } else {
            line = test;
          }
        }
        if (line) ctx.fillText(line, x, cy);
      }

      const BAR_THEMES = {
        aurora: { bg0: '#1b2436', bg1: '#1d4ed8', glow: 'rgba(147,197,253,0.75)', border: 'rgba(147,197,253,0.55)' },
        cyber: { bg0: '#161030', bg1: '#a21caf', glow: 'rgba(34,211,238,0.8)', border: 'rgba(232,121,249,0.65)' },
        emerald: { bg0: '#0a201c', bg1: '#059669', glow: 'rgba(110,231,183,0.75)', border: 'rgba(52,211,153,0.6)' },
        sunset: { bg0: '#271319', bg1: '#ea580c', glow: 'rgba(253,186,116,0.78)', border: 'rgba(251,146,60,0.65)' },
        gold: { bg0: '#201a0e', bg1: '#d97706', glow: 'rgba(253,224,71,0.75)', border: 'rgba(251,191,36,0.65)' }
      };

      function drawScene(tSec, chapter, chapterIdx, targetYawRad) {
        // 1. Studio dark radial backdrop
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#040814');
        grad.addColorStop(0.55, '#070d1f');
        grad.addColorStop(1, '#050816');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Ambient colored orbs
        const orb1 = ctx.createRadialGradient(230, 330, 10, 230, 330, 280);
        orb1.addColorStop(0, chapter.theme.accent + '44');
        orb1.addColorStop(1, 'transparent');
        ctx.fillStyle = orb1;
        ctx.fillRect(0, 0, 520, H);

        const orb2 = ctx.createRadialGradient(1040, 140, 10, 1040, 140, 340);
        orb2.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
        orb2.addColorStop(1, 'transparent');
        ctx.fillStyle = orb2;
        ctx.fillRect(500, 0, 780, 500);

        // Subtle grid lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }
        for (let gy = 0; gy < H; gy += 48) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }

        // 2. Left Avatar Stage Card
        roundRect(26, 26, 422, 668, 28);
        ctx.fillStyle = 'rgba(11, 17, 34, 0.65)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Spinning RGB halo behind 3D model
        ctx.save();
        ctx.translate(237, 298);
        ctx.rotate(tSec * 0.9);
        const haloGrad = ctx.createConicGradient(0, 0, 0);
        haloGrad.addColorStop(0, '#ff005566');
        haloGrad.addColorStop(0.25, '#fbbf2466');
        haloGrad.addColorStop(0.5, '#00ffaa66');
        haloGrad.addColorStop(0.75, '#38bdf877');
        haloGrad.addColorStop(1, '#ff005566');
        ctx.strokeStyle = haloGrad;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 142, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Composite actual 3D WebGL canvas of Ganpat!
        if (head?.renderer?.domElement) {
          head.renderer.render(head.scene, head.camera);
          ctx.drawImage(head.renderer.domElement, 16, 40, 442, 540);
        }

        // HUD badge + Emoji bubble above Ganpat
        ctx.font = '44px Segoe UI Emoji, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(chapter.emoji, 376, 98 + Math.sin(tSec * 4) * 5);

        if (chapter.id === '07') {
          ctx.font = 'bold 28px Segoe UI, sans-serif';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText('Z', 330, 140 - ((tSec * 14) % 24));
          ctx.font = 'bold 22px Segoe UI, sans-serif';
          ctx.fillText('z', 356, 120 - ((tSec * 14 + 8) % 24));
        }

        // G.A.N.P.A.T. pill
        roundRect(156, 536, 162, 26, 13);
        ctx.fillStyle = 'rgba(8, 15, 30, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.font = '700 12px Segoe UI, sans-serif';
        ctx.fillText('●  G.A.N.P.A.T.', 237, 553);

        // Live speech subtitle bubble
        roundRect(44, 572, 386, 48, 14);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '500 12.5px Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        drawWrappedText(`"${chapter.speech}"`, 58, 592, 358, 16);

        // Animated Frosted Search / Chat Bar at bottom of Left Card
        const bt = BAR_THEMES[chapter.searchTheme] || BAR_THEMES.aurora;
        roundRect(44, 630, 386, 48, 24);
        const barG = ctx.createLinearGradient(44, 630, 44, 678);
        barG.addColorStop(0, bt.bg0);
        barG.addColorStop(1, bt.bg1);
        ctx.fillStyle = barG;
        ctx.fill();
        ctx.strokeStyle = bt.border;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 17px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+', 70, 660);
        ctx.font = '15px Segoe UI Emoji, sans-serif';
        ctx.fillText('📹', 102, 660);
        ctx.textAlign = 'left';
        ctx.font = '400 14px Segoe UI, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText('Ask Ganpat...', 128, 659);
        ctx.textAlign = 'center';
        ctx.fillText('🎙️', 376, 659);
        ctx.font = '600 18px Segoe UI, sans-serif';
        ctx.fillText('×', 408, 660);

        // 3. Right Showcase Panel
        roundRect(472, 26, 782, 668, 28);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Top chapter timeline bar
        const totalProg = Math.min(1, tSec / DURATION);
        roundRect(504, 52, 718, 6, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        roundRect(504, 52, Math.max(8, 718 * totalProg), 6, 3);
        const pgG = ctx.createLinearGradient(504, 52, 1222, 52);
        pgG.addColorStop(0, '#38bdf8');
        pgG.addColorStop(0.5, '#818cf8');
        pgG.addColorStop(1, '#34d399');
        ctx.fillStyle = pgG;
        ctx.fill();

        // Badge pill
        ctx.textAlign = 'left';
        roundRect(504, 76, 340, 28, 14);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '700 12px Segoe UI, sans-serif';
        ctx.fillText(`FEATURE ${chapter.id} / 07  •  ${chapter.badge}`, 520, 94);

        // Yaw angle / Gesture chip on top right
        roundRect(1010, 76, 212, 28, 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px Consolas, monospace';
        const degNow = Math.round(((targetYawRad * 180) / Math.PI) % 360);
        ctx.fillText(`POSE: ${chapter.gesture.toUpperCase()} | ${degNow}°`, 1024, 94);

        // Big Chapter Title
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 32px Segoe UI, sans-serif';
        ctx.fillText(chapter.title, 504, 148);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '400 16px Segoe UI, sans-serif';
        ctx.fillText(chapter.subtitle, 504, 178);

        // Feature Highlights Box
        roundRect(504, 206, 718, 188, 18);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.56)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 12px Segoe UI, sans-serif';
        ctx.fillText('KEY CAPABILITIES', 524, 232);

        chapter.highlights.forEach((line, idx) => {
          const ly = 264 + idx * 32;
          ctx.fillStyle = '#34d399';
          ctx.font = '700 15px Segoe UI, sans-serif';
          ctx.fillText('✓', 524, ly);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '500 15px Segoe UI, sans-serif';
          ctx.fillText(line, 550, ly);
        });

        // Voice & Text Commands Box
        roundRect(504, 414, 718, 252, 18);
        ctx.fillStyle = 'rgba(8, 15, 34, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.stroke();

        ctx.fillStyle = '#a5b4fc';
        ctx.font = '700 12px Segoe UI, sans-serif';
        ctx.fillText('VOICE & CHAT COMMANDS YOU CAN SAY OR TYPE', 524, 442);

        chapter.commands.forEach((cmd, idx) => {
          const cy = 462 + idx * 48;
          roundRect(524, cy, 678, 38, 10);
          ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '600 14px Consolas, Segoe UI, sans-serif';
          ctx.fillText(`>  ${cmd}`, 540, cy + 24);
        });
      }

      async function runShowcase() {
        console.log('[Demo] Creating TalkingHead...');
        head = new TalkingHead(avatarEl, {
          lipsyncModules: ['en'],
          cameraView: 'upper',
          cameraDistance: 0.62,
          cameraY: 0.03,
          cameraRotateEnable: false,
          cameraPanEnable: false,
          cameraZoomEnable: false,
          modelPixelRatio: 1,
          modelFPS: 24,
          avatarMood: 'happy',
          lightAmbientColor: 0xffffff,
          lightAmbientIntensity: 1.9,
          lightDirectColor: 0xfef3c7,
          lightDirectIntensity: 14,
          lightSpotColor: 0x22d3ee,
          lightSpotIntensity: 0
        });
        head.renderer.setClearColor(0x000000, 0);

        console.log('[Demo] Loading boy-default.glb...');
        await head.showAvatar({
          url: './boy-default.glb',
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
          }
        });
        console.log('[Demo] Avatar loaded! Setting up materials...');

        setupMaterialsAndAccessories();
        head.start();
        console.log('[Demo] Starting frame render loop...');

        let lastChIdx = -1;
        let currentYaw = 0;

        for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx += 1) {
          const tSec = frameIdx / FPS;
          let chIdx = CHAPTERS.findIndex((c) => tSec >= c.start && tSec < c.end);
          if (chIdx === -1) chIdx = CHAPTERS.length - 1;
          const chapter = CHAPTERS[chIdx];

          if (chIdx !== lastChIdx) {
            lastChIdx = chIdx;
            applyTheme(chapter.theme);
            try {
              head.setMood(chapter.mood);
              head.playGesture(chapter.gesture, Math.max(2.5, chapter.end - chapter.start), false, 450);
            } catch {}
          }

          // Smooth yaw rotation (in Chapter 6 spin smoothly around to show Backside 185 deg!)
          let targetYawRad = (chapter.yaw * Math.PI) / 180;
          if (chapter.id === '06') {
            const p = (tSec - chapter.start) / (chapter.end - chapter.start);
            targetYawRad = Math.sin(p * Math.PI) * Math.PI * 1.08;
          }
          currentYaw += (targetYawRad - currentYaw) * 0.14;
          if (head?.armature) {
            head.armature.rotation.y = currentYaw;
          }

          drawScene(tSec, chapter, chIdx, currentYaw);

          const blob = await new Promise((resolve) => outCanvas.toBlob(resolve, 'image/jpeg', 0.92));
          await fetch(`http://127.0.0.1:47912/frame?i=${frameIdx}`, {
            method: 'POST',
            headers: { 'Content-Type': 'image/jpeg' },
            body: blob
          });

          // Let TalkingHead rAF advance smoothly (~40ms per frame)
          await new Promise((r) => setTimeout(r, 24));
        }

        await fetch('http://127.0.0.1:47912/done', { method: 'POST' });
      }

      runShowcase().catch(async (err) => {
        console.error(err);
        await fetch('http://127.0.0.1:47912/error', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: err.stack || err.message || 'Demo render failed'
        });
      });
