// Google can only return people to an address on the auth project's list. On a
// site that is not listed it would leave them on Braintiq, so the button can be
// switched off there rather than sending anyone to the wrong place.
export const googleEnabled = () =>
  process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN !== "false";
