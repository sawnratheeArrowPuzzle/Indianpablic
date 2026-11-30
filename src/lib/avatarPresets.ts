import type {
  AvatarClothingStyle,
  AvatarConfig,
  AvatarEyeStyle,
  AvatarFaceShape,
  AvatarGender,
} from '../types/savvvn';

export interface SkinTonePreset {
  id: string;
  label: string;
  swatch: string;
  highlight: string;
  base: string;
  shadow: string;
  deepShadow: string;
  blush: string;
  lipTop: string;
  lipBottom: string;
}

export interface HairColorPreset {
  id: string;
  label: string;
  swatch: string;
  highlight: string;
  base: string;
  shadow: string;
  brow: string;
}

export interface HairStyleOption {
  id: string;
  label: string;
  gender: AvatarGender;
}

export interface FaceShapeOption {
  id: AvatarFaceShape;
  label: string;
}

export interface EyeStyleOption {
  id: AvatarEyeStyle;
  label: string;
}

export interface EyeColorPreset {
  id: string;
  label: string;
  irisOuter: string;
  irisInner: string;
  swatch: string;
}

export interface ClothingOption {
  id: AvatarClothingStyle;
  label: string;
}

export interface ClothingColorPreset {
  id: string;
  label: string;
  highlight: string;
  base: string;
  shadow: string;
  accent: string;
}

export const AVATAR_SKIN_TONES: SkinTonePreset[] = [
  {
    id: 'dark_black',
    label: 'Dark / Black',
    swatch: '#46291D',
    highlight: '#68402F',
    base: '#46291D',
    shadow: '#311B12',
    deepShadow: '#20100A',
    blush: '#6B342A',
    lipTop: '#361B15',
    lipBottom: '#5A3229',
  },
  {
    id: 'deep_espresso',
    label: 'Deep Espresso',
    swatch: '#633C29',
    highlight: '#85533B',
    base: '#633C29',
    shadow: '#49291B',
    deepShadow: '#31190F',
    blush: '#844235',
    lipTop: '#4A261E',
    lipBottom: '#724034',
  },
  {
    id: 'brown_wheatish',
    label: 'Brown / Wheatish',
    swatch: '#9B6543',
    highlight: '#BA815C',
    base: '#9B6543',
    shadow: '#7B4B2E',
    deepShadow: '#58321C',
    blush: '#B35D4B',
    lipTop: '#763E32',
    lipBottom: '#9D5B4B',
  },
  {
    id: 'golden_caramel',
    label: 'Warm Caramel',
    swatch: '#B47952',
    highlight: '#CE9670',
    base: '#B47952',
    shadow: '#8E5A38',
    deepShadow: '#693E23',
    blush: '#C66D5A',
    lipTop: '#8A493C',
    lipBottom: '#B16859',
  },
  {
    id: 'light_brown',
    label: 'Light Brown',
    swatch: '#C9926E',
    highlight: '#DFAD8A',
    base: '#C9926E',
    shadow: '#A7704E',
    deepShadow: '#815134',
    blush: '#D37E6C',
    lipTop: '#9A574B',
    lipBottom: '#C0776A',
  },
  {
    id: 'medium_olive',
    label: 'Warm Olive',
    swatch: '#D8A682',
    highlight: '#ECC2A2',
    base: '#D8A682',
    shadow: '#B58360',
    deepShadow: '#8F6041',
    blush: '#DC8B7A',
    lipTop: '#A86459',
    lipBottom: '#CC8378',
  },
  {
    id: 'fair',
    label: 'Fair',
    swatch: '#EDBFA2',
    highlight: '#FBE0CE',
    base: '#EDBFA2',
    shadow: '#CFA082',
    deepShadow: '#AA7B5F',
    blush: '#EA9D8F',
    lipTop: '#BA7068',
    lipBottom: '#DC8F87',
  },
  {
    id: 'porcelain_ivory',
    label: 'Ivory Fair',
    swatch: '#F6D3BE',
    highlight: '#FFF0E6',
    base: '#F6D3BE',
    shadow: '#DCB29A',
    deepShadow: '#B98C73',
    blush: '#F0ACA2',
    lipTop: '#C57D76',
    lipBottom: '#E39A93',
  },
];

