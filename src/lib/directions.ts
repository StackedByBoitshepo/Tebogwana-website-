export const schoolLocation = {
  latitude: -25.5760033,
  longitude: 28.0172319,
  googlePlaceId: "ChIJWdrpTXXOvx4RiFf86bOrcnc",
  listing: "https://maps.app.goo.gl/RBLEKMSv7TLkdngj6",
};
export function schoolDirections() {
  const coordinate = `${schoolLocation.latitude},${schoolLocation.longitude}`;
  const google = new URL("https://www.google.com/maps/dir/");
  google.search = new URLSearchParams({
    api: "1",
    destination: coordinate,
    destination_place_id: schoolLocation.googlePlaceId,
    travelmode: "driving",
  }).toString();
  // Omit the origin so the selected map app can ask the visitor where to start.
  const apple = new URL("https://maps.apple.com/directions");
  apple.search = new URLSearchParams({
    destination: coordinate,
    mode: "driving",
  }).toString();
  return { google: google.href, apple: apple.href };
}
