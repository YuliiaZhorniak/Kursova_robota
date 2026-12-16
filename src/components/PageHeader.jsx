export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="label-muted">{eyebrow}</p> : null}
        <h1 className="page-title mt-2">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-brand-mid">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}