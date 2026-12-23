import { nanoid } from 'nanoid'
import { clipFromAsset, newTextClip } from '@/lib/clipFactory'
import { createProject, type Asset, type Clip, type Project, type TextClip } from '@/schema/project'

export type StoryboardMaterial = 'video' | 'image'

export interface StoryboardScene {
  id: string
  title: string
  description: string
  duration: number
  caption: string
  material: StoryboardMaterial
  asset: Asset | null
}

export interface StoryboardResult {
  topic: string
  duration: number
  scenes: StoryboardScene[]
}

function extractDuration(prompt: string): number {
  const normalized = prompt.toLowerCase().replace(',', '.')
  const seconds = normalized.match(/(?:до\s*)?(\d+(?:\.\d+)?)\s*(?:секунд(?:ы|у|а)?|сек\b)/)
  if (seconds) return Math.max(10, Math.min(180, Math.round(Number(seconds[1]))))

  const minutes = normalized.match(/(\d+(?:\.\d+)?)\s*(?:минут(?:ы|у|а)?|мин\b)/)
  if (minutes) return Math.max(10, Math.min(180, Math.round(Number(minutes[1]) * 60)))
  return 30
}

function extractTopic(prompt: string): string {
  const text = prompt.toLowerCase()
  const topics: Array<[RegExp, string]> = [
    [/\bкофе|кофей/, 'Кофейня'],
    [/ресторан|кафе|блюд/, 'Ресторан'],
    [/косметик|крем|салон/, 'Красота и уход'],
    [/фитнес|спорт|тренир/, 'Спорт'],
    [/телефон|приложени|технол|it\b|сайт/, 'Технологии'],
    [/путешеств|отел|туризм|город/, 'Путешествия'],
    [/мод|одежд|бренд/, 'Fashion'],
  ]
  return topics.find(([pattern]) => pattern.test(text))?.[1] ?? 'Основная идея ролика'
}

function sceneTemplates(topic: string): Array<{ title: string; description: string; material: StoryboardMaterial }> {
  if (topic === 'Кофейня') {
    return [
      { title: 'Вступление', description: 'Атмосферный общий план кофейни и её интерьера', material: 'video' },
      { title: 'Приготовление', description: 'Приготовление кофе крупным планом', material: 'video' },
      { title: 'Люди и детали', description: 'Бариста за работой и детали напитка', material: 'image' },
      { title: 'Финальный кадр', description: 'Готовый напиток с акцентом на продукт', material: 'video' },
    ]
  }
  return [
    { title: 'Вступление', description: `Представление темы: ${topic}`, material: 'image' },
    { title: 'Основная история', description: 'Показ главного процесса или ключевого преимущества', material: 'video' },
    { title: 'Детали', description: 'Дополнительные детали, которые усиливают сообщение', material: 'image' },
    { title: 'Финал', description: 'Запоминающийся завершающий кадр и призыв к просмотру', material: 'video' },
  ]
}

export function generateStoryboard(prompt: string): StoryboardResult {
  const clean = prompt.trim()
  const duration = extractDuration(clean)
  const topic = extractTopic(clean)
  const templates = sceneTemplates(topic)

  const weights = [0.17, 0.28, 0.25, 0.30]
  let allocated = 0
  const scenes = templates.map((template, index) => {
    const sceneDuration =
      index === templates.length - 1
        ? duration - allocated
        : Math.max(3, Math.round(duration * weights[index]))
    allocated += sceneDuration
    return {
      id: nanoid(),
      title: template.title,
      description: template.description,
      duration: sceneDuration,
      caption: index === 0 ? topic : template.title,
      material: template.material,
      asset: null,
    }
  })

  return { topic, duration, scenes }
}

export function rebalanceDurations(scenes: StoryboardScene[], total: number): StoryboardScene[] {
  if (!scenes.length) return []
  const weights = scenes.map((scene) => Math.max(1, scene.duration))
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
  let used = 0
  return scenes.map((scene, index) => {
    const next =
      index === scenes.length - 1
        ? Math.max(1, total - used)
        : Math.max(1, Math.round((total * weights[index]) / weightTotal))
    used += next
    return { ...scene, duration: next }
  })
}

export function buildStoryboardProject(name: string, scenes: StoryboardScene[]): Project {
  const project = createProject(name.trim() || 'Видео по сценарию')
  let start = 0
  const videoTrack = project.tracks[0]
  videoTrack.name = 'Сцены'
  const textTrack = {
    id: nanoid(),
    kind: 'text' as const,
    name: 'Титры',
    muted: false,
    hidden: false,
    clips: [] as TextClip[],
  }
  const usedAssets = new Map<string, Asset>()

  for (const scene of scenes) {
    const duration = Math.max(1, scene.duration)
    if (scene.asset) {
      usedAssets.set(scene.asset.id, scene.asset)
      const clip: Clip = clipFromAsset(scene.asset, start)
      if (clip.type === 'audio') continue
      clip.duration = duration
      if (clip.type === 'video') clip.sourceIn = 0
      videoTrack.clips.push(clip)
    }
    if (scene.caption.trim()) {
      const textClip = newTextClip(start, scene.caption.trim())
      textClip.duration = duration
      textClip.transform = { ...textClip.transform, y: 380 }
      textTrack.clips.push(textClip)
    }
    start += duration
  }

  project.assets = [...usedAssets.values()]
  project.tracks.push(textTrack)
  return project
}
