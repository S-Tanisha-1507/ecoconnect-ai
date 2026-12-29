import { useTheme } from './ThemeContext';

export function EcoConnectLogo({
  compact = false,
  forceDark = false,
}: {
  compact?: boolean;
  forceDark?: boolean;
}) {
  const { isDark } = useTheme();
  const dark = forceDark || isDark;
  const badgeColor = dark ? '#38B879' : '#14532D';
  const leafColor = dark ? '#0F1F17' : '#E6F4EE';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill={badgeColor} />
        <path
          d="M9.5 19.5C9.5 14.5 13.5 10.5 18.5 10.5H22.5V14.5C22.5 19.5 18.5 23.5 13.5 23.5H9.5V19.5Z"
          fill={leafColor}
        />
        <path
          d="M11 22L20.5 12.5"
          stroke={badgeColor}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M15.5 17.5L15.5 13.5"
          stroke={badgeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-lg whitespace-nowrap shrink-0 ${
          forceDark ? 'text-[#F1F5F2]' : 'text-[#132219]'
        }`}
      >
        EcoConnect AI
      </span>
    </span>
  );
}
