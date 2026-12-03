// Iconos reutilizables del proyecto

export function LogoASA({ className = "h-8 w-auto" }) {
  return (
    <svg
      version="1.2"
      preserveAspectRatio="xMidYMid"
      viewBox="0 0 228 198"
      className={className}
      width="228"
      height="198"
      aria-label="ASA Logo"
    >
      <g>
        <path
          fill="#199afc"
          d="M73.2 126.4c-15 15-15 39.3 0 54.3L19 126.4C4 111.5 4 87.2 19 72.2L73.2 18c15-15 39.2-15 54.2 0s15 39.2 0 54.2z"
        />
        <path
          fill="#1d5682"
          d="m73.2 126.4 27.1-27.1 27.1 27.1c15 15 15 39.3 0 54.3-15 14.9-39.2 14.9-54.2 0-15-15-15-39.3 0-54.3z"
        />
        <g>
          <path
            fill="#199afc"
            d="M185.5 84.3c8.3-8.2 8.3-21.7 0-29.9l30 29.9c8.2 8.3 8.2 21.7 0 30l-30 30c-8.3 8.3-21.7 8.3-30 0s-8.3-21.7 0-30z"
          />
          <path
            fill="#1d5682"
            d="m185.5 84.3-15 15-15-15c-8.3-8.2-8.3-21.7 0-29.9 8.3-8.3 21.7-8.3 30 0 8.3 8.2 8.3 21.7 0 29.9z"
          />
        </g>
      </g>
    </svg>
  );
}

export function IconVideo({ size = 20 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M15 10l4.553 -2.276a1 1 0 0 1 1.447 .894v6.764a1 1 0 0 1 -1.447 .894l-4.553 -2.276v-4z" />
      <path d="M3 6m0 2a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2z" />
    </svg>
  );
}

export function IconCodeBraces({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <g clipPath="url(#clip_retos)">
        <path
          d="M15 12H15.01"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 12H12.01"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9 12H9.01"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6 19C5.47 19 4.96 18.79 4.59 18.41C4.21 18.04 4 17.53 4 17V13L3 12L4 11V7C4 6.47 4.21 5.96 4.59 5.59C4.96 5.21 5.47 5 6 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 19C18.53 19 19.04 18.79 19.41 18.41C19.79 18.04 20 17.53 20 17V13L21 12L20 11V7C20 6.47 19.79 5.96 19.41 5.59C19.04 5.21 18.53 5 18 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <defs>
        <clipPath id="clip_retos">
          <rect width="24" height="24" fill="currentColor" />
        </clipPath>
      </defs>
    </svg>
  );
}

