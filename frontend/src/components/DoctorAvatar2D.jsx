import React from 'react';

/**
 * Friendly 2D Animated Doctor Illustration (SVG + CSS Keyframe Motion)
 * Features blinking eyes, waving hand, subtle breathing bob, and stethoscope details.
 */
export function DoctorAvatar2D({ variant = 'female', className = 'w-full h-48' }) {
  const isMale = variant === 'male';
  const bgFrom = isMale ? '#e0f7fa' : '#ccfbf1';
  const bgTo = isMale ? '#dbeafe' : '#e0f2fe';
  const scrubColor = isMale ? '#0284c7' : '#0d9488';
  const hairColor = '#1e293b';
  const skinColor = '#f8c9a8';
  const skinShadow = '#eab28d';

  return (
    <div className={`relative overflow-hidden rounded-2xl flex items-end justify-center ${className}`}
         style={{ background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)` }}>
      {/* Soft floating decorative icons */}
      <svg viewBox="0 0 280 220" className="w-full h-full max-w-[280px]">
        {/* Decorative floating medical cross & heart */}
        <g className="animate-float" opacity="0.55">
          <rect x="28" y="30" width="22" height="22" rx="6" fill="#ffffff" />
          <path d="M39 35 v12 M33 41 h12" stroke="#0d9488" strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <g className="animate-float-delayed" opacity="0.65">
          <circle cx="242" cy="42" r="13" fill="#ffffff" />
          <path d="M242 47 C242 47 235 42.5 235 38.5 C235 36.2 237 35 239 35 C240.4 35 241.5 35.8 242 36.8 C242.5 35.8 243.6 35 245 35 C247 35 249 36.2 249 38.5 C249 42.5 242 47 242 47 Z" fill="#f43f5e" />
        </g>

        <g className="animate-doctor-bob">
          {/* Waving Right Arm & Hand */}
          <g className={isMale ? 'animate-wave' : 'animate-wave-alt'}>
            <path d="M188 152 Q218 134 226 104" stroke="#ffffff" strokeWidth="22" strokeLinecap="round" fill="none" />
            <path d="M188 152 Q218 134 226 104" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Palm & fingers */}
            <circle cx="229" cy="96" r="11" fill={skinColor} stroke="#1e293b" strokeWidth="2.2" />
            <path d="M222 89 L220 79 M227 86 L227 76 M232 87 L234 78 M237 91 L241 83" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
          </g>

          {/* Back Hair for Female Doctor */}
          {!isMale && (
            <path d="M98 76 C92 108 94 128 106 134 L174 134 C186 128 188 108 182 76 Z" fill={hairColor} />
          )}

          {/* Shoulders & White Lab Coat */}
          <path d="M74 220 C76 168 98 140 140 140 C182 140 204 168 206 220 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2.5" />
          {/* Inner Medical Scrubs */}
          <path d="M116 142 L140 185 L164 142 Z" fill={scrubColor} stroke="#1e293b" strokeWidth="2" />
          <path d="M122 145 L140 220 L158 145 Z" fill={scrubColor} />

          {/* Lab Coat Lapels */}
          <path d="M116 142 L106 168 L128 176 L140 198" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M164 142 L174 168 L152 176 L140 198" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />

          {/* Coat Pocket + Pen */}
          <rect x="158" y="186" width="24" height="20" rx="3" fill="#f1f5f9" stroke="#1e293b" strokeWidth="2" />
          <line x1="166" y1="186" x2="166" y2="177" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" />
          <line x1="173" y1="186" x2="173" y2="179" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />

          {/* Stethoscope around neck */}
          <path d="M116 144 C108 168 110 188 122 195" stroke="#334155" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M164 144 C172 164 168 182 154 190" stroke="#334155" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="122" cy="197" r="7" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
          <circle cx="122" cy="197" r="3" fill="#0d9488" />

          {/* Left Arm holding Clipboard */}
          <rect x="74" y="172" width="38" height="46" rx="5" fill="#0f766e" stroke="#1e293b" strokeWidth="2.2" />
          <rect x="80" y="180" width="26" height="32" rx="2" fill="#ffffff" />
          <line x1="85" y1="188" x2="101" y2="188" stroke="#94a3b8" strokeWidth="2" />
          <line x1="85" y1="195" x2="101" y2="195" stroke="#94a3b8" strokeWidth="2" />
          <line x1="85" y1="202" x2="96" y2="202" stroke="#14b8a6" strokeWidth="2" />
          <rect x="86" y="168" width="14" height="7" rx="2" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />

          {/* Neck */}
          <rect x="128" y="122" width="24" height="24" rx="8" fill={skinShadow} stroke="#1e293b" strokeWidth="2" />

          {/* Ears */}
          <circle cx="104" cy="96" r="8" fill={skinColor} stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="176" cy="96" r="8" fill={skinColor} stroke="#1e293b" strokeWidth="2.2" />

          {/* Head / Face */}
          <rect x="106" y="54" width="68" height="76" rx="34" fill={skinColor} stroke="#1e293b" strokeWidth="2.5" />

          {/* Hair Top */}
          {isMale ? (
            <path d="M104 82 C104 48 124 38 146 42 C164 44 176 58 176 82 C166 70 152 66 138 66 C122 66 112 72 104 82 Z" fill={hairColor} stroke="#1e293b" strokeWidth="2" />
          ) : (
            <path d="M103 86 C103 48 122 40 140 40 C162 40 177 54 177 86 C168 72 156 64 142 66 C126 68 114 74 103 86 Z" fill={hairColor} stroke="#1e293b" strokeWidth="2" />
          )}

          {/* Animated Blinking Eyes */}
          <g className="animate-blink">
            <circle cx="126" cy="92" r="3.6" fill="#1e293b" />
            <circle cx="154" cy="92" r="3.6" fill="#1e293b" />
            <circle cx="127.3" cy="90.8" r="1.1" fill="#ffffff" />
            <circle cx="155.3" cy="90.8" r="1.1" fill="#ffffff" />
          </g>

          {/* Eyebrows */}
          <path d="M119 83 Q126 80 133 83" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M147 83 Q154 80 161 83" stroke="#1e293b" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          {/* Friendly Cheeks & Warm Smile */}
          <ellipse cx="118" cy="103" rx="5.5" ry="3" fill="#fda4af" opacity="0.55" />
          <ellipse cx="162" cy="103" rx="5.5" ry="3" fill="#fda4af" opacity="0.55" />
          <path d="M130 107 Q140 116 150 107" stroke="#1e293b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Hero Banner 2D Animated Medical Team (Two Doctors Waving Together — CarePlus Style)
 */
export function HeroDoctorTeam2D() {
  return (
    <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-cyan-100/90 via-teal-50 to-sky-100/80 border border-teal-200/80 shadow-xl shadow-teal-900/10 p-4 sm:p-6">
      {/* Live Status Pill */}
      <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-emerald-200 text-emerald-700 text-[11px] font-bold shadow-sm">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
        24/7 Care Team Online
      </div>

      <svg viewBox="0 0 540 310" className="w-full h-auto max-h-[300px]">
        {/* Soft Background Circles */}
        <circle cx="155" cy="175" r="115" fill="#ffffff" opacity="0.45" />
        <circle cx="385" cy="185" r="105" fill="#ffffff" opacity="0.45" />

        {/* Floating Animated Medical Badges */}
        <g className="animate-float">
          <rect x="26" y="34" width="34" height="34" rx="10" fill="#ffffff" opacity="0.95" />
          <path d="M43 43 v16 M35 51 h16" stroke="#0d9488" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <g className="animate-float-delayed">
          <circle cx="268" cy="48" r="18" fill="#ffffff" opacity="0.95" />
          <path d="M268 56 C268 56 258 49 258 44 C258 40.8 260.6 39 263.5 39 C265.5 39 267.1 40.1 268 41.6 C268.9 40.1 270.5 39 272.5 39 C275.4 39 278 40.8 278 44 C278 49 268 56 268 56 Z" fill="#f43f5e" />
        </g>

        {/* ===== LEFT DOCTOR (MALE SURGEON WAVING LEFT HAND) ===== */}
        <g className="animate-doctor-bob">
          {/* Waving Left Arm */}
          <g className="animate-wave">
            <path d="M126 196 Q84 176 74 132" stroke="#ffffff" strokeWidth="26" strokeLinecap="round" fill="none" />
            <path d="M126 196 Q84 176 74 132" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <circle cx="70" cy="122" r="14" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.5" />
            <path d="M58 113 L53 100 M65 109 L63 95 M72 109 L73 95 M79 113 L83 102" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
          </g>

          {/* Coat & Blue Scrubs */}
          <path d="M108 310 C110 226 132 184 185 184 C238 184 260 226 262 310 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2.8" />
          <path d="M156 186 L185 245 L214 186 Z" fill="#0284c7" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M164 192 L185 310 L206 192 Z" fill="#0284c7" />
          <path d="M156 186 L142 222 L168 232 L185 262" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M214 186 L228 222 L202 232 L185 262" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.4" strokeLinejoin="round" />

          {/* Stethoscope */}
          <path d="M156 188 C144 218 146 244 162 254" stroke="#334155" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M214 188 C226 218 222 240 206 250" stroke="#334155" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="162" cy="256" r="8" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="162" cy="256" r="3.2" fill="#0284c7" />

          {/* Neck, Ears & Head */}
          <rect x="171" y="160" width="28" height="28" rx="9" fill="#eab28d" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="143" cy="128" r="9" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.4" />
          <circle cx="227" cy="128" r="9" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.4" />
          <rect x="145" y="76" width="80" height="90" rx="40" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.8" />
          {/* Hair */}
          <path d="M143 112 C142 70 166 56 192 60 C214 63 227 80 227 112 C214 96 198 90 182 90 C164 90 152 98 143 112 Z" fill="#1e293b" stroke="#1e293b" strokeWidth="2" />

          {/* Blinking Eyes & Smile */}
          <g className="animate-blink">
            <circle cx="169" cy="122" r="4.2" fill="#1e293b" />
            <circle cx="201" cy="122" r="4.2" fill="#1e293b" />
            <circle cx="170.5" cy="120.5" r="1.3" fill="#ffffff" />
            <circle cx="202.5" cy="120.5" r="1.3" fill="#ffffff" />
          </g>
          <ellipse cx="160" cy="135" rx="6.5" ry="3.5" fill="#fda4af" opacity="0.55" />
          <ellipse cx="210" cy="135" rx="6.5" ry="3.5" fill="#fda4af" opacity="0.55" />
          <path d="M173 140 Q185 150 197 140" stroke="#1e293b" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>

        {/* ===== RIGHT DOCTOR (FEMALE SPECIALIST WAVING RIGHT HAND) ===== */}
        <g className="animate-doctor-bob" style={{ animationDelay: '0.6s' }}>
          {/* Waving Right Arm */}
          <g className="animate-wave-alt">
            <path d="M416 202 Q456 184 468 142" stroke="#ffffff" strokeWidth="24" strokeLinecap="round" fill="none" />
            <path d="M416 202 Q456 184 468 142" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <circle cx="472" cy="132" r="13" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.4" />
            <path d="M462 123 L459 110 M469 119 L469 106 M476 120 L478 108 M482 124 L487 114" stroke="#1e293b" strokeWidth="2.3" strokeLinecap="round" />
          </g>

          {/* Back Hair */}
          <path d="M318 124 C310 162 314 184 328 192 L404 192 C418 184 422 162 414 124 Z" fill="#1e293b" />

          {/* Coat & Teal Scrubs */}
          <path d="M292 310 C294 232 316 194 366 194 C416 194 438 232 440 310 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2.8" />
          <path d="M340 196 L366 250 L392 196 Z" fill="#0d9488" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M347 202 L366 310 L385 202 Z" fill="#0d9488" />
          <path d="M340 196 L328 228 L350 238 L366 266" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M392 196 L404 228 L382 238 L366 266" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.4" strokeLinejoin="round" />

          {/* Stethoscope */}
          <path d="M340 198 C330 224 332 248 346 258" stroke="#334155" strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <path d="M392 198 C402 224 398 244 384 252" stroke="#334155" strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <circle cx="346" cy="260" r="7.5" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="346" cy="260" r="3" fill="#0d9488" />

          {/* Neck, Ears & Head */}
          <rect x="354" y="170" width="24" height="26" rx="8" fill="#eab28d" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="328" cy="140" r="8.5" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.4" />
          <circle cx="404" cy="140" r="8.5" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.4" />
          <rect x="330" y="92" width="72" height="84" rx="36" fill="#f8c9a8" stroke="#1e293b" strokeWidth="2.8" />
          {/* Front Hair */}
          <path d="M327 128 C327 88 346 78 366 78 C388 78 405 92 405 128 C395 112 382 104 368 106 C350 108 338 114 327 128 Z" fill="#1e293b" stroke="#1e293b" strokeWidth="2" />

          {/* Blinking Eyes & Smile */}
          <g className="animate-blink">
            <circle cx="352" cy="134" r="3.9" fill="#1e293b" />
            <circle cx="380" cy="134" r="3.9" fill="#1e293b" />
            <circle cx="353.3" cy="132.6" r="1.2" fill="#ffffff" />
            <circle cx="381.3" cy="132.6" r="1.2" fill="#ffffff" />
          </g>
          <ellipse cx="344" cy="146" rx="6" ry="3.2" fill="#fda4af" opacity="0.6" />
          <ellipse cx="388" cy="146" rx="6" ry="3.2" fill="#fda4af" opacity="0.6" />
          <path d="M356 151 Q366 160 376 151" stroke="#1e293b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>

        {/* Bottom Subtle ECG Pulse Line */}
        <path
          d="M15,296 L180,296 L195,296 L204,274 L214,306 L224,282 L232,296 L525,296"
          fill="none"
          stroke="#0d9488"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
          className="animate-ecg"
        />
      </svg>
    </div>
  );
}
