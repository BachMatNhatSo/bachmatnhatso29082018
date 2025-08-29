import React from 'react';

export const EvolveIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className || "h-5 w-5"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3c-1.2 0-2.4.3-3.5.8" />
        <path d="M12 21c1.2 0 2.4-.3 3.5-.8" />
        <path d="M3 12a9 9 0 0 0 .8 3.5" />
        <path d="M21 12a9 9 0 0 1-.8-3.5" />
        <path d="M3.5 8.5a9 9 0 0 1 4.3-4.3" />
        <path d="M16.2 19.8a9 9 0 0 0 4.3-4.3" />
        <path d="M8.5 20.5a9 9 0 0 1-4.3-4.3" />
        <path d="M19.8 7.8a9 9 0 0 0-4.3-4.3" />
        <circle cx="12" cy="12" r="2" />
    </svg>
);
