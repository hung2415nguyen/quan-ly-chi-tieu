import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSetting } from '../../data/repo'
import { checkPin, setPin } from '../lock/pin'
import { PinPad } from '../lock/PinPad'
import { PageHeader } from '../../shared/ui'

type Step = 'idle' | 'verify-remove' | 'verify-change' | 'new' | 'confirm'

export function PinPage() {
  const navigate = useNavigate()
  const hasPin = !!useSetting<string | null>('pinHash', null)
  const [step, setStep] = useState<Step>('idle')
  const [first, setFirst] = useState('')
  const [error, setError] = useState<string>()
  const [n, setN] = useState(0)
  const reset = () => setN((x) => x + 1)

  const onPin = async (pin: string) => {
    setError(undefined)
    if (step === 'verify-remove' || step === 'verify-change') {
      if (!(await checkPin(pin))) {
        setError('Sai mã PIN')
        return reset()
      }
      if (step === 'verify-remove') {
        await setPin(null)
        setStep('idle')
        return
      }
      setStep('new')
      return reset()
    }
    if (step === 'new') {
      setFirst(pin)
      setStep('confirm')
      return reset()
    }
    if (step === 'confirm') {
      if (pin !== first) {
        setError('Hai lần nhập không khớp, nhập lại')
        setStep('new')
        return reset()
      }
      await setPin(pin)
      setStep('idle')
      navigate(-1)
    }
  }

  if (step !== 'idle') {
    const title = {
      'verify-remove': 'Nhập mã PIN hiện tại',
      'verify-change': 'Nhập mã PIN hiện tại',
      new: 'Nhập mã PIN mới (4 số)',
      confirm: 'Nhập lại mã PIN mới',
    }[step]
    return (
      <main className="page">
        <PageHeader title="Mã PIN" back />
        <PinPad title={title} error={error} resetKey={n} onComplete={onPin} />
        <button className="btn block" onClick={() => { setStep('idle'); setError(undefined) }}>Huỷ</button>
      </main>
    )
  }

  return (
    <main className="page">
      <PageHeader title="Mã PIN" back />
      <section className="card">
        <p>Khoá bằng mã PIN: <b>{hasPin ? 'Đang bật' : 'Đang tắt'}</b></p>
        <p className="muted small-gap">
          Khi bật, app hỏi mã PIN mỗi lần mở và khi quay lại sau hơn 1 phút. Nếu quên mã PIN, bạn sẽ phải xoá dữ liệu
          trang web trong Cài đặt iPhone — hãy sao lưu trước.
        </p>
      </section>
      {hasPin ? (
        <>
          <button className="btn primary block" onClick={() => setStep('verify-change')}>Đổi mã PIN</button>
          <button className="btn danger block" onClick={() => setStep('verify-remove')}>Tắt mã PIN</button>
        </>
      ) : (
        <button className="btn primary block" onClick={() => setStep('new')}>Bật mã PIN</button>
      )}
    </main>
  )
}
