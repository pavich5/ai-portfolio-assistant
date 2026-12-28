export function Logo() {
  return (
    <svg
      className="logo"
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
    >
      {[0, 60, 120].map((angle) => (
        <ellipse
          key={angle}
          cx="18"
          cy="18"
          rx="7"
          ry="16"
          transform={"rotate(" + angle + " 18 18)"}
        />
      ))}
    </svg>
  );
}
