import React from 'react';
import { CharacterDef, WeaponDef } from '../types/game';

interface PlushieAvatarProps {
  character: CharacterDef;
  size?: number;
  locked?: boolean;
  className?: string;
}

export const PlushieAvatar: React.FC<PlushieAvatarProps> = ({
  character,
  size = 96,
  locked = false,
  className = '',
}) => {
  const { palette } = character;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={locked ? { filter: 'brightness(0.22) saturate(0.2)' } : undefined}
    >
      <defs>
        <radialGradient id={`glow-${character.id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.glow} stopOpacity="0.35" />
          <stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`body-${character.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.outfit} />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Soft aura */}
      {!locked && <circle cx="60" cy="64" r="52" fill={`url(#glow-${character.id})`} />}

      {/* Plush tag on side */}
      <path d="M90 88 L101 84 L103 94 L91 96 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
      <line x1="94" y1="89" x2="99" y2="88" stroke="#94A3B8" strokeWidth="1.2" />

      {/* Back Hair / Twin Tails / Buns */}
      {palette.accessory === 'vampire_buns' && (
        <>
          <circle cx="24" cy="36" r="13" fill={palette.hair} stroke="#1E1B4B" strokeWidth="2" />
          <circle cx="96" cy="36" r="13" fill={palette.hair} stroke="#1E1B4B" strokeWidth="2" />
          <path d="M20 32 L28 40 M92 40 L100 32" stroke="#C084FC" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {(palette.accessory === 'fischl_eyepatch' ||
        palette.accessory === 'hutao_hat' ||
        palette.accessory === 'frost_crown' ||
        palette.accessory === 'rapier_ribbon' ||
        palette.accessory === 'oni_horns' ||
        palette.accessory === 'eva_clips') && (
        <>
          <ellipse cx="26" cy="64" rx="9" ry="18" fill={palette.hair} stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="94" cy="64" rx="9" ry="18" fill={palette.hair} stroke="#0F172A" strokeWidth="2" />
        </>
      )}
      {(palette.accessory === 'raiden_crest' || palette.accessory === 'kafka_shades') && (
        <path d="M48 75 L42 104 L78 104 L72 75 Z" fill={palette.hair} stroke="#1E1B4B" strokeWidth="2" />
      )}
      {palette.accessory === 'bamboo_muzzle' && (
        <path d="M25 46 Q20 75 28 96 L92 96 Q100 75 95 46 Z" fill={palette.hair} />
      )}
      {palette.accessory === 'hornet_mask' && (
        <path d="M28 70 Q60 80 92 70 L98 102 Q60 108 22 102 Z" fill="#DC2626" stroke="#0F172A" strokeWidth="2" />
      )}
      {palette.accessory === 'knight_horns' && (
        <path d="M31 70 Q60 78 89 70 L92 102 Q60 105 28 102 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
      )}

      {/* Stubby Plush Legs */}
      <ellipse cx="46" cy="104" rx="10" ry="7" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
      <ellipse cx="74" cy="104" rx="10" ry="7" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />

      {/* Plump Plush Body */}
      <rect
        x="34"
        y="70"
        width="52"
        height="34"
        rx="16"
        fill={palette.outfit}
        stroke="#0F172A"
        strokeWidth="2.2"
      />
      <rect
        x="34"
        y="70"
        width="52"
        height="34"
        rx="16"
        fill={`url(#body-${character.id})`}
        opacity="0.25"
      />

      {/* Checkered Haori for Tanjiro */}
      {palette.accessory === 'checkered_haori' && (
        <g clipPath="inset(0 round 14px)">
          <rect x="35" y="72" width="12" height="12" fill="#0F172A" />
          <rect x="59" y="72" width="12" height="12" fill="#0F172A" />
          <rect x="47" y="84" width="12" height="12" fill="#0F172A" />
          <rect x="71" y="84" width="12" height="12" fill="#0F172A" />
        </g>
      )}

      {/* Lightning triangles for Zenitsu */}
      {palette.accessory === 'lightning_haori' && (
        <g>
          <polygon points="42,92 48,80 54,92" fill="#FFFFFF" opacity="0.9" />
          <polygon points="66,92 72,80 78,92" fill="#FFFFFF" opacity="0.9" />
        </g>
      )}

      {/* Survey Cape */}
      {palette.accessory === 'survey_cape' && (
        <path d="M32 72 Q60 80 88 72 L92 98 Q60 102 28 98 Z" fill="#15803D" stroke="#0F172A" strokeWidth="2" />
      )}

      {/* Center plush stitch seam on torso */}
      <line x1="60" y1="74" x2="60" y2="100" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.5" strokeDasharray="3 3" />

      {/* Outfit Accent Collar / Cravat / Scarf / Ripcord */}
      {palette.accessory === 'scarf_red' ? (
        <path d="M34 71 Q60 82 86 71 L86 80 Q60 90 34 80 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.8" />
      ) : palette.accessory === 'bomb_choker' ? (
        <g>
          <rect x="44" y="68" width="32" height="6" rx="3" fill="#0F172A" />
          <circle cx="78" cy="74" r="4.5" fill="none" stroke="#FBBF24" strokeWidth="2" />
        </g>
      ) : palette.accessory === 'chainsaw_head' ? (
        <g>
          <line x1="60" y1="74" x2="60" y2="88" stroke="#0F172A" strokeWidth="2" />
          <circle cx="60" cy="91" r="4.5" fill="none" stroke="#EF4444" strokeWidth="2.2" />
        </g>
      ) : palette.accessory === 'jotaro_cap' ? (
        <path d="M46 72 L60 84 L74 72" fill="none" stroke="#FACC15" strokeWidth="4.5" strokeLinecap="round" />
      ) : (
        <path d="M46 72 L60 84 L74 72" fill="none" stroke={palette.outfitAccent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* Stubby Plush Arms */}
      <ellipse
        cx="29"
        cy="82"
        rx="8"
        ry="11"
        transform="rotate(20 29 82)"
        fill={palette.accessory === 'alchemist_gloves' ? '#F8FAFC' : palette.outfit}
        stroke="#0F172A"
        strokeWidth="2"
      />
      <ellipse
        cx="91"
        cy="82"
        rx="8"
        ry="11"
        transform="rotate(-20 91 82)"
        fill={palette.accessory === 'alchemist_gloves' ? '#F8FAFC' : palette.outfit}
        stroke="#0F172A"
        strokeWidth="2"
      />

      {/* Plush Head */}
      <ellipse cx="60" cy="46" rx="34" ry="30" fill={palette.skin} stroke="#0F172A" strokeWidth="2.4" />

      {/* Subtle Plush Forehead Stitch Line */}
      <path d="M40 25 Q60 21 80 25" stroke="#0F172A" strokeOpacity="0.18" strokeWidth="1.4" strokeDasharray="3 3" />

      {/* Armor Helm for Alphonse */}
      {palette.accessory === 'armor_helm' && (
        <g>
          <path d="M26 48 Q26 14 60 14 Q94 14 94 48 L88 66 L32 66 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M55 15 L60 4 L65 15" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.8" />
          <rect x="37" y="42" width="46" height="12" rx="4" fill="#0F172A" />
        </g>
      )}

      {/* Hollow Knight / Hornet Masks */}
      {palette.accessory === 'knight_horns' && (
        <g>
          <path d="M32 30 Q26 10 38 6 Q44 18 46 24" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M88 30 Q94 10 82 6 Q76 18 74 24" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.2" />
          <ellipse cx="45" cy="48" rx="6.5" ry="9" fill="#090D16" />
          <ellipse cx="75" cy="48" rx="6.5" ry="9" fill="#090D16" />
        </g>
      )}

      {palette.accessory === 'hornet_mask' && (
        <g>
          <path d="M34 32 Q32 4 46 4 Q50 18 52 24" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M86 32 Q88 4 74 4 Q70 18 68 24" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.2" />
          <ellipse cx="46" cy="49" rx="5.5" ry="8" transform="rotate(-12 46 49)" fill="#090D16" />
          <ellipse cx="74" cy="49" rx="5.5" ry="8" transform="rotate(12 74 49)" fill="#090D16" />
        </g>
      )}

      {/* Plush Blush Cheeks */}
      {palette.accessory !== 'armor_helm' &&
        palette.accessory !== 'knight_horns' &&
        palette.accessory !== 'hornet_mask' &&
        palette.accessory !== 'cactus_flower' &&
        palette.accessory !== 'eva_horn' && (
          <>
            <ellipse cx="38" cy="54" rx="5.5" ry="3" fill="#FB7185" opacity="0.45" />
            <ellipse cx="82" cy="54" rx="5.5" ry="3" fill="#FB7185" opacity="0.45" />
          </>
        )}

      {/* Character Eyes (Plush Button/Embroidered Shine) */}
      {palette.accessory === 'blindfold' ? (
        <g>
          <rect x="27" y="38" width="66" height="16" rx="5" fill="#0F172A" />
          <line x1="34" y1="46" x2="86" y2="46" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 4" />
        </g>
      ) : palette.accessory === 'kafka_shades' ? (
        <g>
          <rect x="33" y="40" width="21" height="12" rx="4" fill="#701A75" stroke="#0F172A" strokeWidth="2" />
          <rect x="66" y="40" width="21" height="12" rx="4" fill="#701A75" stroke="#0F172A" strokeWidth="2" />
          <line x1="54" y1="45" x2="66" y2="45" stroke="#0F172A" strokeWidth="2" />
        </g>
      ) : palette.accessory === 'eva_horn' ? (
        <g>
          <polygon points="36,42 52,46 38,52" fill="#FACC15" stroke="#0F172A" strokeWidth="1.5" />
          <polygon points="84,42 68,46 82,52" fill="#FACC15" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="46" y="54" width="28" height="8" rx="3" fill="#22C55E" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      ) : palette.accessory === 'cactus_flower' ? (
        <g>
          <circle cx="45" cy="44" r="5" fill="#090D16" />
          <circle cx="75" cy="44" r="5" fill="#090D16" />
          <path d="M51 56 Q60 63 69 56" stroke="#090D16" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      ) : palette.accessory !== 'knight_horns' && palette.accessory !== 'hornet_mask' ? (
        <g>
          {/* Left Eye */}
          {palette.accessory === 'fischl_eyepatch' ? (
            <g>
              <rect x="38" y="40" width="14" height="12" rx="3" fill="#0F172A" />
              <line x1="28" y1="36" x2="54" y2="52" stroke="#0F172A" strokeWidth="2" />
            </g>
          ) : (
            <g>
              <circle cx="45" cy="46" r="6.2" fill="#0F172A" />
              <circle cx="45" cy="46.5" r="4.2" fill={palette.eyes} />
              <circle cx="43.2" cy="44" r="2" fill="#FFFFFF" />
            </g>
          )}
          {/* Right Eye */}
          <g>
            <circle cx="75" cy="46" r="6.2" fill="#0F172A" />
            <circle cx="75" cy="46.5" r="4.2" fill={palette.eyes} />
            <circle cx="73.2" cy="44" r="2" fill="#FFFFFF" />
          </g>
        </g>
      ) : null}

      {/* Character-Specific Facial Accessories */}
      {palette.accessory === 'bamboo_muzzle' ? (
        <g>
          <rect x="48" y="57" width="24" height="9" rx="4" fill="#22C55E" stroke="#14532D" strokeWidth="1.8" />
          <line x1="32" y1="58" x2="48" y2="61" stroke="#DC2626" strokeWidth="1.8" />
          <line x1="72" y1="61" x2="88" y2="58" stroke="#DC2626" strokeWidth="1.8" />
        </g>
      ) : palette.accessory !== 'armor_helm' &&
        palette.accessory !== 'knight_horns' &&
        palette.accessory !== 'hornet_mask' &&
        palette.accessory !== 'cactus_flower' &&
        palette.accessory !== 'eva_horn' ? (
        <path
          d="M55 60 Q60 64 65 60"
          stroke="#0F172A"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      ) : null}

      {palette.accessory === 'vampire_buns' && (
        <polygon points="62,61 64,65 66,61" fill="#FFFFFF" />
      )}

      {palette.accessory === 'sukuna_marks' && (
        <g stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round">
          <path d="M35 35 L42 38" />
          <path d="M85 35 L78 38" />
          <path d="M40 55 L46 55" />
          <path d="M74 55 L80 55" />
        </g>
      )}

      {palette.accessory === 'titan_marks' && (
        <g stroke="#991B1B" strokeWidth="1.5" strokeLinecap="round">
          <line x1="42" y1="53" x2="42" y2="59" />
          <line x1="46" y1="53" x2="47" y2="58" />
          <line x1="78" y1="53" x2="78" y2="59" />
          <line x1="74" y1="53" x2="73" y2="58" />
        </g>
      )}

      {palette.accessory === 'checkered_haori' && (
        <path d="M36 27 Q42 33 46 28 Q42 24 36 27 Z" fill="#991B1B" />
      )}

      {/* Front Plush Hair */}
      {palette.accessory !== 'armor_helm' &&
        palette.accessory !== 'knight_horns' &&
        palette.accessory !== 'hornet_mask' &&
        palette.accessory !== 'cactus_flower' &&
        palette.accessory !== 'eva_horn' && (
          <g>
            <path
              d="M24 44 Q24 14 60 14 Q96 14 96 44 Q86 28 74 34 Q64 24 56 36 Q44 26 36 35 Q28 32 24 44 Z"
              fill={palette.hair}
              stroke="#0F172A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {palette.hairSecondary && (
              <path
                d="M36 24 Q60 17 84 24 Q72 30 60 26 Q48 30 36 24 Z"
                fill={palette.hairSecondary}
                opacity="0.85"
              />
            )}
          </g>
        )}

      {/* Top Head Accessories for original & 17 new characters */}
      {palette.accessory === 'automail_antenna' && (
        <path d="M60 14 Q65 4 72 10" stroke={palette.hair} strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}
      {palette.accessory === 'hutao_hat' && (
        <g>
          <ellipse cx="60" cy="20" rx="34" ry="8" fill="#451A03" stroke="#0F172A" strokeWidth="2" />
          <path d="M40 19 Q60 4 80 19 Z" fill="#78350F" stroke="#0F172A" strokeWidth="2" />
          <circle cx="48" cy="15" r="4" fill="#F43F5E" />
        </g>
      )}
      {palette.accessory === 'raiden_crest' && (
        <circle cx="80" cy="24" r="5.5" fill="#FBBF24" stroke="#7C3AED" strokeWidth="1.8" />
      )}
      {palette.accessory === 'frost_crown' && (
        <g>
          <polygon points="44,18 50,5 56,14 60,3 64,14 70,5 76,18" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
          <circle cx="60" cy="13" r="3" fill="#38BDF8" />
        </g>
      )}
      {palette.accessory === 'chainsaw_head' && (
        <path d="M55 18 L55 3 L65 3 L65 18 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
      )}
      {(palette.accessory === 'blood_horns' || palette.accessory === 'oni_horns') && (
        <g>
          <polygon points="42,20 35,5 48,16" fill="#EF4444" stroke="#0F172A" strokeWidth="1.8" />
          <polygon points="78,20 85,5 72,16" fill="#EF4444" stroke="#0F172A" strokeWidth="1.8" />
        </g>
      )}
      {palette.accessory === 'cactus_flower' && (
        <g>
          <circle cx="60" cy="12" r="8" fill="#EC4899" stroke="#831843" strokeWidth="1.8" />
          <circle cx="60" cy="12" r="3.2" fill="#FDE047" />
        </g>
      )}
      {palette.accessory === 'chameleon_hood' && (
        <g>
          <path d="M24 38 Q60 6 96 38 L88 22 Q60 10 32 22 Z" fill="#22C55E" stroke="#0F172A" strokeWidth="2" />
          <circle cx="44" cy="20" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="76" cy="20" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}
      {palette.accessory === 'eva_horn' && (
        <path d="M56 22 L60 2 L64 22 Z" fill="#4ADE80" stroke="#4C1D95" strokeWidth="2" />
      )}
      {palette.accessory === 'eva_clips' && (
        <g>
          <rect x="36" y="16" width="8" height="10" rx="2" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="76" y="16" width="8" height="10" rx="2" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}
      {palette.accessory === 'jotaro_cap' && (
        <g>
          <rect x="28" y="12" width="64" height="16" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1.8" />
          <rect x="28" y="24" width="68" height="5" rx="2" fill="#1E293B" />
          <circle cx="52" cy="20" r="3.5" fill="#FACC15" />
          <rect x="64" y="18" width="8" height="4" rx="1" fill="#FACC15" />
        </g>
      )}
      {palette.accessory === 'dio_headband' && (
        <g>
          <rect x="27" y="21" width="66" height="6" rx="2" fill="#22C55E" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M55 21 L60 28 L65 21 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="1.4" />
        </g>
      )}
      {palette.accessory === 'giorno_curls' && (
        <g fill="#FDE047" stroke="#0F172A" strokeWidth="1.8">
          <circle cx="42" cy="18" r="6.5" />
          <circle cx="60" cy="15" r="6.5" />
          <circle cx="78" cy="18" r="6.5" />
        </g>
      )}
      {palette.accessory === 'rapier_ribbon' && (
        <path d="M78 24 L90 18 L86 30 Z" fill="#DC2626" stroke="#0F172A" strokeWidth="1.5" />
      )}
      {palette.accessory === 'sao_dual' && (
        <g>
          <line x1="28" y1="74" x2="88" y2="26" stroke="#38BDF8" strokeWidth="2.5" opacity="0.55" />
          <line x1="92" y1="74" x2="32" y2="26" stroke="#0F172A" strokeWidth="2.5" opacity="0.55" />
        </g>
      )}
    </svg>
  );
};

interface WeaponIconProps {
  weapon: WeaponDef;
  size?: number;
  className?: string;
}

export const WeaponPlushIcon: React.FC<WeaponIconProps> = ({ weapon, size = 76, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="50" cy="50" r="42" fill={weapon.color} fillOpacity="0.16" />
      {/* Plush charm tag attached to weapon */}
      <circle cx="24" cy="76" r="6" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="1.6" />
      <line x1="28" y1="72" x2="36" y2="64" stroke="#F8FAFC" strokeWidth="1.5" strokeDasharray="2 2" />

      {weapon.shape === 'katana' && (
        <g transform="rotate(-45 50 50)">
          <rect x="46" y="14" width="8" height="52" rx="4" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="2" />
          <rect x="38" y="64" width="24" height="6" rx="3" fill={weapon.color} stroke="#0F172A" strokeWidth="1.8" />
          <rect x="46" y="70" width="8" height="18" rx="3" fill={weapon.color} stroke="#0F172A" strokeWidth="1.8" />
        </g>
      )}

      {weapon.shape === 'greatsword' && (
        <g transform="rotate(-45 50 50)">
          <path d="M42 12 L50 4 L58 12 L58 64 L42 64 Z" fill={weapon.color} stroke="#0F172A" strokeWidth="2" />
          <rect x="34" y="62" width="32" height="8" rx="4" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="2" />
          <rect x="45" y="70" width="10" height="18" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
        </g>
      )}

      {weapon.shape === 'staff' && (
        <g transform="rotate(-40 50 50)">
          <rect x="47" y="24" width="6" height="64" rx="3" fill={weapon.color} stroke="#0F172A" strokeWidth="1.8" />
          <path d="M36 24 L50 6 L64 24 L50 32 Z" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="2" />
          <circle cx="50" cy="20" r="4.5" fill={weapon.color} />
        </g>
      )}

      {weapon.shape === 'blades' && (
        <g>
          <path d="M26 74 L68 20 L74 26 L34 78 Z" fill={weapon.color} stroke="#0F172A" strokeWidth="2" />
          <path d="M74 74 L32 20 L26 26 L66 78 Z" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="2" />
        </g>
      )}

      {weapon.shape === 'gauntlet' && (
        <g>
          <rect x="30" y="28" width="40" height="44" rx="14" fill={weapon.color} stroke="#0F172A" strokeWidth="2.2" />
          <rect x="36" y="22" width="9" height="12" rx="4" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="1.6" />
          <rect x="46" y="20" width="9" height="14" rx="4" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="1.6" />
          <rect x="56" y="22" width="9" height="12" rx="4" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="50" cy="52" r="9" fill={weapon.accentColor} stroke="#0F172A" strokeWidth="1.6" />
        </g>
      )}

      {weapon.shape === 'bow' && (
        <g>
          <path d="M34 18 Q76 50 34 82" stroke={weapon.color} strokeWidth="6" strokeLinecap="round" fill="none" />
          <line x1="34" y1="18" x2="34" y2="82" stroke="#E2E8F0" strokeWidth="2" />
          <line x1="30" y1="50" x2="72" y2="50" stroke={weapon.accentColor} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
