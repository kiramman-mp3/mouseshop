/**
 * Reglas puras y generador de prompts para el módulo de Modelaje con IA
 * dentro del Estudio de fotos de Mouse Shop (/admin/estudio).
 */

export type GarmentType = 'camiseta' | 'zapatillas' | 'pantaloneta' | 'pantalon' | 'conjunto' | 'accesorio'
export type ModelGender = 'hombre' | 'mujer' | 'unisex' | 'juvenil'
export type ModelEthnicity = 'latino' | 'mestizo' | 'afrodescendiente' | 'caucasico' | 'asiatico' | 'andino'
export type SkinTone = 'claro' | 'trigueno-claro' | 'trigueno' | 'moreno-oscuro' | 'ebano'
export type ModelAge = 'joven' | 'adulto' | 'maduro'
export type ModelBuild = 'atletica' | 'regular' | 'robusta'
export type StudioBackdrop = 'estudio-hueso' | 'estudio-tinta' | 'estudio-blanco' | 'urbano'
export type PoseAngle = 'frente' | 'espalda' | 'izquierda' | 'derecha'

export type AiModelConfig = {
  garmentType: GarmentType
  productDescription?: string
  gender: ModelGender
  ethnicity: ModelEthnicity
  skinTone: SkinTone
  age: ModelAge
  build: ModelBuild
  backdrop: StudioBackdrop
  angles: PoseAngle[]
  extraNotes?: string
}

export type AiProvider = 'gemini' | 'pollinations-kontext' | 'pollinations-free'

export const GARMENT_OPTIONS: { value: GarmentType; label: string; framingHint: string; framingPrompt: string }[] = [
  {
    value: 'camiseta',
    label: 'Camiseta / Chompa / Buzo',
    framingHint: 'De la cintura para arriba',
    framingPrompt:
      'Waist-up commercial fashion portrait (cropped neatly at the waist/hips), focusing clearly on the upper garment worn naturally on the torso, shoulders, and sleeves.',
  },
  {
    value: 'zapatillas',
    label: 'Zapatillas / Calzado',
    framingHint: 'Solo pies y tobillos',
    framingPrompt:
      'Close-up lower-leg and feet product shot (cropped from mid-calf down to the floor, showing only the feet/ankles wearing the footwear, no face or upper body), keeping the sneakers sharp and prominent.',
  },
  {
    value: 'pantaloneta',
    label: 'Pantaloneta / Short',
    framingHint: 'De la cintura a las rodillas',
    framingPrompt:
      'Mid-body lower-garment studio framing (cropped from the waist down to below the knees), clearly showcasing the fit, cut, waistband, pockets, and fabric of the shorts.',
  },
  {
    value: 'pantalon',
    label: 'Pantalón / Jean / Jogger',
    framingHint: 'De la cintura a los pies',
    framingPrompt:
      'Lower-body studio framing from the waist down to the shoes (no head/face needed), showcasing the full length, drape, fit, and hem of the pants paired with minimal neutral footwear.',
  },
  {
    value: 'conjunto',
    label: 'Outfit completo / Vestido',
    framingHint: 'Cuerpo completo',
    framingPrompt: 'Full-body clean fashion lookbook shot from head to toe, standing naturally with balanced posture.',
  },
  {
    value: 'accesorio',
    label: 'Gorra / Mochila / Accesorio',
    framingHint: 'Plano medio de detalle',
    framingPrompt: 'Editorial close-up / medium portrait highlighting the accessory worn naturally as the clear hero product.',
  },
]

export const GENDER_OPTIONS: { value: ModelGender; label: string; prompt: string }[] = [
  { value: 'hombre', label: 'Hombre', prompt: 'male fashion model' },
  { value: 'mujer', label: 'Mujer', prompt: 'female fashion model' },
  { value: 'unisex', label: 'Unisex / Neutro', prompt: 'androgynous streetwear fashion model' },
  { value: 'juvenil', label: 'Juvenil / Adolescente', prompt: 'young athletic teen fashion model' },
]

