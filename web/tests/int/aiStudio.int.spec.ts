import { describe, expect, it } from 'vitest'

import {
  activeAiProvider,
  aiStudioEnabled,
  angleLabelFor,
  buildAiModelPrompt,
  parseGradioSseOutput,
  validateAiStudioConfig,
} from '@/lib/aiStudio'

describe('modelaje con IA (Estudio Mouse Shop)', () => {
  it('genera prompt de cintura para arriba para camisetas con etnia, piel y ángulo', () => {
    const prompt = buildAiModelPrompt(
      {
        garmentType: 'camiseta',
        gender: 'hombre',
        ethnicity: 'latino',
        skinTone: 'trigueno',
        age: 'joven',
        build: 'atletica',
        backdrop: 'estudio-hueso',
        angles: ['frente'],
        extraNotes: 'Mantener el estampado frontal intacto',
      },
      'frente',
    )
    expect(prompt).toContain('Waist-up commercial fashion portrait')
    expect(prompt).toContain('Latin American (Ecuadorian)')
    expect(prompt).toContain('medium warm brown/tan skin tone')
    expect(prompt).toContain('front-facing pose')
    expect(prompt).toContain('#F3EFE6')
    expect(prompt).toContain('Mantener el estampado frontal intacto')
  })

  it('usa encuadre de solo pies y etiquetas de calzado para zapatillas', () => {
    const prompt = buildAiModelPrompt(
      {
        garmentType: 'zapatillas',
        gender: 'mujer',
        ethnicity: 'afrodescendiente',
        skinTone: 'ebano',
        age: 'adulto',
        build: 'regular',
        backdrop: 'estudio-tinta',
        angles: ['espalda'],
      },
      'espalda',
    )
    expect(prompt).toContain('only the feet/ankles')
    expect(prompt).toContain('back heel counters')
    expect(angleLabelFor('zapatillas', 'frente')).toContain('punteras')
    expect(angleLabelFor('zapatillas', 'espalda')).toContain('talones')
    expect(angleLabelFor('pantalon', 'espalda')).toBe('De espaldas')
  })

  it('usa encuadre cintura-rodillas para pantaloneta y cintura-pies para pantalón', () => {
    const shortPrompt = buildAiModelPrompt(
      {
        garmentType: 'pantaloneta',
        gender: 'hombre',
        ethnicity: 'mestizo',
        skinTone: 'trigueno-claro',
        age: 'joven',
        build: 'atletica',
        backdrop: 'urbano',
        angles: ['izquierda'],
      },
      'izquierda',
    )
    const pantsPrompt = buildAiModelPrompt(
      {
        garmentType: 'pantalon',
        gender: 'mujer',
        ethnicity: 'caucasico',
        skinTone: 'claro',
        age: 'adulto',
        build: 'regular',
        backdrop: 'estudio-blanco',
        angles: ['derecha'],
      },
      'derecha',
    )
    expect(shortPrompt).toContain('waist down to below the knees')
    expect(pantsPrompt).toContain('waist down to the shoes')
  })

  it('valida la configuración y exige al menos un ángulo', () => {
    expect(validateAiStudioConfig({ garmentType: 'camiseta', angles: [] })).toMatchObject({ ok: false })
    expect(validateAiStudioConfig({ garmentType: 'zapatillas', angles: ['frente', 'frente', 'izquierda'] })).toEqual({
      ok: true,
      data: expect.objectContaining({
        garmentType: 'zapatillas',
        angles: ['frente', 'izquierda'],
      }),
    })
  })

  it('detecta el motor activo y extrae resultados SSE de Gradio', () => {
    expect(activeAiProvider({} as NodeJS.ProcessEnv)).toBe('hf-kontext')
    expect(aiStudioEnabled({} as NodeJS.ProcessEnv)).toBe(false)
    expect(activeAiProvider({ GEMINI_API_KEY: 'test-key' } as unknown as NodeJS.ProcessEnv)).toBe('gemini')
    expect(aiStudioEnabled({ GEMINI_API_KEY: 'test-key' } as unknown as NodeJS.ProcessEnv)).toBe(true)

    const okSse =
      'event: heartbeat\ndata: null\n\nevent: complete\ndata: [{"url":"https://black-forest-labs-flux-1-kontext-dev.hf.space/gradio_api/file=/tmp/out.webp"}, 42]\n\n'
    expect(parseGradioSseOutput(okSse)).toEqual({
      ok: true,
      url: 'https://black-forest-labs-flux-1-kontext-dev.hf.space/gradio_api/file=/tmp/out.webp',
    })

    const errSse = 'event: error\ndata: "ZeroGPU quota exceeded"\n\n'
    expect(parseGradioSseOutput(errSse)).toEqual({ ok: false, error: '"ZeroGPU quota exceeded"' })
  })
})
