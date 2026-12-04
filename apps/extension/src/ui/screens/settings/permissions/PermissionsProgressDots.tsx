/** Step marker in the session key header. */
export function PermissionsProgressDots({ activeCount }: { activeCount: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={`Step ${activeCount} of 3`}>
      {[1, 2, 3].map((step) => (
        <span
          key={step}
          className={[
            'size-2 rounded-full',
            step <= activeCount ? 'bg-[#76b101]' : 'bg-[#1a1a1a]',
          ].join(' ')}
        />
      ))}
    </div>
  )
}
