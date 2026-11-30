import React, { useId } from 'react';
import {
  findClothingColor,
  findEyeColor,
  findHairColor,
  findSkinTone,
  normalizeAvatarConfig,
} from '../../lib/avatarPresets';
import type { AvatarConfig, AvatarFaceShape } from '../../types/savvvn';

interface Avatar3DProps {
  config?: Partial<AvatarConfig> | null;
  seed?: string;
  alt?: string;
  className?: string;
  studioBackground?: boolean;
}

function getFaceContourPath(shape: AvatarFaceShape, isFemale: boolean): string {
  switch (shape) {
    case 'round':
      return 'M 65 104 C 65 56, 175 56, 175 104 C 175 142, 158 167, 120 169 C 82 167, 65 142, 65 104 Z';
    case 'square':
      return isFemale
        ? 'M 68 100 C 68 56, 172 56, 172 100 C 172 132, 165 154, 146 164 C 134 170, 106 170, 94 164 C 75 154, 68 132, 68 100 Z'
        : 'M 67 99 C 67 55, 173 55, 173 99 C 173 133, 167 156, 147 166 C 133 171, 107 171, 93 166 C 73 156, 67 133, 67 99 Z';
    case 'heart':
      return 'M 65 98 C 65 55, 175 55, 175 98 C 174 130, 154 157, 127 168 C 122 170, 118 170, 113 168 C 86 157, 66 130, 65 98 Z';
    case 'diamond':
      return 'M 69 96 C 68 57, 172 57, 171 96 C 177 114, 169 138, 148 156 C 136 167, 126 171, 120 171 C 114 171, 104 167, 92 156 C 71 138, 63 114, 69 96 Z';
    case 'oval':
    default:
      return isFemale
        ? 'M 68 101 C 68 56, 172 56, 172 101 C 172 137, 152 166, 120 169 C 88 166, 68 137, 68 101 Z'
        : 'M 67 101 C 67 55, 173 55, 173 101 C 173 139, 153 168, 120 171 C 87 168, 67 139, 67 101 Z';
  }
}

