import { useState } from 'react'
import { DecisionButtons } from './components/DecisionButtons'
import { InvoiceCard } from './components/InvoiceCard'
import { ItemList } from './components/ItemList'
import { OrderDrawing } from './components/OrderDrawing'
import { PayerCard } from './components/PayerCard'
import { StatusCard } from './components/StatusCard'
import { DemoMenu } from './demo/DemoMenu'
import { partIcons, scheme } from './demo/scheme'
import { useDemoOrder } from './demo/useDemoOrder'
import { GradientDefs } from './drawing/GradientDefs'

const drawnParts = [...scheme.parts, ...partIcons.values()]

export function App() {
  const { order, show, decide } = useDemoOrder()
  const [highlightedId, setHighlightedId] = useState<number | null>(null)
  const highlight = { itemId: highlightedId, set: setHighlightedId }

  return (
    <div className="mx-auto max-w-292 px-2.5 pb-37 tablet:px-6 tablet:pb-12">
      <GradientDefs parts={drawnParts} />
      <header className="flex h-15 items-center justify-between max-tablet:px-1.5 tablet:h-19">
        <h1 className="text-lg font-semibold tracking-tight tablet:text-xl">
          Заявка №&nbsp;{order.number}
        </h1>
        <DemoMenu order={order} onSelect={show} />
      </header>
      <main className="grid grid-cols-1 gap-2.5 tablet:grid-cols-2 tablet:gap-4 desktop:grid-cols-[minmax(0,1fr)_19.5rem] desktop:items-start">
        <StatusCard
          className="tablet:col-span-2 desktop:col-span-1"
          order={order}
          onDecide={decide}
        >
          <OrderDrawing assembly={scheme} order={order} highlight={highlight} />
        </StatusCard>
        <aside className="contents desktop:sticky desktop:top-4 desktop:row-span-2 desktop:grid desktop:gap-4">
          <InvoiceCard className="max-tablet:order-2" order={order} />
          <PayerCard className="max-tablet:order-3" payer={order.payer} />
        </aside>
        <ItemList
          className="max-tablet:order-1 tablet:col-span-2 desktop:col-span-1"
          order={order}
          icons={partIcons}
          highlight={highlight}
        >
          {order.stage === 'approval' && (
            <div className="pt-4.5 pb-3.5 max-tablet:hidden">
              <DecisionButtons order={order} onDecide={decide} />
            </div>
          )}
        </ItemList>
      </main>
    </div>
  )
}
