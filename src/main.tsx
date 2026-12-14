import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { App } from './App'
import { Preview } from './Walkthrough'
import './styles.css'

const preview = import.meta.env.DEV && new URLSearchParams(location.search).has('theme')

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">{preview ? <Preview /> : <App />}</MotionConfig>,
)
