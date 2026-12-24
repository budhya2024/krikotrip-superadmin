import React from 'react';

interface AdminAvatarProps {
  name: string;
  avatarUrl: string | null | undefined;
  sizeClassName: string;
}

export const AdminAvatar: React.FC<AdminAvatarProps> = ({ name, avatarUrl, sizeClassName }) => {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClassName} rounded-full object-cover ring-2 ring-blue-500/20 shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClassName} rounded-full ring-2 ring-blue-500/20 shrink-0 bg-blue-600 text-white text-xs font-semibold flex items-center justify-center`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
};
