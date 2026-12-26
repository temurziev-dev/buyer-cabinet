import { clsx } from 'clsx'
import { stageProgress, type Order, type Stage } from '../order/order'
import { CheckIcon } from './icons'

interface Step {
  /** У отгрузки этапа нет: в прототипе заявка заканчивается подтверждением. */
  stage?: Stage
  title: string
  next?: string
}

const STEPS: Step[] = [
  { stage: 'received', title: 'Получена', next: 'подбор' },
  { stage: 'matching', title: 'Подбор', next: 'согласование' },
  { stage: 'approval', title: 'Согласование', next: 'подтверждение' },
  { stage: 'confirmed', title: 'Подтверждена', next: 'отгрузка' },
  { title: 'Отгрузка' },
]

interface StageTrackProps {
  className?: string
  order: Order
}

export function StageTrack({ className, order }: StageTrackProps) {
  const current = STEPS.findIndex(({ stage }) => stage === order.stage)

  return (
    <div className={clsx('text-sm text-muted', className)}>
      <ol className="grid grid-cols-[repeat(4,1fr)_auto]" aria-label="Этапы заявки">
        {STEPS.map(({ title, next }, index) => {
          const isCurrent = index === current
          const progress = index < current ? 1 : isCurrent ? stageProgress(order) : 0
          return (
            <li key={title} aria-current={isCurrent ? 'step' : undefined}>
              <div className="flex items-center gap-1">
                <Marker isDone={index < current} isCurrent={isCurrent} />
                {next && (
                  <span className="mr-1 h-1 grow bg-track">
                    <span
                      className="block h-full bg-accent"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </span>
                )}
              </div>
              <span
                className={clsx(
                  'max-tablet:sr-only tablet:mt-2 tablet:block',
                  index <= current && 'text-ink',
                  isCurrent && 'font-semibold',
                )}
              >
                {title}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-2.5 tablet:hidden" aria-hidden="true">
        {STEPS[current]?.title}, дальше {STEPS[current]?.next}
      </p>
    </div>
  )
}

function Marker({ isDone, isCurrent }: { isDone: boolean; isCurrent: boolean }) {
  return (
    <span
      className={clsx(
        'grid size-5.5 shrink-0 place-items-center rounded-full',
        isDone && 'bg-accent text-white',
        isCurrent && 'border-6 border-accent',
        !isDone && !isCurrent && 'bg-track',
      )}
    >
      {isDone && <CheckIcon />}
    </span>
  )
}
