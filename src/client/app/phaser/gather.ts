/** The Gather meadow — a fast 24-second Phaser scene. Today's materials drift down with a
 * leaf-like sway; tap to catch. Rarely, a golden trinket falls. All textures are
 * generated at runtime (no assets), motion is hand-rolled (no physics plugin), and
 * the juice comes from tweens, parallax, wind gusts, synthesized sound, floating
 * text, camera shake, and burst particles.
 *
 * This module is a lazy chunk: Phaser's ~1 MB never blocks the doormat or unwrap. */

import Phaser from 'phaser';
import { MATERIAL_BY_ID } from '../../../shared/catalog';
import type { GatherResult } from '../screens/GatherScreen';

const ROUND_MS = 24_000;
const SPAWN_START_MS = 560;
const SPAWN_END_MS = 330;
const COMBO_WINDOW_MS = 1400;
const GUST_MS = 1100;

// ---------------------------------------------------------------------------
// Tiny synthesized SFX — no audio assets, everything from oscillators.
// The AudioContext is created lazily inside a user gesture (first tap).
// ---------------------------------------------------------------------------

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.14;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durMs: number,
    type: OscillatorType,
    delayMs = 0,
    peak = 1
  ): void {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durMs / 1000);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.02);
  }

  /** Catch pop — pitch climbs with the combo, which players feel immediately. */
  pop(combo: number): void {
    const step = Math.min(combo, 8);
    this.tone(330 * Math.pow(1.09, step), 120, 'sine', 0, 0.9);
  }

  /** Golden trinket — a little two-note chime. */
  chime(): void {
    this.tone(660, 180, 'triangle', 0, 0.8);
    this.tone(990, 260, 'triangle', 90, 0.7);
  }

  /** Wind gust — a soft downward glide. */
  whoosh(): void {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t0);
    osc.frequency.exponentialRampToValueAtTime(90, t0 + 0.9);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.35, t0 + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.0);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 1.05);
  }

  /** Round end — gentle landing. */
  finish(): void {
    this.tone(392, 220, 'sine', 0, 0.8);
    this.tone(523, 340, 'sine', 140, 0.8);
  }
}

// ---------------------------------------------------------------------------

type FallingSprite = Phaser.GameObjects.Image & {
  matId?: string;
  vy?: number;
  swayAmp?: number;
  swayFreq?: number;
  swayPhase?: number;
  baseX?: number;
  caught?: boolean;
  isTrinket?: boolean;
};

type Drifter = { img: Phaser.GameObjects.Image; speed: number };

class GatherScene extends Phaser.Scene {
  private materialIds: string[] = [];
  private onDone: (result: GatherResult) => void = () => {};
  private sfx!: Sfx;
  private festival = false;
  private counts: Record<string, number> = {};
  private spawned = 0;
  private caughtTotal = 0;
  private combo = 0;
  private maxCombo = 0;
  private lastCatchAt = 0;
  private startedAt = 0;
  private over = false;
  private fallers: FallingSprite[] = [];
  private drifters: Drifter[] = [];
  private hud!: Phaser.GameObjects.Text;
  private comboHud!: Phaser.GameObjects.Text;
  private timerBar!: Phaser.GameObjects.Rectangle;
  private countdown!: Phaser.GameObjects.Text;
  private basket!: Phaser.GameObjects.Image;
  private trinketCaught = false;
  private gustUntil = 0;
  private gustDir = 1;

  init(data: {
    materialIds: string[];
    sfx: Sfx;
    festival: boolean;
    onDone: (result: GatherResult) => void;
  }): void {
    this.materialIds = data.materialIds;
    this.onDone = data.onDone;
    this.sfx = data.sfx;
    this.festival = data.festival;
    this.counts = Object.fromEntries(data.materialIds.map((id) => [id, 0]));
    this.spawned = 0;
    this.caughtTotal = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.over = false;
    this.trinketCaught = false;
    this.fallers = [];
    this.drifters = [];
    this.gustUntil = 0;
  }

