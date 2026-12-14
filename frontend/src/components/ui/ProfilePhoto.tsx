import { useState, type ReactNode } from 'react';

interface ProfilePhotoProps {
  src?: string | null;
  children: ReactNode;
}

export function ProfilePhoto({ src, children }: ProfilePhotoProps) {
  const [failed, setFailed] = useState<string>();
  if (!src || src === failed) return <>{children}</>;

  return (
    <img
      src={src}
      alt=""
      className="h-full w-full rounded-[inherit] object-cover"
      onError={() => setFailed(src)}
    />
  );
}
