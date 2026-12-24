type Props = { icon: string; title: string; hint?: string }

export function EmptyState({ icon, title, hint }: Props) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden>{icon}</div>
      <p className="empty-title">{title}</p>
      {hint && <p className="empty-hint">{hint}</p>}
    </div>
  )
}
