"use client";

import React from "react";

interface JeevanLogoProps {
  compact?: boolean;
  light?: boolean;
}

export function JeevanLogo({ compact = false, light = true }: JeevanLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Ornate Royal Crest */}
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-500/60 bg-gradient-to-br from-forest-800 via-forest-900 to-forest-950 shadow-[0_0_24px_rgba(200,160,73,0.28)]">
        <svg
          viewBox="0 0 48 48"
          className="h-8 w-8"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="20"
            stroke="#C8A049"
            strokeWidth="1"
            strokeDasharray="2 2"
            opacity="0.7"
          />
          {/* Stylized lotus/leaf crown */}
          <path
            d="M24 8C26.5 12 27.5 14.5 24 17.5C20.5 14.5 21.5 12 24 8Z"
            fill="#E2C172"
          />
          <path
            d="M17 13C20.2 14.2 21.8 16 21 18.8C17.8 18 16.5 15.8 17 13Z"
            fill="#C8A049"
            opacity="0.85"
          />
          <path
            d="M31 13C27.8 14.2 26.2 16 27 18.8C30.2 18 31.5 15.8 31 13Z"
            fill="#C8A049"
            opacity="0.85"
          />
          {/* Devanagari 'जी' / J inspired monogram */}
          <text
            x="24"
            y="34"
            textAnchor="middle"
            fill="#F0D794"
            fontSize="16"
            fontFamily="Georgia, serif"
            fontWeight="700"
          >
            J
          </text>
        </svg>
      </div>

      {!compact && (
        <div className="leading-tight">
          <div
            className={`font-serif text-lg sm:text-xl font-semibold tracking-[0.12em] ${
              light ? "text-cream-50" : "text-forest-900"
            }`}
          >
            JEEVAN
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-gold-400">
            <span>RESTAURANT</span>
            <span className="opacity-50">•</span>
            <span className="font-marathi tracking-normal font-medium text-gold-300">
              जीवन
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
