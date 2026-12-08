import React from 'react';

/**
 * 100% 自研原创科技风核心图标 (Hex-Circuit Quantum Node)
 * 双通道几何晶片 + 发光核心点，不依赖任何第三方品牌图形
 */
export const BrandTechIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sv-grad-outer" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#34d399" />
      </linearGradient>
      <linearGradient id="sv-grad-core" x1="12" y1="10" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#a78bfa" />
      </linearGradient>
    </defs>
    {/* Outer precision chamfered frame */}
    <path
      d="M18 2.5L31 10V26L18 33.5L5 26V10L18 2.5Z"
      fill="rgba(8, 51, 68, 0.45)"
      stroke="url(#sv-grad-outer)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Inner circuit traces */}
    <path
      d="M18 7.5V12.5M18 23.5V28.5M9.5 13L13.8 15.5M22.2 20.5L26.5 23M26.5 13L22.2 15.5M13.8 20.5L9.5 23"
      stroke="#22d3ee"
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity="0.82"
    />
    {/* Central diamond core */}
    <rect
      x="18"
      y="11.8"
      width="8.8"
      height="8.8"
      rx="2"
      transform="rotate(45 18 11.8)"
      fill="rgba(15, 23, 42, 0.9)"
      stroke="url(#sv-grad-core)"
      strokeWidth="1.6"
    />
    {/* Active signal pulse dot */}
    <circle cx="18" cy="18" r="2.2" fill="#34d399" />
  </svg>
);

export const CUSTOM_FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg width='36' height='36' viewBox='0 0 36 36' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M18 2.5L31 10V26L18 33.5L5 26V10L18 2.5Z' fill='%2307131f' stroke='%2322d3ee' stroke-width='2' stroke-linejoin='round'/%3E%3Cpath d='M18 7.5V12.5M18 23.5V28.5M9.5 13L13.8 15.5M22.2 20.5L26.5 23M26.5 13L22.2 15.5M13.8 20.5L9.5 23' stroke='%2334d399' stroke-width='1.6' stroke-linecap='round'/%3E%3Crect x='18' y='11.8' width='8.8' height='8.8' rx='2' transform='rotate(45 18 11.8)' fill='%230f172a' stroke='%2367e8f9' stroke-width='1.8'/%3E%3Ccircle cx='18' cy='18' r='2.3' fill='%2334d399'/%3E%3C/svg%3E";
