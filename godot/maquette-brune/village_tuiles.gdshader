shader_type spatial;

uniform vec4 terre_cuite : source_color;
uniform vec2 pente;
varying vec3 local;
varying vec3 normale_locale;

void vertex() {
	local = VERTEX;
	normale_locale = NORMAL;
}

void fragment() {
	float rangee = abs(local.x) * length(pente) / pente.x / 0.31;
	float colonne = local.z / 0.38 + mod(floor(rangee), 2.0) * 0.5;
	vec2 tuile = fract(vec2(rangee, colonne));
	float variation = fract(sin(dot(floor(vec2(rangee, colonne)), vec2(127.1, 311.7))) * 43758.5453);
	float joint = smoothstep(0.012, 0.070, tuile.x) * smoothstep(0.008, 0.047, tuile.y);
	float lisibilite = 1.0 - smoothstep(0.18, 0.50, max(fwidth(rangee), fwidth(colonne)));
	float nuance = mix(0.91, mix(0.59, 1.0, joint) * (0.88 + variation * 0.20), lisibilite);
	float colombage = smoothstep(0.05, 0.08, abs(abs(local.x) - (local.y + pente.y * 0.5) * 0.63));
	vec3 pignon = mix(vec3(0.38, 0.21, 0.11), vec3(0.73, 0.61, 0.43), colombage);
	ALBEDO = mix(terre_cuite.rgb * nuance, pignon, step(0.8, abs(normale_locale.z)));
	ROUGHNESS = 0.91;
}
