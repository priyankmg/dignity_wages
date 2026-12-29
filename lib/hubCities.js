// Worker-hub cities listed in the picker without their own price data.
// Priced from their own rents and the two nearest cities (lib/locationPricing.js).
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

// Picker cities whose id is the state id (kept so saved results still resolve).
export const PRESET_CITIES = {
  Andaman_Nicobar:   { state: 'Andaman_Nicobar',   lat: 11.6234, lon: 92.7265 }, // Port Blair
  Andhra_Pradesh:    { state: 'Andhra_Pradesh',    lat: 16.5131, lon: 80.5165 }, // Amaravati
  Arunachal_Pradesh: { state: 'Arunachal_Pradesh', lat: 27.0844, lon: 93.6053 }, // Itanagar
  Himachal_Pradesh:  { state: 'Himachal_Pradesh',  lat: 31.1048, lon: 77.1734 }, // Shimla
  Ladakh:            { state: 'Ladakh',            lat: 34.1526, lon: 77.5771 }, // Leh
  Manipur:           { state: 'Manipur',           lat: 24.8170, lon: 93.9368 }, // Imphal
  Meghalaya:         { state: 'Meghalaya',         lat: 25.5788, lon: 91.8933 }, // Shillong
  Mizoram:           { state: 'Mizoram',           lat: 23.7271, lon: 92.7176 }, // Aizawl
  Nagaland:          { state: 'Nagaland',          lat: 25.6751, lon: 94.1086 }, // Kohima
  Puducherry:        { state: 'Puducherry',        lat: 11.9416, lon: 79.8083 },
  Sikkim:            { state: 'Sikkim',            lat: 27.3389, lon: 88.6065 }, // Gangtok
  Tripura:           { state: 'Tripura',           lat: 23.8315, lon: 91.2868 }, // Agartala
};
