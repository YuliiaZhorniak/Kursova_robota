export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-brand-sand bg-brand-cream/50 px-6 py-12 text-center">
      {Icon ? (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand-deep">
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>
      ) : null}
      <p className="mt-4 text-[15px] font-semibold text-brand-deep">{title}</p>
      {description ? <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-brand-mid">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}