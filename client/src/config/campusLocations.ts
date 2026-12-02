// Only institutions with a verified physical campus can be mapped.
export const campusLocations: Record<string, [number, number]> = {
  BPIT: [28.7374, 77.1121],
  DTU: [28.74994, 77.11703],
  MAIT: [28.72237, 77.06598],
  MSIT: [28.621443, 77.092813],
  USAR: [28.66443, 77.300835],
};

export const campusPhotos: Record<string, string> = Object.fromEntries(
  ['DTU', 'MAIT', 'MSIT', 'USAR'].map(code => [code, `/images/campuses/${code.toLowerCase()}.jpg`])
);
