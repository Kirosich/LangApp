import { Link } from 'react-router-dom';

// Shared button look: before this, the primary/secondary button classes
// were retyped inline at ~45 call sites with drifting details (disabled
// opacity 40 vs 50, transition-colors present or not, text-white missing
// once already — the "Тренировка дня" bug). This owns color, hover,
// disabled and transition; callers still pass their own padding/text
// size/width via `className`, since that scale was already consistent.
const VARIANTS = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white',
  secondary: 'bg-neutral-800 hover:bg-neutral-700 text-neutral-100'
};

const RADIUS = { lg: 'rounded-lg', xl: 'rounded-xl' };

export default function Button({ variant = 'primary', radius = 'xl', to, className = '', children, ...props }) {
  const cls = `${RADIUS[radius]} font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={cls} {...props}>
      {children}
    </button>
  );
}
