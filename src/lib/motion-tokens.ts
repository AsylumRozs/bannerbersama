/**
 * Shared Arc UI motion tokens aligned with editorial restraint.
 * Reference: https://uiarc.dev/ (motion-tokens pattern)
 */
export const arcMotion = {
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
  duration: {
    instant: 100,
    fast: 150,
    base: 200,
  },
  transition: {
    control: 'transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]',
    surface: 'transition-[opacity,transform,border-color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
  },
} as const;
