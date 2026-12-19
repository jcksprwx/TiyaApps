import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { applyTheme } from '../utils/client-store';

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
  };
};

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function handleToggle() {
    const nextDark = !isDark;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as ViewTransitionDocument;

    if (!doc.startViewTransition || prefersReducedMotion) {
      document.documentElement.classList.add('theme-transitioning');
      setIsDark(nextDark);
      applyTheme(nextDark ? 'dark' : 'light');
      window.setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
      }, 420);
      return;
    }

    const transition = doc.startViewTransition(() => {
      setIsDark(nextDark);
      applyTheme(nextDark ? 'dark' : 'light');
    });

    // Sleek diagonal angled wipe transition (top-left → bottom-right for dark, reverse for light)
    const keyframes = nextDark
      ? [
          'polygon(0 0, 0 0, -25% 100%, 0 100%)',
          'polygon(0 0, 125% 0, 100% 100%, 0 100%)',
        ]
      : [
          'polygon(100% 0, 100% 0, 100% 100%, 125% 100%)',
          'polygon(-25% 0, 100% 0, 100% 100%, 0 100%)',
        ];

    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: keyframes },
          {
            duration: 560,
            easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Ignore cancelled transitions
      });
  }

  const label = mounted
    ? isDark
      ? 'Switch to light theme'
      : 'Switch to dark theme'
    : 'Toggle theme';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--text-strong)]"
    >
      <AnimatePresence mode="wait" initial={false}>
        {mounted && isDark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center text-amber-400"
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center"
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
