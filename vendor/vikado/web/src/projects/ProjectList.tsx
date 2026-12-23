import { useEffect, useState } from 'react'
import { Clapperboard, Plus, Smartphone, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createAndOpenProject, useProjectStore } from '@/state/projectStore'
import * as db from '@/media/db'
import { projectDuration, type Project } from '@/schema/project'
import { formatDurationShort, formatRelativeDate } from '@/lib/format'
import { ReelWizardDialog } from '@/reel/ReelWizardDialog'
import { StoryboardScreen } from '@/storyboard/StoryboardScreen'

export function ProjectList() {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [toDelete, setToDelete] = useState<Project | null>(null)
  const [reelOpen, setReelOpen] = useState(false)
  const [storyboardOpen, setStoryboardOpen] = useState(false)
  const openProject = useProjectStore((s) => s.openProject)

  useEffect(() => {
    void db.listProjects().then(setProjects)
  }, [])

  const handleDelete = async () => {
    if (!toDelete) return
    await db.deleteProject(toDelete.id)
    setProjects((prev) => prev?.filter((p) => p.id !== toDelete.id) ?? null)
    setToDelete(null)
  }

  if (storyboardOpen) {
    return <StoryboardScreen onBack={() => setStoryboardOpen(false)} />
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-12">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
            <Clapperboard className="size-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">VIDEO FLOW</h1>
            <p className="text-sm text-muted-foreground">
              Русский видеоредактор прямо в браузере
            </p>
          </div>
        </div>

        <button
          onClick={() => setStoryboardOpen(true)}
          className="group relative mb-4 flex min-h-44 w-full overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 via-card to-card p-6 text-left transition-colors hover:border-primary/50"
        >
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </div>
            <h2 className="text-xl font-semibold">Создать видео по тексту</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Опишите ролик — получите редактируемую раскадровку для монтажа
            </p>
          </div>
        </button>

        <div className="grid gap-4 md:grid-cols-2">
          <button
            onClick={() => void createAndOpenProject()}
            className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border bg-card text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <Plus className="size-6" />
            Новый проект
          </button>

          <button
            onClick={() => setReelOpen(true)}
            className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border bg-card text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <Smartphone className="size-6" />
            Создать Reel
            <span className="-mt-1 text-[11px] text-muted-foreground/70">
              9:16 · удаление пауз · титры
            </span>
          </button>
        </div>

        <div className="mb-3 mt-8 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Мои проекты</h2>
          <span className="text-xs text-muted-foreground">Сохраняются в этом браузере</span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {projects?.map((p) => (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => openProject(p)}
              onKeyDown={(e) => e.key === 'Enter' && openProject(p)}
              className="group relative flex h-40 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <Clapperboard className="absolute right-4 top-4 size-5 text-muted-foreground/40" />
              <div className="truncate text-sm font-medium">{p.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {formatDurationShort(projectDuration(p))} · {formatRelativeDate(p.updatedAt)}
              </div>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Удалить ${p.name}`}
                className="absolute bottom-3 right-3 opacity-0 transition-opacity group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation()
                  setToDelete(p)
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>

        {projects && projects.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Проекты хранятся локально в браузере до экспорта или удаления.
          </p>
        )}
      </div>

      <ReelWizardDialog open={reelOpen} onOpenChange={setReelOpen} />

      <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Удалить «{toDelete?.name}»?</DialogTitle>
            <DialogDescription>
              Проект будет удалён из этого браузера. Неиспользуемые импортированные файлы будут очищены.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={() => void handleDelete()}>
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
