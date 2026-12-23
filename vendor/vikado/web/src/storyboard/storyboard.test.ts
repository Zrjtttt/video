import { describe, expect, it } from 'vitest'
import { buildStoryboardProject, generateStoryboard, rebalanceDurations } from './storyboard'

describe('generateStoryboard', () => {
  it('detects duration and creates a four-scene coffee storyboard', () => {
    const result = generateStoryboard(
      'Создай рекламный ролик кофейни продолжительностью 30 секунд. Покажи приготовление кофе, интерьер, бариста и готовый напиток.',
    )

    expect(result.topic).toBe('Кофейня')
    expect(result.duration).toBe(30)
    expect(result.scenes).toHaveLength(4)
    expect(result.scenes.reduce((sum, scene) => sum + scene.duration, 0)).toBe(30)
    expect(result.scenes[1].description).toContain('Приготовление')
  })

  it('uses a deterministic 30-second fallback', () => {
    const result = generateStoryboard('Сделай презентацию нового приложения')
    expect(result.duration).toBe(30)
    expect(result.topic).toBe('Технологии')
  })
})

describe('rebalanceDurations', () => {
  it('keeps durations positive and equal to the requested total', () => {
    const result = generateStoryboard('Ролик продолжительностью 20 секунд')
    const balanced = rebalanceDurations(result.scenes, 20)
    expect(balanced.reduce((sum, scene) => sum + scene.duration, 0)).toBe(20)
    expect(balanced.every((scene) => scene.duration > 0)).toBe(true)
  })
})

describe('buildStoryboardProject', () => {
  it('creates sequential text clips even before media is imported', () => {
    const storyboard = generateStoryboard('Ролик продолжительностью 20 секунд')
    const project = buildStoryboardProject('Мой ролик', storyboard.scenes)

    expect(project.name).toBe('Мой ролик')
    expect(project.tracks[1].kind).toBe('text')
    expect(project.tracks[1].clips).toHaveLength(4)
    expect(project.tracks[1].clips[1].start).toBeGreaterThan(
      project.tracks[1].clips[0].start,
    )
  })
})
