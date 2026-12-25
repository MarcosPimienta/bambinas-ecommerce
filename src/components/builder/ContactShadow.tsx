import * as THREE from "three";

/** The GLB floor is 0.5 mm below the origin. Soften the contact under its footprint. */
export function ContactShadow({cols, rows, rounded = false, circular = false}: {cols: number; rows: number; rounded?: boolean; circular?: boolean}) {
  return (
    <group position-y={-0.01} rotation-x={-Math.PI / 2}>
      <mesh raycast={() => null}>
        <planeGeometry args={[cols + 1, rows + 1]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={{ halfSize: { value: new THREE.Vector2(cols / 2, rows / 2) }, radius: { value: circular ? Math.min(cols, rows)/2 : rounded ? Math.min(.19, cols/2) : 0 } }}
          vertexShader={`
            varying vec2 point;
            void main() {
              point = position.xy;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }
          `}
          fragmentShader={`
            varying vec2 point;
            uniform vec2 halfSize;
            uniform float radius;
            void main() {
              vec2 q = abs(point) - halfSize + radius;
              float d = max(0., length(max(q, 0.)) - radius);
              float alpha = radius > 0.
                ? 0.46 * exp(-11.0 * d) + 0.22 * exp(-7.0 * d * d)
                : 0.74 * exp(-13.0 * d);
              gl_FragColor = vec4(0.11, 0.038, 0.01, alpha);
            }
          `}
        />
      </mesh>
    </group>
  );
}
