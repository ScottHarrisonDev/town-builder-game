import {
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

const HAZE = new Color('#f8e6c8');
const SKY = new Color('#9fcfe8');
/** Low and to one side, for long late-afternoon shadows. */
const SUN_DIRECTION = new Vector3(-0.6, 0.72, 0.75).normalize();
const SUN_DISTANCE = 120;

/** The renderer, camera, light and sky: everything around the Town. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(38, 1, 0.5, 600);
  readonly renderer: WebGLRenderer;
  private readonly sun = new DirectionalLight('#ffe0b0', 2.7);
  private readonly fog = new Fog(HAZE, 40, 140);
  private readonly sky: Mesh;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.scene.background = HAZE;
    this.scene.fog = this.fog;
    this.scene.add(new HemisphereLight('#e3f0ff', '#b9b07c', 1.75));

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);

    this.sky = createSky();
    this.scene.add(this.sky);

    this.resize();
    addEventListener('resize', () => this.resize());
  }

  /** Keep haze, shadows and sky centred on whatever the camera is looking at. */
  render(focus: Vector3): void {
    const distance = this.camera.position.distanceTo(focus);
    this.fog.near = distance + 14;
    this.fog.far = distance + 95;

    // Wide enough that shadows only run out where the haze has taken over.
    const reach = Math.min(40 + distance * 0.5, 70);
    const shadowCamera = this.sun.shadow.camera;
    if (Math.abs(shadowCamera.right - reach) > 0.5) {
      shadowCamera.left = shadowCamera.bottom = -reach;
      shadowCamera.right = shadowCamera.top = reach;
      shadowCamera.near = 1;
      shadowCamera.far = SUN_DISTANCE * 2;
      shadowCamera.updateProjectionMatrix();
    }
    // Moving the light in whole units stops shadow edges shimmering while panning.
    this.sun.target.position.set(Math.round(focus.x), 0, Math.round(focus.z));
    this.sun.position
      .copy(this.sun.target.position)
      .addScaledVector(SUN_DIRECTION, SUN_DISTANCE);

    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }

  private resize(): void {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }
}

function createSky(): Mesh {
  const sky = new Mesh(
    new SphereGeometry(400, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { haze: { value: HAZE }, sky: { value: SKY } },
      vertexShader: /* glsl */ `
        varying vec3 direction;
        void main() {
          direction = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 haze;
        uniform vec3 sky;
        varying vec3 direction;
        void main() {
          float height = normalize(direction).y;
          gl_FragColor = vec4(mix(haze, sky, smoothstep(0.0, 0.4, height)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}
