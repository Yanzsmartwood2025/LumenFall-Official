export function createDoorIWaterMaterial(THREE, reflectedArches) {
    return new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            reflectedArches: { value: reflectedArches },
            lightCenters: { value: [new THREE.Vector2(), new THREE.Vector2()] }
        },
        vertexShader: `
            varying vec2 waterUv;
            varying vec3 waterPosition;
            void main() {
                waterUv = uv;
                vec4 world = modelMatrix * vec4(position, 1.0);
                waterPosition = world.xyz;
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: `
            uniform float time;
            uniform sampler2D reflectedArches;
            uniform vec2 lightCenters[2];
            varying vec2 waterUv;
            varying vec3 waterPosition;

            float ripple(vec2 p) {
                return sin(dot(p, vec2(1.7, 3.4)) - time * 1.4) * .13
                    + sin(dot(p, vec2(-.81, 6.8)) + time * 1.76) * .075
                    + sin(dot(p, vec2(3.25, -9.2)) - time * 2.22) * .036
                    + sin(dot(p, vec2(5.7, 12.4)) + time * 2.65) * .015;
            }

            void main() {
                vec2 p = waterPosition.xz;
                float wave = ripple(p);
                vec2 slope = vec2(ripple(p + vec2(.035, 0.0)), ripple(p + vec2(0.0, .035))) - wave;
                vec3 normal = normalize(vec3(-slope.x * 1.65, .20, -slope.y * 1.65));
                vec3 viewDirection = normalize(cameraPosition - waterPosition);
                vec3 reflected = reflect(-viewDirection, normal);
                float fresnel = .12 + .72 * pow(1.0 - max(0.0, dot(normal, viewDirection)), 4.0);
                vec2 reflectionUv = vec2(
                    waterUv.x + reflected.x * .075,
                    .17 + waterUv.y * .55 + reflected.y * .22
                );
                vec3 archive = texture2D(reflectedArches, clamp(reflectionUv, .015, .985)).rgb;
                vec3 color = mix(vec3(.020, .040, .055), archive * vec3(.51, .67, .76), fresnel);
                for (int i = 0; i < 2; ++i) {
                    float distanceToFire = abs(p.x - lightCenters[i].x + slope.x * 4.5);
                    float falloff = 1.0 / (1.0 + distanceToFire * distanceToFire * 1.45);
                    float glint = pow(max(0.0, dot(reflected, normalize(vec3(.0, .39, -.85)))), 11.0);
                    color += vec3(.09, .25, .39) * glint * falloff * lightCenters[i].y;
                }
                float pool = floor(p.x * .31);
                float randomValue = fract(sin(pool * 31.27) * 764.1);
                float cycle = fract(time * (.17 + randomValue * .12) + randomValue * 7.0);
                vec2 bubble = vec2(fract(p.x * .31) - (.22 + randomValue * .52), waterUv.y - .61) * vec2(2.8, 1.3);
                float foam = 1.0 - smoothstep(.014, .035, abs(length(bubble) - cycle * .17));
                color += vec3(.11, .20, .24) * foam * pow(1.0 - cycle, 1.7) * step(.70, randomValue);
                color *= .83 + .17 * smoothstep(.0, .47, waterUv.y);
                gl_FragColor = vec4(color, 1.0);
            }`
    });
}
