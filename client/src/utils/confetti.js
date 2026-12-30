import confetti from 'canvas-confetti';

export function celebrateLevelUp() {
  confetti({ disableForReducedMotion: true, particleCount: 120, spread: 90, origin: { y: 0.6 }, colors: ['#818cf8', '#c4b5fd', '#f0abfc'] });
}

export function celebrateBadge() {
  confetti({ disableForReducedMotion: true, particleCount: 60, spread: 60, origin: { y: 0.7 }, colors: ['#fbbf24', '#f59e0b', '#fde68a'] });
}

// A short, non-blocking reward only for a real finished session.
export function celebrateSession() {
  confetti({ disableForReducedMotion: true, particleCount: 42, spread: 74, startVelocity: 24,
    gravity: 1.05, ticks: 82, scalar: .78, origin: { y: .47 },
    colors: ['#fbbf24', '#fef3c7', '#a78bfa', '#6ee7b7'] });
}