  create(): void {
    this.startedAt = this.time.now;
    this.makeTextures();
    this.makeWeather();
    this.makeParallax();
    this.basket = this.add
      .image(this.scale.width / 2, this.scale.height - 32, 'basket')
      .setDepth(7)
      .setAlpha(0.94);

    this.hud = this.add
      .text(12, 62, '', {
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: '12px',
        color: '#38502e',
        fontStyle: 'bold',
      })
      .setDepth(10);
    this.comboHud = this.add
      .text(this.scale.width / 2, 34, '', {
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: '12px',
        color: '#7f5539',
        backgroundColor: 'rgba(253, 249, 239, 0.72)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 0)
      .setDepth(10);
    this.updateHud();

    this.timerBar = this.add
      .rectangle(0, 0, this.scale.width, 5, 0xe2a53f)
      .setOrigin(0, 0)
      .setDepth(10);
    this.countdown = this.add
      .text(this.scale.width / 2, 10, '24s', {
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: '15px',
        color: '#38502e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setDepth(10);
    this.tweens.add({
      targets: this.timerBar,
      scaleX: 0,
      duration: ROUND_MS,
      ease: 'Linear',
    });

    const scheduleSpawn = (): void => {
      if (this.over) return;
      const progress = Math.min(1, (this.time.now - this.startedAt) / ROUND_MS);
      const delay = SPAWN_START_MS + (SPAWN_END_MS - SPAWN_START_MS) * progress;
      this.time.delayedCall(delay, () => {
        this.spawnMaterial();
        scheduleSpawn();
      });
    };
    scheduleSpawn();

    const scheduleGust = (): void => {
      if (this.over) return;
      this.time.delayedCall(9000 + Math.random() * 5000, () => {
        this.startGust();
        scheduleGust();
      });
    };
    scheduleGust();

    const trinketDrops = this.festival ? 4 : 2;
    for (let i = 0; i < trinketDrops; i++) {
      const at = ROUND_MS * (0.28 + i * (this.festival ? 0.17 : 0.38)) + Math.random() * 900;
      this.time.delayedCall(at, () => this.spawnTrinket());
    }

    this.time.delayedCall(ROUND_MS, () => this.finish());
  }

  override update(_time: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    const h = this.scale.height;
    const w = this.scale.width;
    const gusting = this.time.now < this.gustUntil;
    const remaining = Math.max(0, Math.ceil((ROUND_MS - (this.time.now - this.startedAt)) / 1000));
    this.countdown?.setText(`${remaining}s`);

    for (const sprite of this.fallers) {
      if (!sprite.active || sprite.caught) continue;
      sprite.y += (sprite.vy ?? 80) * dt;
      if (gusting) {
        sprite.baseX = (sprite.baseX ?? sprite.x) + this.gustDir * 85 * dt;
      }
      sprite.swayPhase = (sprite.swayPhase ?? 0) + (sprite.swayFreq ?? 1.6) * dt;
      sprite.x = (sprite.baseX ?? sprite.x) + Math.sin(sprite.swayPhase) * (sprite.swayAmp ?? 18);
      sprite.rotation = Math.sin(sprite.swayPhase * 0.8) * 0.35;
      if (sprite.y > h + 40) sprite.destroy();
    }
    this.fallers = this.fallers.filter((s) => s.active);

    // parallax drift, wrapping around the stage
    for (const { img, speed } of this.drifters) {
      img.x -= speed * dt * (gusting ? 3 : 1);
      if (img.x < -img.displayWidth) img.x = w + img.displayWidth * 0.6;
    }
  }

  // -------------------------------------------------------------------------

  private makeTextures(): void {
    for (const id of this.materialIds) {
      const color = Phaser.Display.Color.HexStringToColor(
        MATERIAL_BY_ID.get(id)?.color ?? '#b08968'
      ).color;
      const g = this.add.graphics();
      const shape = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;
      g.fillStyle(0x000000, 0.13);
      g.fillEllipse(21, 24, 29, 18);
      g.fillStyle(color, 1);
      if (shape === 0) {
        g.fillEllipse(20, 20, 18, 34);
        g.lineStyle(2, 0xffffff, 0.42);
        g.lineBetween(20, 7, 20, 33);
      } else if (shape === 1) {
        g.fillTriangle(20, 3, 7, 23, 33, 23);
        g.fillCircle(20, 23, 12);
      } else if (shape === 2) {
        g.fillRoundedRect(5, 11, 30, 20, 7);
        g.lineStyle(3, 0xffffff, 0.35);
        g.lineBetween(10, 28, 29, 12);
      } else if (shape === 3) {
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * Math.PI * 2;
          g.fillCircle(20 + Math.cos(angle) * 9, 20 + Math.sin(angle) * 9, 7);
        }
        g.fillStyle(0xffffff, 0.55);
        g.fillCircle(20, 20, 5);
      } else if (shape === 4) {
        g.fillRoundedRect(6, 8, 28, 27, 11);
        g.lineStyle(2, 0xffffff, 0.32);
        g.strokeCircle(20, 21, 8);
      } else {
        g.fillCircle(20, 20, 15);
        g.fillStyle(0xffffff, 0.32);
        g.fillCircle(15, 14, 5);
        g.fillCircle(25, 25, 3);
      }
      g.generateTexture(`mat-${id}`, 40, 42);
      g.destroy();
    }

    const star = this.add.graphics();
    star.fillStyle(0xc9a227, 1);
    star.fillCircle(20, 20, 12);
    star.fillStyle(0xf2cc8f, 1);
    star.fillCircle(20, 20, 8);
    star.fillStyle(0xfff3d0, 0.9);
    star.fillCircle(17, 16, 3);
    star.generateTexture('trinket-star', 40, 40);
    star.destroy();

    const dot = this.add.graphics();
    dot.fillStyle(0xffffff, 1);
    dot.fillCircle(4, 4, 4);
    dot.generateTexture('burst-dot', 8, 8);
    dot.destroy();

    const cloud = this.add.graphics();
    cloud.fillStyle(0xffffff, 0.5);
    cloud.fillCircle(26, 22, 16);
    cloud.fillCircle(46, 18, 20);
    cloud.fillCircle(66, 24, 14);
    cloud.generateTexture('cloud-puff', 92, 44);
    cloud.destroy();

    const hill = this.add.graphics();
    hill.fillStyle(0x7fa374, 0.55);
    hill.fillCircle(60, 70, 58);
    hill.fillCircle(140, 78, 70);
    hill.fillCircle(220, 66, 52);
    hill.generateTexture('hill-blob', 280, 90);
    hill.destroy();

    const streak = this.add.graphics();
    streak.fillStyle(0xffffff, 0.7);
    streak.fillRect(0, 0, 26, 3);
    streak.generateTexture('wind-streak', 26, 3);
    streak.destroy();

    const basket = this.add.graphics();
    basket.fillStyle(0x7f5539, 0.95);
    basket.fillRoundedRect(2, 9, 86, 30, 8);
    basket.fillStyle(0xb08968, 1);
    basket.fillRoundedRect(0, 5, 90, 10, 5);
    basket.lineStyle(2, 0xe8dcc8, 0.52);
    for (let x = 14; x < 84; x += 15) basket.lineBetween(x, 14, x - 5, 37);
    basket.generateTexture('basket', 90, 42);
    basket.destroy();
  }

  /** The meadow wears today's weather: a sky wash and drifting ambient motes tinted
   * by the day's materials (a lavender day feels different from a pinecone day), and
   * everything turns golden on Festival Days. */
  private makeWeather(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const firstColor = MATERIAL_BY_ID.get(this.materialIds[0] ?? '')?.color ?? '#e2a53f';
    const tint = this.festival
      ? 0xf2cc8f
      : Phaser.Display.Color.HexStringToColor(firstColor).color;

    this.add
      .rectangle(0, 0, w * 2, h * 2, tint, this.festival ? 0.16 : 0.09)
      .setOrigin(0, 0)
      .setDepth(0);

    const moteColor = this.festival
      ? 0xf2cc8f
      : Phaser.Display.Color.HexStringToColor(
          MATERIAL_BY_ID.get(this.materialIds[1] ?? '')?.color ?? firstColor
        ).color;
    for (let i = 0; i < 10; i++) {
      const mote = this.add
        .image(Math.random() * w, Math.random() * h, 'burst-dot')
        .setDepth(1)
        .setTint(moteColor)
        .setAlpha(0.18 + Math.random() * 0.14)
        .setScale(0.5 + Math.random() * 0.8);
      this.tweens.add({
        targets: mote,
        y: mote.y - 30 - Math.random() * 50,
        x: mote.x + (Math.random() - 0.5) * 60,
        alpha: 0.05,
        duration: 6000 + Math.random() * 5000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private makeParallax(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < 3; i++) {
      const img = this.add
        .image(((i + 0.5) * w) / 3 + Math.random() * 40, 40 + i * 34, 'cloud-puff')
        .setDepth(0)
        .setAlpha(0.55 - i * 0.12)
        .setScale(1 + i * 0.35);
      this.drifters.push({ img, speed: 6 + i * 4 });
    }
    for (let i = 0; i < 2; i++) {
      const img = this.add
        .image((i + 0.4) * w * 0.9, h - 24 - i * 16, 'hill-blob')
        .setDepth(1)
        .setAlpha(0.5 - i * 0.18)
        .setScale(1.4 + i * 0.6);
      this.drifters.push({ img, speed: 2 + i * 2 });
    }
  }

  private startGust(): void {
    if (this.over) return;
    this.gustUntil = this.time.now + GUST_MS;
    this.gustDir = Math.random() < 0.5 ? -1 : 1;
    this.sfx.whoosh();

    const h = this.scale.height;
    const w = this.scale.width;
    for (let i = 0; i < 7; i++) {
      const y = 40 + Math.random() * (h - 90);
      const startX = this.gustDir === 1 ? -30 : w + 30;
      const streak = this.add
        .image(startX, y, 'wind-streak')
        .setDepth(6)
        .setAlpha(0.0)
        .setFlipX(this.gustDir === -1);
      this.tweens.add({
        targets: streak,
        x: this.gustDir === 1 ? w + 40 : -40,
        alpha: { from: 0.7, to: 0 },
        delay: i * 90,
        duration: 700,
        ease: 'Cubic.easeIn',
        onComplete: () => streak.destroy(),
      });
    }
  }

  private spawnMaterial(): void {
    if (this.over) return;
    const id = this.materialIds[Math.floor(Math.random() * this.materialIds.length)]!;
    const w = this.scale.width;
    const x = 30 + Math.random() * Math.max(60, w - 60);
    const sprite = this.add.image(x, -30, `mat-${id}`) as FallingSprite;
    sprite.matId = id;
    sprite.vy = 70 + Math.random() * 60;
    sprite.swayAmp = 12 + Math.random() * 20;
    sprite.swayFreq = 1.2 + Math.random() * 1.4;
    sprite.swayPhase = Math.random() * Math.PI * 2;
    sprite.baseX = x;
    sprite.setDepth(2);
    sprite.setInteractive({ useHandCursor: true });
    sprite.input!.hitArea = new Phaser.Geom.Circle(19, 20, 30);
    sprite.input!.hitAreaCallback = Phaser.Geom.Circle.Contains;
    sprite.on('pointerdown', () => this.catchSprite(sprite));
    this.fallers.push(sprite);
    this.spawned++;
  }

  private spawnTrinket(): void {
    if (this.over || this.trinketCaught) return;
    const w = this.scale.width;
    const x = 40 + Math.random() * Math.max(60, w - 80);
    const sprite = this.add.image(x, -30, 'trinket-star') as FallingSprite;
    sprite.isTrinket = true;
    sprite.vy = 120 + Math.random() * 40;
    sprite.swayAmp = 26;
    sprite.swayFreq = 2.1;
    sprite.swayPhase = Math.random() * Math.PI * 2;
    sprite.baseX = x;
    sprite.setDepth(3);
    sprite.setInteractive({ useHandCursor: true });
    sprite.input!.hitArea = new Phaser.Geom.Circle(20, 20, 32);
    sprite.input!.hitAreaCallback = Phaser.Geom.Circle.Contains;
    sprite.on('pointerdown', () => this.catchSprite(sprite));
    this.fallers.push(sprite);

    this.tweens.add({
      targets: sprite,
      scale: { from: 1, to: 1.25 },
      yoyo: true,
      repeat: -1,
      duration: 320,
      ease: 'Sine.easeInOut',
    });
  }

  private catchSprite(sprite: FallingSprite, allowSweep = true): void {
    if (this.over || sprite.caught || !sprite.active) return;
    sprite.caught = true;
    sprite.disableInteractive();

    const now = this.time.now;
    this.combo = now - this.lastCatchAt <= COMBO_WINDOW_MS ? this.combo + 1 : 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.lastCatchAt = now;
    const comboAtCatch = this.combo;
    this.time.delayedCall(COMBO_WINDOW_MS, () => {
      if (
        !this.over &&
        this.combo === comboAtCatch &&
        this.time.now - this.lastCatchAt >= COMBO_WINDOW_MS
      ) {
        this.combo = 0;
        this.updateHud();
      }
    });

    if (sprite.isTrinket) {
      this.trinketCaught = true;
      this.sfx.chime();
      this.cameras.main.shake(140, 0.006);
      this.cameras.main.flash(180, 249, 237, 210);
    } else if (sprite.matId) {
      this.counts[sprite.matId] = (this.counts[sprite.matId] ?? 0) + 1;
      this.caughtTotal++;
      this.sfx.pop(this.combo);
    }
    this.updateHud();

    this.burst(sprite.x, sprite.y, sprite.isTrinket ? 0xf2cc8f : 0xffffff);
    if (this.basket) {
      this.tweens.add({
        targets: this.basket,
        angle: { from: -2, to: 2 },
        scale: { from: 1.05, to: 1 },
        duration: 160,
        yoyo: true,
      });
    }
    this.tweens.add({
      targets: sprite,
      x: this.basket?.x ?? sprite.x,
      y: this.basket?.y ?? sprite.y,
      scale: 0.55,
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeIn',
      onComplete: () => sprite.destroy(),
    });

    if (this.combo >= 3) {
      const pop = this.add
        .text(sprite.x, sprite.y - 34, `x${this.combo}!`, {
          fontFamily: 'Georgia, serif',
          fontSize: '22px',
          color: '#7f5539',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(5);
      this.tweens.add({
        targets: pop,
        y: pop.y - 34,
        alpha: 0,
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => pop.destroy(),
      });
    }
    if (allowSweep && this.combo > 0 && this.combo % 5 === 0) {
      this.postalSweep(sprite.x, sprite.y);
    }
  }

  /** Every fifth quick catch creates a postal sweep: a visible Phaser spatial pulse
   * bends the three nearest materials into the basket. It rewards route planning
   * rather than pure tapping and makes the combo system change the playfield. */
  private postalSweep(x: number, y: number): void {
    const nearby = this.fallers
      .filter((candidate) => candidate.active && !candidate.caught && !candidate.isTrinket)
      .map((candidate) => ({
        candidate,
        distance: Phaser.Math.Distance.Between(x, y, candidate.x, candidate.y),
      }))
      .filter(({ distance }) => distance <= 170)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);
    if (nearby.length === 0) return;

    this.sfx.whoosh();
    this.cameras.main.flash(120, 249, 237, 210, false);
    const pulse = this.add
      .circle(x, y, 22, 0xf2cc8f, 0.22)
      .setStrokeStyle(3, 0xe2a53f, 0.8)
      .setDepth(6);
    this.tweens.add({
      targets: pulse,
      scale: 7,
      alpha: 0,
      duration: 430,
      ease: 'Cubic.easeOut',
      onComplete: () => pulse.destroy(),
    });
    const label = this.add
      .text(x, y - 50, 'POSTAL SWEEP!', {
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: '15px',
        color: '#7f5539',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(8);
    this.tweens.add({
      targets: label,
      y: label.y - 28,
      alpha: 0,
      duration: 650,
      onComplete: () => label.destroy(),
    });
    nearby.forEach(({ candidate }, index) => {
      this.time.delayedCall(index * 70, () => this.catchSprite(candidate, false));
    });
  }

  private burst(x: number, y: number, tint: number): void {
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 26 + Math.random() * 26;
      const dot = this.add.image(x, y, 'burst-dot').setDepth(4).setTint(tint);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.4,
        duration: 380 + Math.random() * 160,
        ease: 'Cubic.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private updateHud(): void {
    const parts = this.materialIds.map((id) => {
      const name = MATERIAL_BY_ID.get(id)?.name ?? id;
      return `${name.slice(0, 3).toUpperCase()} ${this.counts[id] ?? 0}`;
    });
    if (this.trinketCaught) parts.push('GOLD ✓');
    this.hud.setText(parts.join(' · '));
    this.comboHud.setText(`Postal Sweep · ${this.combo % 5}/5 quick catches`);
  }

  private finish(): void {
    if (this.over) return;
    this.over = true;
    this.sfx.finish();
    for (const sprite of this.fallers) sprite.disableInteractive();

    const score = Math.max(
      0,
      Math.min(1, (this.caughtTotal / Math.max(12, this.spawned)) * 0.85 + this.maxCombo * 0.02)
    );

    const done = this.add
      .text(this.scale.width / 2, this.scale.height / 2, 'Basket’s full! 🧺', {
        fontFamily: 'Georgia, serif',
        fontSize: '26px',
        color: '#38502e',
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0);
    this.tweens.add({ targets: done, alpha: 1, scale: { from: 0.8, to: 1 }, duration: 350 });

    this.time.delayedCall(900, () => {
      this.onDone({ caught: this.counts, score, trinketCaught: this.trinketCaught });
    });
  }
}

export type GatherGameHandle = {
  dispose: () => void;
  setMuted: (muted: boolean) => void;
};

/** Mounts the game into `parent`; returns a handle for cleanup and the mute toggle. */
export function mountGatherGame(
  parent: HTMLElement,
  materialIds: string[],
  onDone: (result: GatherResult) => void,
  opts: { festival?: boolean } = {}
): GatherGameHandle {
  let finished = false;
  const sfx = new Sfx();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    width: parent.clientWidth || 360,
    height: parent.clientHeight || 480,
    scale: {
      mode: Phaser.Scale.RESIZE,
    },
  });
  game.scene.add('gather', GatherScene, true, {
    materialIds,
    sfx,
    festival: opts.festival === true,
    onDone: (result: GatherResult) => {
      if (finished) return;
      finished = true;
      onDone(result);
    },
  });
  return {
    dispose: () => game.destroy(true),
    setMuted: (muted: boolean) => {
      sfx.muted = muted;
    },
  };
}