export const ETHNICITY_OPTIONS: { value: ModelEthnicity; label: string; prompt: string }[] = [
  { value: 'latino', label: 'Latino / Ecuatoriano', prompt: 'Latin American (Ecuadorian) features' },
  { value: 'mestizo', label: 'Mestizo', prompt: 'Mestizo Latin American features' },
  { value: 'afrodescendiente', label: 'Afrodescendiente', prompt: 'Afro-descendant / Black features' },
  { value: 'caucasico', label: 'Caucásico', prompt: 'Caucasian features' },
  { value: 'asiatico', label: 'Asiático', prompt: 'East Asian features' },
  { value: 'andino', label: 'Andino / Indígena', prompt: 'Andean indigenous Latin American features' },
]

export const SKIN_TONE_OPTIONS: { value: SkinTone; label: string; swatch: string; prompt: string }[] = [
  { value: 'claro', label: 'Claro', swatch: '#F5D6C0', prompt: 'fair light skin tone' },
  { value: 'trigueno-claro', label: 'Trigueño claro', swatch: '#E2B694', prompt: 'light warm olive/tan skin tone' },
  { value: 'trigueno', label: 'Trigueño / Moreno medio', swatch: '#C68B5C', prompt: 'medium warm brown/tan skin tone' },
  { value: 'moreno-oscuro', label: 'Moreno oscuro', swatch: '#8D5524', prompt: 'deep rich brown skin tone' },
  { value: 'ebano', label: 'Ébano', swatch: '#4B2C1B', prompt: 'deep dark ebony skin tone' },
]

export const AGE_OPTIONS: { value: ModelAge; label: string; prompt: string }[] = [
  { value: 'joven', label: 'Joven (18–25)', prompt: 'aged 20-24' },
  { value: 'adulto', label: 'Adulto (26–35)', prompt: 'aged 27-33' },
  { value: 'maduro', label: 'Maduro (36–45)', prompt: 'aged 36-42' },
]

export const BUILD_OPTIONS: { value: ModelBuild; label: string; prompt: string }[] = [
  { value: 'atletica', label: 'Atlética', prompt: 'athletic toned build' },
  { value: 'regular', label: 'Regular', prompt: 'natural average build' },
  { value: 'robusta', label: 'Robusta / Relaxed', prompt: 'broad sturdy build' },
]

export const BACKDROP_OPTIONS: { value: StudioBackdrop; label: string; prompt: string }[] = [
  {
    value: 'estudio-hueso',
    label: 'Estudio Hueso Mouse Shop (#F3EFE6)',
    prompt: 'clean seamless warm bone-cream studio backdrop (#F3EFE6) with soft diffused commercial studio lighting and gentle natural floor shadows',
  },
  {
    value: 'estudio-tinta',
    label: 'Estudio Tinta oscuro (#121212)',
    prompt: 'sleek matte charcoal-black editorial studio backdrop (#121212) with crisp rim lighting highlighting product texture and silhouette',
  },
  {
    value: 'estudio-blanco',
    label: 'Estudio blanco e-commerce',
    prompt: 'pure clean off-white e-commerce photography studio seamless backdrop with even softbox lighting',
  },
  {
    value: 'urbano',
    label: 'Urbano minimalista',
    prompt: 'minimalist modern concrete architectural outdoor background with soft overcast natural daylight and shallow depth of field',
  },
]

