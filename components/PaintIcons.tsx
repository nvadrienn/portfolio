import React from 'react';

export const tools = [
  'Free-form Select',
  'Select',
  'Eraser',
  'Fill With Color',
  'Pick Color',
  'Magnifier',
  'Pencil',
  'Brush',
  'Airbrush',
  'Text',
  'Line',
  'Curve',
  'Rectangle',
  'Polygon',
  'Ellipse',
  'Rounded Rectangle',
] as const;
export type Tool = (typeof tools)[number];

const icons: Record<Tool, React.ReactNode> = {
  'Free-form Select': <path strokeDasharray="1 1" d="M1 7L4 3L9 2L10 5L15 7L13 12L9 14L6 11L2 12Z" />,
  Select: <rect strokeDasharray="1 1" x="1.5" y="2.5" width="13" height="11" />,
  Eraser: (
    <>
      <path fill="white" d="M1 10L8 3H14V7L7 14H1Z" />
      <path fill="#ff80c0" d="M1 10L8 3H14L7 10Z" />
      <path fill="#808080" d="M7 10L14 3V7L7 14Z" />
    </>
  ),
  'Fill With Color': (
    <>
      <path fill="#ffff00" stroke="none" d="M1 11H5L9 15H0Z" />
      <path fill="white" d="M2 9L9 2L15 8L8 15Z" />
      <path fill="#808080" d="M2 9L9 2L10 4L4 10Z" />
      <path d="M3 8V2Q4 0 6 2L10 8M9 8H11" />
    </>
  ),
  'Pick Color': (
    <>
      <path fill="white" d="M1 15L2 11L9 4L12 7L5 14Z" />
      <path fill="black" d="M7 4L8 3L10 4L13 1H15V4L12 6L13 8L12 9Z" />
      <path stroke="blue" d="M3 13L7 9" />
    </>
  ),
  Magnifier: (
    <>
      <circle fill="#fff" cx="6" cy="6" r="5" />
      <path stroke="#008080" d="M3 7V4H5" />
      <path strokeWidth="3" d="M10 10L15 15" />
      <path stroke="#808080" d="M11 10L15 14" />
    </>
  ),
  Pencil: (
    <>
      <path fill="#ffff00" d="M1 15L2 11L12 1L15 4L5 14Z" />
      <path fill="#ff8080" d="M10 3L12 1L15 4L13 6Z" />
      <path fill="white" d="M1 15L2 11L5 14Z" />
      <path d="M1 15L3 13" />
    </>
  ),
  Brush: (
    <>
      <path fill="#800000" d="M5 9L13 1H15V3L8 11Z" />
      <path fill="white" d="M5 8L7 6L10 9L8 11Z" />
      <path fill="black" d="M1 15Q4 13 4 10L6 9L8 11Q8 15 1 15Z" />
    </>
  ),
  Airbrush: (
    <>
      <path fill="white" d="M2 7H8V14H2Z" />
      <path fill="#008080" d="M1 6H9V8H1Z" />
      <path d="M4 6V3H8V5H6V6M10 3H11M12 1H13M12 5H13M14 3H15M14 7H15M14 0H15" />
    </>
  ),
  Text: (
    <path
      fill="black"
      stroke="none"
      fillRule="evenodd"
      d="M1 14V13H3L7 2H9L13 13H15V14H9V13H11L10 10H5L4 13H6V14ZM5.5 9H9.5L7.5 4Z"
    />
  ),
  Line: <path d="M1 14L15 1" strokeWidth="1.4" />,
  Curve: <path d="M1 14C0 2 16 15 14 1" strokeWidth="1.4" />,
  Rectangle: <rect x="1.5" y="2.5" width="13" height="11" />,
  Polygon: <path d="M1 13L4 2L8 7L14 3L13 13Z" />,
  Ellipse: <ellipse cx="8" cy="8" rx="7" ry="5.5" />,
  'Rounded Rectangle': <rect x="1.5" y="2.5" width="13" height="11" rx="3" />,
};
export function PaintIcon({ tool }: { tool: Tool }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="black"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {icons[tool]}
    </svg>
  );
}
