// Lightweight role model. This is a PLACEHOLDER for real authentication:
// the role is kept in localStorage and switched from the top bar, so the UI can
// already adapt (hide edit/delete/settings that a role may not use).
// Wiring Supabase Auth + real per-user roles is the remaining backend step.

export const ROLES = {
  owner: {
    label: 'מנהל',
    can: { edit: true, delete: true, payments: true, settings: true, manageVehicles: true },
  },
  employee: {
    label: 'עובד',
    can: { edit: true, delete: false, payments: true, settings: false, manageVehicles: true },
  },
  viewer: {
    label: 'צפייה בלבד',
    can: { edit: false, delete: false, payments: false, settings: false, manageVehicles: false },
  },
}

const KEY = 'carshop.role'

export function loadRole() {
  try {
    const r = localStorage.getItem(KEY)
    return r && ROLES[r] ? r : 'owner'
  } catch {
    return 'owner'
  }
}

export function saveRole(role) {
  try {
    localStorage.setItem(KEY, role)
  } catch {
    /* ignore */
  }
}

export function can(role, action) {
  return Boolean(ROLES[role]?.can?.[action])
}
