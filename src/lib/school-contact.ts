// Transcribed from the school's official letterhead, supplied by the school.
export const schoolContact = {
  name: "Tebogwana Engineering School of Specialisation",
  streetAddress: "1644 Zone 7, Ga-Rankuwa, 0208",
  postalAddress: "Private Bag X 1012, Ga-Rankuwa, 0208",
  telephone: "(012) 882 0851",
  telephoneLink: "+27128820851",
  email: "tebogwanafet@gmail.com",
  emisNumber: "912064",
  payPointNumber: "915145",
} as const;

// What the site shows: anything saved under Website & theme, otherwise the
// letterhead. The footer, contact page and buttons all read it from here, so
// two different numbers can never appear side by side.
export function currentContact(saved: Record<string, unknown>) {
  const pick = (key: string, fallback: string) =>
    typeof saved[key] === "string" && saved[key].trim()
      ? saved[key].trim()
      : fallback;
  const telephone = pick("telephone", schoolContact.telephone);
  return {
    address: pick("address", schoolContact.streetAddress),
    telephone,
    telephoneLink: telephone
      .replace(/[^+0-9]/g, "")
      .replace(/^0(?=\d{9}$)/, "+27"),
    email: pick("email", schoolContact.email),
  };
}
export type CurrentContact = ReturnType<typeof currentContact>;

// Printed on the letterhead and not editable on the website.
export const schoolContactDetails = [
  { label: "Postal address", value: schoolContact.postalAddress },
  { label: "EMIS number", value: schoolContact.emisNumber },
  { label: "Pay point number", value: schoolContact.payPointNumber },
] as const;
