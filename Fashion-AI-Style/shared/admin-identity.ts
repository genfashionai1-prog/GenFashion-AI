export const PLATFORM_ADMIN_EMAIL = "genfashionai1@gmail.com";
export function isPlatformAdmin(email: string | null | undefined, verified: boolean, claim: unknown) {
  return verified === true && claim === true && email?.trim().toLowerCase() === PLATFORM_ADMIN_EMAIL;
}
