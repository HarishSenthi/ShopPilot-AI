import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MathUtils, type ShaderMaterial } from "three";
import type { StorefrontFrame } from "@/components/landing/storefront-story";

const vertexShader = /* glsl */ `
  varying vec2 screenUv;

  void main() {
    screenUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 ground;
  uniform vec3 sage;
  uniform vec3 copper;
  uniform float aspect;
  uniform float chapter;
  uniform float sweep;
  varying vec2 screenUv;

  float halo(vec2 point, vec2 center, vec2 scale) {
    vec2 d = (point - center) * scale;
    return 1.0 - smoothstep(0.0, 1.0, dot(d, d));
  }

  void main() {
    vec2 uv = screenUv;
    float travel = sweep;
    float warRoom = smoothstep(0.48, 0.72, chapter) * (1.0 - smoothstep(0.8, 1.0, chapter));
    vec2 focus = vec2(0.66 + 0.18 * chapter + 0.08 * travel, 0.6 - 0.13 * chapter);
    float greenLight = halo(uv, focus, vec2(aspect * 1.1, 1.65));
    float warmLight = halo(uv, vec2(0.95 - 0.21 * chapter, 0.26 + 0.21 * travel), vec2(aspect * 1.2, 2.15));
    vec3 scene = mix(ground, sage, greenLight * (0.47 + 0.15 * travel));
    scene = mix(scene, copper, warmLight * (0.12 + 0.17 * warRoom));

    // Widely spaced contour lines give the light a sense of depth behind the model.
    vec2 contour = (uv - focus) * vec2(aspect, 1.0);
    float radius = length(contour);
    float band = abs(fract(radius * 8.0 - 0.24 * travel) - 0.5);
    float antialias = max(fwidth(radius * 8.0), 0.008);
    float line = 1.0 - smoothstep(0.0, antialias * 1.35, band);
    float reveal = smoothstep(0.12, 0.35, radius) * (1.0 - smoothstep(0.47, 0.85, radius));
    scene += sage * line * reveal * (0.16 + 0.23 * travel);

    gl_FragColor = vec4(scene, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function StorefrontBackdrop({ frame }: { frame: RefObject<StorefrontFrame> }) {
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    ground: { value: new Color("#122a22") },
    sage: { value: new Color("#5f7f6a") },
    copper: { value: new Color("#956d45") },
    aspect: { value: 1 },
    chapter: { value: 0 },
    sweep: { value: 0 },
  }), []);

  useFrame(({ size }) => {
    const rendered = material.current?.uniforms;
    if (!rendered) return;
    const { traffic, finance, promotion } = frame.current;
    rendered.aspect.value = MathUtils.clamp(size.width / Math.max(size.height, 1), 0.7, 1.8);
    rendered.chapter.value = traffic;
    rendered.sweep.value = Math.max(finance * 0.8, promotion * 0.65, Math.sin(traffic * Math.PI) * 0.45);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        depthWrite={false} depthTest={false} />
    </mesh>
  );
}
