// lib/locations.js
// State → cities + rural regions for the calculator picker.
// Region `value` is the ID the DWI API already understands.
// States that only had a statewide ID keep that ID as the capital/urban city
// option (e.g. Himachal_Pradesh → shown as Shimla) so the cost model is unchanged.

export const STATES_IN = [
  { value: "Andaman_Nicobar",   label: "Andaman & Nicobar" },
  { value: "Andhra_Pradesh",    label: "Andhra Pradesh" },
  { value: "Arunachal_Pradesh", label: "Arunachal Pradesh" },
  { value: "Assam",             label: "Assam" },
  { value: "Bihar",             label: "Bihar" },
  { value: "Chandigarh",        label: "Chandigarh" },
  { value: "Chhattisgarh",      label: "Chhattisgarh" },
  { value: "Delhi",             label: "Delhi (NCT)" },
  { value: "Goa",               label: "Goa" },
  { value: "Gujarat",           label: "Gujarat" },
  { value: "Haryana",           label: "Haryana" },
  { value: "Himachal_Pradesh",  label: "Himachal Pradesh" },
  { value: "Jammu_Kashmir",     label: "Jammu & Kashmir" },
  { value: "Jharkhand",         label: "Jharkhand" },
  { value: "Karnataka",         label: "Karnataka" },
  { value: "Kerala",            label: "Kerala" },
  { value: "Ladakh",            label: "Ladakh" },
  { value: "Madhya_Pradesh",    label: "Madhya Pradesh" },
  { value: "Maharashtra",       label: "Maharashtra" },
  { value: "Manipur",           label: "Manipur" },
  { value: "Meghalaya",         label: "Meghalaya" },
  { value: "Mizoram",           label: "Mizoram" },
  { value: "Nagaland",          label: "Nagaland" },
  { value: "Odisha",            label: "Odisha" },
  { value: "Puducherry",        label: "Puducherry" },
  { value: "Punjab",            label: "Punjab" },
  { value: "Rajasthan",         label: "Rajasthan" },
  { value: "Sikkim",            label: "Sikkim" },
  { value: "Tamil_Nadu",        label: "Tamil Nadu" },
  { value: "Telangana",         label: "Telangana" },
  { value: "Tripura",           label: "Tripura" },
  { value: "Uttar_Pradesh",     label: "Uttar Pradesh" },
  { value: "Uttarakhand",       label: "Uttarakhand" },
  { value: "West_Bengal",       label: "West Bengal" },
];

function city(value, label, nameKey, aliases = []) {
  return { value, label, nameKey: nameKey || value, kind: "city", aliases };
}
function rural(value, label, nameKey) {
  return { value, label, nameKey: nameKey || value, kind: "rural" };
}

