import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Save, Sparkles } from 'lucide-react';
import {
  AVATAR_CLOTHING_COLORS,
  AVATAR_CLOTHING_STYLES,
  AVATAR_EYE_COLORS,
  AVATAR_EYE_STYLES,
  AVATAR_FACE_SHAPES,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES,
  AVATAR_SKIN_TONES,
  DEFAULT_FEMALE_AVATAR,
  DEFAULT_MALE_AVATAR,
  getDefaultAvatarConfig,
  normalizeAvatarConfig,
} from '../../lib/avatarPresets';
import type { AvatarConfig, AvatarGender } from '../../types/savvvn';
import { Avatar3D } from '../common/Avatar3D';

type EditorCategory = 'skin' | 'hair' | 'face' | 'clothing';

interface AvatarCustomizerProps {
  savedConfig?: AvatarConfig | null;
  uid: string;
  displayName: string;
  draft: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  onSaveAvatar: () => Promise<void>;
  saving?: boolean;
  statusMsg?: { type: 'ok' | 'err'; text: string } | null;
}

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  savedConfig,
  uid,
  displayName,
  draft,
  onChange,
  onSaveAvatar,
  saving = false,
  statusMsg = null,
}) => {
  const [category, setCategory] = useState<EditorCategory>('skin');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const resolvedSaved = useMemo(
    () => normalizeAvatarConfig(savedConfig, uid || displayName),
    [displayName, savedConfig, uid]
  );

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(resolvedSaved),
    [draft, resolvedSaved]
  );

  const filteredHairStyles = useMemo(
    () => AVATAR_HAIR_STYLES.filter((h) => h.gender === draft.gender),
    [draft.gender]
  );

  const handleGenderChange = (nextGender: AvatarGender) => {
    if (nextGender === draft.gender) return;
    const validForGender = AVATAR_HAIR_STYLES.filter((h) => h.gender === nextGender);
    const keepHair = validForGender.some((h) => h.id === draft.hairStyle);
    const defaultPreset = nextGender === 'female' ? DEFAULT_FEMALE_AVATAR : DEFAULT_MALE_AVATAR;
    onChange({
      ...draft,
      gender: nextGender,
      hairStyle: keepHair ? draft.hairStyle : defaultPreset.hairStyle,
    });
  };

  const handleReset = () => {
    const base = savedConfig
      ? normalizeAvatarConfig(savedConfig, uid || displayName)
      : getDefaultAvatarConfig(uid || displayName, draft.gender);
    onChange(base);
  };

  const handleQuickStyle = () => {
    const base = draft.gender === 'female' ? DEFAULT_FEMALE_AVATAR : DEFAULT_MALE_AVATAR;
    onChange({
      ...base,
      skinTone: draft.skinTone,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Number((-ny * 14).toFixed(2)),
      ry: Number((nx * 16).toFixed(2)),
    });
  };

  const categories: Array<{ id: EditorCategory; label: string }> = [
    { id: 'skin', label: 'Skin Tone' },
    { id: 'hair', label: 'Hair & Color' },
    { id: 'face', label: 'Face & Eyes' },
    { id: 'clothing', label: 'Clothing' },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E36]">
            3D Avatar Studio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize your 3D human avatar—displayed across your dashboard, profile, and leaderboard.
          </p>
        </div>

        {/* Male / Female Toggle */}
        <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200 w-fit">
          {(['male', 'female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => handleGenderChange(g)}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                draft.gender === g
                  ? 'bg-[#0B1E36] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1E36]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Live 3D Avatar Preview Stage */}
        <div className="lg:col-span-5 flex flex-col items-center bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
            className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl border-2 border-white shadow-md overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 select-none touch-none"
            style={{
              transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 280ms ease-out' : 'transform 60ms linear',
            }}
          >
            <Avatar3D
              config={draft}
              seed={uid || displayName}
              alt={`${displayName} live 3D avatar preview`}
              className="w-full h-full block"
            />
          </div>

          <div className="text-center space-y-0.5">
            <div className="text-xs font-semibold text-[#0B1E36]">
              Live 3D Preview
            </div>
            <div className="text-[11px] text-slate-500">
              {hasUnsavedChanges ? 'Unsaved avatar changes ready' : 'Synced with your SavvvnLab profile'}
            </div>
          </div>

          <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveAvatar()}
              className="flex-1 min-w-[130px] px-4 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0f766e] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving Avatar...' : 'Save Avatar'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E36] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleQuickStyle}
              title="Apply signature look"
              className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Studio Preset</span>
            </button>
          </div>

          {statusMsg && (
            <div
              className={`w-full text-center text-xs font-medium px-3 py-2 rounded-lg border ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>

        {/* Customization Controls */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          {/* Category Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#0B1E36] text-white border-[#0B1E36]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#0B1E36]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* 1. SKIN TONES */}
          {category === 'skin' && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#0B1E36]">
                Select Natural Skin Tone
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {AVATAR_SKIN_TONES.map((tone) => {
                  const selected = draft.skinTone === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => onChange({ ...draft, skinTone: tone.id })}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#0D9488] bg-teal-50/40 ring-1 ring-[#0D9488]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-black/15 shrink-0 flex items-center justify-center shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${tone.highlight}, ${tone.base} 65%, ${tone.shadow})`,
                        }}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </span>
                      <span className="text-xs font-medium text-[#0B1E36] leading-tight">
                        {tone.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. HAIR STYLE & HAIR COLOR */}
          {category === 'hair' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">
                  {draft.gender === 'female' ? 'Female Hairstyles' : 'Male Hairstyles'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredHairStyles.map((style) => {
                    const selected = draft.hairStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => onChange({ ...draft, hairStyle: style.id })}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/50 text-[#0B1E36]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Hair Color</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {AVATAR_HAIR_COLORS.map((hc) => {
                    const selected = draft.hairColor === hc.id;
                    return (
                      <button
                        key={hc.id}
                        type="button"
                        onClick={() => onChange({ ...draft, hairColor: hc.id })}
                        className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full border border-black/15 shrink-0 flex items-center justify-center"
                          style={{
                            background: `radial-gradient(circle at 35% 30%, ${hc.highlight}, ${hc.base} 65%, ${hc.shadow})`,
                          }}
                        >
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className="text-xs font-medium text-[#0B1E36] truncate">
                          {hc.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. FACE SHAPE & EYES */}
          {category === 'face' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Face Shape</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {AVATAR_FACE_SHAPES.map((fs) => {
                    const selected = draft.faceShape === fs.id;
                    return (
                      <button
                        key={fs.id}
                        type="button"
                        onClick={() => onChange({ ...draft, faceShape: fs.id })}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-center transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/50 text-[#0B1E36]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {fs.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Eye Expression</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {AVATAR_EYE_STYLES.map((es) => {
                    const selected = draft.eyeStyle === es.id;
                    return (
                      <button
                        key={es.id}
                        type="button"
                        onClick={() => onChange({ ...draft, eyeStyle: es.id })}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-center transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/50 text-[#0B1E36]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {es.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Eye Color</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {AVATAR_EYE_COLORS.map((ec) => {
                    const selected = draft.eyeColor === ec.id;
                    return (
                      <button
                        key={ec.id}
                        type="button"
                        onClick={() => onChange({ ...draft, eyeColor: ec.id })}
                        className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/15 shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: ec.swatch }}
                        >
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className="text-[11px] font-medium text-[#0B1E36] truncate">
                          {ec.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. CLOTHING */}
          {category === 'clothing' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Outfit Style</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AVATAR_CLOTHING_STYLES.map((cl) => {
                    const selected = draft.clothing === cl.id;
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => onChange({ ...draft, clothing: cl.id })}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/50 text-[#0B1E36]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {cl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0B1E36]">Outfit Color</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AVATAR_CLOTHING_COLORS.map((cc) => {
                    const selected = draft.clothingColor === cc.id;
                    return (
                      <button
                        key={cc.id}
                        type="button"
                        onClick={() => onChange({ ...draft, clothingColor: cc.id })}
                        className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#0D9488] bg-teal-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full border border-black/15 shrink-0 flex items-center justify-center"
                          style={{
                            background: `radial-gradient(circle at 35% 30%, ${cc.highlight}, ${cc.base} 65%, ${cc.shadow})`,
                          }}
                        >
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className="text-xs font-medium text-[#0B1E36] truncate">
                          {cc.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
