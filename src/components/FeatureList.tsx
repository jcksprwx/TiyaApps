import { Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface FeatureListProps {
  features: string[];
  limit?: number;
  animate?: boolean;
  compact?: boolean;
}

export function FeatureList({
  features,
  limit = 4,
  animate = false,
  compact = false,
}: FeatureListProps) {
  const items = features.slice(0, limit);
  return (
    <ul className={compact ? 'space-y-1' : 'space-y-1.5'}>
      {items.map((feature, index) => {
        const content = (
          <>
            <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
              <Check className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
            <span className={compact ? 'text-xs leading-snug text-[var(--text-secondary)]' : 'text-sm leading-relaxed text-[var(--text-secondary)]'}>
              {feature}
            </span>
          </>
        );

        if (!animate) {
          return (
            <li key={feature} className="flex items-start gap-2">
              {content}
            </li>
          );
        }

        return (
          <motion.li
            key={feature}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: index * 0.045, ease: 'easeOut' }}
            className="flex items-start gap-2"
          >
            {content}
          </motion.li>
        );
      })}
    </ul>
  );
}