export const LOCATIONS_BY_STATE = {
  Andaman_Nicobar: {
    cities: [city("Andaman_Nicobar", "Port Blair / islands", "Port_Blair")],
    rural:  [],
  },
  Andhra_Pradesh: {
    cities: [city("Andhra_Pradesh", "Amaravati", "Amaravati"), city("Vijayawada", "Vijayawada")],
    rural:  [rural("Rural_AP", "Rural Andhra Pradesh")],
  },
  Arunachal_Pradesh: {
    cities: [city("Arunachal_Pradesh", "Itanagar", "Itanagar")],
    rural:  [rural("Rural_Arunachal", "Rural Arunachal Pradesh")],
  },
  Assam: {
    cities: [city("Guwahati", "Guwahati")],
    rural:  [rural("Rural_Assam", "Rural Assam")],
  },
  Bihar: {
    cities: [city("Patna", "Patna")],
    rural:  [rural("Rural_Bihar", "Rural Bihar")],
  },
  Chandigarh: {
    cities: [city("Chandigarh", "Chandigarh")],
    rural:  [],
  },
  Chhattisgarh: {
    cities: [city("Raipur", "Raipur")],
    rural:  [rural("Rural_Chhattisgarh", "Rural Chhattisgarh")],
  },
  Delhi: {
    cities: [city("Delhi", "Delhi", "Delhi", ["jaitpur", "jait pur", "jiwanpur", "jiwan pur", "johripur", "johri pur"])],
    rural:  [],
  },
  Goa: {
    cities: [city("Goa", "Panaji / Goa", "Panaji")],
    rural:  [rural("Rural_Goa", "Rural Goa")],
  },
  Gujarat: {
    cities: [city("Ahmedabad", "Ahmedabad"), city("Surat", "Surat"), city("Vapi", "Vapi")],
    rural:  [rural("Rural_Gujarat", "Rural Gujarat (Kutch)")],
  },
  Haryana: {
    cities: [city("Gurgaon", "Gurugram"), city("Chandigarh", "Chandigarh"), city("Panipat", "Panipat")],
    rural:  [rural("Rural_Haryana", "Rural Haryana")],
  },
  Himachal_Pradesh: {
    cities: [city("Himachal_Pradesh", "Shimla", "Shimla")],
    rural:  [rural("Rural_HP", "Rural Himachal Pradesh")],
  },
  Jammu_Kashmir: {
    cities: [city("Srinagar", "Srinagar")],
    rural:  [rural("Rural_JK", "Rural Jammu & Kashmir")],
  },
  Jharkhand: {
    cities: [city("Ranchi", "Ranchi")],
    rural:  [rural("Rural_Jharkhand", "Rural Jharkhand")],
  },
  Karnataka: {
    cities: [city("Bangalore", "Bengaluru", "Bangalore", ["yelahanka", "electronic city"])],
    rural:  [rural("Rural_Karnataka", "Rural Karnataka")],
  },
  Kerala: {
    cities: [city("Thiruvananthapuram", "Thiruvananthapuram", "Thiruvananthapuram", ["trivandrum"]), city("Kochi", "Kochi", "Kochi", ["cochin"])],
    rural:  [rural("Rural_Kerala", "Rural Kerala")],
  },
  Ladakh: {
    cities: [city("Ladakh", "Leh", "Leh")],
    rural:  [],
  },
  Madhya_Pradesh: {
    cities: [city("Bhopal", "Bhopal"), city("Indore", "Indore")],
    rural:  [rural("Rural_MP", "Rural Madhya Pradesh")],
  },
  Maharashtra: {
    cities: [
      city("Mumbai", "Mumbai", "Mumbai", ["bombay", "borivali", "borivli"]),
      city("Pune", "Pune", "Pune", ["poona"]),
      city("Nashik", "Nashik", "Nashik", ["nasik"]),
      city("Nagpur", "Nagpur"),
      city("Ichalkaranji", "Ichalkaranji"),
    ],
    rural:  [rural("Rural_Maharashtra", "Rural Maharashtra")],
  },
  Manipur: {
    cities: [city("Manipur", "Imphal", "Imphal")],
    rural:  [rural("Rural_Manipur", "Rural Manipur")],
  },
  Meghalaya: {
    cities: [city("Meghalaya", "Shillong", "Shillong")],
    rural:  [rural("Rural_Meghalaya", "Rural Meghalaya")],
  },
  Mizoram: {
    cities: [city("Mizoram", "Aizawl", "Aizawl")],
    rural:  [rural("Rural_Mizoram", "Rural Mizoram")],
  },
  Nagaland: {
    cities: [city("Nagaland", "Kohima", "Kohima")],
    rural:  [rural("Rural_Nagaland", "Rural Nagaland")],
  },
  Odisha: {
    cities: [city("Bhubaneswar", "Bhubaneswar")],
    rural:  [rural("Rural_Odisha", "Rural Odisha")],
  },
  Puducherry: {
    cities: [city("Puducherry", "Puducherry")],
    rural:  [],
  },
  Punjab: {
    cities: [city("Chandigarh", "Chandigarh"), city("Ludhiana", "Ludhiana")],
    rural:  [rural("Rural_Punjab", "Rural Punjab")],
  },
  Rajasthan: {
    cities: [city("Jaipur", "Jaipur")],
    rural:  [rural("Rural_Rajasthan", "Rural Rajasthan")],
  },
  Sikkim: {
    cities: [city("Sikkim", "Gangtok", "Gangtok")],
    rural:  [rural("Rural_Sikkim", "Rural Sikkim")],
  },
  Tamil_Nadu: {
    cities: [
      city("Chennai", "Chennai", "Chennai", ["madras", "ambattur", "alandur", "madhavaram", "maduravoyal", "neelankarai", "tiruvottiyur", "ullagaram"]),
      city("Coimbatore", "Coimbatore"),
      city("Tiruppur", "Tiruppur", "Tiruppur", ["tirupur"]),
      city("Erode", "Erode"), city("Karur", "Karur"), city("Madurai", "Madurai"), city("Ambur", "Ambur"),
      city("Sivakasi", "Sivakasi", "Sivakasi", ["shivakasi"]),
    ],
    rural:  [rural("Rural_TN", "Rural Tamil Nadu")],
  },
  Telangana: {
    cities: [city("Hyderabad", "Hyderabad", "Hyderabad", ["secunderabad", "kukatpally", "lb nagar", "l b nagar", "lal bahadur nagar", "quthbullapur", "serilingampally", "malkajgiri", "uppal"])],
    rural:  [rural("Rural_Telangana", "Rural Telangana")],
  },
  Tripura: {
    cities: [city("Tripura", "Agartala", "Agartala")],
    rural:  [rural("Rural_Tripura", "Rural Tripura")],
  },
  Uttar_Pradesh: {
    cities: [
      city("Lucknow", "Lucknow"), city("Kanpur", "Kanpur"), city("Noida", "Noida"), city("Agra", "Agra"), city("Bhadohi", "Bhadohi"),
      city("Varanasi", "Varanasi", "Varanasi", ["banaras", "benares"]),
      city("Moradabad", "Moradabad"),
    ],
    rural:  [rural("Rural_UP", "Rural Uttar Pradesh")],
  },
  Uttarakhand: {
    cities: [city("Dehradun", "Dehradun")],
    rural:  [rural("Rural_Uttarakhand", "Rural Uttarakhand")],
  },
  West_Bengal: {
    cities: [city("Kolkata", "Kolkata", "Kolkata", ["calcutta"])],
    rural:  [rural("Rural_WB", "Rural West Bengal")],
  },
};

