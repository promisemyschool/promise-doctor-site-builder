export const APP_NAME = 'Doctor Pages';

export function displayPlanName(name?: string | null) {
  if (!name || name === 'DoctorSite') return APP_NAME;
  return name;
}
