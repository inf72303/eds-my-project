export const PROFILE_STORAGE_KEY = 'wristmode-profile';

export function getProfile() {
  const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (!saved) {
    return { name: '', address: '', email: '', phone: '' };
  }
  const profile = JSON.parse(saved);
  return {
    name: typeof profile.name === 'string' ? profile.name : '',
    address: typeof profile.address === 'string' ? profile.address : '',
    email: typeof profile.email === 'string' ? profile.email : '',
    phone: typeof profile.phone === 'string' ? profile.phone : '',
  };
}

export function saveProfile(profile) {
  const cleaned = {
    name: String(profile.name || '').trim(),
    address: String(profile.address || '').trim(),
    email: String(profile.email || '').trim(),
    phone: String(profile.phone || '').trim(),
  };
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleaned));
  window.dispatchEvent(new Event('profile-updated'));
  return cleaned;
}
