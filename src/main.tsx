import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/global.css'
import './styles/brasa.css'
import { App } from './App'
import { loadCustomExercises, recoverJournal } from './data/repo'
import { applyLook, syncPrefs } from './ui/prefs'
import { registerPWA } from './ui/pwa'

async function boot() {
  applyLook()
  try {
    await loadCustomExercises()
  } catch (e) {
    console.error('No se pudieron cargar los ejercicios propios', e)
  }
  try {
    // Recupera cambios de la sesión activa guardados en el diario local antes de una recarga brusca (F8).
    await recoverJournal()
  } catch (e) {
    console.error('No se pudo revisar el diario local', e)
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  void syncPrefs()
  void registerPWA()
}

void boot()
