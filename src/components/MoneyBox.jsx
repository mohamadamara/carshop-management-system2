import { formatCurrency } from '../lib/format'

// Always-clear money summary. The employee never calculates the balance.
function MoneyBox({ total, paid, balance }) {
  const fullyPaid = Number(balance) <= 0 && Number(total) > 0
  return (
    <div className={`money-box ${fullyPaid ? 'money-box--paid' : Number(balance) > 0 ? 'money-box--due' : ''}`}>
      <div className="money-row">
        <span>סה״כ טיפול</span>
        <strong>{formatCurrency(total)}</strong>
      </div>
      <div className="money-row">
        <span>שולם</span>
        <strong>{formatCurrency(paid)}</strong>
      </div>
      <div className="money-row money-row--balance">
        <span>יתרה לתשלום</span>
        <strong>{formatCurrency(balance)}</strong>
      </div>
      {Number(total) > 0 && (
        <div className="money-badge">
          {fullyPaid ? 'שולם במלואו ✓' : `נותרה יתרה: ${formatCurrency(balance)}`}
        </div>
      )}
    </div>
  )
}

export default MoneyBox
