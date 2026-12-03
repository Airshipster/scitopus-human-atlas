import type { SVGProps } from 'react';
export default function CursorHandIcon({ size = 18, ...props }: SVGProps<SVGSVGElement> & {
    size?: number | string;
}) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="cursor-hand" {...props}>
    <path d="M8.5 12.8V4.1a1.55 1.55 0 0 1 3.1 0v5.2a1.35 1.35 0 0 1 2.7 0v.8a1.3 1.3 0 0 1 2.6.1v.9a1.3 1.3 0 0 1 2.6.1v4.3c0 3.1-1.9 5.4-5 5.4h-1.7c-2 0-3.3-.7-4.4-2.1L4.1 14a1.65 1.65 0 0 1 2.4-2.2l2 1.9"/>
  </svg>;
}
