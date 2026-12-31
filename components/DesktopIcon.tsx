import React from 'react';

interface DesktopIconProps {
  icon: React.ReactNode;
  label: string;
  onDoubleClick: () => void;
}

const DesktopIcon: React.FC<DesktopIconProps> = ({ icon, label, onDoubleClick }) => {
  const touch = React.useRef(false);
  return (
    <div
      className="group flex w-full max-w-[6rem] flex-col items-center gap-1 justify-self-center rounded px-2 py-1 text-center cursor-default sm:w-20"
      role="button"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onDoubleClick();
        }
      }}
      onPointerDown={(e) => {
        touch.current = e.pointerType !== 'mouse';
      }}
      onClick={(e) => {
        if (touch.current || e.detail === 0) onDoubleClick();
      }}
      onDoubleClick={() => {
        if (!touch.current) onDoubleClick();
      }}
    >
      <div className="flex items-center justify-center rounded p-1 text-4xl group-hover:bg-blue-900 group-hover:bg-opacity-40">
        {icon}
      </div>
      <span className="px-1 text-[11px] leading-tight text-white">{label}</span>
    </div>
  );
};

export default DesktopIcon;
