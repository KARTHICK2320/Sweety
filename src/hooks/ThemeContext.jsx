// This provides the current theme and theme-switching action to the app.
import { createContext, useContext, useState } from 'react';
import { flushSync } from 'react-dom';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('sweety-theme') || 'light');
  const [isTransitioning, setIsTransitioning] = useState(false);

  function toggleTheme(event) {
    if (isTransitioning) return;
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsReveal = typeof document.startViewTransition === 'function' && !reduceMotion;

    function applyTheme() {
      setTheme(nextTheme);
      localStorage.setItem('sweety-theme', nextTheme);
      document.documentElement.dataset.theme = nextTheme;
    }

    if (!supportsReveal) {
      applyTheme();
      return;
    }

    const toggleBounds = event.currentTarget.getBoundingClientRect();
    const revealX = toggleBounds.left + toggleBounds.width / 2;
    const revealY = toggleBounds.top + toggleBounds.height / 2;
    const revealRadius = Math.hypot(Math.max(revealX, window.innerWidth - revealX), Math.max(revealY, window.innerHeight - revealY));
    document.documentElement.style.setProperty('--theme-reveal-x', `${revealX}px`);
    document.documentElement.style.setProperty('--theme-reveal-y', `${revealY}px`);
    document.documentElement.style.setProperty('--theme-reveal-radius', `${revealRadius}px`);
    setIsTransitioning(true);

    const transition = document.startViewTransition(() => flushSync(applyTheme));
    transition.finished.finally(() => setIsTransitioning(false));
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme, isTransitioning }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider.');
  return context;
}
