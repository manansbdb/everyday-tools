import { useId, useMemo, useState, type FocusEvent } from 'react'
import { Alert } from '../components/common/Alert'
import { ToolTabs } from '../components/common/ToolTabs'
import { useI18n } from '../i18n/useI18n'
import type { TranslationKey } from '../i18n/translations'
import { calcDiscount, calcUnitPrice, splitBill } from '../utils/money'

type Mode = 'discount' | 'unit' | 'split'

function num(v: string): number {
  return Number(v.replace(',', '.'))
}

function moneyMessage(message: string, t: TranslationKey): string {
  switch (message) {
    case 'Invalid numbers':
      return t.errorInvalidNumbers
    case 'Price must be >= 0 and percent between 0 and 100':
      return t.errorPricePercent
    case 'Total must be >= 0 and quantity > 0':
      return t.errorTotalQuantity
    case 'Total >= 0, people >= 1, tip >= 0 required':
      return t.errorBillSplit
    default:
      return t.errorGeneric
  }
}

export function MoneyTool() {
  const { t, locale } = useI18n()
  const errorId = useId()
  const [mode, setMode] = useState<Mode>('discount')
  const [showError, setShowError] = useState(false)
  const [price, setPrice] = useState('100')
  const [percentOff, setPercentOff] = useState('20')
  const [totalPrice, setTotalPrice] = useState('12.99')
  const [quantity, setQuantity] = useState('3')
  const [billTotal, setBillTotal] = useState('86')
  const [people, setPeople] = useState('4')
  const [tipPercent, setTipPercent] = useState('15')

  const formatMoney = (value: number) =>
    new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)

  const computed = useMemo(() => {
    try {
      if (mode === 'discount') {
        return { ok: true as const, kind: 'discount' as const, ...calcDiscount(num(price), num(percentOff)) }
      }
      if (mode === 'unit') {
        return { ok: true as const, kind: 'unit' as const, unit: calcUnitPrice(num(totalPrice), num(quantity)) }
      }
      return { ok: true as const, kind: 'split' as const, ...splitBill(num(billTotal), num(people), num(tipPercent)) }
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : 'error' }
    }
  }, [mode, price, percentOff, totalPrice, quantity, billTotal, people, tipPercent])

  const invalid = showError && !computed.ok
  const describedBy = invalid ? errorId : undefined

  const edit =
    (setter: (value: string) => void) =>
    (event: { target: { value: string } }) => {
      setShowError(false)
      setter(event.target.value)
    }

  const reveal = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setShowError(true)
  }

  return (
    <div>
      <div className="howto">
        <p>{t.tools.money.howto}</p>
        <p className="muted">{t.tools.money.example}</p>
      </div>

      <ToolTabs
        label={t.tools.money.title}
        value={mode}
        tabs={[
          { id: 'discount', label: t.percentOff },
          { id: 'unit', label: t.unitPrice },
          { id: 'split', label: t.perPerson },
        ]}
        onChange={(id) => {
          setMode(id as Mode)
          setShowError(false)
        }}
      >
        <form
          action="#"
          method="post"
          aria-labelledby="content"
          onSubmit={(e) => {
            e.preventDefault()
            setShowError(true)
          }}
          onBlur={reveal}
        >
          {mode === 'discount' ? (
            <div className="grid-2">
              <div className="field">
                <label htmlFor="price">{t.price}</label>
                <input
                  id="price"
                  name="price"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={price}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setPrice)}
                />
              </div>
              <div className="field">
                <label htmlFor="pct">{t.percentOff}</label>
                <input
                  id="pct"
                  name="percentOff"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={percentOff}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setPercentOff)}
                />
              </div>
            </div>
          ) : null}

          {mode === 'unit' ? (
            <div className="grid-2">
              <div className="field">
                <label htmlFor="tp">{t.totalPrice}</label>
                <input
                  id="tp"
                  name="totalPrice"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={totalPrice}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setTotalPrice)}
                />
              </div>
              <div className="field">
                <label htmlFor="qty">{t.quantity}</label>
                <input
                  id="qty"
                  name="quantity"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={quantity}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setQuantity)}
                />
              </div>
            </div>
          ) : null}

          {mode === 'split' ? (
            <div className="grid-2">
              <div className="field">
                <label htmlFor="bt">{t.billTotal}</label>
                <input
                  id="bt"
                  name="billTotal"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={billTotal}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setBillTotal)}
                />
              </div>
              <div className="field">
                <label htmlFor="people">{t.people}</label>
                <input
                  id="people"
                  name="people"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={people}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setPeople)}
                />
              </div>
              <div className="field">
                <label htmlFor="tip">{t.tipPercent}</label>
                <input
                  id="tip"
                  name="tipPercent"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  spellCheck={false}
                  value={tipPercent}
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  onChange={edit(setTipPercent)}
                />
              </div>
            </div>
          ) : null}

          {invalid ? (
            <Alert id={errorId} type="error" polite>
              {moneyMessage(computed.message, t)}
            </Alert>
          ) : null}

          {computed.ok && computed.kind === 'discount' ? (
            <div className="stats">
              <output className="stat" htmlFor="price pct">
                <strong>{formatMoney(computed.discountAmount)}</strong>
                <span>{t.discountAmount}</span>
              </output>
              <output className="stat" htmlFor="price pct">
                <strong>{formatMoney(computed.finalPrice)}</strong>
                <span>{t.finalPrice}</span>
              </output>
            </div>
          ) : null}

          {computed.ok && computed.kind === 'unit' ? (
            <div className="stats">
              <output className="stat" htmlFor="tp qty">
                <strong>{formatMoney(computed.unit)}</strong>
                <span>{t.unitPrice}</span>
              </output>
            </div>
          ) : null}

          {computed.ok && computed.kind === 'split' ? (
            <div className="stats">
              <output className="stat" htmlFor="bt people tip">
                <strong>{formatMoney(computed.tipAmount)}</strong>
                <span>{t.tipAmount}</span>
              </output>
              <output className="stat" htmlFor="bt people tip">
                <strong>{formatMoney(computed.grandTotal)}</strong>
                <span>{t.grandTotal}</span>
              </output>
              <output className="stat" htmlFor="bt people tip">
                <strong>{formatMoney(computed.perPerson)}</strong>
                <span>{t.perPerson}</span>
              </output>
            </div>
          ) : null}
        </form>
      </ToolTabs>
    </div>
  )
}
