import { useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Clapperboard, Image, Plus, Trash2, Upload, Video } from 'lucide-react'
import { nanoid } from 'nanoid'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { importFile } from '@/media/importMedia'
import * as db from '@/media/db'
import { useProjectStore } from '@/state/projectStore'
import {
  buildStoryboardProject,
  generateStoryboard,
  rebalanceDurations,
  type StoryboardScene,
} from '@/storyboard/storyboard'

export function StoryboardScreen({ onBack }: { onBack: () => void }) {
  const [prompt, setPrompt] = useState(
    'Создай рекламный ролик кофейни продолжительностью 30 секунд. Покажи приготовление кофе, интерьер, бариста и готовый напиток.',
  )
  const [topic, setTopic] = useState<string | null>(null)
  const [totalDuration, setTotalDuration] = useState(30)
  const [scenes, setScenes] = useState<StoryboardScene[]>([])
  const [importing, setImporting] = useState<string | null>(null)

  const createStoryboard = () => {
    if (!prompt.trim()) return
    const result = generateStoryboard(prompt)
    setTopic(result.topic)
    setTotalDuration(result.duration)
    setScenes(result.scenes)
  }

  const patchScene = (id: string, patch: Partial<StoryboardScene>) =>
    setScenes((current) => current.map((scene) => (scene.id === id ? { ...scene, ...patch } : scene)))

  const moveScene = (index: number, direction: -1 | 1) => {
    setScenes((current) => {
      const next = [...current]
      const target = index + direction
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const addScene = () => {
    setScenes((current) => [
      ...current,
      {
        id: nanoid(),
        title: `Сцена ${current.length + 1}`,
        description: 'Опишите кадр или действие для этой сцены',
        duration: 5,
        caption: '',
        material: 'video',
        asset: null,
      },
    ])
  }

  const removeScene = (id: string) => setScenes((current) => current.filter((scene) => scene.id !== id))

  const updateDuration = (duration: number) => {
    const safe = Math.max(10, Math.min(180, duration || 10))
    setTotalDuration(safe)
    setScenes((current) => rebalanceDurations(current, safe))
  }

  const importSceneAsset = async (sceneId: string, file: File) => {
    setImporting(sceneId)
    try {
      const asset = await importFile(file)
      if (asset.kind === 'audio') throw new Error('Для сцены выберите видео или изображение')
      patchScene(sceneId, {
        asset,
        material: asset.kind === 'video' ? 'video' : 'image',
      })
      toast.success('Материал добавлен к сцене')
    } catch (error) {
      toast.error('Не удалось добавить материал', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setImporting(null)
    }
  }

  const openInEditor = async () => {
    if (!scenes.length) return
    const project = buildStoryboardProject(topic ? `Видео: ${topic}` : 'Видео по сценарию', scenes)
    await db.saveProject(project)
    useProjectStore.getState().openProject(project)
  }

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-6xl px-5 py-6 md:px-8">
        <div className="mb-6 flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Назад">
            <ArrowLeft />
          </Button>
          <div>
            <h1 className="text-xl font-semibold">Создать видео по тексту</h1>
            <p className="text-sm text-muted-foreground">
              Детерминированная раскадровка: без внешних AI-сервисов и API-ключей.
            </p>
          </div>
        </div>

        <section className="grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-[1fr_180px]">
          <div>
            <label className="mb-2 block text-sm font-medium">Описание будущего ролика</label>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={5}
              className="w-full resize-none rounded-xl border border-input bg-input/30 px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/20"
              placeholder="Опишите тему, длительность, кадры и стиль..."
            />
          </div>
          <div className="flex flex-col justify-end gap-2">
            <span className="text-xs text-muted-foreground">Примерное время обработки</span>
            <Button className="h-10" onClick={createStoryboard} disabled={!prompt.trim()}>
              <Clapperboard />
              Создать сценарий
            </Button>
          </div>
        </section>

        {scenes.length > 0 && (
          <section className="mt-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-[0.16em] text-primary">Раскадровка</div>
                <h2 className="mt-1 text-lg font-semibold">{topic}</h2>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground" htmlFor="duration">
                  Длительность
                </label>
                <Input
                  id="duration"
                  type="number"
                  min={10}
                  max={180}
                  value={totalDuration}
                  onChange={(event) => updateDuration(Number(event.target.value))}
                  className="w-24"
                />
                <span className="text-xs text-muted-foreground">сек.</span>
              </div>
            </div>

            <div className="grid gap-3">
              {scenes.map((scene, index) => (
                <SceneCard
                  key={scene.id}
                  scene={scene}
                  index={index}
                  first={index === 0}
                  last={index === scenes.length - 1}
                  importing={importing === scene.id}
                  onPatch={(patch) => patchScene(scene.id, patch)}
                  onMove={(direction) => moveScene(index, direction)}
                  onRemove={() => removeScene(scene.id)}
                  onImport={(file) => void importSceneAsset(scene.id, file)}
                />
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={addScene}>
                <Plus />
                Добавить сцену
              </Button>
              <Button size="lg" onClick={() => void openInEditor()}>
                <Clapperboard />
                Перейти к монтажу
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function SceneCard({
  scene,
  index,
  first,
  last,
  importing,
  onPatch,
  onMove,
  onRemove,
  onImport,
}: {
  scene: StoryboardScene
  index: number
  first: boolean
  last: boolean
  importing: boolean
  onPatch: (patch: Partial<StoryboardScene>) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  onImport: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <article className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-[40px_1fr_1fr_160px]">
      <div className="flex items-start justify-center">
        <div className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
          {index + 1}
        </div>
      </div>

      <div className="space-y-2">
        <Input
          value={scene.title}
          onChange={(event) => onPatch({ title: event.target.value })}
          aria-label="Название сцены"
        />
        <textarea
          value={scene.description}
          onChange={(event) => onPatch({ description: event.target.value })}
          rows={3}
          className="w-full resize-none rounded-lg border border-input bg-input/30 px-3 py-2 text-sm outline-none focus:border-ring"
          aria-label="Описание сцены"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={scene.material === 'video' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onPatch({ material: 'video' })}
          >
            <Video /> Видео
          </Button>
          <Button
            type="button"
            variant={scene.material === 'image' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onPatch({ material: 'image' })}
          >
            <Image /> Изображение
          </Button>
        </div>
        <textarea
          value={scene.caption}
          onChange={(event) => onPatch({ caption: event.target.value })}
          rows={2}
          className="w-full resize-none rounded-lg border border-input bg-input/30 px-3 py-2 text-sm outline-none focus:border-ring"
          placeholder="Текст титра"
          aria-label="Текст титра"
        />
        <input
          ref={inputRef}
          type="file"
          accept="video/*,image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onImport(file)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          disabled={importing}
          onClick={() => inputRef.current?.click()}
        >
          <Upload />
          {importing ? 'Импорт...' : scene.asset ? scene.asset.name : 'Добавить файл'}
        </Button>
      </div>

      <div className="flex items-start justify-between gap-2 md:flex-col md:items-end">
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            value={scene.duration}
            onChange={(event) => onPatch({ duration: Math.max(1, Number(event.target.value) || 1) })}
            className="w-20"
            aria-label="Длительность сцены"
          />
          <span className="text-xs text-muted-foreground">сек.</span>
        </div>
        <div className="flex items-center">
          <Button variant="ghost" size="icon-xs" disabled={first} onClick={() => onMove(-1)} aria-label="Переместить выше">
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-xs" disabled={last} onClick={() => onMove(1)} aria-label="Переместить ниже">
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon-xs" onClick={onRemove} aria-label="Удалить сцену">
            <Trash2 />
          </Button>
        </div>
      </div>
    </article>
  )
}
