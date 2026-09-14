// Shared form validation helpers.

const MAX_YEAR = new Date().getFullYear() + 2

export function validateVehicle(v) {
  const e = {}
  if (!v.car_number?.trim()) e.car_number = 'מספר רכב הוא שדה חובה'
  if (!v.model?.trim()) e.model = 'דגם הוא שדה חובה'
  if (!v.code?.trim()) e.code = 'קוד מערכת הוא שדה חובה'
  const year = Number(v.year)
  if (!v.year || !Number.isInteger(year) || year < 1886 || year > MAX_YEAR) e.year = 'הכנס שנה תקינה'
  if (v.kilometers !== '' && v.kilometers != null) {
    const km = Number(v.kilometers)
    if (!Number.isInteger(km) || km < 0) e.kilometers = 'ק״מ חייב להיות מספר חיובי'
  }
  return e
}
