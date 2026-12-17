import { type ChartPoint } from '../model/types';

export const BarChart = ({
  data,
}: {
  data: ChartPoint[];
}) => {
  const maxValue = Math.max(
    ...data.map(
      (item) => item.value,
    ),
    1,
  );

  const total = data.reduce(
    (sum, item) =>
      sum + item.value,
    0,
  );

  return (
    <div>
      <div className="flex h-40 items-end gap-2 border-b border-[var(--border-color)]">
        {data.map(
          (item, index) => {
            const hasValue =
              item.value > 0;

            const height = hasValue
              ? Math.max(
                  (item.value /
                    maxValue) *
                    100,
                  10,
                )
              : 3;

            return (
              <div
                key={`${item.label}-${index}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span
                  className={[
                    'h-5 text-xs font-semibold tabular-nums',
                    item.isToday
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-primary)]/40',
                  ].join(' ')}
                >
                  {hasValue
                    ? item.value
                    : ''}
                </span>

                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={[
                      'w-full max-w-10 rounded-t-md transition-all duration-500',
                      item.isToday
                        ? 'bg-[var(--accent)]'
                        : hasValue
                          ? 'bg-[var(--text-primary)]/15 hover:bg-[var(--text-primary)]/25'
                          : 'bg-[var(--text-primary)]/5',
                    ].join(' ')}
                    style={{
                      height: `${height}%`,
                    }}
                  />
                </div>

                <span
                  className={[
                    'text-xs font-medium',
                    item.isToday
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-primary)]/35',
                  ].join(' ')}
                >
                  {item.label}
                </span>
              </div>
            );
          },
        )}
      </div>

      <p className="mt-4 text-sm text-[var(--text-primary)]/40">
        {total > 0
          ? `${total} заявок за последние 7 дней`
          : 'Нет активности за последние 7 дней'}
      </p>
    </div>
  );
};