// New rural IDs that are not already in REGIONS_IN / FB_REGIONS.
// minWage matches the parent state's unskilled floor; costIdx / km follow
// the existing rural pattern (further from the capital, cheaper basket).
export const EXTRA_RURAL_REGIONS = [
  { value: "Rural_Haryana",      label: "Rural Haryana",           parent: "Haryana",            minWage: 14000, costIdx: 0.50, km: 220, wageIdx: 0.50 },
  { value: "Rural_Punjab",       label: "Rural Punjab",            parent: "Punjab",             minWage: 11726, costIdx: 0.48, km: 180, wageIdx: 0.48 },
  { value: "Rural_Kerala",       label: "Rural Kerala",            parent: "Kerala",             minWage: 14500, costIdx: 0.52, km: 280, wageIdx: 0.52 },
  { value: "Rural_Telangana",    label: "Rural Telangana",         parent: "Telangana",          minWage: 16000, costIdx: 0.50, km: 200, wageIdx: 0.50 },
  { value: "Rural_HP",           label: "Rural Himachal Pradesh",  parent: "Himachal_Pradesh",   minWage: 12750, costIdx: 0.42, km: 240, wageIdx: 0.42 },
  { value: "Rural_Chhattisgarh", label: "Rural Chhattisgarh",      parent: "Chhattisgarh",       minWage: 11176, costIdx: 0.40, km: 220, wageIdx: 0.40 },
  { value: "Rural_Uttarakhand",  label: "Rural Uttarakhand",       parent: "Uttarakhand",        minWage: 13057, costIdx: 0.45, km: 200, wageIdx: 0.45 },
  { value: "Rural_Goa",          label: "Rural Goa",               parent: "Goa",                minWage: 14274, costIdx: 0.55, km: 80,  wageIdx: 0.55 },
  { value: "Rural_Tripura",      label: "Rural Tripura",           parent: "Tripura",            minWage: 8010,  costIdx: 0.38, km: 380, wageIdx: 0.38 },
  { value: "Rural_Meghalaya",    label: "Rural Meghalaya",         parent: "Meghalaya",          minWage: 13650, costIdx: 0.38, km: 160, wageIdx: 0.38 },
  { value: "Rural_Manipur",      label: "Rural Manipur",           parent: "Manipur",            minWage: 6800,  costIdx: 0.36, km: 550, wageIdx: 0.36 },
  { value: "Rural_Nagaland",     label: "Rural Nagaland",          parent: "Nagaland",           minWage: 5280,  costIdx: 0.36, km: 360, wageIdx: 0.36 },
  { value: "Rural_Mizoram",      label: "Rural Mizoram",           parent: "Mizoram",            minWage: 7200,  costIdx: 0.38, km: 520, wageIdx: 0.38 },
  { value: "Rural_Arunachal",    label: "Rural Arunachal Pradesh", parent: "Arunachal_Pradesh",  minWage: 6600,  costIdx: 0.36, km: 430, wageIdx: 0.36 },
  { value: "Rural_Sikkim",       label: "Rural Sikkim",            parent: "Sikkim",             minWage: 8000,  costIdx: 0.40, km: 590, wageIdx: 0.40 },
  { value: "Rural_JK",           label: "Rural Jammu & Kashmir",   parent: "Jammu_Kashmir",      minWage: 8086,  costIdx: 0.42, km: 280, wageIdx: 0.42 },
];

const EXISTING_RURAL_PARENT = {
  Rural_UP: "Uttar_Pradesh", Rural_Bihar: "Bihar", Rural_Rajasthan: "Rajasthan",
  Rural_MP: "Madhya_Pradesh", Rural_Odisha: "Odisha", Rural_Jharkhand: "Jharkhand",
  Rural_Assam: "Assam", Rural_WB: "West_Bengal", Rural_Maharashtra: "Maharashtra",
  Rural_Karnataka: "Karnataka", Rural_AP: "Andhra_Pradesh", Rural_TN: "Tamil_Nadu",
  Rural_Gujarat: "Gujarat",
};

export const RURAL_PARENT = {
  ...EXISTING_RURAL_PARENT,
  ...Object.fromEntries(EXTRA_RURAL_REGIONS.map((r) => [r.value, r.parent])),
};

export function locationsForState(state) {
  return LOCATIONS_BY_STATE[state] || { cities: [], rural: [] };
}

export function allPickerRegionIds() {
  const ids = new Set();
  for (const loc of Object.values(LOCATIONS_BY_STATE)) {
    for (const c of loc.cities) ids.add(c.value);
    for (const r of loc.rural) ids.add(r.value);
  }
  return ids;
}

