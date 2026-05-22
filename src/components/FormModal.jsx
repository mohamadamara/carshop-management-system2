import { useEffect, useMemo, useState } from 'react'

function getCurrentYearUpperBound() {
  return new Date().getFullYear() + 2
}

function validateForm(values) {
  const errors = {}
  const maxYear = getCurrentYearUpperBound()

  if (!values.code.trim()) {
    errors.code = 'الكود مطلوب.'
  }

  if (!values.model.trim()) {
    errors.model = 'الموديل مطلوب.'
  }

  if (!values.year) {
    errors.year = 'السنة مطلوبة.'
  } else {
    const yearNumber = Number(values.year)
    if (!Number.isInteger(yearNumber) || yearNumber < 1886 || yearNumber > maxYear) {
      errors.year = `يجب أن تكون السنة بين 1886 و ${maxYear}.`
    }
  }

  if (!values.price) {
    errors.price = 'السعر مطلوب.'
  } else {
    const priceNumber = Number(values.price)
    if (Number.isNaN(priceNumber) || priceNumber <= 0) {
      errors.price = 'يجب أن يكون السعر أكبر من 0.'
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

  const title = mode === 'edit' ? 'تعديل مركبة' : 'إضافة مركبة'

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
          <button type="button" className="icon-button" onClick={onClose} disabled={isSaving} aria-label="إغلاق نافذة النموذج">
            ×
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            <span>الكود *</span>
            <input type="text" value={values.code} onChange={updateField('code')} disabled={isSaving} />
            {errors.code && <small className="field-error">{errors.code}</small>}
          </label>

          <label>
            <span>الموديل *</span>
            <input type="text" value={values.model} onChange={updateField('model')} disabled={isSaving} />
            {errors.model && <small className="field-error">{errors.model}</small>}
          </label>

          <label>
            <span>السنة *</span>
            <input type="number" value={values.year} onChange={updateField('year')} disabled={isSaving} />
            {errors.year && <small className="field-error">{errors.year}</small>}
          </label>

          <label>
            <span>السعر *</span>
            <input type="number" step="0.01" value={values.price} onChange={updateField('price')} disabled={isSaving} />
            {errors.price && <small className="field-error">{errors.price}</small>}
          </label>

          <label className="form-grid__full">
            <span>الوصف</span>
            <textarea rows={4} value={values.description} onChange={updateField('description')} disabled={isSaving} />
          </label>

          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={isSaving}>
              إلغاء
            </button>
            <button type="submit" className="btn btn--primary" disabled={isSaving}>
              {isSaving ? 'جارٍ الحفظ...' : mode === 'edit' ? 'حفظ التغييرات' : 'إضافة مركبة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default FormModal
