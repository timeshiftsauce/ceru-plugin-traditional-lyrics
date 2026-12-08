import { Converter, type ConverterFunction } from 'opencc-js/cn2t'
import type { OperationLyric } from '@shiqianjiang/ceru-plugin-sdk'

export type TraditionalVariant = 'tw' | 'hk' | 't'

export type TraditionalPreferences = {
  enabled: boolean
  variant: TraditionalVariant
  convertTranslation: boolean
  showInPlayerBar: boolean
}

export const DEFAULT_PREFERENCES: TraditionalPreferences = {
  enabled: true,
  variant: 'tw',
  convertTranslation: true,
  showInPlayerBar: false,
}

const CJK_PATTERN = /[\u3400-\u9fff]/
const converterCache = new Map<TraditionalVariant, ConverterFunction>()

export function getConverter(variant: TraditionalVariant): ConverterFunction {
  let converter = converterCache.get(variant)
  if (!converter) {
    converter = Converter({ from: 'cn', to: variant })
    converterCache.set(variant, converter)
  }
  return converter
}

export function convertText(text: string, variant: TraditionalVariant): string {
  if (!text || !CJK_PATTERN.test(text)) return text
  return getConverter(variant)(text)
}

/**
 * Convert a whole line first so OpenCC phrase disambiguation works
 * (e.g. 头发 -> 頭髮 instead of 頭發), then redistribute characters back
 * into the original timed word segments.
 */
function redistribute(parts: string[], converted: string): string[] | null {
  const convertedChars = Array.from(converted)
  let cursor = 0
  const next = parts.map((part) => {
    const length = Array.from(part).length
    const slice = convertedChars.slice(cursor, cursor + length).join('')
    cursor += length
    return slice
  })
  return cursor === convertedChars.length ? next : null
}

function convertParts(parts: string[], variant: TraditionalVariant): string[] {
  const joined = parts.join('')
  if (!CJK_PATTERN.test(joined)) return parts
  const converted = convertText(joined, variant)
  return redistribute(parts, converted) ?? parts.map((part) => convertText(part, variant))
}

type LyricLine = OperationLyric['lines'][number]
type LyricWord = NonNullable<LyricLine['words']>[number]
type LyricSubLine = NonNullable<LyricLine['translations']>[number]

function convertWords(
  words: LyricWord[],
  variant: TraditionalVariant,
  convertTranslation: boolean,
): LyricWord[] {
  const nextTexts = convertParts(
    words.map((word) => word.text),
    variant,
  )
  const hasWordTranslation = convertTranslation && words.some((word) => Boolean(word.translation))
  const nextTranslations = hasWordTranslation
    ? convertParts(
        words.map((word) => word.translation ?? ''),
        variant,
      )
    : null

  return words.map((word, index) => ({
    ...word,
    text: nextTexts[index] ?? word.text,
    ...(nextTranslations && word.translation !== undefined
      ? { translation: nextTranslations[index] ?? word.translation }
      : {}),
  }))
}

function convertSubLines(
  subLines: LyricSubLine[],
  variant: TraditionalVariant,
): LyricSubLine[] {
  return subLines.map((subLine) => ({
    ...subLine,
    text: convertText(subLine.text, variant),
    ...(subLine.words?.length
      ? { words: convertWords(subLine.words, variant, false) }
      : {}),
  }))
}

/**
 * Pure transformation of a CrLyric / OperationLyric document.
 * Preserves timing, never mutates input, and never touches romanization.
 */
export function transformLyric(
  lyric: OperationLyric,
  prefs: Pick<TraditionalPreferences, 'variant' | 'convertTranslation'>,
): OperationLyric {
  const { variant, convertTranslation } = prefs
  return {
    ...lyric,
    ...(lyric.plainText !== undefined
      ? { plainText: convertText(lyric.plainText, variant) }
      : {}),
    lines: lyric.lines.map((line) => ({
      ...line,
      text: convertText(line.text, variant),
      ...(convertTranslation && line.translation !== undefined
        ? { translation: convertText(line.translation, variant) }
        : {}),
      ...(convertTranslation && line.translations?.length
        ? { translations: convertSubLines(line.translations, variant) }
        : {}),
      ...(line.words?.length
        ? { words: convertWords(line.words, variant, convertTranslation) }
        : {}),
    })),
  }
}
