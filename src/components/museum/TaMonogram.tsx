export function TaMonogram({
  className = "w-7 h-7",
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {/* Architectural T top crossbar with chamfered right cut */}
      <path d="M5 10.5H31.5L28.2 16.5H19.4L12.6 38H6.2L13 16.5H5V10.5Z" fill="currentColor" />
      {/* Interlocking geometric A rising beside T with champagne-gold crossbar */}
      <path
        d="M27.8 18.2L33.4 10.5H37.8L43.5 38H37.1L34.3 21.8L25.6 38H18.9L27.8 18.2Z"
        fill="currentColor"
      />
      <path d="M26.8 29.8H37.8L36.8 33.8H24.8L26.8 29.8Z" fill="var(--copper, #A88B65)" />
    </svg>
  );
}
