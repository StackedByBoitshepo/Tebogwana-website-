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

export const schoolContactDetails = [
  { label: "Street address", value: schoolContact.streetAddress },
  { label: "Postal address", value: schoolContact.postalAddress },
  { label: "Telephone", value: schoolContact.telephone, tel: true },
  { label: "Email", value: schoolContact.email, mail: true },
  { label: "EMIS number", value: schoolContact.emisNumber },
  { label: "Pay point number", value: schoolContact.payPointNumber },
] as const;
