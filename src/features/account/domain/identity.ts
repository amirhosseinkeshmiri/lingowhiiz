export type UserIdentityProfile = {
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
};

function clean(value: string | null | undefined) {
  return value?.trim() || null;
}

export function getUserFirstName(profile: UserIdentityProfile | null) {
  return clean(profile?.firstName);
}

export function getUserDisplayName(
  profile: UserIdentityProfile | null,
  fallback = "ثبت نشده",
) {
  const fullName = [clean(profile?.firstName), clean(profile?.lastName)]
    .filter(Boolean)
    .join(" ");
  return fullName || clean(profile?.displayName) || fallback;
}

export function isUserProfileComplete(profile: UserIdentityProfile | null) {
  return Boolean(clean(profile?.firstName) && clean(profile?.lastName));
}

export function getAccountNavigationIdentity(
  profile: Pick<UserIdentityProfile, "firstName"> | null,
) {
  const firstName = getUserFirstName(profile);
  return {
    href: "/account" as const,
    label: firstName ? `سلام ${firstName} 👋` : "حساب کاربری 👤",
  };
}

export function getHeaderAccountNavigation(
  authenticated: boolean,
  profile: Pick<UserIdentityProfile, "firstName"> | null,
) {
  return authenticated
    ? getAccountNavigationIdentity(profile)
    : { href: "/login" as const, label: "ورود" };
}
