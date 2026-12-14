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

export type AiProvider = 'gemini' | 'hf-kontext'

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
    prompt: 'FRONT VIEW facing straight toward the camera, relaxed confident studio stance looking forward',
    shoePrompt: 'LOW-ANGLE FRONT VIEW showing both sneakers from the front/toe boxes pointing toward the camera on the studio floor',
  },
  {
    value: 'espalda',
    label: 'De espaldas',
    shoeLabel: 'Vista trasera (talones)',
    prompt: 'BACK VIEW shot directly from BEHIND the model, model turned completely away from the camera showing the back of the head, back of shoulders, and the full back side of the garment (face NOT visible)',
    shoePrompt: 'LOW-ANGLE REAR BACK VIEW shot directly from BEHIND the ankles, clearly showing the heels, rear heel counters, and heel tabs of both sneakers',
  },
  {
    value: 'izquierda',
    label: 'Perfil izquierdo',
    shoeLabel: 'Lateral izquierdo',
    prompt: 'STRICT 90-DEGREE LEFT SIDE PROFILE VIEW, model body and head turned completely sideways facing toward the LEFT edge of the frame, clearly displaying the left side cut and silhouette of the garment',
    shoePrompt: 'LOW-ANGLE 90-DEGREE LEFT SIDE PROFILE VIEW of the sneakers pointing strictly toward the LEFT edge of the frame, displaying the full lateral side panel and midsole',
  },
  {
    value: 'derecha',
    label: 'Perfil derecho',
    shoeLabel: 'Lateral derecho',
    prompt: 'STRICT 90-DEGREE RIGHT SIDE PROFILE VIEW, model body and head turned completely sideways facing toward the RIGHT edge of the frame, clearly displaying the right side cut and silhouette of the garment',
    shoePrompt: 'LOW-ANGLE 90-DEGREE RIGHT SIDE PROFILE VIEW of the sneakers pointing strictly toward the RIGHT edge of the frame, displaying the full opposite side profile, sole curve, and heel-to-toe shape',
  },
]

export const ALL_ANGLES: PoseAngle[] = ['frente', 'espalda', 'izquierda', 'derecha']

/** Indica qué motor de IA imagen-a-imagen está activo (FLUX.1-Kontext + Qwen gratis por defecto, o Gemini con clave). */
export function activeAiProvider(env: NodeJS.ProcessEnv = process.env): AiProvider {
  if (env.GEMINI_API_KEY?.trim() || env.GOOGLE_AI_API_KEY?.trim()) return 'gemini'
  return 'hf-kontext'
}

/** Indica si hay clave de pago/API propia configurada (Gemini). */
export function aiStudioEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return activeAiProvider(env) === 'gemini'
}

export function aiStudioApiKey(env: NodeJS.ProcessEnv = process.env): string {
  return (env.GEMINI_API_KEY || env.GOOGLE_AI_API_KEY || '').trim()
}

export function hfToken(env: NodeJS.ProcessEnv = process.env): string {
  return (env.HF_TOKEN || env.HUGGINGFACE_TOKEN || '').trim()
}

export function aiStudioModel(env: NodeJS.ProcessEnv = process.env): string {
  return (env.AI_STUDIO_MODEL || 'gemini-2.5-flash-image').trim()
}

export function angleLabelFor(garment: GarmentType, angle: PoseAngle): string {
  const found = ANGLE_OPTIONS.find((a) => a.value === angle)
  if (!found) return angle
  return garment === 'zapatillas' ? found.shoeLabel : found.label
}

/** Construye un prompt de edición imagen-a-imagen fiel a la prenda de referencia para cada ángulo. */
export function buildAiModelPrompt(cfg: AiModelConfig, angle: PoseAngle): string {
  const garment = GARMENT_OPTIONS.find((g) => g.value === cfg.garmentType) ?? GARMENT_OPTIONS[0]
  const gender = GENDER_OPTIONS.find((g) => g.value === cfg.gender) ?? GENDER_OPTIONS[0]
  const ethnicity = ETHNICITY_OPTIONS.find((e) => e.value === cfg.ethnicity) ?? ETHNICITY_OPTIONS[0]
  const skin = SKIN_TONE_OPTIONS.find((s) => s.value === cfg.skinTone) ?? SKIN_TONE_OPTIONS[2]
  const age = AGE_OPTIONS.find((a) => a.value === cfg.age) ?? AGE_OPTIONS[0]
  const build = BUILD_OPTIONS.find((b) => b.value === cfg.build) ?? BUILD_OPTIONS[0]
  const backdrop = BACKDROP_OPTIONS.find((b) => b.value === cfg.backdrop) ?? BACKDROP_OPTIONS[0]
  const angleDef = ANGLE_OPTIONS.find((a) => a.value === angle) ?? ANGLE_OPTIONS[0]

  const anglePrompt = cfg.garmentType === 'zapatillas' ? angleDef.shoePrompt : angleDef.prompt
  const itemDesc = cfg.productDescription?.trim() ? ` (${cfg.productDescription.trim().slice(0, 120)})` : ''
  const extra = cfg.extraNotes?.trim() ? ` Styling details: ${cfg.extraNotes.trim().slice(0, 180)}.` : ''

  const action =
    cfg.garmentType === 'zapatillas'
      ? `${anglePrompt}. Put these exact shoes from the input image${itemDesc} onto the feet of a ${gender.prompt} (${ethnicity.prompt}, ${skin.prompt}, ${build.prompt}).`
      : `${anglePrompt}. Dress a ${gender.prompt} (${ethnicity.prompt}, ${skin.prompt}, ${age.prompt}, ${build.prompt}) wearing this exact garment from the input image${itemDesc}.`

  return [
    action,
    'Preserve the exact color, fabric texture, seams, zippers, buttons, prints, silhouette, and logos of the product in the input image without changing its design.',
    `Framing: ${garment.framingPrompt}`,
    `Background: ${backdrop.prompt}.`,
    'Commercial fashion e-commerce studio photograph, crisp lighting, natural skin, no text, no watermarks.',
    extra,
  ]
    .filter(Boolean)
    .join(' ')
    .trim()
}

/** Extrae la URL de imagen resultante (o mensaje de error) desde una respuesta SSE de Gradio. */
export function parseGradioSseOutput(sseText: string): { ok: true; url: string } | { ok: false; error: string } {
  const blocks = sseText.split(/\r?\n\r?\n/)
  let lastError = ''
  for (const block of blocks) {
    const lines = block.split(/\r?\n/)
    let eventName = ''
    let dataLine = ''
    for (const line of lines) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim()
      if (line.startsWith('data:')) dataLine += line.slice(5).trim()
    }
    if (eventName === 'complete' && dataLine) {
      try {
        const parsed = JSON.parse(dataLine) as unknown
        if (Array.isArray(parsed)) {
          const first = parsed[0] as { url?: string; path?: string } | undefined
          if (first?.url && /^https?:\/\//i.test(first.url)) return { ok: true, url: first.url }
        }
      } catch {
        /* seguir buscando */
      }
    }
    if (eventName === 'error') {
      lastError = dataLine && dataLine !== 'null' ? dataLine.slice(0, 160) : 'El espacio gratuito de IA está ocupado en este momento.'
    }
  }
  return { ok: false, error: lastError || 'No se recibió imagen del motor gratuito de IA.' }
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
