interface KavachLogoProps {
  size?: number;
  className?: string;
}

export function KavachLogo({ size = 28, className = '' }: KavachLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#C2593B" />
      <path
        d="M16 5.5L24.5 9.1V15.4C24.5 20.6 20.9 24.8 16 26.5C11.1 24.8 7.5 20.6 7.5 15.4V9.1L16 5.5Z"
        fill="#FAF9F5"
        fillOpacity="0.14"
        stroke="#FAF9F5"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12.3 15.9L14.9 18.5L20 13.3"
        stroke="#FAF9F5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
