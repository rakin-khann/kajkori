import React from "react";
import Svg, { Path, Circle, Rect, Line } from "react-native-svg";

type P = { size?: number; color?: string; strokeWidth?: number; style?: unknown };

const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24" });

export const IcHome = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3.5 10.5 12 3.5l8.5 7" />
    <Path d="M5.5 9.5V20h13V9.5" />
    <Path d="M9.5 20v-6h5v6" />
  </Svg>
);

export const IcSearch = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Circle cx={11} cy={11} r={6.5} />
    <Path d="m16 16 4.5 4.5" />
  </Svg>
);

export const IcPlus = ({ size = 24, color = "currentColor", strokeWidth = 2 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IcChat = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20.5 12c0 4-3.8 7-8.5 7-1.1 0-2.2-.2-3.2-.5L4 20l1.3-3.6C4.4 15.2 3.5 13.7 3.5 12c0-4 3.8-7 8.5-7s8.5 3 8.5 7Z" />
  </Svg>
);

export const IcUser = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Circle cx={12} cy={8.5} r={3.5} />
    <Path d="M5 19.5c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
  </Svg>
);

export const IcBell = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10Z" />
    <Path d="M10 18.5a2.2 2.2 0 0 0 4 0" />
  </Svg>
);

export const IcBriefcase = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Rect x={3.5} y={7.5} width={17} height={12} rx={2} />
    <Path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
  </Svg>
);

export const IcLocation = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Path d="M12 21s6.5-5.6 6.5-10.4A6.5 6.5 0 0 0 5.5 10.6C5.5 15.4 12 21 12 21Z" />
    <Circle cx={12} cy={10.5} r={2.3} />
  </Svg>
);

export const IcCalendar = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Rect x={4} y={5.5} width={16} height={14.5} rx={2} />
    <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </Svg>
);

export const IcHeart = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 19.5S4.5 15 4.5 9.6A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7.5 2.6C19.5 15 12 19.5 12 19.5Z" />
  </Svg>
);

export const IcComment = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20.5 11.5c0 3.9-3.8 7-8.5 7-.9 0-1.8-.1-2.6-.3L5 19.5l1.2-3A6.6 6.6 0 0 1 3.5 11.5c0-3.9 3.8-7 8.5-7s8.5 3.1 8.5 7Z" />
  </Svg>
);

export const IcShare = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 12.5 20 5l-4.5 15-3.5-6.5L4 12.5Z" />
  </Svg>
);

export const IcBookmark = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6.5 4.5h11v16L12 16.8 6.5 20.5v-16Z" />
  </Svg>
);

export const IcSend = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4.5 12 20 5.5 15 20l-3.8-5.7L4.5 12Z" />
  </Svg>
);

export const IcVerified = ({ size = 16, color = "#2B54F6" }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2.5l2.2 1.6 2.7-.3 1 2.5 2.4 1.3-.6 2.7.6 2.7-2.4 1.3-1 2.5-2.7-.3L12 18l-2.2-1.6-2.7.3-1-2.5L3.7 13l.6-2.7-.6-2.7 2.4-1.3 1-2.5 2.7.3L12 2.5Z" />
    <Path d="m8.4 11.3 2.3 2.3 4.6-4.7" stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const IcCheck = ({ size = 20, color = "currentColor", strokeWidth = 2 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);

export const IcChevron = ({ size = 20, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="m9 6 6 6-6 6" />
  </Svg>
);

export const IcFlame = ({ size = 20, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3.5s5 3.8 5 8.7a5 5 0 0 1-10 0c0-1.7.7-3 1.5-4 .3 1 .9 1.8 1.8 2.3C10 8.5 12 6 12 3.5Z" />
  </Svg>
);

export const IcGrid = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round">
    <Rect x={4} y={4} width={6.5} height={6.5} rx={1.5} />
    <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.5} />
    <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.5} />
    <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.5} />
  </Svg>
);

export const IcMoney = ({ size = 20, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Rect x={3.5} y={6.5} width={17} height={11} rx={2} />
    <Circle cx={12} cy={12} r={2.6} />
    <Path d="M7 10v4M17 10v4" />
  </Svg>
);

export const IcClock = ({ size = 20, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.5} />
    <Path d="M12 7.5V12l3 2" />
  </Svg>
);

export const IcGlobe = ({ size = 20, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.5} />
    <Path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.3 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.3-3.6-8.5S9.6 5.9 12 3.5Z" />
  </Svg>
);

export const IcSettings = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
    <Circle cx={12} cy={12} r={3} />
    <Path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
  </Svg>
);

export const IcLogout = ({ size = 22, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M14.5 5.5H6a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 6 18.5h8.5M10.5 12h10M17 8.5l3.5 3.5L17 15.5" />
  </Svg>
);

export const IcLine = ({ size = 20, color = "currentColor" }: P) => (
  <Svg {...base(size)}>
    <Line x1={5} y1={12} x2={19} y2={12} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const IcCamera = ({ size = 24, color = "currentColor", strokeWidth = 1.8 }: P) => (
  <Svg {...base(size)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4v-10Z" />
    <Circle cx={12} cy={13} r={3.2} />
  </Svg>
);
