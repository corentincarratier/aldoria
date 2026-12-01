shader_type spatial;
varying vec3 point;
uniform bool bassin_patine = false;
uniform vec4 profond : source_color = vec4(0.085, 0.55, 0.55, 1.0);
uniform vec4 reflet : source_color = vec4(0.34, 0.78, 0.73, 1.0);

void vertex() {
	point = VERTEX;
}

float onde(vec2 p, vec2 impact) {
	float d = length(p - impact);
	return smoothstep(0.72, 0.98, cos(96.0*d - TIME*5.0)) * exp(-11.0*d);
}

void fragment() {
	vec2 p = point.xz;
	float rides = sin(24.0*p.x + 7.0*p.y + TIME + 2.1*sin(15.0*p.y - TIME*0.7));
	float ecume = point.y > 0.5 ? onde(p,vec2(0.0)) :
		onde(p,vec2(0.0,-0.76)) + onde(p,vec2(0.658,0.38)) + onde(p,vec2(-0.658,0.38));
	ALBEDO = mix(profond.rgb, reflet.rgb, 0.19 + 0.21*smoothstep(0.64,1.0,rides));
	ALBEDO = mix(ALBEDO, vec3(0.72,0.93,0.88), clamp(ecume,0.0,1.0));
	ROUGHNESS = 0.36;
	if (bassin_patine) {
		ALBEDO = mix(profond.rgb, reflet.rgb, 0.06 + 0.12 * smoothstep(0.55, 1.0, rides));
		ROUGHNESS = 0.48;
	}
}
