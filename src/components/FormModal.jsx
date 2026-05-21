import { useEffect, useMemo, useState } from 'react'

function getCurrentYearUpperBound() {
  return new Date().getFullYear() + 2
}

function validateForm(values) {
  const errors = {}
  const maxYear = getCurrentYearUpperBound()

  if (!values.code.trim()) {
    errors.code = 'Code is required.'
  }

  if (!values.model.trim()) {
    errors.model = 'Model is required.'
  }

  if (!values.year) {
    errors.year = 'Year is required.'
  } else {
    const yearNumber = Number(values.year)
    if (!Number.isInteger(yearNumber) || yearNumber < 1886 || yearNumber > maxYear) {
      errors.year = `Year must be between 1886 and ${maxYear}.`
    }
  }

  if (!values.price) {
    errors.price = 'Price is required.'
  } else {
    const priceNumber = Number(values.price)
    if (Number.isNaN(priceNumber) || priceNumber <= 0) {
      errors.price = 'Price must be greater than 0.'
    }
  }

  return errors
}

function FormModal({ isOpen, mode, vehicle, isSaving, onClose, onSubmit }) {
  const initialState = useMemo(
    () => ({
      code: vehicle?.code ?? '',
      model: vehicle?.model ?? '',
      year: vehicle?.year ?? '',
      price: vehicle?.price ?? '',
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

  const title = mode === 'edit' ? 'Edit Vehicle' : 'Add Vehicle'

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
      model: values.model,
      year: values.year,
      price: values.price,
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
          <h2 id="form-modal-title">{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} disabled={isSaving} aria-label="Close form modal">
            ×
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            <span>Code *</span>
            <input type="text" value={values.code} onChange={updateField('code')} disabled={isSaving} />
            {errors.code && <small className="field-error">{errors.code}</small>}
          </label>

          <label>
            <span>Model *</span>
            <input type="text" value={values.model} onChange={updateField('model')} disabled={isSaving} />
            {errors.model && <small className="field-error">{errors.model}</small>}
          </label>

          <label>
            <span>Year *</span>
            <input type="number" value={values.year} onChange={updateField('year')} disabled={isSaving} />
            {errors.year && <small className="field-error">{errors.year}</small>}
          </label>

          <label>
            <span>Price *</span>
            <input type="number" step="0.01" value={values.price} onChange={updateField('price')} disabled={isSaving} />
            {errors.price && <small className="field-error">{errors.price}</small>}
          </label>

          <label className="form-grid__full">
            <span>Description</span>
            <textarea rows={4} value={values.description} onChange={updateField('description')} disabled={isSaving} />
          </label>

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default FormModal
