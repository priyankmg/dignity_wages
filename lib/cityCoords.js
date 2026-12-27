// Approximate centroids for observed Numbeo cities (WGS84).
// Used to pick the nearest cost library city for distance decay.

export const CITY_COORDS = {
  Delhi: [28.6139, 77.209],
  Mumbai: [19.076, 72.8777],
  Bangalore: [12.9716, 77.5946],
  Kolkata: [22.5726, 88.3639],
  Chennai: [13.0827, 80.2707],
  Hyderabad: [17.385, 78.4867],
  Chandigarh: [30.7333, 76.7794],
  Pune: [18.5204, 73.8567],
  Patna: [25.5941, 85.1376],
  Jaipur: [26.9124, 75.7873],
  Kanpur: [26.4499, 80.3319],
  Lucknow: [26.8467, 80.9462],
  Ahmedabad: [23.0225, 72.5714],
  Bhopal: [23.2599, 77.4126],
  Bhubaneswar: [20.2961, 85.8245],
  Guwahati: [26.1445, 91.7362],
  Thiruvananthapuram: [8.5241, 76.9366],
  Dehradun: [30.3165, 78.0322],
  Goa: [15.4909, 73.8278],
  Nagpur: [21.1458, 79.0882],
  Nashik: [19.9975, 73.7898],
  Kochi: [9.9312, 76.2673],
  Gurgaon: [28.4595, 77.0266],
  Raipur: [21.2514, 81.6296],
  Ranchi: [23.3441, 85.3096],
  Srinagar: [34.0837, 74.7973],
  Coimbatore: [11.0168, 76.9558],
  Surat: [21.1702, 72.8311],
  Noida: [28.5355, 77.3910],
  Indore: [22.7196, 75.8577],
  Agra: [27.1767, 78.0081],
  Vijayawada: [16.5062, 80.6480],
};

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function nearestObservedCity(lat, lon, cityKeys) {
  let best = null;
  let bestKm = Infinity;
  for (const key of cityKeys) {
    const c = CITY_COORDS[key];
    if (!c) continue;
    const km = haversineKm(lat, lon, c[0], c[1]);
    if (km < bestKm) {
      bestKm = km;
      best = key;
    }
  }
  return best ? { cityKey: best, km: Math.round(bestKm) } : null;
}