export const AVATAR_HAIR_STYLES: HairStyleOption[] = [
  // Male
  { id: 'short_fade', label: 'Taper Fade', gender: 'male' },
  { id: 'textured_quiff', label: 'Textured Quiff', gender: 'male' },
  { id: 'side_part', label: 'Side Part', gender: 'male' },
  { id: 'curly_crop', label: 'Curly Crop', gender: 'male' },
  { id: 'wavy_flow', label: 'Wavy Flow', gender: 'male' },
  { id: 'buzz_clean', label: 'Clean Buzz', gender: 'male' },
  // Female
  { id: 'long_waves', label: 'Long Waves', gender: 'female' },
  { id: 'sleek_bob', label: 'Sleek Bob', gender: 'female' },
  { id: 'high_bun', label: 'Studio Bun', gender: 'female' },
  { id: 'layered_straight', label: 'Layered Straight', gender: 'female' },
  { id: 'curly_crown', label: 'Natural Curls', gender: 'female' },
  { id: 'ponytail_chic', label: 'High Ponytail', gender: 'female' },
];

export const AVATAR_HAIR_COLORS: HairColorPreset[] = [
  {
    id: 'jet_black',
    label: 'Jet Black',
    swatch: '#1A1C22',
    highlight: '#3D4250',
    base: '#1A1C22',
    shadow: '#0D0E12',
    brow: '#1B1D24',
  },
  {
    id: 'espresso_brown',
    label: 'Espresso',
    swatch: '#3B251B',
    highlight: '#5E3D2E',
    base: '#3B251B',
    shadow: '#24140D',
    brow: '#362117',
  },
  {
    id: 'chestnut',
    label: 'Chestnut',
    swatch: '#5F3824',
    highlight: '#87543A',
    base: '#5F3824',
    shadow: '#3E2214',
    brow: '#52301E',
  },
  {
    id: 'warm_caramel',
    label: 'Caramel',
    swatch: '#8C5832',
    highlight: '#B4794C',
    base: '#8C5832',
    shadow: '#633B1E',
    brow: '#704525',
  },
  {
    id: 'copper_auburn',
    label: 'Auburn',
    swatch: '#8B3A24',
    highlight: '#B9553A',
    base: '#8B3A24',
    shadow: '#5D2212',
    brow: '#6E2B19',
  },
  {
    id: 'honey_blonde',
    label: 'Honey Blonde',
    swatch: '#C59648',
    highlight: '#E5BA6D',
    base: '#C59648',
    shadow: '#956C29',
    brow: '#8E682B',
  },
  {
    id: 'silver_ash',
    label: 'Silver Ash',
    swatch: '#8D95A2',
    highlight: '#BCC4D0',
    base: '#8D95A2',
    shadow: '#606773',
    brow: '#58606B',
  },
  {
    id: 'deep_burgundy',
    label: 'Wine Plum',
    swatch: '#571E32',
    highlight: '#82334F',
    base: '#571E32',
    shadow: '#38101E',
    brow: '#461627',
  },
];

export const AVATAR_FACE_SHAPES: FaceShapeOption[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Jawline' },
  { id: 'heart', label: 'Heart' },
  { id: 'diamond', label: 'Sculpted' },
];

export const AVATAR_EYE_STYLES: EyeStyleOption[] = [
  { id: 'natural', label: 'Expressive' },
  { id: 'bright', label: 'Bright' },
  { id: 'focused', label: 'Confident' },
  { id: 'warm', label: 'Warm Smile' },
  { id: 'calm', label: 'Relaxed' },
];

export const AVATAR_EYE_COLORS: EyeColorPreset[] = [
  { id: 'dark_brown', label: 'Dark Brown', irisOuter: '#291810', irisInner: '#563626', swatch: '#3B2318' },
  { id: 'hazel', label: 'Hazel', irisOuter: '#4A391C', irisInner: '#846B37', swatch: '#6A5328' },
  { id: 'amber', label: 'Warm Amber', irisOuter: '#5E3812', irisInner: '#A86B24', swatch: '#87541B' },
  { id: 'slate_blue', label: 'Ocean Blue', irisOuter: '#1C3F63', irisInner: '#4A83B8', swatch: '#2E6293' },
  { id: 'emerald', label: 'Forest Green', irisOuter: '#1D4938', irisInner: '#448B6F', swatch: '#2D6B53' },
];

