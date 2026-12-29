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
      className="block h-full w-full min-h-0 min-w-0 max-h-full max-w-full rounded-[inherit] object-cover"
      style={{aspectRatio:"1 / 1",contain:"size"}}
      onError={() => setFailed(src)}
    />
  );
}