export const ANGLE_OPTIONS: { value: PoseAngle; label: string; shoeLabel: string; prompt: string; shoePrompt: string }[] = [
  {
    value: 'frente',
    label: 'De frente',
    shoeLabel: 'Vista frontal (punteras)',
    prompt: 'front-facing pose directly toward the camera, relaxed confident stance',
    shoePrompt: 'front-facing three-quarter low-angle view showing both sneakers from the front/toe box cleanly planted on the studio floor',
  },
  {
    value: 'espalda',
    label: 'De espaldas',
    shoeLabel: 'Vista trasera (talones)',
    prompt: 'back view pose turned away from the camera, clearly displaying the back of the garment',
    shoePrompt: 'rear low-angle view showing the back heel counters, heel tabs, and rear silhouette of both sneakers on the floor',
  },
  {
    value: 'izquierda',
    label: 'Perfil izquierdo',
    shoeLabel: 'Lateral izquierdo',
    prompt: 'clean left-side profile pose (90-degree left view), showcasing the side cut and silhouette',
    shoePrompt: 'left-side profile low-angle view showing the full lateral midsole, upper panels, and swoosh/branding clearly',
  },
  {
    value: 'derecha',
    label: 'Perfil derecho',
    shoeLabel: 'Lateral derecho',
    prompt: 'clean right-side profile pose (90-degree right view), showcasing the opposite side cut and silhouette',
    shoePrompt: 'right-side profile low-angle view showing the opposite side profile, sole shape, and heel-to-toe proportions clearly',
  },
]

export const ALL_ANGLES: PoseAngle[] = ['frente', 'espalda', 'izquierda', 'derecha']

/** Indica qué motor de IA está activo según las variables de entorno (siempre hay al menos uno gratis). */
export function activeAiProvider(env: NodeJS.ProcessEnv = process.env): AiProvider {
  if (env.GEMINI_API_KEY?.trim() || env.GOOGLE_AI_API_KEY?.trim()) return 'gemini'
  if (env.POLLINATIONS_API_KEY?.trim()) return 'pollinations-kontext'
  return 'pollinations-free'
}

/** Indica si hay clave configurada para transferencia píxel a píxel de imagen de referencia (Gemini o Pollinations Kontext). */
export function aiStudioEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return activeAiProvider(env) !== 'pollinations-free'
}

export function aiStudioApiKey(env: NodeJS.ProcessEnv = process.env): string {
  return (env.GEMINI_API_KEY || env.GOOGLE_AI_API_KEY || '').trim()
}

export function pollinationsApiKey(env: NodeJS.ProcessEnv = process.env): string {
  return (env.POLLINATIONS_API_KEY || '').trim()
}

export function aiStudioModel(env: NodeJS.ProcessEnv = process.env): string {
  return (env.AI_STUDIO_MODEL || 'gemini-2.5-flash-image').trim()
}

export function angleLabelFor(garment: GarmentType, angle: PoseAngle): string {
  const found = ANGLE_OPTIONS.find((a) => a.value === angle)
  if (!found) return angle
  return garment === 'zapatillas' ? found.shoeLabel : found.label
}

/** Construye un prompt fotográfico estructurado y fiel al producto para cada ángulo seleccionado. */
export function buildAiModelPrompt(cfg: AiModelConfig, angle: PoseAngle, hasReferenceImage = true): string {
  const garment = GARMENT_OPTIONS.find((g) => g.value === cfg.garmentType) ?? GARMENT_OPTIONS[0]
  const gender = GENDER_OPTIONS.find((g) => g.value === cfg.gender) ?? GENDER_OPTIONS[0]
  const ethnicity = ETHNICITY_OPTIONS.find((e) => e.value === cfg.ethnicity) ?? ETHNICITY_OPTIONS[0]
  const skin = SKIN_TONE_OPTIONS.find((s) => s.value === cfg.skinTone) ?? SKIN_TONE_OPTIONS[2]
  const age = AGE_OPTIONS.find((a) => a.value === cfg.age) ?? AGE_OPTIONS[0]
  const build = BUILD_OPTIONS.find((b) => b.value === cfg.build) ?? BUILD_OPTIONS[0]
  const backdrop = BACKDROP_OPTIONS.find((b) => b.value === cfg.backdrop) ?? BACKDROP_OPTIONS[0]
  const angleDef = ANGLE_OPTIONS.find((a) => a.value === angle) ?? ANGLE_OPTIONS[0]

  const anglePrompt = cfg.garmentType === 'zapatillas' ? angleDef.shoePrompt : angleDef.prompt
  const itemDesc = cfg.productDescription?.trim() ? cfg.productDescription.trim().slice(0, 140) : garment.label
  const extra = cfg.extraNotes?.trim() ? ` Additional styling note: ${cfg.extraNotes.trim().slice(0, 180)}.` : ''

  const garmentInstruction = hasReferenceImage
    ? `Dress the model using the EXACT product shown in the reference image (${itemDesc}): preserve every color, logo, graphic print, fabric texture, stitching, proportions, and design detail without altering or inventing branding.`
    : `Hero product worn by the model: ${itemDesc}. Show authentic stitching, crisp silhouette, realistic fabric/material texture.`

  return [
    'Ultra-realistic commercial e-commerce fashion photography for Mouse Shop.',
    garmentInstruction,
    `Framing: ${garment.framingPrompt}`,
    `Model: ${gender.prompt}, ${ethnicity.prompt}, ${skin.prompt}, ${age.prompt}, ${build.prompt}.`,
    `Camera & Pose: ${anglePrompt}.`,
    `Environment: ${backdrop.prompt}.`,
    'Photorealistic 85mm studio lens look, natural skin texture, zero text overlays, zero watermarks.',
    extra,
  ]
    .filter(Boolean)
    .join(' ')
    .trim()
}

