'use client'

import { AppStateProvider, useAppState } from './state/AppStateProvider'
import { AppConfigProvider } from './state/AppConfigContext'
import InputFlow from './components/InputFlow'
import SliderView from './components/SliderView'
import { LiveAPIIndicator } from './components/LiveAPIIndicator'

function App() {
  const { ui } = useAppState()
  return ui.appPhase === 'slider' ? <SliderView /> : <InputFlow />
}

export default function Home() {
  return (
    <AppConfigProvider>
      <AppStateProvider>
        <App />
        <LiveAPIIndicator />
      </AppStateProvider>
    </AppConfigProvider>
  )
}
