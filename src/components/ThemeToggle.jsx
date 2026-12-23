// This is the control for switching between light and dark themes.
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/ThemeContext.jsx';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme, isTransitioning } = useTheme();
  const isDarkTheme = theme === 'dark';
  const ThemeIcon = isDarkTheme ? Sun : Moon;

  return (
    <button
      className={`icon-button theme-toggle ${className}`.trim()}
      type="button"
      onClick={toggleTheme}
      disabled={isTransitioning}
      aria-label={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <ThemeIcon size={19} aria-hidden="true" />
    </button>
  );
}
