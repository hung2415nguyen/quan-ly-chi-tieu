import { useState } from 'react'
import { checkPin } from './pin'
import { PinPad } from './PinPad'

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [error, setError] = useState<string>()
  const [tries, setTries] = useState(0)
  return (
    <div className="lock-screen">
      <div className="lock-logo" aria-hidden>🔒</div>
      <PinPad
        title="Nhập mã PIN"
        error={error}
        resetKey={tries}
        onComplete={async (pin) => {
          if (await checkPin(pin)) onUnlock()
          else {
            setError('Sai mã PIN')
            setTries((t) => t + 1)
          }
        }}
      />
    </div>
  )
}
