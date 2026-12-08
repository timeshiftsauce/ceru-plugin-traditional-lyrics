import test from 'node:test'
import assert from 'node:assert/strict'
import { transformLyric } from '../src/converter.ts'

test('converts timed words using whole-line OpenCC context and preserves romanization', () => {
  const input = {
    format: 'crlyric' as const,
    version: 1 as const,
    track: { kind: 'track' as const, providerId: 'demo', id: '1' },
    offsetMs: 0,
    plainText: '头发乱了',
    lines: [
      {
        startTimeMs: 1000,
        endTimeMs: 3000,
        text: '头发乱了',
        translation: '回忆里还有白云',
        romanization: 'tou fa luan le',
        words: [
          { startTimeMs: 1000, endTimeMs: 1500, text: '头', romanization: 'tou' },
          { startTimeMs: 1500, endTimeMs: 2000, text: '发', romanization: 'fa' },
          { startTimeMs: 2000, endTimeMs: 2500, text: '乱', romanization: 'luan' },
          { startTimeMs: 2500, endTimeMs: 3000, text: '了', romanization: 'le' },
        ],
      },
    ],
  }

  const output = transformLyric(input, { variant: 'tw', convertTranslation: true })

  assert.equal(output.plainText, '頭髮亂了')
  assert.equal(output.lines[0].text, '頭髮亂了')
  assert.deepEqual(
    output.lines[0].words?.map((w) => w.text),
    ['頭', '髮', '亂', '了'],
  )
  assert.equal(output.lines[0].translation, '回憶裡還有白雲')
  assert.equal(output.lines[0].romanization, 'tou fa luan le')
  assert.deepEqual(
    output.lines[0].words?.map((w) => w.romanization),
    ['tou', 'fa', 'luan', 'le'],
  )
  // Original input must remain untouched
  assert.equal(input.lines[0].text, '头发乱了')
  assert.equal(input.lines[0].words?.[1].text, '发')
})

test('respects convertTranslation=false', () => {
  const input = {
    format: 'crlyric' as const,
    version: 1 as const,
    track: { kind: 'track' as const, providerId: 'demo', id: '2' },
    offsetMs: 0,
    lines: [
      {
        startTimeMs: 0,
        text: '夜晚的风',
        translation: '简体翻译保持不变',
      },
    ],
  }

  const output = transformLyric(input, { variant: 'tw', convertTranslation: false })
  assert.equal(output.lines[0].text, '夜晚的風')
  assert.equal(output.lines[0].translation, '简体翻译保持不变')
})
