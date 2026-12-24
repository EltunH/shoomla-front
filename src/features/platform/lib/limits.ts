// The backend's own limits of the platform forms (BE platform.constant.ts, create-organization-request.dto.ts), checked
// before the request so the screen names the broken one.

export const NAME_MAX = 200;
export const PHONE_MAX = 32;
export const REGION_MAX = 100;
export const NOTE_MAX = 2000;

const PHONE = /^(?=.*[0-9])[0-9+ ]+$/;

/** BR-176: digits, «+» and spaces, at least one digit. */
export const isPhone = (value: string) => PHONE.test(value);

/** BR-168 / BR-169 `platform-reason`: a trimmed reason of 5 to 500 characters; the words of the broken end, else null. */
export const reasonProblem = (reason: string) =>
  reason.length < 5
    ? 'platform.profile.reasonMin'
    : reason.length > 500
      ? 'platform.profile.licence.reasonMax'
      : null;
