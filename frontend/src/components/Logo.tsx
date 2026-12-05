export default function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 24 24" className={`${box} text-accent-600`} aria-hidden fill="none">
        <path d="M12 2.5 4 5.5v6c0 4.9 3.4 8.9 8 10 4.6-1.1 8-5.1 8-10v-6l-8-3Z" fill="currentColor" />
        <path
          d="M8.5 12.2 11 14.6l4.6-4.8"
          stroke="#fff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-semibold tracking-tight text-ink-950 ${size === 'lg' ? 'text-xl' : 'text-base'}`}>
        AegisLLM
      </span>
    </span>
  );
}