// Display names for picker labels that differ from the region ID
// (capital shown as a city, extra rural rows). Falls back to loc.label.
export const LOCATION_I18N = {
  hi: {
    Port_Blair:"पोर्ट ब्लेयर / द्वीप", Amaravati:"अमरावती", Vijayawada:"विजयवाड़ा", Itanagar:"ईटानगर",
    Nashik:"नासिक", Coimbatore:"कोयंबटूर", Surat:"सूरत", Noida:"नोएडा", Indore:"इंदौर", Agra:"आगरा",
    Tiruppur:"तिरुपूर", Erode:"इरोड", Karur:"करूर", Madurai:"मदुरै", Ambur:"अम्बूर", Sivakasi:"शिवकाशी",
    Bhadohi:"भदोही", Varanasi:"वाराणसी", Moradabad:"मुरादाबाद", Ludhiana:"लुधियाना", Panipat:"पानीपत",
    Vapi:"वापी", Ichalkaranji:"इचलकरंजी",
    Panaji:"पणजी / गोवा", Shimla:"शिमला", Leh:"लेह", Imphal:"इम्फाल", Shillong:"शिलांग",
    Aizawl:"आइज़ॉल", Kohima:"कोहिमा", Gangtok:"गंगटोक", Agartala:"अगरतला",
    Rural_Haryana:"ग्रामीण हरियाणा", Rural_Punjab:"ग्रामीण पंजाब", Rural_Kerala:"ग्रामीण केरल",
    Rural_Telangana:"ग्रामीण तेलंगाना", Rural_HP:"ग्रामीण हिमाचल प्रदेश",
    Rural_Chhattisgarh:"ग्रामीण छत्तीसगढ़", Rural_Uttarakhand:"ग्रामीण उत्तराखंड",
    Rural_Goa:"ग्रामीण गोवा", Rural_Tripura:"ग्रामीण त्रिपुरा", Rural_Meghalaya:"ग्रामीण मेघालय",
    Rural_Manipur:"ग्रामीण मणिपुर", Rural_Nagaland:"ग्रामीण नागालैंड", Rural_Mizoram:"ग्रामीण मिज़ोरम",
    Rural_Arunachal:"ग्रामीण अरुणाचल प्रदेश", Rural_Sikkim:"ग्रामीण सिक्किम",
    Rural_JK:"ग्रामीण जम्मू और कश्मीर",
  },
  bn: {
    Port_Blair:"পোর্ট ব্লেয়ার / দ্বীপ", Amaravati:"অমরাবতী", Vijayawada:"বিজয়ওয়াড়া", Itanagar:"ইটানগর",
    Nashik:"নাসিক", Coimbatore:"কোয়েম্বাটুর", Surat:"সুরাট", Noida:"নয়ডা", Indore:"ইন্দোর", Agra:"আগ্রা",
    Tiruppur:"তিরুপ্পুর", Erode:"ইরোড", Karur:"কারুর", Madurai:"মাদুরাই", Ambur:"আম্বর", Sivakasi:"শিবকাশী",
    Bhadohi:"ভদোহী", Varanasi:"বারাণসী", Moradabad:"মুরাদাবাদ", Ludhiana:"লুধিয়ানা", Panipat:"পানিপথ",
    Vapi:"ভাপি", Ichalkaranji:"ইচলকরঞ্জি",
    Panaji:"পানাজি / গোয়া", Shimla:"শিমলা", Leh:"লেহ", Imphal:"ইম্ফল", Shillong:"শিলং",
    Aizawl:"আইজল", Kohima:"কোহিমা", Gangtok:"গ্যাংটক", Agartala:"আগরতলা",
    Rural_Haryana:"গ্রামীণ হরিয়ানা", Rural_Punjab:"গ্রামীণ পাঞ্জাব", Rural_Kerala:"গ্রামীণ কেরল",
    Rural_Telangana:"গ্রামীণ তেলেঙ্গানা", Rural_HP:"গ্রামীণ হিমাচল প্রদেশ",
    Rural_Chhattisgarh:"গ্রামীণ ছত্তিশগড়", Rural_Uttarakhand:"গ্রামীণ উত্তরাখণ্ড",
    Rural_Goa:"গ্রামীণ গোয়া", Rural_Tripura:"গ্রামীণ ত্রিপুরা", Rural_Meghalaya:"গ্রামীণ মেঘালয়",
    Rural_Manipur:"গ্রামীণ মণিপুর", Rural_Nagaland:"গ্রামীণ নাগাল্যান্ড", Rural_Mizoram:"গ্রামীণ মিজোরাম",
    Rural_Arunachal:"গ্রামীণ অরুণাচল প্রদেশ", Rural_Sikkim:"গ্রামীণ সিক্কিম",
    Rural_JK:"গ্রামীণ জম্মু ও কাশ্মীর",
  },
  mr: {
    Port_Blair:"पोर्ट ब्लेअर / बेटे", Amaravati:"अमरावती", Vijayawada:"विजयवाडा", Itanagar:"इटानगर",
    Nashik:"नाशिक", Coimbatore:"कोईम्बतूर", Surat:"सूरत", Noida:"नोएडा", Indore:"इंदूर", Agra:"आग्रा",
    Tiruppur:"तिरुपूर", Erode:"इरोड", Karur:"करूर", Madurai:"मदुराई", Ambur:"अंबूर", Sivakasi:"शिवकाशी",
    Bhadohi:"भदोही", Varanasi:"वाराणसी", Moradabad:"मुरादाबाद", Ludhiana:"लुधियाना", Panipat:"पानीपत",
    Vapi:"वापी", Ichalkaranji:"इचलकरंजी",
    Panaji:"पणजी / गोवा", Shimla:"शिमला", Leh:"लेह", Imphal:"इंफाळ", Shillong:"शिलाँग",
    Aizawl:"आयझॉल", Kohima:"कोहिमा", Gangtok:"गंगटोक", Agartala:"अगरतला",
    Rural_Haryana:"ग्रामीण हरियाणा", Rural_Punjab:"ग्रामीण पंजाब", Rural_Kerala:"ग्रामीण केरळ",
    Rural_Telangana:"ग्रामीण तेलंगणा", Rural_HP:"ग्रामीण हिमाचल प्रदेश",
    Rural_Chhattisgarh:"ग्रामीण छत्तीसगड", Rural_Uttarakhand:"ग्रामीण उत्तराखंड",
    Rural_Goa:"ग्रामीण गोवा", Rural_Tripura:"ग्रामीण त्रिपुरा", Rural_Meghalaya:"ग्रामीण मेघालय",
    Rural_Manipur:"ग्रामीण मणिपूर", Rural_Nagaland:"ग्रामीण नागालँड", Rural_Mizoram:"ग्रामीण मिझोरम",
    Rural_Arunachal:"ग्रामीण अरुणाचल प्रदेश", Rural_Sikkim:"ग्रामीण सिक्कीम",
    Rural_JK:"ग्रामीण जम्मू आणि काश्मीर",
  },
  te: {
    Port_Blair:"పోర్ట్ బ్లెయిర్ / దీవులు", Amaravati:"అమరావతి", Vijayawada:"విజయవాడ", Itanagar:"ఇటానగర్",
    Nashik:"నాసిక్", Coimbatore:"కోయంబత్తూరు", Surat:"సూరత్", Noida:"నోయిడా", Indore:"ఇండోర్", Agra:"ఆగ్రా",
    Tiruppur:"తిరుప్పూర్", Erode:"ఈరోడ్", Karur:"కరూర్", Madurai:"మదురై", Ambur:"అంబూర్", Sivakasi:"శివకాశి",
    Bhadohi:"భదోహి", Varanasi:"వారణాసి", Moradabad:"మొరాదాబాద్", Ludhiana:"లూధియానా", Panipat:"పానిపట్",
    Vapi:"వాపి", Ichalkaranji:"ఇచల్కరంజి",
    Panaji:"పణజి / గోవా", Shimla:"షిమ్లా", Leh:"లేహ్", Imphal:"ఇంఫాల్", Shillong:"షిల్లాంగ్",
    Aizawl:"ఐజాల్", Kohima:"కోహిమా", Gangtok:"గ్యాంగ్‌టక్", Agartala:"అగర్తల",
    Rural_Haryana:"గ్రామీణ హర్యానా", Rural_Punjab:"గ్రామీణ పంజాబ్", Rural_Kerala:"గ్రామీణ కేరళ",
    Rural_Telangana:"గ్రామీణ తెలంగాణ", Rural_HP:"గ్రామీణ హిమాచల్ ప్రదేశ్",
    Rural_Chhattisgarh:"గ్రామీణ ఛత్తీస్‌గఢ్", Rural_Uttarakhand:"గ్రామీణ ఉత్తరాఖండ్",
    Rural_Goa:"గ్రామీణ గోవా", Rural_Tripura:"గ్రామీణ త్రిపుర", Rural_Meghalaya:"గ్రామీణ మేఘాలయ",
    Rural_Manipur:"గ్రామీణ మణిపూర్", Rural_Nagaland:"గ్రామీణ నాగాలాండ్", Rural_Mizoram:"గ్రామీణ మిజోరం",
    Rural_Arunachal:"గ్రామీణ అరుణాచల్ ప్రదేశ్", Rural_Sikkim:"గ్రామీణ సిక్కిం",
    Rural_JK:"గ్రామీణ జమ్మూ మరియు కాశ్మీర్",
  },
  ta: {
    Port_Blair:"போர்ட் பிளேயர் / தீவுகள்", Amaravati:"அமராவதி", Vijayawada:"விஜயவாடா", Itanagar:"இட்டானகர்",
    Nashik:"நாசிக்", Coimbatore:"கோயம்புத்தூர்", Surat:"சூரத்", Noida:"நொய்டா", Indore:"இந்தூர்", Agra:"ஆக்ரா",
    Tiruppur:"திருப்பூர்", Erode:"ஈரோடு", Karur:"கரூர்", Madurai:"மதுரை", Ambur:"ஆம்பூர்", Sivakasi:"சிவகாசி",
    Bhadohi:"பதோஹி", Varanasi:"வாரணாசி", Moradabad:"முராதாபாத்", Ludhiana:"லூதியானா", Panipat:"பானிபட்",
    Vapi:"வாபி", Ichalkaranji:"இசல்கரஞ்சி",
    Panaji:"பனஜி / கோவா", Shimla:"சிம்லா", Leh:"லே", Imphal:"இம்பால்", Shillong:"ஷில்லாங்",
    Aizawl:"ஐசால்", Kohima:"கோஹிமா", Gangtok:"கங்டாக்", Agartala:"அகர்த்தலா",
    Rural_Haryana:"கிராமப்புற ஹரியானா", Rural_Punjab:"கிராமப்புற பஞ்சாப்", Rural_Kerala:"கிராமப்புற கேரளா",
    Rural_Telangana:"கிராமப்புற தெலங்காணா", Rural_HP:"கிராமப்புற இமாச்சலப் பிரதேசம்",
    Rural_Chhattisgarh:"கிராமப்புற சத்தீஸ்கர்", Rural_Uttarakhand:"கிராமப்புற உத்தராகண்ட்",
    Rural_Goa:"கிராமப்புற கோவா", Rural_Tripura:"கிராமப்புற திரிபுரா", Rural_Meghalaya:"கிராமப்புற மேகாலயா",
    Rural_Manipur:"கிராமப்புற மணிப்பூர்", Rural_Nagaland:"கிராமப்புற நாகாலாந்து", Rural_Mizoram:"கிராமப்புற மிசோரம்",
    Rural_Arunachal:"கிராமப்புற அருணாசலப் பிரதேசம்", Rural_Sikkim:"கிராமப்புற சிக்கிம்",
    Rural_JK:"கிராமப்புற ஜம்மு காஷ்மீர்",
  },
  gu: {
    Port_Blair:"પોર્ટ બ્લેર / ટાપુઓ", Amaravati:"અમરાવતી", Vijayawada:"વિજયવાડા", Itanagar:"ઇટાનગર",
    Nashik:"નાસિક", Coimbatore:"કોઈમ્બતુર", Surat:"સુરત", Noida:"નોઈડા", Indore:"ઇન્દોર", Agra:"આગ્રા",
    Tiruppur:"તિરુપુર", Erode:"ઈરોડ", Karur:"કરૂર", Madurai:"મદુરાઈ", Ambur:"અમ્બૂર", Sivakasi:"શિવકાશી",
    Bhadohi:"ભદોહી", Varanasi:"વારાણસી", Moradabad:"મુરાદાબાદ", Ludhiana:"લુધિયાણા", Panipat:"પાણીપત",
    Vapi:"વાપી", Ichalkaranji:"ઇચલકરંજી",
    Panaji:"પણજી / ગોવા", Shimla:"શિમલા", Leh:"લેહ", Imphal:"ઈમ્ફાલ", Shillong:"શિલોંગ",
    Aizawl:"આઈઝોલ", Kohima:"કોહિમા", Gangtok:"ગેંગટોક", Agartala:"અગરતલા",
    Rural_Haryana:"ગ્રામીણ હરિયાણા", Rural_Punjab:"ગ્રામીણ પંજાબ", Rural_Kerala:"ગ્રામીણ કેરળ",
    Rural_Telangana:"ગ્રામીણ તેલંગાણા", Rural_HP:"ગ્રામીણ હિમાચલ પ્રદેશ",
    Rural_Chhattisgarh:"ગ્રામીણ છત્તીસગઢ", Rural_Uttarakhand:"ગ્રામીણ ઉત્તરાખંડ",
    Rural_Goa:"ગ્રામીણ ગોવા", Rural_Tripura:"ગ્રામીણ ત્રિપુરા", Rural_Meghalaya:"ગ્રામીણ મેઘાલય",
    Rural_Manipur:"ગ્રામીણ મણિપુર", Rural_Nagaland:"ગ્રામીણ નાગાલેન્ડ", Rural_Mizoram:"ગ્રામીણ મિઝોરમ",
    Rural_Arunachal:"ગ્રામીણ અરુણાચલ પ્રદેશ", Rural_Sikkim:"ગ્રામીણ સિક્કિમ",
    Rural_JK:"ગ્રામીણ જમ્મુ અને કાશ્મીર",
  },
  kn: {
    Port_Blair:"ಪೋರ್ಟ್ ಬ್ಲೇರ್ / ದ್ವೀಪಗಳು", Amaravati:"ಅಮರಾವತಿ", Vijayawada:"ವಿಜಯವಾಡ", Itanagar:"ಇಟಾನಗರ",
    Nashik:"ನಾಸಿಕ್", Coimbatore:"ಕೊಯಮತ್ತೂರು", Surat:"ಸೂರತ್", Noida:"ನೋಯ್ಡಾ", Indore:"ಇಂದೋರ್", Agra:"ಆಗ್ರಾ",
    Tiruppur:"ತಿರುಪ್ಪೂರ್", Erode:"ಈರೋಡ್", Karur:"ಕರೂರ್", Madurai:"ಮಧುರೈ", Ambur:"ಅಂಬೂರ್", Sivakasi:"ಶಿವಕಾಶಿ",
    Bhadohi:"ಭದೋಹಿ", Varanasi:"ವಾರಣಾಸಿ", Moradabad:"ಮೊರಾದಾಬಾದ್", Ludhiana:"ಲುಧಿಯಾನ", Panipat:"ಪಾನಿಪಟ್",
    Vapi:"ವಾಪಿ", Ichalkaranji:"ಇಚಲಕರಂಜಿ",
    Panaji:"ಪಣಜಿ / ಗೋವಾ", Shimla:"ಶಿಮ್ಲಾ", Leh:"ಲೇಹ್", Imphal:"ಇಂಫಾಲ್", Shillong:"ಶಿಲ್ಲಾಂಗ್",
    Aizawl:"ಐಜಾಲ್", Kohima:"ಕೋಹಿಮಾ", Gangtok:"ಗ್ಯಾಂಗ್‌ಟಕ್", Agartala:"ಅಗರ್ತಲಾ",
    Rural_Haryana:"ಗ್ರಾಮೀಣ ಹರಿಯಾಣ", Rural_Punjab:"ಗ್ರಾಮೀಣ ಪಂಜಾಬ್", Rural_Kerala:"ಗ್ರಾಮೀಣ ಕೇರಳ",
    Rural_Telangana:"ಗ್ರಾಮೀಣ ತೆಲಂಗಾಣ", Rural_HP:"ಗ್ರಾಮೀಣ ಹಿಮಾಚಲ ಪ್ರದೇಶ",
    Rural_Chhattisgarh:"ಗ್ರಾಮೀಣ ಛತ್ತೀಸ್‌ಗಢ", Rural_Uttarakhand:"ಗ್ರಾಮೀಣ ಉತ್ತರಾಖಂಡ",
    Rural_Goa:"ಗ್ರಾಮೀಣ ಗೋವಾ", Rural_Tripura:"ಗ್ರಾಮೀಣ ತ್ರಿಪುರ", Rural_Meghalaya:"ಗ್ರಾಮೀಣ ಮೇಘಾಲಯ",
    Rural_Manipur:"ಗ್ರಾಮೀಣ ಮಣಿಪುರ", Rural_Nagaland:"ಗ್ರಾಮೀಣ ನಾಗಾಲ್ಯಾಂಡ್", Rural_Mizoram:"ಗ್ರಾಮೀಣ ಮಿಜೋರಾಮ್",
    Rural_Arunachal:"ಗ್ರಾಮೀಣ ಅರುಣಾಚಲ ಪ್ರದೇಶ", Rural_Sikkim:"ಗ್ರಾಮೀಣ ಸಿಕ್ಕಿಂ",
    Rural_JK:"ಗ್ರಾಮೀಣ ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ",
  },
};

