import React, { useId } from 'react';
import { VesselCategory } from '../../data/thresholds';
import { ProcessRunState, ThermalState, VesselOperationalStatus } from '../../data/vessels';

interface VesselSVGProps {
  category: VesselCategory;
  runState: ProcessRunState;
  thermalState: ThermalState;
  status: VesselOperationalStatus;
  commOk: boolean;
  compact?: boolean;
  className?: string;
}

export const VesselSVG: React.FC<VesselSVGProps> = ({
  category,
  runState,
  thermalState,
  status,
  commOk,
  compact = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isRunning = commOk && runState === 'running';
  const isJacketed = category !== 'storage';

  const statusColor = !commOk
    ? '#737F8C'
    : status === 'alarm'
      ? '#C54B4B'
      : isRunning
        ? '#287A68'
        : '#687987';

  const jacketAccent =
    !commOk || thermalState === 'off'
      ? 'transparent'
      : thermalState === 'heating'
        ? '#D59A36'
        : thermalState === 'cooling'
          ? '#315F7D'
          : '#287A68';

  const shellStroke = !commOk
    ? '#8B96A3'
    : status === 'alarm'
      ? '#9E3838'
      : '#4B5E6F';

  return (
    <svg
      viewBox="0 0 220 260"
      className={className}
      role="img"
      aria-label={`${category} stainless steel mixing vessel`}
    >
      <defs>
        {/* Brushed 316L Stainless Steel horizontal gradient */}
        <linearGradient id={`steel-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#9AA9B6" />
          <stop offset="16%" stopColor="#DCE4EA" />
          <stop offset="34%" stopColor="#F4F7F9" />
          <stop offset="58%" stopColor="#CFD9E1" />
          <stop offset="84%" stopColor="#B1BEC9" />
          <stop offset="100%" stopColor="#8998A6" />
        </linearGradient>

        {/* Darker steel for motor, gearbox, and flanges */}
        <linearGradient id={`dark-steel-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#40505E" />
          <stop offset="30%" stopColor="#6E8090" />
          <stop offset="65%" stopColor="#526474" />
          <stop offset="100%" stopColor="#35434F" />
        </linearGradient>

        {/* Sight-glass / cutaway interior */}
        <linearGradient id={`cavity-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={commOk ? '#D4E1EA' : '#DDE2E6'} />
          <stop offset="100%" stopColor={commOk ? '#A8BECA' : '#C8CFD6'} />
        </linearGradient>

        {/* Subtle heating / cooling jacket tint */}
        <linearGradient id={`jacket-heat-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D59A36" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#C54B4B" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={`jacket-cool-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#315F7D" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#5694B8" stopOpacity="0.20" />
        </linearGradient>

        <clipPath id={`window-clip-${uid}`}>
          <rect x="64" y="102" width="92" height="96" rx="8" />
        </clipPath>
      </defs>

      {/* Support Legs & Sanitary Mounting Feet */}
      <g stroke={shellStroke} strokeWidth="1.5" fill={`url(#dark-steel-${uid})`}>
        <rect x="52" y="218" width="11" height="28" rx="1.5" />
        <rect x="157" y="218" width="11" height="28" rx="1.5" />
        <rect x="46" y="244" width="23" height="5" rx="1" />
        <rect x="151" y="244" width="23" height="5" rx="1" />
      </g>

      {/* Bottom Discharge Valve & Sanitary Tri-Clamp Outlet */}
      <g>
        <rect
          x="102"
          y="224"
          width="16"
          height="16"
          fill={`url(#steel-${uid})`}
          stroke={shellStroke}
          strokeWidth="1.4"
        />
        <rect
          x="97"
          y="238"
          width="26"
          height="5"
          rx="1"
          fill={`url(#dark-steel-${uid})`}
          stroke={shellStroke}
          strokeWidth="1.2"
        />
        <circle
          cx="126"
          cy="233"
          r="4.5"
          fill={isRunning ? '#287A68' : '#737F8C'}
          stroke="#263746"
          strokeWidth="1.2"
        />
      </g>

      {/* Sugar Vessel Recirculation Loop (Category-specific silhouette) */}
      {category === 'sugar' && (
        <g>
          <path
            d="M 164 188 L 186 188 L 186 112 L 164 112"
            fill="none"
            stroke={`url(#dark-steel-${uid})`}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M 164 188 L 186 188 L 186 112 L 164 112"
            fill="none"
            stroke={shellStroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Inline recirculation pump housing */}
          <circle
            cx="186"
            cy="150"
            r="9"
            fill={`url(#dark-steel-${uid})`}
            stroke={shellStroke}
            strokeWidth="1.4"
          />
          <circle
            cx="186"
            cy="150"
            r="3.5"
            fill={isRunning ? '#287A68' : '#8B96A3'}
          />
        </g>
      )}

      {/* Side Sanitary Process Nozzles */}
      <g fill={`url(#steel-${uid})`} stroke={shellStroke} strokeWidth="1.3">
        {/* Left inlet nozzle */}
        <rect x="34" y="114" width="16" height="9" />
        <rect x="31" y="111" width="4" height="15" rx="1" fill={`url(#dark-steel-${uid})`} />
        {/* Right sensor / port */}
        <rect x="170" y="132" width="12" height="7" />
        <rect x="181" y="130" width="3.5" height="11" rx="0.8" fill={`url(#dark-steel-${uid})`} />
      </g>

      {/* Main Stainless Steel Vessel Body (ASME Torispherical Dished Heads) */}
      <path
        d="M 48 92
           C 48 70, 74 62, 110 62
           C 146 62, 172 70, 172 92
           L 172 204
           C 172 220, 146 227, 110 227
           C 74 227, 48 220, 48 204
           Z"
        fill={`url(#steel-${uid})`}
        stroke={shellStroke}
        strokeWidth="2"
      />

      {/* Sanitary Weld Seam Hairlines */}
      <line x1="49" y1="92" x2="171" y2="92" stroke="#687987" strokeWidth="1" strokeOpacity="0.55" />
      <line x1="49" y1="204" x2="171" y2="204" stroke="#687987" strokeWidth="1" strokeOpacity="0.55" />

      {/* Thermal Jacket Shell Bands (Manufacturing, Service, Sugar) */}
      {isJacketed && (
        <g>
          <rect
            x="44"
            y="102"
            width="7"
            height="96"
            rx="2"
            fill={
              thermalState === 'heating'
                ? '#D59A36'
                : thermalState === 'cooling'
                  ? '#315F7D'
                  : '#9BA8B4'
            }
            fillOpacity={commOk && thermalState !== 'off' ? 0.85 : 0.35}
            stroke={shellStroke}
            strokeWidth="1.2"
          />
          <rect
            x="169"
            y="102"
            width="7"
            height="96"
            rx="2"
            fill={
              thermalState === 'heating'
                ? '#D59A36'
                : thermalState === 'cooling'
                  ? '#315F7D'
                  : '#9BA8B4'
            }
            fillOpacity={commOk && thermalState !== 'off' ? 0.85 : 0.35}
            stroke={shellStroke}
            strokeWidth="1.2"
          />

          {/* Dimple jacket pattern lines */}
          {!compact &&
            [115, 132, 149, 166, 183].map((yPos) => (
              <g key={yPos} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1">
                <line x1="45.5" y1={yPos} x2="49.5" y2={yPos} />
                <line x1="170.5" y1={yPos} x2="174.5" y2={yPos} />
              </g>
            ))}

          {/* Restrained thermal direction indicator on jacket */}
          {commOk && thermalState === 'heating' && (
            <g className="animate-thermal-heat" fill="#D59A36">
              <polygon points="47.5,95 44,100 51,100" />
              <polygon points="172.5,95 169,100 176,100" />
            </g>
          )}
          {commOk && thermalState === 'cooling' && (
            <g className="animate-thermal-cool" fill="#315F7D">
              <polygon points="47.5,205 44,200 51,200" />
              <polygon points="172.5,205 169,200 176,200" />
            </g>
          )}
        </g>
      )}

      {/* Sight Glass / Internal Agitation Inspection Window (NO tank level data) */}
      <rect
        x="64"
        y="102"
        width="92"
        height="96"
        rx="8"
        fill={`url(#cavity-${uid})`}
        stroke="#4B5E6F"
        strokeWidth="1.8"
      />

      {/* Clipped internal vessel mechanics */}
      <g clipPath={`url(#window-clip-${uid})`}>
        {/* Subtle thermal tint inside jacketed vessels */}
        {isJacketed && commOk && thermalState === 'heating' && (
          <rect x="64" y="102" width="92" height="96" fill={`url(#jacket-heat-${uid})`} />
        )}
        {isJacketed && commOk && thermalState === 'cooling' && (
          <rect x="64" y="102" width="92" height="96" fill={`url(#jacket-cool-${uid})`} />
        )}

        {/* Subtle agitation fluid motion lines when running (no level line!) */}
        {isRunning && (
          <g
            className="animate-fluid-subtle"
            stroke={status === 'alarm' ? '#C54B4B' : '#315F7D'}
            strokeOpacity="0.28"
            strokeWidth="1.6"
            fill="none"
          >
            <path d="M 60 124 Q 86 119 110 124 T 162 124" />
            <path d="M 60 150 Q 86 155 110 150 T 162 150" />
            <path d="M 60 176 Q 86 171 110 176 T 162 176" />
          </g>
        )}

        {/* Internal Baffles on Manufacturing Vessels */}
        {category === 'manufacturing' && (
          <g fill="#5B6E7E" opacity="0.55">
            <rect x="67" y="106" width="4" height="88" />
            <rect x="149" y="106" width="4" height="88" />
          </g>
        )}

        {/* Agitator Shaft */}
        <rect
          x="107.5"
          y="96"
          width="5"
          height="92"
          fill="#4A5C6B"
          stroke="#263746"
          strokeWidth="0.9"
        />

        {/* Upper Impeller Stage (Manufacturing & Sugar) */}
        {(category === 'manufacturing' || category === 'sugar') && (
          <g transform="translate(110, 134)">
            <g className={isRunning ? 'animate-impeller' : ''}>
              <path
                d="M -28 -4 L -6 -2 L -6 2 L -28 4 Z M 6 -2 L 28 -4 L 28 4 L 6 2 Z"
                fill="#374857"
                stroke="#183B56"
                strokeWidth="1"
              />
              <rect x="-6" y="-4" width="12" height="8" rx="1.5" fill="#183B56" />
            </g>
          </g>
        )}

        {/* Primary Lower Impeller Assembly */}
        <g transform="translate(110, 174)">
          <g className={isRunning ? 'animate-impeller' : ''}>
            {category === 'storage' ? (
              /* Hydrofoil wide sweep blades for storage agitation */
              <path
                d="M -32 -3 L -7 -1.5 L -7 1.5 L -32 3 Z M 7 -1.5 L 32 -3 L 32 3 L 7 1.5 Z"
                fill="#374857"
                stroke="#183B56"
                strokeWidth="1"
              />
            ) : (
              /* Pitched-blade Rushton pharmaceutical turbine */
              <>
                <path
                  d="M -31 -5 L -7 -2 L -7 2 L -31 5 Z M 7 -2 L 31 -5 L 31 5 L 7 2 Z"
                  fill="#263746"
                  stroke="#183B56"
                  strokeWidth="1"
                />
                <line x1="-19" y1="-5" x2="-19" y2="5" stroke="#9AA9B6" strokeWidth="1.2" />
                <line x1="19" y1="-5" x2="19" y2="5" stroke="#9AA9B6" strokeWidth="1.2" />
              </>
            )}
            <rect x="-7" y="-4.5" width="14" height="9" rx="2" fill="#183B56" />
          </g>
        </g>

        {/* Comm Failure Diagonal Hatch Overlay */}
        {!commOk && (
          <g>
            <rect x="64" y="102" width="92" height="96" fill="#737F8C" fillOpacity="0.28" />
            <line x1="68" y1="106" x2="152" y2="194" stroke="#737F8C" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="152" y1="106" x2="68" y2="194" stroke="#737F8C" strokeWidth="2" strokeDasharray="5 4" />
          </g>
        )}

        {/* Subtle glass reflection streak */}
        <line
          x1="71"
          y1="107"
          x2="71"
          y2="192"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Top Manway & CIP / Sensor Ports */}
      <g fill={`url(#dark-steel-${uid})`} stroke={shellStroke} strokeWidth="1.2">
        {/* Left CIP manway port */}
        <rect x="65" y="57" width="18" height="8" rx="1.5" />
        <rect x="62" y="54" width="24" height="3.5" rx="1" />
        {/* Right instrumentation port */}
        <rect x="142" y="58" width="12" height="8" rx="1.2" />
        <circle cx="148" cy="54" r="3.5" fill={jacketAccent === 'transparent' ? '#687987' : jacketAccent} />
      </g>

      {/* Sanitary Mechanical Seal Flange & Mounting Collar */}
      <rect
        x="93"
        y="53"
        width="34"
        height="10"
        rx="1.5"
        fill={`url(#dark-steel-${uid})`}
        stroke={shellStroke}
        strokeWidth="1.4"
      />

      {/* Planetary Gearbox Reducer */}
      <rect
        x="97"
        y="36"
        width="26"
        height="17"
        rx="2"
        fill={`url(#dark-steel-${uid})`}
        stroke={shellStroke}
        strokeWidth="1.4"
      />

      {/* Electric Agitator Motor Housing with Cooling Fins */}
      <rect
        x="94"
        y="10"
        width="32"
        height="26"
        rx="3"
        fill={`url(#dark-steel-${uid})`}
        stroke={shellStroke}
        strokeWidth="1.5"
      />
      {/* Motor cooling ribs */}
      <g stroke="#263746" strokeWidth="1" opacity="0.65">
        <line x1="99" y1="13" x2="99" y2="33" />
        <line x1="104" y1="13" x2="104" y2="33" />
        <line x1="116" y1="13" x2="116" y2="33" />
        <line x1="121" y1="13" x2="121" y2="33" />
      </g>
      {/* Motor Terminal Box */}
      <rect
        x="126"
        y="16"
        width="8"
        height="12"
        rx="1"
        fill="#35434F"
        stroke={shellStroke}
        strokeWidth="1.1"
      />

      {/* Stack Light / Status Beacon mounted above Drive */}
      <rect x="81" y="20" width="4" height="33" fill="#4B5E6F" />
      <rect
        x="77"
        y="8"
        width="12"
        height="14"
        rx="2.5"
        fill={statusColor}
        stroke="#263746"
        strokeWidth="1.3"
        className={status === 'alarm' && commOk ? 'animate-alarm-beacon' : ''}
      />

      {/* Alarm Frame Accent Ring inside SVG when active alarm */}
      {status === 'alarm' && commOk && (
        <rect
          x="44"
          y="58"
          width="132"
          height="173"
          rx="14"
          fill="none"
          stroke="#C54B4B"
          strokeWidth="2.2"
          strokeDasharray="6 4"
          opacity="0.7"
        />
      )}
    </svg>
  );
};
