import React from 'react';
import type { AvatarConfig } from '../../types/savvvn';
import { Avatar3D } from './Avatar3D';

interface UserAvatarProps {
  avatarConfig?: Partial<AvatarConfig> | null;
  uid?: string;
  name: string;
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatarConfig,
  uid,
  name,
  className = 'w-8 h-8 rounded-full border border-slate-200 shrink-0',
}) => {
  return (
    <div className={`overflow-hidden bg-[#EEF2F7] ${className}`}>
      <Avatar3D
        config={avatarConfig}
        seed={uid || name}
        alt={`${name} 3D avatar`}
        className="w-full h-full block"
      />
    </div>
  );
};
