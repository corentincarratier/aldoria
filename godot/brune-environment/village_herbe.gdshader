shader_type spatial;

varying vec2 sol;

float graine(vec2 p) {
	return fract(sin(dot(mod(p, 241.0), vec2(127.1, 311.7))) * 43758.5453);
}

float bruit(vec2 p) {
	vec2 i = floor(p);
	vec2 f = smoothstep(vec2(0.0), vec2(1.0), fract(p));
	return mix(mix(graine(i), graine(i + vec2(1.0, 0.0)), f.x),
		mix(graine(i + vec2(0.0, 1.0)), graine(i + vec2(1.0)), f.x), f.y);
}

void vertex() {
	sol = VERTEX.xz;
}

void fragment() {
	float prairie = bruit(sol * 0.27) * 0.65 + bruit(sol * 2.8) * 0.25 + bruit(sol * 15.0) * 0.1;
	ALBEDO = mix(vec3(0.28, 0.34, 0.14), vec3(0.49, 0.54, 0.23), prairie);
	ROUGHNESS = 1.0;
}
