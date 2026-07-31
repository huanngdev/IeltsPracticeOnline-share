import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export function AnimatedHighlight({ children }: { children: ReactNode }) {
  return (
    <motion.span
      className="text-primary relative inline-block px-2 whitespace-nowrap"
      initial="rest"
      animate="active"
    >
      <motion.span
        aria-hidden="true"
        className="bg-primary/15 absolute inset-x-0 bottom-1 -z-10 h-4 rounded-full"
        variants={{
          rest: { scaleX: 0, originX: 0 },
          active: { scaleX: 1, originX: 0 },
        }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.55 }}
      />
      <motion.span
        animate={{ y: [0, -2, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        {children}
      </motion.span>
    </motion.span>
  )
}