const GEO_STATE_ALIASES = [
  [/\b(?:delhi|nct)\b/i, "Delhi"],
  [/\b(?:bangalore|bengaluru)\b/i, "Karnataka"],
  [/\b(?:mumbai|bombay)\b/i, "Maharashtra"],
  [/\b(?:kolkata|calcutta)\b/i, "West_Bengal"],
  [/\b(?:chennai|madras)\b/i, "Tamil_Nadu"],
  [/\bhyderabad\b/i, "Telangana"],
  [/\b(?:gurugram|gurgaon)\b/i, "Haryana"],
  [/\bpune\b/i, "Maharashtra"],
  [/\b(?:nashik|nasik)\b/i, "Maharashtra"],
  [/\bjaipur\b/i, "Rajasthan"],
  [/\blucknow\b/i, "Uttar_Pradesh"],
  [/\bahmedabad\b/i, "Gujarat"],
  [/\bguwahati\b/i, "Assam"],
  [/\bshimla\b/i, "Himachal_Pradesh"],
  [/\bsrinagar\b/i, "Jammu_Kashmir"],
  [/\b(?:thiruvananthapuram|trivandrum)\b/i, "Kerala"],
  [/\b(?:kochi|cochin)\b/i, "Kerala"],
  [/\bpatna\b/i, "Bihar"],
  [/\bbhopal\b/i, "Madhya_Pradesh"],
  [/\bbhubaneswar\b/i, "Odisha"],
  [/\branchi\b/i, "Jharkhand"],
  [/\braipur\b/i, "Chhattisgarh"],
  [/\bdehradun\b/i, "Uttarakhand"],
  [/\b(?:panaji|goa)\b/i, "Goa"],
  [/\bimphal\b/i, "Manipur"],
  [/\bshillong\b/i, "Meghalaya"],
  [/\bkohima\b/i, "Nagaland"],
  [/\baizawl\b/i, "Mizoram"],
  [/\bitanagar\b/i, "Arunachal_Pradesh"],
  [/\bagartala\b/i, "Tripura"],
  [/\bgangtok\b/i, "Sikkim"],
  [/\bleh\b/i, "Ladakh"],
  [/\bport blair\b/i, "Andaman_Nicobar"],
];

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[&,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hayHasPhrase(hay, phrase) {
  if (!hay || !phrase) return false;
  if (hay === phrase) return true;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(hay);
}

/** Map coarse IP / GPS place names to a state picker value. */
export function inferStateFromGeoText(regionName, cityName) {
  const hay = norm(`${regionName || ""} ${cityName || ""}`);
  if (!hay) return null;

  for (const st of STATES_IN) {
    const label = norm(st.label);
    const value = norm(st.value.replace(/_/g, " "));
    if (hayHasPhrase(hay, label) || hayHasPhrase(hay, value)) return st.value;
  }

  for (const [re, stateVal] of GEO_STATE_ALIASES) {
    if (re.test(hay)) return stateVal;
  }

  return null;
}

/** Best region id for a state given a city name from geocoding. */
export function inferRegionFromGeoText(stateValue, cityName, regionName) {
  const loc = locationsForState(stateValue);
  const all = [...loc.cities, ...loc.rural];
  const hay = norm(cityName || regionName || "");
  if (!hay) return loc.cities[0]?.value ?? loc.rural[0]?.value ?? null;

  for (const c of all) {
    const label = norm(c.label);
    const value = norm(c.value.replace(/_/g, " "));
    const key = norm(c.nameKey?.replace(/_/g, " ") || "");
    if (hay === label || hay === value || hay === key) return c.value;
    if (label.includes(hay) || value.includes(hay)) return c.value;
  }

  for (const [re] of GEO_STATE_ALIASES) {
    if (re.test(hay)) {
      for (const c of all) {
        if (re.test(norm(c.label)) || re.test(norm(c.value))) return c.value;
      }
    }
  }

  return loc.cities[0]?.value ?? loc.rural[0]?.value ?? null;
}

export function allLocationsInState(state) {
  const loc = locationsForState(state);
  return [...loc.cities, ...loc.rural];
}

/** Filter picker rows in a state by typed query (label / value). */
export function searchLocationsInState(state, query) {
  const all = allLocationsInState(state);
  const q = norm(query);
  if (!q) return all;
  return all.filter((c) => {
    const label = norm(c.label);
    const value = norm(c.value.replace(/_/g, " "));
    return label.includes(q) || value.includes(q)
      || (c.aliases || []).some((a) => a.startsWith(q));
  });
}

/** True when the text is a location's full name or a listed spelling, not a partial match. */
export function isExactLocationName(state, regionId, query) {
  const c = allLocationsInState(state).find((l) => l.value === regionId);
  if (!c) return false;
  const q = norm(query);
  const names = [c.label, c.value.replace(/_/g, " "), (c.nameKey || "").replace(/_/g, " ")].map(norm);
  if (names.includes(q) || (c.aliases || []).includes(q)) return true;
  const typed = String(query || "").trim();
  return Object.values(LOCATION_I18N).some((m) => m[c.nameKey || c.value] === typed);
}

/** Resolve free-text to a region id within a state, or null. */
export function resolveTypedLocation(state, query) {
  const q = norm(query);
  if (!q) return null;
  const all = allLocationsInState(state);
  for (const c of all) {
    const label = norm(c.label);
    const value = norm(c.value.replace(/_/g, " "));
    const nameKey = norm(c.nameKey?.replace(/_/g, " ") || "");
    if (q === label || q === value || (nameKey && q === nameKey)) return c.value;
    if ((c.aliases || []).includes(q)) return c.value;
  }
  const typedNative = String(query || "").trim();
  if (typedNative) {
    for (const names of Object.values(LOCATION_I18N)) {
      for (const c of all) {
        const native = names[c.nameKey || c.value];
        if (native && native === typedNative) return c.value;
      }
    }
  }
  const matches = searchLocationsInState(state, query);
  if (matches.length === 1) return matches[0].value;
  const partial = all.filter((c) => {
    const label = norm(c.label);
    return label.startsWith(q) || q === label || q.startsWith(`${label} `);
  });
  if (partial.length === 1) return partial[0].value;
  const exact = matches.find((c) => {
    const label = norm(c.label);
    const value = norm(c.value.replace(/_/g, " "));
    const nameKey = norm(c.nameKey?.replace(/_/g, " ") || "");
    return q === label || q === value || q === nameKey;
  });
  return exact?.value ?? null;
}

/** Find a city/region id when the name belongs to another state (e.g. Ranchi → Jharkhand). */
export function findLocationAcrossStates(query) {
  const q = norm(query);
  if (!q) return null;

  for (const st of STATES_IN) {
    const regionId = resolveTypedLocation(st.value, query);
    if (regionId) {
      const loc = allLocationsInState(st.value).find((c) => c.value === regionId);
      return {
        state: st.value,
        stateLabel: st.label,
        region: regionId,
        cityLabel: loc?.label || regionId,
      };
    }
  }

  for (const [re, stateVal] of GEO_STATE_ALIASES) {
    if (!re.test(q)) continue;
    const st = STATES_IN.find((s) => s.value === stateVal);
    if (!st) continue;
    for (const c of allLocationsInState(stateVal)) {
      const hay = `${norm(c.label)} ${norm(c.value)} ${norm(c.nameKey || "")}`;
      if (re.test(hay) || re.test(q)) {
        return {
          state: stateVal,
          stateLabel: st.label,
          region: c.value,
          cityLabel: c.label,
        };
      }
    }
  }

  return null;
}

/** Split a looked-up place id (Town_Karnataka_Udupi, Dyn_Goa_Aldona) into state and name. */
export function placeFromRegionId(region) {
  const id = String(region || "");
  const prefix = ["Town_", "Dyn_"].find((p) => id.startsWith(p));
  if (!prefix) return null;
  const st = STATES_IN.find((s) => id.startsWith(`${prefix}${s.value}_`));
  if (!st) return null;
  return { state: st.value, name: id.slice(prefix.length + st.value.length + 1).replace(/_/g, " ") };
}
