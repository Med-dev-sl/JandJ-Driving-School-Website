import { motion } from 'framer-motion'

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
}
export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.2, 0.8, 0.2, 1] } },
}
export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.38, ease: [0.2, 0.8, 0.2, 1] } },
}

export function PageMotion({ children, className='' }){
  return (
    <motion.div
      initial="hidden"
      animate="show"
      exit="hidden"
      variants={stagger}
      className={className}
    >
      {children}
    </motion.div>
  )
}
export function CardMotion({ children, delay=0, className='', ...props }){
  return (
    <motion.div
      variants={fadeUp}
      transition={{ delay }}
      whileHover={{ y: -2, transition:{ duration:0.18 } }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}
export function CountUp({ value, duration=900 }){
  // value can be number or string like "SLe 18,400" or "12"
  const str = String(value)
  const numMatch = str.match(/([\d,.]+)/)
  const num = numMatch ? Number(numMatch[1].replace(/,/g,'')) : null
  const prefix = numMatch ? str.slice(0, numMatch.index) : ''
  const suffix = numMatch ? str.slice(numMatch.index + numMatch[0].length) : str
  if(num==null || isNaN(num)) return <span>{str}</span>
  return (
    <motion.span
      initial={{ opacity:0 }}
      animate={{ opacity:1 }}
      key={value}
    >
      {prefix}
      <motion.span
        initial={{ opacity:0, y:6 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:0.5, ease:[0.2,0.8,0.2,1] }}
      >
        {str}
      </motion.span>
      {suffix ? '' : null}
    </motion.span>
  )
}
