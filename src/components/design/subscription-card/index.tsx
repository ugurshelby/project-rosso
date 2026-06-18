export interface SubscriptionCardProps {
  name: string
  description: string
  price: string
  unit: string
  cta: string
  onCta?: () => void
  featured?: boolean
}

export function SubscriptionCard({
  name,
  description,
  price,
  unit,
  cta,
  onCta,
  featured = false,
}: SubscriptionCardProps) {
  return (
    <div className={`flex flex-col rounded-3xl ${featured ? 'bg-card ring-2 ring-amber-500' : 'bg-card'}`}>
      <div className="px-6 py-8 sm:p-10 sm:pb-6">
        <div className="grid items-center justify-center w-full grid-cols-1 text-left">
          <div>
            <h2 className="text-lg font-medium tracking-tighter text-foreground lg:text-3xl">
              {name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="mt-6">
            <p>
              <span className="text-5xl font-light tracking-tight text-foreground">{price}</span>
              <span className="text-base font-medium text-muted-foreground"> {unit} </span>
            </p>
          </div>
        </div>
      </div>
      <div className="flex px-6 pb-8 sm:px-8">
        <button
          onClick={onCta}
          className="flex items-center justify-center w-full px-6 py-2.5 text-center text-white duration-200 bg-foreground border-2 border-foreground rounded-full hover:bg-transparent hover:text-foreground focus:outline-none focus-visible:outline-foreground text-sm focus-visible:ring-foreground"
        >
          {cta}
        </button>
      </div>
    </div>
  )
}
