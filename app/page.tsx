'use client'

import { AppStateProvider, useAppState } from './state/AppStateProvider'
import { AppConfigProvider } from './state/AppConfigContext'
import { TuningProvider } from './state/TuningContext'
import InputFlow from './components/InputFlow'
import SliderView from './components/SliderView'
import { LiveAPIIndicator } from './components/LiveAPIIndicator'
import { TuningPanel } from './components/dev/TuningPanel'

function App() {
  const { ui } = useAppState()
  return ui.appPhase === 'slider' ? <SliderView /> : <InputFlow />
}

export default function Home() {
  return (
    <TuningProvider>
      <AppConfigProvider>
        <AppStateProvider>
          <App />
          <LiveAPIIndicator />
        </AppStateProvider>
      </AppConfigProvider>
      <TuningPanel />
    </TuningProvider>
  )
}
