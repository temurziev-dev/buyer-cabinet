import { clsx } from 'clsx'
import type { Payer } from '../order/order'

interface PayerCardProps {
  className?: string
  payer: Payer
}

export function PayerCard({ className, payer }: PayerCardProps) {
  return (
    <section
      className={clsx(
        'card px-4.5 py-5 text-md leading-relaxed wrap-anywhere text-muted tablet:px-7 tablet:pt-6 tablet:pb-7',
        className,
      )}
    >
      <h2 className="mb-1.5 text-base font-semibold text-ink">Плательщик</h2>
      <p className="font-medium text-ink">{payer.name}</p>
      <p>ИНН {payer.inn}</p>
      <p>КПП {payer.kpp}</p>
      <p>{payer.address}</p>
      <p>{payer.email}</p>
    </section>
  )
}
