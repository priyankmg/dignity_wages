// Worker-hub cities listed in the picker without their own price data.
// Costs are derived from the nearest city in CITY_COORDS by distance decay.
export const HUB_CITIES = {
  Tiruppur:     { state: 'Tamil_Nadu',    lat: 11.1085, lon: 77.3411 },
  Erode:        { state: 'Tamil_Nadu',    lat: 11.3410, lon: 77.7172 },
  Karur:        { state: 'Tamil_Nadu',    lat: 10.9601, lon: 78.0766 },
  Madurai:      { state: 'Tamil_Nadu',    lat: 9.9252,  lon: 78.1198 },
  Ambur:        { state: 'Tamil_Nadu',    lat: 12.7904, lon: 78.7166 },
  Sivakasi:     { state: 'Tamil_Nadu',    lat: 9.4533,  lon: 77.8024 },
  Bhadohi:      { state: 'Uttar_Pradesh', lat: 25.3956, lon: 82.5685 },
  Varanasi:     { state: 'Uttar_Pradesh', lat: 25.3176, lon: 82.9739 },
  Moradabad:    { state: 'Uttar_Pradesh', lat: 28.8386, lon: 78.7733 },
  Ludhiana:     { state: 'Punjab',        lat: 30.9010, lon: 75.8573 },
  Panipat:      { state: 'Haryana',       lat: 29.3909, lon: 76.9635 },
  Vapi:         { state: 'Gujarat',       lat: 20.3893, lon: 72.9106 },
  Ichalkaranji: { state: 'Maharashtra',   lat: 16.6909, lon: 74.4605 },
};
