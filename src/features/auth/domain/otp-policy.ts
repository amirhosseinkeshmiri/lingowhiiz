export const OTP_CODE_MIN_LENGTH = 6;
export const OTP_CODE_MAX_LENGTH = 12;

export function isValidOtpCode(value: string): boolean {
  return new RegExp(
    `^\\d{${OTP_CODE_MIN_LENGTH},${OTP_CODE_MAX_LENGTH}}$`,
  ).test(value);
}