/** Construye la URL de generación gratuita para Pollinations (FLUX sin clave o Kontext con clave + imagen). */
export function buildPollinationsUrl(
  prompt: string,
  opts: { model?: 'flux' | 'kontext'; referenceImageUrl?: string | null; seed: number; width?: number; height?: number },
): string {
  const model = opts.model ?? 'flux'
  const clipped = prompt.slice(0, 900)
  const sp = new URLSearchParams({
    model,
    width: String(opts.width ?? 768),
    height: String(opts.height ?? 1024),
    seed: String(opts.seed),
    nologo: 'true',
    safe: 'true',
  })
  if (model === 'kontext' && opts.referenceImageUrl) {
    sp.set('image', opts.referenceImageUrl)
  }
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(clipped)}?${sp.toString()}`
}

/** Valida los parámetros recibidos por la Server Action antes de invocar la IA. */
export function validateAiStudioConfig(raw: Partial<AiModelConfig>): { ok: true; data: AiModelConfig } | { ok: false; error: string } {
  const garmentType = GARMENT_OPTIONS.some((g) => g.value === raw.garmentType) ? raw.garmentType! : null
  if (!garmentType) return { ok: false, error: 'Elige el tipo de prenda o producto.' }

  const gender = GENDER_OPTIONS.some((g) => g.value === raw.gender) ? raw.gender! : 'hombre'
  const ethnicity = ETHNICITY_OPTIONS.some((e) => e.value === raw.ethnicity) ? raw.ethnicity! : 'latino'
  const skinTone = SKIN_TONE_OPTIONS.some((s) => s.value === raw.skinTone) ? raw.skinTone! : 'trigueno'
  const age = AGE_OPTIONS.some((a) => a.value === raw.age) ? raw.age! : 'joven'
  const build = BUILD_OPTIONS.some((b) => b.value === raw.build) ? raw.build! : 'atletica'
  const backdrop = BACKDROP_OPTIONS.some((b) => b.value === raw.backdrop) ? raw.backdrop! : 'estudio-hueso'

  const validAngles = Array.isArray(raw.angles)
    ? [...new Set(raw.angles.filter((a): a is PoseAngle => ALL_ANGLES.includes(a)))]
    : []
  if (validAngles.length === 0) return { ok: false, error: 'Selecciona al menos un ángulo (frente, espalda o perfil).' }

  return {
    ok: true,
    data: {
      garmentType,
      productDescription: typeof raw.productDescription === 'string' ? raw.productDescription.trim().slice(0, 140) : '',
      gender,
      ethnicity,
      skinTone,
      age,
      build,
      backdrop,
      angles: validAngles,
      extraNotes: typeof raw.extraNotes === 'string' ? raw.extraNotes.trim().slice(0, 220) : '',
    },
  }
}
