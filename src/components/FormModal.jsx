import { useEffect, useMemo, useState } from 'react'

function getCurrentYearUpperBound() {
  return new Date().getFullYear() + 2
}

function validateForm(values) {
  const errors = {}
  const maxYear = getCurrentYearUpperBound()
  const phoneRegex = /^05\d-?\d{7}$/

  if (!values.code.trim()) {
    errors.code = 'קוד מערכת הוא שדה חובה'
  }

  if (!values.car_number.trim()) {
    errors.car_number = 'מספר רכב הוא שדה חובה'
  }

  if (!values.model.trim()) {
    errors.model = 'דגם הוא שדה חובה'
  }

  if (!values.year) {
    errors.year = 'הכנס שנה תקינה'
  } else {
    const yearNumber = Number(values.year)
    if (!Number.isInteger(yearNumber) || yearNumber < 1886 || yearNumber > maxYear) {
      errors.year = 'הכנס שנה תקינה'
    }
  }

  if (!values.price) {
    errors.price = 'הכנס מחיר תקין'
  } else {
    const priceNumber = Number(values.price)
    if (Number.isNaN(priceNumber) || priceNumber <= 0) {
      errors.price = 'הכנס מחיר תקין'
    }
  }

  if (values.kilometers === '' || values.kilometers === null || values.kilometers === undefined) {
    errors.kilometers = 'ק״מ חייב להיות 0 או יותר'
  } else {
    const kmNumber = Number(values.kilometers)
    if (!Number.isInteger(kmNumber) || kmNumber < 0) {
      errors.kilometers = 'ק״מ חייב להיות 0 או יותר'
    }
  }

  if (!values.client_name.trim()) {
    errors.client_name = 'שם לקוח הוא שדה חובה'
  }

  if (!values.client_phone.trim() || !phoneRegex.test(values.client_phone.trim())) {
    errors.client_phone = 'הכנס מספר טלפון תקין'
  }

  return errors
}

function FormModal({ isOpen, mode, vehicle, isSaving, onClose, onSubmit }) {
  const initialState = useMemo(
    () => ({
      code: vehicle?.code ?? '',
      car_number: vehicle?.car_number ?? '',
      model: vehicle?.model ?? '',
      year: vehicle?.year ?? '',
      price: vehicle?.price ?? '',
      kilometers: vehicle?.kilometers ?? '',
      client_name: vehicle?.client_name ?? '',
      client_phone: vehicle?.client_phone ?? '',
      description: vehicle?.description ?? '',
    }),
    [vehicle],
  )

  const [values, setValues] = useState(initialState)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    setValues(initialState)
    setErrors({})
  }, [initialState])

  if (!isOpen) return null

  const title = mode === 'edit' ? 'עריכת רכב' : 'הוספת רכב חדש'

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isSaving) {
      onClose()
    }
  }

  const updateField = (field) => (event) => {
    const nextValue = event.target.value
    setValues((prev) => ({ ...prev, [field]: nextValue }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateForm(values)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const result = await onSubmit({
      code: values.code,
      car_number: values.car_number,
      model: values.model,
      year: values.year,
      price: values.price,
      kilometers: values.kilometers,
      client_name: values.client_name,
      client_phone: values.client_phone,
      description: values.description,
    })

    if (result?.fieldErrors) {
      setErrors((prev) => ({ ...prev, ...result.fieldErrors }))
    }
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="form-modal-title">
        <div className="modal__header">
          <div>
            <h2 id="form-modal-title">{title}</h2>
            {mode === 'edit' && <p className="hint">עורך {vehicle?.code}</p>}
            {mode === 'add' && <p className="hint">מלא את פרטי הרכב למטה</p>}
          </div>
          <button type="button" className="icon-button" onClick={onClose} disabled={isSaving} aria-label="סגור חלון טופס">
            ×
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            <span>שם לקוח *</span>
            <input type="text" value={values.client_name} onChange={updateField('client_name')} disabled={isSaving} aria-invalid={Boolean(errors.client_name)} />
            {errors.client_name && <small className="field-error">{errors.client_name}</small>}
          </label>

          <label>
            <span>טלפון לקוח *</span>
            <input type="text" value={values.client_phone} onChange={updateField('client_phone')} disabled={isSaving} aria-invalid={Boolean(errors.client_phone)} placeholder="05X-XXXXXXX / 05XXXXXXXX" />
            {errors.client_phone && <small className="field-error">{errors.client_phone}</small>}
          </label>

          <label>
            <span>מספר רכב *</span>
            <input type="text" value={values.car_number} onChange={updateField('car_number')} disabled={isSaving} aria-invalid={Boolean(errors.car_number)} />
            {errors.car_number && <small className="field-error">{errors.car_number}</small>}
          </label>

          <label>
            <span>ק״מ *</span>
            <input type="number" min="0" step="1" value={values.kilometers} onChange={updateField('kilometers')} disabled={isSaving} aria-invalid={Boolean(errors.kilometers)} />
            {errors.kilometers && <small className="field-error">{errors.kilometers}</small>}
          </label>

          <label>
            <span>דגם *</span>
            <input type="text" value={values.model} onChange={updateField('model')} disabled={isSaving} aria-invalid={Boolean(errors.model)} />
            {errors.model && <small className="field-error">{errors.model}</small>}
          </label>

          <label>
            <span>שנה *</span>
            <input type="number" value={values.year} onChange={updateField('year')} disabled={isSaving} aria-invalid={Boolean(errors.year)} />
            {errors.year && <small className="field-error">{errors.year}</small>}
          </label>

          <label>
            <span>מחיר *</span>
            <input type="number" step="0.01" value={values.price} onChange={updateField('price')} disabled={isSaving} aria-invalid={Boolean(errors.price)} />
            {errors.price && <small className="field-error">{errors.price}</small>}
          </label>

          <label>
            <span>קוד מערכת *</span>
            <input type="text" value={values.code} onChange={updateField('code')} disabled={isSaving} aria-invalid={Boolean(errors.code)} />
            {errors.code && <small className="field-error">{errors.code}</small>}
          </label>

          <label className="form-grid__full">
            <span>תיאור</span>
            <textarea rows={4} value={values.description} onChange={updateField('description')} disabled={isSaving} aria-invalid={Boolean(errors.description)} />
          </label>

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={isSaving}>
              ביטול
            </button>
            <button type="submit" className="btn btn--primary" disabled={isSaving}>
              {isSaving ? 'שומר...' : mode === 'edit' ? 'שמור שינויים' : 'הוסף רכב'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default FormModal