export const AVATAR_CLOTHING_STYLES: ClothingOption[] = [
  { id: 'blazer', label: 'Studio Blazer' },
  { id: 'hoodie', label: 'Creator Hoodie' },
  { id: 'collar_shirt', label: 'Collar Shirt' },
  { id: 'crewneck', label: 'Crewneck Tee' },
  { id: 'turtleneck', label: 'Knit Turtleneck' },
];

export const AVATAR_CLOTHING_COLORS: ClothingColorPreset[] = [
  { id: 'navy', label: 'Midnight Navy', highlight: '#234473', base: '#12294B', shadow: '#09162B', accent: '#E2E8F0' },
  { id: 'teal', label: 'Savvvn Teal', highlight: '#22B5A7', base: '#0D9488', shadow: '#085E57', accent: '#CCFBF1' },
  { id: 'violet', label: 'Studio Violet', highlight: '#7C4DFF', base: '#5B21B6', shadow: '#3A127A', accent: '#EDE9FE' },
  { id: 'charcoal', label: 'Slate Charcoal', highlight: '#475569', base: '#273244', shadow: '#141B27', accent: '#F1F5F9' },
  { id: 'terracotta', label: 'Sunset Rust', highlight: '#EA7036', base: '#C2410C', shadow: '#7C2606', accent: '#FFEDD5' },
  { id: 'emerald', label: 'Deep Emerald', highlight: '#109C70', base: '#047857', shadow: '#024D37', accent: '#D1FAE5' },
];

export const DEFAULT_MALE_AVATAR: AvatarConfig = {
  gender: 'male',
  skinTone: 'brown_wheatish',
  faceShape: 'oval',
  hairStyle: 'textured_quiff',
  hairColor: 'jet_black',
  eyeStyle: 'natural',
  eyeColor: 'dark_brown',
  clothing: 'blazer',
  clothingColor: 'navy',
};

export const DEFAULT_FEMALE_AVATAR: AvatarConfig = {
  gender: 'female',
  skinTone: 'light_brown',
  faceShape: 'heart',
  hairStyle: 'long_waves',
  hairColor: 'espresso_brown',
  eyeStyle: 'bright',
  eyeColor: 'dark_brown',
  clothing: 'blazer',
  clothingColor: 'teal',
};

const VALID_SKIN_IDS = new Set(AVATAR_SKIN_TONES.map((s) => s.id));
const VALID_HAIR_STYLE_IDS = new Set(AVATAR_HAIR_STYLES.map((h) => h.id));
const VALID_HAIR_COLOR_IDS = new Set(AVATAR_HAIR_COLORS.map((c) => c.id));
const VALID_FACE_SHAPES = new Set<AvatarFaceShape>(['oval', 'round', 'square', 'heart', 'diamond']);
const VALID_EYE_STYLES = new Set<AvatarEyeStyle>(['natural', 'bright', 'focused', 'warm', 'calm']);
const VALID_EYE_COLOR_IDS = new Set(AVATAR_EYE_COLORS.map((e) => e.id));
const VALID_CLOTHING_STYLES = new Set<AvatarClothingStyle>([
  'hoodie',
  'blazer',
  'collar_shirt',
  'crewneck',
  'turtleneck',
]);
const VALID_CLOTHING_COLOR_IDS = new Set(AVATAR_CLOTHING_COLORS.map((c) => c.id));

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDefaultAvatarConfig(seed = '', genderOverride?: AvatarGender): AvatarConfig {
  const h = hashSeed(seed || 'savvvnlab');
  const gender: AvatarGender = genderOverride || (h % 2 === 0 ? 'male' : 'female');
  const genderHairs = AVATAR_HAIR_STYLES.filter((style) => style.gender === gender);
  const hairStyle = genderHairs[h % genderHairs.length]?.id || (gender === 'male' ? 'textured_quiff' : 'long_waves');
  const skinTone = AVATAR_SKIN_TONES[(h >>> 3) % AVATAR_SKIN_TONES.length]?.id || 'brown_wheatish';
  const hairColor = AVATAR_HAIR_COLORS[(h >>> 6) % 3]?.id || 'jet_black';
  const clothingColor = AVATAR_CLOTHING_COLORS[(h >>> 9) % AVATAR_CLOTHING_COLORS.length]?.id || 'navy';
  const clothing = AVATAR_CLOTHING_STYLES[(h >>> 12) % AVATAR_CLOTHING_STYLES.length]?.id || 'blazer';
  const faceShape = AVATAR_FACE_SHAPES[(h >>> 15) % AVATAR_FACE_SHAPES.length]?.id || 'oval';

  return {
    gender,
    skinTone,
    faceShape,
    hairStyle,
    hairColor,
    eyeStyle: gender === 'female' ? 'bright' : 'natural',
    eyeColor: 'dark_brown',
    clothing,
    clothingColor,
  };
}

