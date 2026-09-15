import { Component } from 'react'

// Catches render errors so a crash shows a readable message instead of a blank
// white screen. Resets when `resetKey` changes (e.g. navigating to another view).
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="view-error" style={{ padding: '48px 20px' }}>
          <h3>משהו השתבש בהצגת המסך</h3>
          <p>{this.state.error?.message || 'שגיאה לא צפויה'}</p>
          {this.props.onReset && (
            <button className="btn btn--primary" onClick={this.props.onReset}>
              חזרה למסך הראשי
            </button>
          )}
        </div>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