export function IconBook({ size = 20 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

export function IconBug({ size = 20 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M9 9v-1a3 3 0 0 1 6 0v1" />
      <path d="M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3" />
      <path d="M3 13l4 0" />
      <path d="M17 13l4 0" />
      <path d="M12 20l0 -6" />
      <path d="M4 19l3.35 -2" />
      <path d="M20 19l-3.35 -2" />
      <path d="M4 7l3.75 2.4" />
      <path d="M20 7l-3.75 2.4" />
    </svg>
  );
}

export function IconBell({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6" />
      <path d="M9 17v1a3 3 0 0 0 6 0v-1" />
    </svg>
  );
}

export function IconUser({ size = 16 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function IconSearch({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconBadgePuzzle({ size = 12, className = "" }) {
  return (
    <svg
      fill="currentColor"
      viewBox="0 0 20 20"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-.5a1.5 1.5 0 00-3 0v.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-3a1 1 0 00-1-1h-.5a1.5 1.5 0 010-3H4a1 1 0 001-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z" />
    </svg>
  );
}

export function IconPlayOutline({ size = 15, className = "" }) {
  return (
    <svg
      width={size}
      height={Math.round((size * 18) / 15)}
      viewBox="0 0 15 18"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M1 1V17L14 9L1 1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPlaySolid({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={Math.round((size * 21) / 20)}
      viewBox="0 0 20 21"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 3.83333V17.1667C4.99996 17.3149 5.03948 17.4605 5.11448 17.5884C5.18949 17.7164 5.29726 17.8219 5.42669 17.8943C5.55611 17.9666 5.70249 18.0031 5.85074 18.0001C5.99898 17.997 6.14371 17.9544 6.27 17.8767L17.1033 11.21C17.2247 11.1354 17.3249 11.031 17.3944 10.9067C17.4639 10.7824 17.5004 10.6424 17.5004 10.5C17.5004 10.3576 17.4639 10.2176 17.3944 10.0933C17.3249 9.96897 17.2247 9.86456 17.1033 9.79L6.27 3.12333C6.14371 3.04564 5.99898 3.00304 5.85074 2.99995C5.70249 2.99685 5.55611 3.03336 5.42669 3.10572C5.29726 3.17807 5.18949 3.28365 5.11448 3.41155C5.03948 3.53946 4.99996 3.68506 5 3.83333Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconChevronRight({ size = 29, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 29 30"
      fill="none"
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M10.875 22.25L18.125 15L10.875 7.75"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconShield({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

export function IconLockBadge({ size = 14, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1z" />
      <path d="M6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z" />
    </svg>
  );
}

export function IconLock({ size = 18, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z" />
      <path d="M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0" />
      <path d="M8 11v-4a4 4 0 1 1 8 0v4" />
    </svg>
  );
}

export function IconChecklist({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
    </svg>
  );
}

export function IconAlertCircle({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export function IconCheckCircle({ size = 20, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

export function IconLogout({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function IconSpinner({ size = 16, className = "" }) {
  return (
    <svg
      className={`mb-3 h-${size} w-${size} animate-spin text-sky-400 ${className}`}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

// ICONOS DE DESCARGAR
export function IconCloudDownload({ size = 16, className = "" }) {
  return (
    <svg
      className={`${className}`}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#0071CE"
        d="M414.388,226.475c-4.5,0-8.927,0.311-13.266,0.901
        c-1.055-75.881-62.886-137.072-139.018-137.072
        c-64.993,0-119.568,44.597-134.802,104.857
        c-4.468-0.534-9.014-0.816-13.625-0.816
        C50.896,194.344,0,245.239,0,308.02
        c0,62.783,50.896,113.676,113.677,113.676h300.711
        c53.909,0,97.612-43.703,97.612-97.611
        S468.299,226.475,414.388,226.475z"
      />

      <path
        fill="#FFFFFF"
        d="M320.433,285.424h-18.34
        c0.445-1.76,0.707-3.59,0.707-5.481v-88.915
        c0-12.402-10.147-22.549-22.549-22.549h-48.509
        c-12.402,0-22.549,10.147-22.549,22.549v88.915
        c0,1.892,0.262,3.722,0.706,5.481h-18.33
        c-12.402,0-15.725,7.51-7.385,16.689l56.652,62.347
        c8.341,9.179,21.989,9.179,30.329,0l56.652-62.347
        C336.157,292.934,332.835,285.424,320.433,285.424z"
      />
    </svg>
  );
}

export function IconVolver({ size = 24, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 501.333 501.333"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g>
        <polygon
          fill="#E14A4A"
          points="155.185,394.667 145.585,454.4 162.651,439.467 187.185,457.6 178.651,406.4"
        />

        <polygon
          fill="#E14A4A"
          points="129.585,384 76.251,393.6 98.651,397.867 90.118,411.733 154.118,394.667"
        />

        <path
          fill="#3A5569"
          d="M383.451,276.267c-82.133,64-186.667,64-268.8,0
          c0-60.8,0-121.6,0-183.467c89.6,0,179.2,0,268.8,0
          C383.451,154.667,383.451,215.467,383.451,276.267z"
        />

        <polygon
          fill="#637888"
          points="13.318,94.933 260.785,195.2 483.718,88.533 250.118,0"
        />

        <path
          fill="#3A5569"
          d="M485.851,188.8c-2.133,0-4.267-2.133-4.267-4.267V92.8
          c0-6.4-7.467-7.467-8.533-8.533l-217.6,8.533l0,0
          c-2.133,0-4.267-2.133-4.267-4.267s2.133-4.267,4.267-4.267
          l218.667-8.533l0,0c5.333,1.067,16,5.333,16,17.067v91.733
          C490.118,186.667,487.985,188.8,485.851,188.8z"
        />

        <path
          fill="#FEC656"
          d="M500.785,254.933l-8.533-82.133c0-2.133-1.067-3.2-3.2-3.2
          h-5.333c-1.067,0-3.2,1.067-3.2,3.2l-8.533,82.133
          c-1.067,11.733,5.333,21.333,14.933,21.333
          C495.451,276.267,501.851,266.667,500.785,254.933z"
        />

        <ellipse
          fill="#FEC656"
          cx="485.851"
          cy="151.467"
          rx="8.533"
          ry="8.533"
        />

        <path
          fill="#C2C6C6"
          d="M404.785,464c0,0-22.4,34.133-72.533,37.333
          c0,0-184.533-142.933-316.8-142.933c0,0,3.2-23.467,32-34.133
          l217.6,58.667L404.785,464z"
        />

        <path
          fill="#E5EAE9"
          d="M421.851,439.467c-17.067,37.333-52.267,54.4-77.867,37.333
          c-25.6-16-33.067-59.733-16-97.067
          c17.067-37.333,52.267-54.4,77.867-37.333
          C431.451,358.4,438.918,402.133,421.851,439.467z"
        />

        <path
          fill="#888C8C"
          d="M371.718,384c21.333-2.133,28.8,36.267-2.133,50.133
          l-76.8-26.667C292.785,407.467,351.451,386.133,371.718,384z"
        />

        <path
          fill="#BABABA"
          d="M386.651,477.867c0,0-57.6,7.467-46.933-51.2
          c2.133-13.867,10.667-35.2,32-42.667l-92.8-16l29.867,84.267
          l35.2,24.533C342.918,476.8,362.118,491.733,386.651,477.867z"
        />

        <path
          fill="#E0E0DF"
          d="M327.985,379.733c11.733-26.667,33.067-42.667,54.4-43.733
          c-178.133-2.133-342.4-90.667-342.4-90.667s-26.667-6.4-36.267,32
          c-11.733,42.667,11.733,57.6,11.733,57.6
          c135.467,6.4,283.733,108.8,324.267,138.667
          C316.251,454.4,311.985,414.933,327.985,379.733z"
        />

        <path
          fill="#F16D6E"
          d="M228.785,315.733c0,0-82.133,39.467-40.533,96
          L142.385,390.4c0,0-19.2-57.6,44.8-85.333L228.785,315.733z"
        />
      </g>
    </svg>
  );
}

export function IconCertificate({ size = 24, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 501.333 501.333"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g>
        <polygon
          fill="#E14A4A"
          points="155.185,394.667 145.585,454.4 162.651,439.467 187.185,457.6 178.651,406.4"
        />

        <polygon
          fill="#E14A4A"
          points="129.585,384 76.251,393.6 98.651,397.867 90.118,411.733 154.118,394.667"
        />

        <path
          fill="#3A5569"
          d="M383.451,276.267c-82.133,64-186.667,64-268.8,0
          c0-60.8,0-121.6,0-183.467c89.6,0,179.2,0,268.8,0
          C383.451,154.667,383.451,215.467,383.451,276.267z"
        />

        <polygon
          fill="#637888"
          points="13.318,94.933 260.785,195.2 483.718,88.533 250.118,0"
        />

        <path
          fill="#3A5569"
          d="M485.851,188.8c-2.133,0-4.267-2.133-4.267-4.267V92.8
          c0-6.4-7.467-7.467-8.533-8.533l-217.6,8.533l0,0
          c-2.133,0-4.267-2.133-4.267-4.267s2.133-4.267,4.267-4.267
          l218.667-8.533l0,0c5.333,1.067,16,5.333,16,17.067v91.733
          C490.118,186.667,487.985,188.8,485.851,188.8z"
        />

        <path
          fill="#FEC656"
          d="M500.785,254.933l-8.533-82.133c0-2.133-1.067-3.2-3.2-3.2
          h-5.333c-1.067,0-3.2,1.067-3.2,3.2l-8.533,82.133
          c-1.067,11.733,5.333,21.333,14.933,21.333
          C495.451,276.267,501.851,266.667,500.785,254.933z"
        />

        <ellipse
          fill="#FEC656"
          cx="485.851"
          cy="151.467"
          rx="8.533"
          ry="8.533"
        />

        <path
          fill="#C2C6C6"
          d="M404.785,464c0,0-22.4,34.133-72.533,37.333
          c0,0-184.533-142.933-316.8-142.933c0,0,3.2-23.467,32-34.133
          l217.6,58.667L404.785,464z"
        />

        <path
          fill="#E5EAE9"
          d="M421.851,439.467c-17.067,37.333-52.267,54.4-77.867,37.333
          c-25.6-16-33.067-59.733-16-97.067
          c17.067-37.333,52.267-54.4,77.867-37.333
          C431.451,358.4,438.918,402.133,421.851,439.467z"
        />

        <path
          fill="#888C8C"
          d="M371.718,384c21.333-2.133,28.8,36.267-2.133,50.133
          l-76.8-26.667C292.785,407.467,351.451,386.133,371.718,384z"
        />

        <path
          fill="#BABABA"
          d="M386.651,477.867c0,0-57.6,7.467-46.933-51.2
          c2.133-13.867,10.667-35.2,32-42.667l-92.8-16l29.867,84.267
          l35.2,24.533C342.918,476.8,362.118,491.733,386.651,477.867z"
        />

        <path
          fill="#E0E0DF"
          d="M327.985,379.733c11.733-26.667,33.067-42.667,54.4-43.733
          c-178.133-2.133-342.4-90.667-342.4-90.667s-26.667-6.4-36.267,32
          c-11.733,42.667,11.733,57.6,11.733,57.6
          c135.467,6.4,283.733,108.8,324.267,138.667
          C316.251,454.4,311.985,414.933,327.985,379.733z"
        />

        <path
          fill="#F16D6E"
          d="M228.785,315.733c0,0-82.133,39.467-40.533,96
          L142.385,390.4c0,0-19.2-57.6,44.8-85.333L228.785,315.733z"
        />
      </g>
    </svg>
  );
}

//ICONO VOLVER
export function IconArrowLeft({ size = 24, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M34,256,210,80l21.21,21.2L91.4,241H478v30H91.4L231.25,410.84,210,432Z" />
    </svg>
  );
}

export function IconEye({ size = 24, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.30147 15.5771C4.77832 14.2684 3.6904 12.7726 3.18002 12C3.6904 11.2274 4.77832 9.73158 6.30147 8.42294C7.87402 7.07185 9.81574 6 12 6C14.1843 6 16.1261 7.07185 17.6986 8.42294C19.2218 9.73158 20.3097 11.2274 20.8201 12C20.3097 12.7726 19.2218 14.2684 17.6986 15.5771C16.1261 16.9282 14.1843 18 12 18C9.81574 18 7.87402 16.9282 6.30147 15.5771ZM12 4C9.14754 4 6.75717 5.39462 4.99812 6.90595C3.23268 8.42276 2.00757 10.1376 1.46387 10.9698C1.05306 11.5985 1.05306 12.4015 1.46387 13.0302C2.00757 13.8624 3.23268 15.5772 4.99812 17.0941C6.75717 18.6054 9.14754 20 12 20C14.8525 20 17.2429 18.6054 19.002 17.0941C20.7674 15.5772 21.9925 13.8624 22.5362 13.0302C22.947 12.4015 22.947 11.5985 22.5362 10.9698C21.9925 10.1376 20.7674 8.42276 19.002 6.90595C17.2429 5.39462 14.8525 4 12 4ZM10 12C10 10.8954 10.8955 10 12 10C13.1046 10 14 10.8954 14 12C14 13.1046 13.1046 14 12 14C10.8955 14 10 13.1046 10 12ZM12 8C9.7909 8 8.00004 9.79086 8.00004 12C8.00004 14.2091 9.7909 16 12 16C14.2092 16 16 14.2091 16 12C16 9.79086 14.2092 8 12 8Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconEyeOff({ size = 24, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M19.7071 5.70711C20.0976 5.31658 20.0976 4.68342 19.7071 4.29289C19.3166 3.90237 18.6834 3.90237 18.2929 4.29289L14.032 8.55382C13.4365 8.20193 12.7418 8 12 8C9.79086 8 8 9.79086 8 12C8 12.7418 8.20193 13.4365 8.55382 14.032L4.29289 18.2929C3.90237 18.6834 3.90237 19.3166 4.29289 19.7071C4.68342 20.0976 5.31658 20.0976 5.70711 19.7071L9.96803 15.4462C10.5635 15.7981 11.2582 16 12 16C14.2091 16 16 14.2091 16 12C16 11.2582 15.7981 10.5635 15.4462 9.96803L19.7071 5.70711ZM12.518 10.0677C12.3528 10.0236 12.1792 10 12 10C10.8954 10 10 10.8954 10 12C10 12.1792 10.0236 12.3528 10.0677 12.518L12.518 10.0677ZM11.482 13.9323L13.9323 11.482C13.9764 11.6472 14 11.8208 14 12C14 13.1046 13.1046 14 12 14C11.8208 14 11.6472 13.9764 11.482 13.9323ZM15.7651 4.8207C14.6287 4.32049 13.3675 4 12 4C9.14754 4 6.75717 5.39462 4.99812 6.90595C3.23268 8.42276 2.00757 10.1376 1.46387 10.9698C1.05306 11.5985 1.05306 12.4015 1.46387 13.0302C1.92276 13.7326 2.86706 15.0637 4.21194 16.3739L5.62626 14.9596C4.4555 13.8229 3.61144 12.6531 3.18002 12C3.6904 11.2274 4.77832 9.73158 6.30147 8.42294C7.87402 7.07185 9.81574 6 12 6C12.7719 6 13.5135 6.13385 14.2193 6.36658L15.7651 4.8207ZM12 18C11.2282 18 10.4866 17.8661 9.78083 17.6334L8.23496 19.1793C9.37136 19.6795 10.6326 20 12 20C14.8525 20 17.2429 18.6054 19.002 17.0941C20.7674 15.5772 21.9925 13.8624 22.5362 13.0302C22.947 12.4015 22.947 11.5985 22.5362 10.9698C22.0773 10.2674 21.133 8.93627 19.7881 7.62611L18.3738 9.04043C19.5446 10.1771 20.3887 11.3469 20.8201 12C20.3097 12.7726 19.2218 14.2684 17.6986 15.5771C16.1261 16.9282 14.1843 18 12 18Z"
        fill="currentColor"
      />
    </svg>
  );
}