export function normalizeAvatarConfig(
  raw?: Partial<AvatarConfig> | null,
  seed = ''
): AvatarConfig {
  const base = getDefaultAvatarConfig(seed, raw?.gender === 'female' ? 'female' : raw?.gender === 'male' ? 'male' : undefined);
  if (!raw || typeof raw !== 'object') return base;

  const gender: AvatarGender = raw.gender === 'female' ? 'female' : raw.gender === 'male' ? 'male' : base.gender;
  const fallbackHair = gender === 'female' ? 'long_waves' : 'textured_quiff';

  return {
    gender,
    skinTone: typeof raw.skinTone === 'string' && VALID_SKIN_IDS.has(raw.skinTone) ? raw.skinTone : base.skinTone,
    faceShape:
      typeof raw.faceShape === 'string' && VALID_FACE_SHAPES.has(raw.faceShape as AvatarFaceShape)
        ? (raw.faceShape as AvatarFaceShape)
        : base.faceShape,
    hairStyle:
      typeof raw.hairStyle === 'string' && VALID_HAIR_STYLE_IDS.has(raw.hairStyle)
        ? raw.hairStyle
        : fallbackHair,
    hairColor:
      typeof raw.hairColor === 'string' && VALID_HAIR_COLOR_IDS.has(raw.hairColor)
        ? raw.hairColor
        : base.hairColor,
    eyeStyle:
      typeof raw.eyeStyle === 'string' && VALID_EYE_STYLES.has(raw.eyeStyle as AvatarEyeStyle)
        ? (raw.eyeStyle as AvatarEyeStyle)
        : base.eyeStyle,
    eyeColor:
      typeof raw.eyeColor === 'string' && VALID_EYE_COLOR_IDS.has(raw.eyeColor)
        ? raw.eyeColor
        : base.eyeColor,
    clothing:
      typeof raw.clothing === 'string' && VALID_CLOTHING_STYLES.has(raw.clothing as AvatarClothingStyle)
        ? (raw.clothing as AvatarClothingStyle)
        : base.clothing,
    clothingColor:
      typeof raw.clothingColor === 'string' && VALID_CLOTHING_COLOR_IDS.has(raw.clothingColor)
        ? raw.clothingColor
        : base.clothingColor,
  };
}

export function findSkinTone(id: string): SkinTonePreset {
  return AVATAR_SKIN_TONES.find((s) => s.id === id) || AVATAR_SKIN_TONES[2];
}

export function findHairColor(id: string): HairColorPreset {
  return AVATAR_HAIR_COLORS.find((c) => c.id === id) || AVATAR_HAIR_COLORS[0];
}

export function findEyeColor(id: string): EyeColorPreset {
  return AVATAR_EYE_COLORS.find((e) => e.id === id) || AVATAR_EYE_COLORS[0];
}

export function findClothingColor(id: string): ClothingColorPreset {
  return AVATAR_CLOTHING_COLORS.find((c) => c.id === id) || AVATAR_CLOTHING_COLORS[0];
}