export const Avatar3D: React.FC<Avatar3DProps> = ({
  config,
  seed = '',
  alt = '3D Avatar',
  className = 'w-full h-full',
  studioBackground = true,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'av';

  const resolved = normalizeAvatarConfig(config, seed);
  const skin = findSkinTone(resolved.skinTone);
  const hairColor = findHairColor(resolved.hairColor);
  const eyeColor = findEyeColor(resolved.eyeColor);
  const cloth = findClothingColor(resolved.clothingColor);
  const isFemale = resolved.gender === 'female';

  const facePath = getFaceContourPath(resolved.faceShape, isFemale);

  // Eye geometry parameters tuned by eyeStyle & gender
  const eyeConfigs: Record<
    AvatarConfig['eyeStyle'],
    { rx: number; ry: number; irisR: number; browOffset: number; browTilt: number; lidDrop: number }
  > = {
    natural: { rx: 12.2, ry: isFemale ? 8.2 : 7.4, irisR: 5.5, browOffset: 0, browTilt: 0, lidDrop: 0 },
    bright: { rx: 12.6, ry: 9.2, irisR: 5.9, browOffset: -1.8, browTilt: -0.6, lidDrop: -0.8 },
    focused: { rx: 12.4, ry: 6.4, irisR: 5.1, browOffset: 1.5, browTilt: 2.0, lidDrop: 1.6 },
    warm: { rx: 12.2, ry: 7.7, irisR: 5.5, browOffset: -0.8, browTilt: -1.2, lidDrop: 0.4 },
    calm: { rx: 12.0, ry: 6.1, irisR: 5.0, browOffset: 0.6, browTilt: -0.5, lidDrop: 2.1 },
  };
  const eyeCfg = eyeConfigs[resolved.eyeStyle] || eyeConfigs.natural;

  const renderEye = (cx: number, isRight: boolean) => {
    const cy = 109;
    const mirror = isRight ? 1 : -1;
    const clipId = `${uid}-eye-${isRight ? 'r' : 'l'}`;
    const upperY = cy - eyeCfg.ry + eyeCfg.lidDrop * 0.4;
    const lowerY = cy + eyeCfg.ry;

    return (
      <g key={isRight ? 'eye-r' : 'eye-l'}>
        <defs>
          <clipPath id={clipId}>
            <path
              d={`M ${cx - eyeCfg.rx} ${cy} Q ${cx} ${upperY - eyeCfg.ry * 0.72}, ${cx + eyeCfg.rx} ${cy} Q ${cx} ${lowerY + eyeCfg.ry * 0.62}, ${cx - eyeCfg.rx} ${cy} Z`}
            />
          </clipPath>
        </defs>

        {/* Soft eye socket 3D AO */}
        <ellipse cx={cx} cy={cy - 1} rx={eyeCfg.rx + 3.5} ry={eyeCfg.ry + 4} fill={skin.shadow} opacity="0.28" />

        {/* Sclera + Iris + Catchlights clipped inside eyelid contour */}
        <g clipPath={`url(#${clipId})`}>
          <rect x={cx - 15} y={cy - 12} width="30" height="24" fill={`url(#${uid}-sclera)`} />

          {/* Iris */}
          <circle cx={cx + mirror * 0.4} cy={cy + 0.5} r={eyeCfg.irisR} fill={`url(#${uid}-iris)`} />
          {/* Limbal ring */}
          <circle
            cx={cx + mirror * 0.4}
            cy={cy + 0.5}
            r={eyeCfg.irisR}
            fill="none"
            stroke="#0F172A"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          {/* Pupil */}
          <circle cx={cx + mirror * 0.4} cy={cy + 0.5} r={eyeCfg.irisR * 0.48} fill="#090D16" />

          {/* Upper eyelid internal cast shadow onto eyeball */}
          <path
            d={`M ${cx - eyeCfg.rx - 2} ${cy - eyeCfg.ry} Q ${cx} ${upperY + 2.5}, ${cx + eyeCfg.rx + 2} ${cy - eyeCfg.ry} L ${cx + eyeCfg.rx + 2} ${cy - 12} L ${cx - eyeCfg.rx - 2} ${cy - 12} Z`}
            fill="#1E293B"
            opacity="0.18"
          />

          {/* Studio 3D dual window catchlights */}
          <ellipse cx={cx - 1.7} cy={cy - 1.6} rx="1.7" ry="1.35" fill="#FFFFFF" opacity="0.94" />
          <circle cx={cx + 1.8} cy={cy + 1.9} r="0.72" fill="#FFFFFF" opacity="0.65" />
        </g>

        {/* Crisp 3D upper lash crease */}
        <path
          d={`M ${cx - eyeCfg.rx - (isFemale ? 1.5 : 0.4)} ${cy + 0.4} Q ${cx} ${upperY - eyeCfg.ry * 0.72}, ${cx + eyeCfg.rx + (isFemale ? 1.5 : 0.4)} ${cy + 0.4}`}
          fill="none"
          stroke={skin.deepShadow}
          strokeWidth={isFemale ? '2.2' : '1.6'}
          strokeLinecap="round"
        />
        {isFemale && (
          <path
            d={`M ${cx + mirror * (eyeCfg.rx - 0.5)} ${cy - 0.4} Q ${cx + mirror * (eyeCfg.rx + 2.8)} ${cy - 2.2}, ${cx + mirror * (eyeCfg.rx + 3.8)} ${cy - 3.6}`}
            fill="none"
            stroke={skin.deepShadow}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        )}

        {/* Soft lower lid specular highlight */}
        <path
          d={`M ${cx - eyeCfg.rx * 0.65} ${lowerY - 0.4} Q ${cx} ${lowerY + 2.1}, ${cx + eyeCfg.rx * 0.65} ${lowerY - 0.4}`}
          fill="none"
          stroke={skin.highlight}
          strokeWidth="0.9"
          opacity="0.6"
          strokeLinecap="round"
        />

        {/* Eyebrow */}
        <path
          d={
            isFemale
              ? `M ${cx - 13 * mirror} ${95 + eyeCfg.browOffset + eyeCfg.browTilt * 0.4} Q ${cx} ${88.5 + eyeCfg.browOffset}, ${cx + 12.5 * mirror} ${94 + eyeCfg.browOffset - eyeCfg.browTilt}`
              : `M ${cx - 13.5 * mirror} ${95.5 + eyeCfg.browOffset + eyeCfg.browTilt * 0.5} Q ${cx} ${91 + eyeCfg.browOffset}, ${cx + 13 * mirror} ${94.5 + eyeCfg.browOffset - eyeCfg.browTilt}`
          }
          fill="none"
          stroke={hairColor.brow}
          strokeWidth={isFemale ? '3.1' : '4.2'}
          strokeLinecap="round"
        />
      </g>
    );
  };

  const renderBackHair = () => {
    switch (resolved.hairStyle) {
      case 'long_waves':
        return (
          <g>
            <path
              d="M 52 104 C 46 60, 74 30, 120 30 C 166 30, 194 60, 188 104 C 194 146, 194 198, 176 232 L 64 232 C 46 198, 46 146, 52 104 Z"
              fill={`url(#${uid}-hairDark)`}
            />
            <path
              d="M 54 128 Q 48 164, 59 205 M 186 128 Q 192 164, 181 205"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4"
              opacity="0.22"
              strokeLinecap="round"
            />
          </g>
        );
      case 'layered_straight':
        return (
          <g>
            <path
              d="M 55 96 C 53 50, 78 29, 120 29 C 162 29, 187 50, 185 96 L 190 228 L 50 228 Z"
              fill={`url(#${uid}-hairDark)`}
            />
          </g>
        );
      case 'sleek_bob':
        return (
          <path
            d="M 55 102 C 53 52, 80 30, 120 30 C 160 30, 187 52, 185 102 C 186 146, 178 175, 162 182 L 78 182 C 62 175, 54 146, 55 102 Z"
            fill={`url(#${uid}-hairDark)`}
          />
        );
      case 'high_bun':
        return (
          <g>
            <circle cx="120" cy="30" r="24" fill={`url(#${uid}-hair)`} />
            <ellipse cx="114" cy="21" rx="11" ry="5" fill={hairColor.highlight} opacity="0.32" />
            <path d="M 98 34 Q 120 42, 142 34" fill="none" stroke={hairColor.shadow} strokeWidth="2.5" opacity="0.5" />
          </g>
        );
      case 'ponytail_chic':
        return (
          <g>
            <path
              d="M 134 40 C 176 38, 198 86, 188 158 C 184 185, 174 205, 164 214 C 158 176, 164 132, 152 82 Z"
              fill={`url(#${uid}-hairDark)`}
            />
            <path
              d="M 166 56 C 182 82, 185 124, 176 168"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4"
              opacity="0.24"
              strokeLinecap="round"
            />
          </g>
        );
      case 'curly_crown':
        return (
          <g fill={`url(#${uid}-hairDark)`}>
            <circle cx="64" cy="84" r="22" />
            <circle cx="176" cy="84" r="22" />
            <circle cx="58" cy="116" r="21" />
            <circle cx="182" cy="116" r="21" />
            <circle cx="66" cy="148" r="20" />
            <circle cx="174" cy="148" r="20" />
            <circle cx="84" cy="54" r="24" />
            <circle cx="156" cy="54" r="24" />
            <circle cx="120" cy="44" r="25" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderFrontHair = () => {
    switch (resolved.hairStyle) {
      case 'short_fade':
        return (
          <g>
            <path
              d="M 65 99 C 64 52, 86 35, 120 35 C 154 35, 176 52, 175 99 C 173 84, 169 74, 163 69 C 154 62, 138 61, 120 62 C 101 63, 85 64, 76 70 C 70 75, 67 84, 65 99 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 69 70 C 78 46, 102 38, 130 40 C 152 42, 166 52, 171 67 C 156 54, 130 50, 96 55 Z"
              fill={hairColor.highlight}
              opacity="0.34"
            />
          </g>
        );
      case 'textured_quiff':
        return (
          <g>
            <path
              d="M 65 102 C 62 72, 68 48, 86 38 C 102 28, 134 26, 155 37 C 173 47, 178 72, 175 102 C 172 82, 166 72, 154 67 C 136 60, 106 60, 88 70 C 74 77, 68 86, 65 102 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 86 46 Q 118 30, 152 46 Q 124 41, 88 53 Z"
              fill={hairColor.highlight}
              opacity="0.38"
            />
          </g>
        );
      case 'side_part':
        return (
          <g>
            <path
              d="M 65 101 C 63 54, 86 33, 122 33 C 158 33, 177 54, 175 101 C 172 82, 166 72, 155 68 C 138 62, 118 66, 98 60 C 90 57, 86 52, 85 48 C 80 57, 75 68, 70 78 C 67 84, 66 91, 65 101 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 95 45 Q 132 37, 162 56"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4.5"
              opacity="0.34"
              strokeLinecap="round"
            />
          </g>
        );
      case 'curly_crop':
        return (
          <g>
            <g fill={`url(#${uid}-hair)`}>
              <circle cx="80" cy="64" r="16" />
              <circle cx="98" cy="51" r="18" />
              <circle cx="120" cy="46" r="19" />
              <circle cx="143" cy="51" r="18" />
              <circle cx="160" cy="64" r="16" />
              <circle cx="72" cy="80" r="11" />
              <circle cx="168" cy="80" r="11" />
            </g>
            <circle cx="102" cy="44" r="7" fill={hairColor.highlight} opacity="0.28" />
            <circle cx="128" cy="40" r="7.5" fill={hairColor.highlight} opacity="0.28" />
          </g>
        );
      case 'wavy_flow':
        return (
          <g>
            <path
              d="M 63 108 C 58 64, 78 34, 120 33 C 162 32, 182 62, 177 108 C 172 86, 164 74, 148 67 C 134 61, 119 67, 106 67 C 87 67, 72 78, 63 108 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 80 54 Q 112 36, 152 50"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="5"
              opacity="0.32"
              strokeLinecap="round"
            />
          </g>
        );
      case 'buzz_clean':
        return (
          <path
            d="M 67 98 C 67 52, 88 42, 120 42 C 152 42, 173 52, 173 98 C 171 80, 166 72, 158 67 C 142 58, 98 58, 82 67 C 74 72, 69 80, 67 98 Z"
            fill={`url(#${uid}-hair)`}
            opacity="0.92"
          />
        );
      case 'long_waves':
        return (
          <g>
            <path
              d="M 62 114 C 58 62, 82 35, 120 35 C 158 35, 182 62, 178 114 C 173 88, 163 70, 144 61 C 132 56, 125 60, 120 65 C 115 60, 108 56, 96 61 C 77 70, 67 88, 62 114 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 80 52 Q 100 40, 115 51 M 126 51 Q 142 40, 160 52"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4.2"
              opacity="0.35"
              strokeLinecap="round"
            />
          </g>
        );
      case 'sleek_bob':
        return (
          <g>
            <path
              d="M 59 116 C 58 62, 82 35, 120 35 C 158 35, 182 62, 181 116 C 175 88, 163 70, 144 63 C 132 59, 124 62, 120 66 C 116 62, 108 59, 96 63 C 77 70, 65 88, 59 116 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 76 58 Q 120 38, 164 58"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4.5"
              opacity="0.36"
              strokeLinecap="round"
            />
          </g>
        );
      case 'high_bun':
      case 'ponytail_chic':
        return (
          <g>
            <path
              d="M 66 102 C 65 56, 86 38, 120 38 C 154 38, 175 56, 174 102 C 171 80, 164 68, 149 62 C 136 57, 125 61, 120 65 C 115 61, 104 57, 91 62 C 76 68, 69 80, 66 102 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 84 54 Q 120 42, 156 54"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="3.8"
              opacity="0.32"
              strokeLinecap="round"
            />
          </g>
        );
      case 'layered_straight':
        return (
          <g>
            <path
              d="M 60 120 C 59 60, 82 34, 120 34 C 158 34, 181 60, 180 120 C 174 88, 163 69, 143 62 C 131 58, 125 63, 120 68 C 115 63, 109 58, 97 62 C 77 69, 66 88, 60 120 Z"
              fill={`url(#${uid}-hair)`}
            />
            <path
              d="M 74 56 Q 97 41, 114 54 M 126 54 Q 143 41, 166 56"
              fill="none"
              stroke={hairColor.highlight}
              strokeWidth="4"
              opacity="0.34"
              strokeLinecap="round"
            />
          </g>
        );
      case 'curly_crown':
      default:
        return (
          <g>
            <g fill={`url(#${uid}-hair)`}>
              <circle cx="82" cy="60" r="16" />
              <circle cx="101" cy="51" r="17" />
              <circle cx="120" cy="48" r="18" />
              <circle cx="139" cy="51" r="17" />
              <circle cx="158" cy="60" r="16" />
            </g>
            <circle cx="103" cy="46" r="6" fill={hairColor.highlight} opacity="0.28" />
            <circle cx="132" cy="45" r="6" fill={hairColor.highlight} opacity="0.28" />
          </g>
        );
    }
  };

  const renderClothing = () => {
    const torsoBase =
      'M 34 242 C 36 202, 56 184, 92 178 L 148 178 C 184 184, 204 202, 206 242 Z';

    switch (resolved.clothing) {
      case 'blazer':
        return (
          <g>
            {/* Inner crewneck shirt */}
            <path d={torsoBase} fill="#F8FAFC" />
            <path d="M 92 178 Q 120 202, 148 178 L 142 238 L 98 238 Z" fill="#E2E8F0" opacity="0.55" />
            {/* Blazer outer jacket */}
            <path
              d="M 34 242 C 36 202, 56 184, 92 178 L 106 242 L 34 242 Z"
              fill={`url(#${uid}-cloth)`}
            />
            <path
              d="M 206 242 C 204 202, 184 184, 148 178 L 134 242 L 206 242 Z"
              fill={`url(#${uid}-cloth)`}
            />
            {/* Tailored lapels */}
            <path d="M 92 178 L 78 206 L 94 212 L 106 242 L 99 178 Z" fill={cloth.highlight} opacity="0.88" />
            <path d="M 148 178 L 162 206 L 146 212 L 134 242 L 141 178 Z" fill={cloth.highlight} opacity="0.72" />
          </g>
        );
      case 'hoodie':
        return (
          <g>
            <path d={torsoBase} fill={`url(#${uid}-cloth)`} />
            {/* 3D Hood collar fold */}
            <path
              d="M 80 181 C 88 200, 152 200, 160 181 C 154 173, 146 173, 140 177 C 130 184, 110 184, 100 177 C 94 173, 86 173, 80 181 Z"
              fill={cloth.shadow}
            />
            <path
              d="M 85 182 Q 120 204, 155 182"
              fill="none"
              stroke={cloth.highlight}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Drawstrings */}
            <path d="M 107 195 L 105 227" stroke={cloth.accent} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M 133 195 L 135 227" stroke={cloth.accent} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      case 'collar_shirt':
        return (
          <g>
            <path d={torsoBase} fill={`url(#${uid}-cloth)`} />
            {/* Collar wings */}
            <path d="M 94 175 L 86 202 L 116 196 L 104 178 Z" fill={cloth.highlight} />
            <path d="M 146 175 L 154 202 L 124 196 L 136 178 Z" fill={cloth.highlight} />
            {/* Center placket & button */}
            <path d="M 120 194 L 120 242" stroke={cloth.shadow} strokeWidth="2.2" opacity="0.7" />
            <circle cx="120" cy="208" r="2.2" fill={cloth.accent} />
            <circle cx="120" cy="226" r="2.2" fill={cloth.accent} />
          </g>
        );
      case 'turtleneck':
        return (
          <g>
            <path d={torsoBase} fill={`url(#${uid}-cloth)`} />
            {/* Sculpted ribbed turtleneck collar */}
            <path
              d="M 93 163 C 96 168, 144 168, 147 163 L 150 189 C 138 197, 102 197, 90 189 Z"
              fill={`url(#${uid}-cloth)`}
            />
            <path
              d="M 94 175 Q 120 182, 146 175"
              fill="none"
              stroke={cloth.shadow}
              strokeWidth="2"
              opacity="0.45"
            />
          </g>
        );
      case 'crewneck':
      default:
        return (
          <g>
            <path d={torsoBase} fill={`url(#${uid}-cloth)`} />
            <path
              d="M 91 178 Q 120 202, 149 178"
              fill="none"
              stroke={cloth.highlight}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 94 178 Q 120 198, 146 178"
              fill="none"
              stroke={cloth.shadow}
              strokeWidth="2"
              opacity="0.45"
            />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 240 240"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Studio Backdrop */}
        <radialGradient id={`${uid}-bg`} cx="45%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="55%" stopColor="#E9EEF6" />
          <stop offset="100%" stopColor="#CFD8E8" />
        </radialGradient>

        {/* Soft Studio Halo Behind Subject */}
        <radialGradient id={`${uid}-halo`} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor={cloth.highlight} stopOpacity="0.24" />
          <stop offset="100%" stopColor={cloth.highlight} stopOpacity="0" />
        </radialGradient>

        {/* 3D Skin Key + Shadow Lighting */}
        <radialGradient id={`${uid}-skin`} cx="39%" cy="34%" r="68%">
          <stop offset="0%" stopColor={skin.highlight} />
          <stop offset="58%" stopColor={skin.base} />
          <stop offset="100%" stopColor={skin.shadow} />
        </radialGradient>

        {/* Neck Cylinder Shading */}
        <linearGradient id={`${uid}-neck`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={skin.shadow} />
          <stop offset="38%" stopColor={skin.highlight} />
          <stop offset="72%" stopColor={skin.base} />
          <stop offset="100%" stopColor={skin.shadow} />
        </linearGradient>

        {/* Cheek Subsurface Blush */}
        <radialGradient id={`${uid}-blush`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={skin.blush} stopOpacity="0.34" />
          <stop offset="100%" stopColor={skin.blush} stopOpacity="0" />
        </radialGradient>

        {/* Eyeball Sclera */}
        <radialGradient id={`${uid}-sclera`} cx="45%" cy="55%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="78%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </radialGradient>

        {/* Iris Gradient */}
        <radialGradient id={`${uid}-iris`} cx="45%" cy="38%" r="60%">
          <stop offset="0%" stopColor={eyeColor.irisInner} />
          <stop offset="75%" stopColor={eyeColor.irisOuter} />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>

        {/* Sculpted Hair Front & Back Gradients */}
        <radialGradient id={`${uid}-hair`} cx="35%" cy="28%" r="74%">
          <stop offset="0%" stopColor={hairColor.highlight} />
          <stop offset="52%" stopColor={hairColor.base} />
          <stop offset="100%" stopColor={hairColor.shadow} />
        </radialGradient>
        <linearGradient id={`${uid}-hairDark`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={hairColor.base} />
          <stop offset="100%" stopColor={hairColor.shadow} />
        </linearGradient>

        {/* Tailored 3D Clothing Gradient */}
        <radialGradient id={`${uid}-cloth`} cx="36%" cy="24%" r="78%">
          <stop offset="0%" stopColor={cloth.highlight} />
          <stop offset="58%" stopColor={cloth.base} />
          <stop offset="100%" stopColor={cloth.shadow} />
        </radialGradient>

        <filter id={`${uid}-softAO`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>

      {/* Studio Background */}
      {studioBackground && (
        <>
          <rect width="240" height="240" fill={`url(#${uid}-bg)`} />
          <circle cx="120" cy="112" r="95" fill={`url(#${uid}-halo)`} />
        </>
      )}

      {/* 1. Back Hair Mass */}
      {renderBackHair()}

      {/* 2. Torso & Tailored Clothing */}
      {renderClothing()}

      {/* 3. Neck & Chin Cast AO Shadow */}
      <g>
        <path
          d="M 96 154 L 96 191 Q 120 202, 144 191 L 144 154 Z"
          fill={`url(#${uid}-neck)`}
        />
        <ellipse
          cx="120"
          cy="165"
          rx="23"
          ry="11"
          fill={skin.deepShadow}
          opacity="0.48"
          filter={`url(#${uid}-softAO)`}
        />
      </g>

      {/* 4. Ears with Concha Depth */}
      <g>
        <ellipse cx="67" cy="113" rx="8.5" ry="13.5" fill={skin.base} />
        <ellipse cx="67.5" cy="113" rx="4.5" ry="8" fill={skin.shadow} opacity="0.65" />
        <ellipse cx="173" cy="113" rx="8.5" ry="13.5" fill={skin.shadow} />
        <ellipse cx="172.5" cy="113" rx="4.5" ry="8" fill={skin.deepShadow} opacity="0.58" />
      </g>

      {/* 5. Sculpted Head */}
      <g>
        <path d={facePath} fill={`url(#${uid}-skin)`} />

        {/* Subtle Cheek Subsurface Blush */}
        <ellipse cx="88" cy="126" rx="16" ry="10" fill={`url(#${uid}-blush)`} />
        <ellipse cx="152" cy="126" rx="16" ry="10" fill={`url(#${uid}-blush)`} />

        {/* 3D Studio Rim Light Accent on Right Jaw */}
        <path
          d="M 168 106 C 167 131, 152 153, 128 163"
          fill="none"
          stroke={skin.highlight}
          strokeWidth="2.2"
          opacity="0.32"
          strokeLinecap="round"
        />

        {/* Hairline Forehead AO */}
        <path
          d="M 74 79 C 90 61, 150 61, 166 79"
          fill="none"
          stroke={skin.deepShadow}
          strokeWidth="6"
          opacity="0.18"
          filter={`url(#${uid}-softAO)`}
        />
      </g>

      {/* 6. Recessed 3D Eyes & Brows */}
      {renderEye(97, false)}
      {renderEye(143, true)}

      {/* 7. Sculpted Nose Bridge & Soft Shadow */}
      <g>
        <path
          d="M 119 107 L 118 124 Q 120 127, 123 125"
          fill="none"
          stroke={skin.highlight}
          strokeWidth="2.2"
          opacity="0.45"
          strokeLinecap="round"
        />
        <path
          d="M 113 128 Q 120 133.5, 127 128"
          fill="none"
          stroke={skin.shadow}
          strokeWidth="2.3"
          opacity="0.72"
          strokeLinecap="round"
        />
      </g>

      {/* 8. 3D Sculpted Smile & Lips */}
      <g>
        {/* Lower lip fuller shade & gloss */}
        <path
          d="M 107 143 Q 120 153, 133 143 Q 120 147, 107 143 Z"
          fill={skin.lipBottom}
        />
        {/* Upper lip bow */}
        <path
          d="M 105 142 Q 114 137.5, 120 140 Q 126 137.5, 135 142 Q 120 146, 105 142 Z"
          fill={skin.lipTop}
        />
        {/* Warm smile crease & subtle teeth glint */}
        <path
          d="M 108 142.5 Q 120 146.2, 132 142.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.35"
          opacity="0.65"
          strokeLinecap="round"
        />
        <ellipse cx="120" cy="147.2" rx="4.5" ry="1.1" fill="#FFFFFF" opacity="0.28" />
        {/* Soft chin indentation */}
        <path
          d="M 113 157 Q 120 159.5, 127 157"
          fill="none"
          stroke={skin.shadow}
          strokeWidth="1.6"
          opacity="0.45"
          strokeLinecap="round"
        />
      </g>

      {/* 9. Front Hair Volume & Specular Highlights */}
      {renderFrontHair()}
    </svg>
  );
};
