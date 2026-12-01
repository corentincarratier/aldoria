shader_type spatial;

uniform vec4 chaux : source_color;
varying vec3 monde;
varying float hauteur;

void vertex() {
	monde = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	hauteur = VERTEX.y;
}

float graine(vec3 p) {
	return fract(sin(dot(p, vec3(113.7, 271.9, 53.1))) * 43758.5453);
}

float bruit(vec3 p) {
	vec3 i = floor(p);
	vec3 f = smoothstep(vec3(0.0), vec3(1.0), fract(p));
	float bas = mix(mix(graine(i), graine(i + vec3(1, 0, 0)), f.x),
		mix(graine(i + vec3(0, 1, 0)), graine(i + vec3(1, 1, 0)), f.x), f.y);
	float haut = mix(mix(graine(i + vec3(0, 0, 1)), graine(i + vec3(1, 0, 1)), f.x),
		mix(graine(i + vec3(0, 1, 1)), graine(i + vec3(1, 1, 1)), f.x), f.y);
	return mix(bas, haut, f.z);
}

void fragment() {
	float tache = bruit(monde * vec3(3.2, 1.6, 3.2));
	float irr = bruit(monde * 31.0);
	float pied = mix(0.87, 1.0, smoothstep(-1.65, -0.61, hauteur));
	ALBEDO = chaux.rgb * pied * (0.90 + tache * 0.13 + irr * 0.055);
	ROUGHNESS = 0.91;
}
