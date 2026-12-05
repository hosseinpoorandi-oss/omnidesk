import { createRoot } from 'react-dom/client'
import 'vazirmatn/Vazirmatn-font-face.css'
import './themes.css'; import './styles.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<App />)
// B Titr is a licensed font: put BTitr.ttf in public/fonts/ and it is loaded here (silently skipped if missing).
new FontFace('BTitr', 'url(./fonts/BTitr.ttf)').load().then(f => (document.fonts as any).add(f)).catch(() => {})
