/** The Gather meadow — a 45-second Phaser scene. Today's materials drift down with a
 * leaf-like sway; tap to catch. Rarely, a golden trinket falls. All textures are
 * generated at runtime (no assets), motion is hand-rolled (no physics plugin), and
 * the juice comes from tweens, floating text, camera shake, and burst particles.
 *
 * This module is a lazy chunk: Phaser's ~1 MB never blocks the doormat or unwrap. */

import Phaser from 'phaser';
import { MATERIAL_BY_ID } from '../../../shared/catalog';
import type { GatherResult } from '../screens/GatherScreen';

const ROUND_MS = 45_000;
const SPAWN_START_MS = 640;
const SPAWN_END_MS = 400;
const TRINKET_DROPS = 3;
const COMBO_WINDOW_MS = 1400;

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

class GatherScene extends Phaser.Scene {
  private materialIds: string[] = [];
  private onDone: (result: GatherResult) => void = () => {};
  private counts: Record<string, number> = {};
  private spawned = 0;
  private caughtTotal = 0;
  private combo = 0;
  private maxCombo = 0;
  private lastCatchAt = 0;
  private startedAt = 0;
  private over = false;
  private fallers: FallingSprite[] = [];
  private hud!: Phaser.GameObjects.Text;
  private timerBar!: Phaser.GameObjects.Rectangle;
  private trinketCaught = false;

  init(data: { materialIds: string[]; onDone: (result: GatherResult) => void }): void {
    this.materialIds = data.materialIds;
    this.onDone = data.onDone;
    this.counts = Object.fromEntries(data.materialIds.map((id) => [id, 0]));
    this.spawned = 0;
    this.caughtTotal = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.over = false;
    this.trinketCaught = false;
    this.fallers = [];
  }

  create(): void {
    this.startedAt = this.time.now;
    this.makeTextures();

    // HUD: catch counter + shrinking timer bar
    this.hud = this.add
      .text(12, 10, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '18px',
        color: '#38502e',
      })
      .setDepth(10);
    this.updateHud();

    this.timerBar = this.add
      .rectangle(0, 0, this.scale.width, 5, 0xe2a53f)
      .setOrigin(0, 0)
      .setDepth(10);
    this.tweens.add({
      targets: this.timerBar,
      scaleX: 0,
      duration: ROUND_MS,
      ease: 'Linear',
    });

    // spawn cadence ramps up gently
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

    // three golden trinket windows, spread through the round
    for (let i = 0; i < TRINKET_DROPS; i++) {
      const at = ROUND_MS * (0.22 + i * 0.27) + Math.random() * 3000;
      this.time.delayedCall(at, () => this.spawnTrinket());
    }

    this.time.delayedCall(ROUND_MS, () => this.finish());
  }

  override update(_time: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    const h = this.scale.height;
    for (const sprite of this.fallers) {
      if (!sprite.active || sprite.caught) continue;
      sprite.y += (sprite.vy ?? 80) * dt;
      sprite.swayPhase = (sprite.swayPhase ?? 0) + (sprite.swayFreq ?? 1.6) * dt;
      sprite.x = (sprite.baseX ?? sprite.x) + Math.sin(sprite.swayPhase) * (sprite.swayAmp ?? 18);
      sprite.rotation = Math.sin(sprite.swayPhase * 0.8) * 0.35;
      if (sprite.y > h + 40) {
        sprite.destroy();
      }
    }
    this.fallers = this.fallers.filter((s) => s.active);
  }

  // -------------------------------------------------------------------------

  private makeTextures(): void {
    for (const id of this.materialIds) {
      const color = Phaser.Display.Color.HexStringToColor(
        MATERIAL_BY_ID.get(id)?.color ?? '#b08968'
      ).color;
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.14);
      g.fillCircle(19, 21, 15);
      g.fillStyle(color, 1);
      g.fillCircle(18, 18, 15);
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(13, 12, 5);
      g.generateTexture(`mat-${id}`, 38, 40);
      g.destroy();
    }

    // golden trinket star
    const g = this.add.graphics();
    g.fillStyle(0xc9a227, 1);
    g.fillCircle(20, 20, 12);
    g.fillStyle(0xf2cc8f, 1);
    g.fillCircle(20, 20, 8);
    g.fillStyle(0xfff3d0, 0.9);
    g.fillCircle(17, 16, 3);
    g.generateTexture('trinket-star', 40, 40);
    g.destroy();

    // tiny burst dot
    const d = this.add.graphics();
    d.fillStyle(0xffffff, 1);
    d.fillCircle(4, 4, 4);
    d.generateTexture('burst-dot', 8, 8);
    d.destroy();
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
    // generous touch target for thumbs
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

    // sparkle pulse so it reads as special
    this.tweens.add({
      targets: sprite,
      scale: { from: 1, to: 1.25 },
      yoyo: true,
      repeat: -1,
      duration: 320,
      ease: 'Sine.easeInOut',
    });
  }

  private catchSprite(sprite: FallingSprite): void {
    if (this.over || sprite.caught || !sprite.active) return;
    sprite.caught = true;
    sprite.disableInteractive();

    const now = this.time.now;
    this.combo = now - this.lastCatchAt <= COMBO_WINDOW_MS ? this.combo + 1 : 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.lastCatchAt = now;

    if (sprite.isTrinket) {
      this.trinketCaught = true;
      this.cameras.main.shake(140, 0.006);
      this.cameras.main.flash(180, 249, 237, 210);
    } else if (sprite.matId) {
      this.counts[sprite.matId] = (this.counts[sprite.matId] ?? 0) + 1;
      this.caughtTotal++;
    }
    this.updateHud();

    // pop + burst
    this.burst(sprite.x, sprite.y, sprite.isTrinket ? 0xf2cc8f : 0xffffff);
    this.tweens.add({
      targets: sprite,
      scale: 1.5,
      alpha: 0,
      y: sprite.y - 26,
      duration: 240,
      ease: 'Back.easeOut',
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
      const emoji = MATERIAL_BY_ID.get(id)?.emoji ?? '·';
      return `${emoji}${this.counts[id] ?? 0}`;
    });
    if (this.trinketCaught) parts.push('⭐!');
    this.hud.setText(parts.join('  '));
  }

  private finish(): void {
    if (this.over) return;
    this.over = true;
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
      this.onDone({ caught: this.counts, score });
    });
  }
}

/** Mounts the game into `parent`; returns a dispose function. */
export function mountGatherGame(
  parent: HTMLElement,
  materialIds: string[],
  onDone: (result: GatherResult) => void
): () => void {
  let finished = false;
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
    onDone: (result: GatherResult) => {
      if (finished) return;
      finished = true;
      onDone(result);
    },
  });
  return () => {
    game.destroy(true);
  };
}
