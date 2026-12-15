/** Figma feature tile (1433:16448) — icon + title + description on the dark input surface. */
export function OnboardingFeatureRow({
  iconSrc,
  title,
  description,
}: {
  iconSrc: string
  title: string
  description: string
}) {
  return (
    <div className="flex w-full items-start gap-4 rounded-[20px] border border-[#1a1a1a] bg-[#0f0f0f] p-4">
      <img src={iconSrc} alt="" draggable={false} className="block size-12 shrink-0 max-w-none" />
      <div className="flex w-[276px] shrink-0 flex-col items-start gap-[3px]">
        <p className="text-[20px] font-medium leading-7 text-white">{title}</p>
        <p className="text-[14px] font-normal leading-5 text-[#706f6f]">{description}</p>
      </div>
    </div>
  )
}
