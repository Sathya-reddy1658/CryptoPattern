import { BloomEffect, ChromaticAberrationEffect, EffectComposer, EffectPass, RenderPass, VignetteEffect } from "postprocessing";
import { HalfFloatType, Vector2, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import { HITS, shotAt, smooth, storyAt, type StoryState } from "@/lib/ui/trade";
import { isWide } from "@/lib/ui/wide";
import { Canyon } from "./canyon";
import { stage } from "./stage-state";
import { StoryScene } from "./story-scene";

const HERO_FOV = 52;
const STORY_FOV = 34;

interface Eye {
  x: number;
  y: number;
}

/** Aims the camera for the hero flight. */
function flyHero(camera: PerspectiveCamera, eye: Eye, time: number, tall: boolean) {
  const out = smooth(stage.hero);
  camera.fov = tall ? 68 : HERO_FOV;
  camera.position.set(Math.sin(time * 0.17) * 1.1 + eye.x * 2.2, 3.4 + Math.sin(time * 0.23) * 0.5 - eye.y * 1.1 + out * 7, 8);
  camera.lookAt(eye.x * 5, (tall ? 3.2 : 4.2) - eye.y * 1.6 + out * 14, -40);
  camera.rotation.z += -eye.x * 0.03 + Math.sin(time * 0.13) * 0.012;
}

/** Aims the camera for one moment of the story, whatever the shape of the screen. */
function flyStory(camera: PerspectiveCamera, eye: Eye, width: number, height: number) {
  const tall = !isWide();
  const shot = shotAt(stage.story, tall);
  camera.fov = STORY_FOV;
  const half = Math.tan((STORY_FOV * Math.PI) / 360) * (width / height);
  // Tall shots are framed for a phone. A squarer screen steps back, so every price line still fits.
  const far = (shot.width * (tall ? Math.max(1, width / height / 0.52) : 1)) / (2 * half);
  const yaw = shot.yaw + eye.x * 0.07;
  const pitch = shot.pitch + eye.y * 0.05;
  camera.position.set(shot.x + Math.sin(yaw) * Math.cos(pitch) * far, shot.y + Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far);
  camera.lookAt(shot.x, shot.y, 0);
  // Leave room for the captions: on the left of wide screens, at the top of tall ones.
  if (tall) camera.setViewOffset(width, height, 0, -height * 0.09, width, height);
  else camera.setViewOffset(width, height, -width * 0.17, -height * 0.03, width, height);
}

/** The stop being hit rattles the camera; each target gives it one short kick. */
function shake(camera: PerspectiveCamera, s: StoryState, time: number) {
  const hit = Math.sin(Math.PI * Math.min(1, s.struck * 1.4)) * 0.028;
  const kick = [HITS.tp1, HITS.tp2, HITS.tp3].reduce((sum, at) => sum + Math.max(0, 1 - Math.abs(s.win - at + 0.1) / 0.35), 0) * 0.012;
  camera.rotation.z += Math.sin(time * 61) * hit + kick;
  camera.rotation.x += Math.cos(time * 73) * hit * 0.6;
}

/** Runs the camera, the two scenes and the glow, one frame at a time. */
export class Director {
  private readonly canyon: Canyon;
  private readonly story: StoryScene;
  private readonly composer: EffectComposer | null = null;
  private readonly split = new ChromaticAberrationEffect({ offset: new Vector2(0, 0), radialModulation: true, modulationOffset: 0.1 });
  private readonly eye: Eye = { x: 0, y: 0 };
  private time = 4;

  constructor(
    private readonly gl: WebGLRenderer,
    private readonly scene: Scene,
    private readonly camera: PerspectiveCamera,
    light: boolean,
  ) {
    this.canyon = new Canyon(light);
    this.story = new StoryScene(light);
    scene.add(this.canyon.group, this.story.group);
    this.story.lightDust = light;
    // Phones skip the glow passes: the shaders already glow without them.
    if (light) return;
    this.composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 4 });
    this.composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({ intensity: 1.0, luminanceThreshold: 0.42, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.72 });
    this.composer.addPass(new EffectPass(camera, bloom, new VignetteEffect({ darkness: 0.62, offset: 0.28 })));
    this.composer.addPass(new EffectPass(camera, this.split));
  }

  /** Draws both scenes once, so the graphics chip prepares the story now and not in the middle of a scroll. */
  warmUp() {
    this.canyon.group.visible = this.story.group.visible = true;
    if (this.composer) this.composer.render(0);
    else this.gl.render(this.scene, this.camera);
  }

  resize(width: number, height: number) {
    this.composer?.setSize(width, height);
  }

  frame(delta: number, width: number, height: number, density: number) {
    const dt = Math.min(delta, 0.05);
    const { eye, camera, canyon, story } = this;
    this.time += dt;
    eye.x += (stage.aim.x - eye.x) * Math.min(1, dt * 3.5);
    eye.y += (stage.aim.y - eye.y) * Math.min(1, dt * 3.5);

    canyon.group.visible = !stage.inStory;
    story.group.visible = stage.inStory;
    camera.near = 0.1;
    camera.far = 400;
    camera.aspect = width / height;
    if (stage.inStory) {
      flyStory(camera, eye, width, height);
      shake(camera, storyAt(stage.story), this.time);
    } else {
      camera.clearViewOffset();
      flyHero(camera, eye, this.time, height > width);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // How many pixels one world unit covers at a distance of one, so points keep their size on every screen.
    const pixels = (height * density) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    if (stage.inStory) story.update(stage.story, this.time, pixels, camera, width, height);
    else canyon.update(dt, this.time, stage.hero, pixels, width / height);

    if (!this.composer) return this.gl.render(this.scene, camera);
    const tear = stage.inStory ? storyAt(stage.story).rewind * 0.012 : smooth(stage.hero) * 0.004;
    this.split.offset.set(tear, tear * 0.3);
    this.composer.render(dt);
  }

  dispose() {
    this.scene.remove(this.canyon.group, this.story.group);
    this.canyon.dispose();
    this.story.dispose();
    this.composer?.dispose();
  }
}
