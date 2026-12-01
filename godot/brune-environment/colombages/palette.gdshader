shader_type spatial;

uniform sampler2D texture_bois : filter_linear_mipmap, repeat_disable;
uniform bool palette_originale = true;
uniform vec3 bois;
uniform vec3 tuiles;
uniform vec3 enduit;
uniform vec3 pierre;
uniform vec3 verre;

vec3 en_lineaire(vec3 teinte) {
	return mix(teinte / 12.92, pow((teinte + 0.055) / 1.055, vec3(2.4)),
		step(vec3(0.04045), teinte));
}

vec3 en_srgb(vec3 teinte) {
	return mix(teinte * 12.92, 1.055 * pow(teinte, vec3(1.0 / 2.4)) - 0.055,
		step(vec3(0.0031308), teinte));
}

void fragment() {
	// Le premier UV porte le détail du bois. Le second contient la famille et sa nuance locale.
	int famille = int(UV2.x * 6.0);
	vec3 couleur = COLOR.rgb;
	if (!palette_originale && famille < 5) {
		vec3 teinte = bois;
		if (famille == 1) {
			teinte = tuiles;
		} else if (famille == 2) {
			teinte = enduit;
		} else if (famille == 3) {
			teinte = pierre;
		} else if (famille == 4) {
			teinte = verre;
		}
		couleur = en_lineaire(clamp(teinte + UV2.y - 0.5, 0.0, 1.0));
	}
	if (famille == 0) {
		couleur *= texture(texture_bois, UV).r / 0.84;
	}
	ALBEDO = OUTPUT_IS_SRGB ? en_srgb(max(couleur, vec3(0.0))) : couleur;
	ROUGHNESS = 0.94;
	SPECULAR = 0.07;
}
