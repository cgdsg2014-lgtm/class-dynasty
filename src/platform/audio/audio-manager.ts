/**
 * 原创 WebAudio 合成音频：轻量背景音乐 + UI/场景/事件音效，无外部音频素材、无版权问题。
 * 适配 iOS Safari / Android WebView：AudioContext 仅在用户手势后创建/恢复；设置存 localStorage。
 */
export type SfxName = 'click' | 'success' | 'error' | 'scene' | 'event' | 'win' | 'lose' | 'card' | 'shoot' | 'whistle';

interface AudioSettings {
  music: boolean;
  sfx: boolean;
  volume: number;
}

const STORAGE_KEY = 'class-dynasty:audio:v1';

const SCENE_ROOT: Record<string, number> = {
  classroom: 261.63,
  corridor: 293.66,
  playground: 329.63,
  office: 246.94,
  home: 220,
  library: 261.63,
  rooftop: 293.66,
};

const MELODY_SCALE = [0, 2, 4, 7, 9, 12];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: AudioSettings = { music: true, sfx: true, volume: 0.6 };
  private scene = 'classroom';
  private loopTimer: number | undefined;
  private step = 0;
  private unlocked = false;

  constructor() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as Partial<AudioSettings>;
        this.settings = {
          music: parsed.music !== false,
          sfx: parsed.sfx !== false,
          volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.6,
        };
      }
    } catch {
      // 隐私模式/存储被禁用时使用默认设置
    }
  }

  /** 绑定菜单里的音频设置控件与首次手势解锁。重复调用安全。 */
  init(): void {
    const musicBtn = document.getElementById('btn-audio-music');
    const sfxBtn = document.querySelector<HTMLButtonElement>('#btn-audio-sfx');
    const volume = document.getElementById('audio-volume');
    const label = document.getElementById('audio-volume-label');
    if (musicBtn instanceof HTMLButtonElement) musicBtn.addEventListener('click', () => { this.settings.music = !this.settings.music; this.applySettings(); });
    if (sfxBtn !== null) sfxBtn.addEventListener('click', () => { this.settings.sfx = !this.settings.sfx; this.applySettings(); });
    if (volume instanceof HTMLInputElement) volume.addEventListener('input', () => { this.settings.volume = Number(volume.value) / 100; this.applySettings(); });
    document.addEventListener('visibilitychange', () => {
      if (this.ctx === null) return;
      if (document.hidden) void this.ctx.suspend().catch(() => undefined);
      else if (this.unlocked) void this.ctx.resume().catch(() => undefined);
    });
    document.addEventListener('pointerdown', () => this.unlock(), { capture: true, passive: true });
    document.addEventListener('keydown', () => this.unlock(), { capture: true });
    document.addEventListener('touchstart', () => this.unlock(), { capture: true, passive: true });
    // 统一按钮点击音（通过事件委托，不影响按钮原行为）
    document.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button') !== null) this.play('click');
    });
    this.syncUi();
    if (label !== null) label.textContent = String(Math.round(this.settings.volume * 100));
  }

  private syncUi(): void {
    const musicBtn = document.getElementById('btn-audio-music');
    const sfxBtn = document.getElementById('btn-audio-sfx');
    const volume = document.getElementById('audio-volume');
    const label = document.getElementById('audio-volume-label');
    if (musicBtn instanceof HTMLButtonElement) {
      musicBtn.textContent = `音乐：${this.settings.music ? '开' : '关'}`;
      musicBtn.setAttribute('aria-pressed', String(this.settings.music));
    }
    if (sfxBtn instanceof HTMLButtonElement) {
      sfxBtn.textContent = `音效：${this.settings.sfx ? '开' : '关'}`;
      btnAttr(sfxBtn, this.settings.sfx);
    }
    if (volume instanceof HTMLInputElement) volume.value = String(Math.round(this.settings.volume * 100));
    if (label !== null) label.textContent = String(Math.round(this.settings.volume * 100));
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore storage errors
    }
  }

  private applySettings(): void {
    this.persist();
    this.syncUi();
    if (this.master !== null && this.ctx !== null) {
      this.master.gain.setTargetAtTime(this.settings.volume * 0.32, this.ctx.currentTime, 0.03);
    }
    if (this.ctx !== null) {
      if (this.unlocked && this.settings.music) void this.ctx.resume().catch(() => undefined);
      this.ensureLoop();
    }
  }

  private unlock(): void {
    if (this.unlocked && this.ctx !== null) return;
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor === undefined) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.settings.volume * 0.32;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
      this.unlocked = true;
      void this.ctx.resume().catch(() => undefined);
      this.ensureLoop();
    } catch {
      this.ctx = null;
      this.unlocked = false;
    }
  }

  private ensureLoop(): void {
    if (this.ctx === null || this.ctx.state !== 'running' || !this.settings.music) {
      if (this.loopTimer !== undefined) {
        window.clearInterval(this.loopTimer);
        this.loopTimer = undefined;
      }
      return;
    }
    if (this.loopTimer !== undefined) return;
    // 每 300ms 推进一步：低开销的 16 步循环旋律 + 稀疏贝斯；隐藏页面时由 visibilitychange 暂停上下文
    this.loopTimer = window.setInterval(() => this.scheduleMusicStep(), 300);
  }

  private scheduleMusicStep(): void {
    const ctx = this.ctx;
    if (ctx === null || this.musicGain === null || !this.settings.music || ctx.state !== 'running' || document.hidden) return;
    const root = SCENE_ROOT[this.scene] ?? 261.63;
    const t = ctx.currentTime + 0.04;
    // 每 8 步一个乐句；稀疏、柔和的五声音阶
    const pattern = [0, 2, 4, 2, 7, -1, 4, 2, 0, 2, 5, -1, 4, 2, 0, -1];
    const stepIndex = this.step % pattern.length;
    const degree = pattern[stepIndex] ?? -1;
    if (degree >= 0) {
      const midi = MELODY_SCALE.includes(degree) ? degree : 0;
      this.tone(ctx, this.musicGain, root * Math.pow(2, midi / 12), t, 0.26, 'triangle', 0.12);
    }
    if (stepIndex % 4 === 0) {
      const bassNotes = { classroom: 0, corridor: -3, playground: 2, office: -5, home: -7, library: 0, rooftop: -3 } as Record<string, number>;
      const bass = root * Math.pow(2, (bassNotes[this.scene] ?? -12) / 12);
      this.tone(ctx, this.musicGain, bass, t, 0.48, 'sine', 0.2);
    }
    this.step += 1;
  }

  private tone(ctx: AudioContext, dest: AudioNode, freq: number, start: number, duration: number, type: OscillatorType, peak: number): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    } catch {
      // 忽略个别音频节点失败，不影响游戏
    }
  }

  private sfxNote(freq: number, duration: number, delay: number, type: OscillatorType, peak = 0.24): void {
    const ctx = this.ctx;
    if (ctx === null || this.sfxGain === null) return;
    this.tone(ctx, this.sfxGain, freq, ctx.currentTime + delay, duration, type, peak);
  }

  /** 播放音效：只在首次手势解锁后生效，绝不抛错。 */
  play(name: SfxName): void {
    if (!this.unlocked || this.ctx === null || this.ctx.state !== 'running') return;
    if (!this.settings.sfx && name !== 'scene') return;
    try {
      switch (name) {
        case 'click': this.sfxNote(620, 0.035, 0, 'triangle', 0.08); break;
        case 'success': this.sfxNote(523.25, 0.1, 0, 'triangle'); this.sfxNote(659.25, 0.12, 0.09, 'triangle'); this.sfxNote(783.99, 0.22, 0.18, 'triangle'); break;
        case 'win': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.sfxNote(f, i === 3 ? 0.42 : 0.14, i * 0.12, 'triangle', 0.26)); break;
        case 'error': this.sfxNote(220, 0.16, 0, 'sawtooth', 0.13); this.sfxNote(185, 0.22, 0.12, 'sawtooth', 0.12); break;
        case 'lose': this.sfxNote(329.63, 0.2, 0, 'triangle'); this.sfxNote(261.63, 0.24, 0.18, 'triangle'); this.sfxNote(196, 0.36, 0.36, 'triangle'); break;
        case 'scene': this.sfxNote(392, 0.09, 0, 'sine', 0.16); this.sfxNote(523.25, 0.16, 0.08, 'sine', 0.16); break;
        case 'event': this.sfxNote(440, 0.12, 0, 'square', 0.1); this.sfxNote(587.33, 0.14, 0.11, 'square', 0.1); this.sfxNote(659.25, 0.24, 0.22, 'triangle', 0.18); break;
        case 'card': this.sfxNote(660, 0.06, 0, 'square', 0.09); break;
        case 'shoot': this.sfxNote(740, 0.06, 0, 'sine', 0.16); break;
        case 'whistle': this.sfxNote(880, 0.22, 0, 'sine', 0.18); break;
        default: break;
      }
    } catch {
      // ignore
    }
  }

  /** 场景切换：更新 BGM 根音/低音并播放场景提示音。 */
  setScene(theme: string): void {
    if (this.scene === theme) return;
    this.scene = SCENE_ROOT[theme] === undefined ? 'classroom' : theme;
    this.step = 0;
    if (this.unlocked) this.play('scene');
  }
}

function btnAttr(btn: HTMLButtonElement, pressed: boolean): void {
  btn.setAttribute('aria-pressed', String(pressed));
}
