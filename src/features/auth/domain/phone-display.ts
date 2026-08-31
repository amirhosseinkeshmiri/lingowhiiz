function localizeIranianMobile(phoneNumber: string) {
  return phoneNumber.startsWith("+98")
    ? `0${phoneNumber.slice(3)}`
    : phoneNumber;
}

export function formatPhoneForOwner(phoneNumber: string) {
  return localizeIranianMobile(phoneNumber);
}

export function formatPhoneForAuthorizedAdmin(phoneNumber: string) {
  return localizeIranianMobile(phoneNumber);
}

export function formatPhoneForPublic(phoneNumber: string) {
  const local = localizeIranianMobile(phoneNumber);
  if (local.length < 4) return "••••";
  return `${local.slice(0, 2)}••• ••• ••${local.slice(-2)}`;
}
