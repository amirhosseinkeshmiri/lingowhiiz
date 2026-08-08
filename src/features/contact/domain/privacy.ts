export function maskContactPhone(value: string) {
  const local = value.startsWith("+98") ? `0${value.slice(3)}` : value;
  if (local.length < 4) return "••••";
  return `${local.slice(0, 2)}••• ••• ••${local.slice(-2)}`;
}

export function contactActorLabel(phoneNumber: string) {
  return maskContactPhone(phoneNumber);
}
