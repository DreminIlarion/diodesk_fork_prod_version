import { escapeRegExp } from '../lib/helpers';

export function HighlightText({
  text,
  query,
}: {
  text?: string | null;
  query: string;
}) {
  if (!text) return null;

  const normalized = query.trim();
  if (!normalized) return <>{text}</>;

  const regex = new RegExp(`(${escapeRegExp(normalized)})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) =>
        regex.test(part) ? (
          <mark
            key={`${part}-${index}`}
            className="bg-yellow-400/25 text-[var(--text-primary)] rounded px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        )
      )}
    </>
  );
}
