import { Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface FeatureListProps {
  features: string[];
  limit?: number;
  animate?: boolean;
  compact?: boolean;
  accentColor?: string;
}

export function FeatureList({
  features,
  limit = 4,
  animate = false,
  compact = false,
  accentColor,
}: FeatureListProps) {
  const items = features.slice(0, limit);
  const checkStyle = accentColor
    ? {
        backgroundColor: `${accentColor}22`,
        color: accentColor,
        borderColor: `${accentColor}44`,
      }
    : undefined;

  return (
    <ul className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {items.map((feature, index) => {
        const content = (
          <>
            <span
              className={[
                'mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border',
                !accentColor
                  ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : '',
              ].join(' ')}
              style={checkStyle}
            >
              <Check className="h-2.5 w-2.5" strokeWidth={2.75} aria-hidden="true" />
            </span>
            <span
              className={
                compact
                  ? 'text-[12px] font-medium leading-snug text-[var(--text)]'
                  : 'text-sm leading-relaxed text-[var(--text-secondary)]'
              }
            >
              {feature}
            </span>
          </>
        );

        if (!animate) {
          return (
            <li key={feature} className="flex items-start gap-2.5">
              {content}
            </li>
          );
        }

        return (
          <motion.li
            key={feature}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.22,
              delay: index * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex items-start gap-2.5"
          >
            {content}
          </motion.li>
        );
      })}
    </ul>
  );
}
