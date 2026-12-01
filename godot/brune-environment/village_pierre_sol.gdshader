shader_type spatial;

varying vec3 monde;
varying float dessus;

void vertex() {
	monde = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	dessus = smoothstep(0.005, 0.012, VERTEX.y);
}

float grain(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float bruit(vec2 p) {
	vec2 i = floor(p);
	vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
	return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x),
		mix(grain(i + vec2(0.0, 1.0)), grain(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	vec2 p = monde.xz;
	float nuage = bruit(p * 1.8);
	float variation = bruit(p * 11.0 + vec2(0.6, 8.0));
	float sable = bruit(p * 59.0);
	float detail = 1.0 - smoothstep(0.18, 0.9, max(length(dFdx(p * 59.0)), length(dFdy(p * 59.0))));
	float patine = 0.83 + nuage * 0.21 + variation * 0.075 + (sable - 0.5) * 0.12 * detail;
	vec3 tonalite = mix(vec3(0.93, 0.98, 0.90), vec3(1.06, 1.0, 0.95), smoothstep(0.23, 0.73, bruit(p * 0.66)));
	ALBEDO = COLOR.rgb * tonalite * patine * mix(0.87, 1.0, dessus);
	ROUGHNESS = mix(0.93, 0.77, dessus * variation);
}
