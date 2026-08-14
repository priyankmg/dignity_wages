// lib/sectorSkillCouncils.js
// Industry → Sector Skill Council mapping for the Upskilling page.
//
// SCOPE — READ BEFORE ADDING ENTRIES
// This file stores only data that changes on the order of months or years:
//   1. Which council owns a trade.            (changes: years, on MSDE reorg)
//   2. Which sub-sectors / job roles it runs. (changes: ~annually, QP/NOS revisions)
// It deliberately stores NOTHING about live training availability — no centres,
// no batch dates, no enrolment windows. RPL runs as location-specific projects,
// not standing open enrolment, so any cached availability claim is a promise to
// a worker that we cannot keep. Always link out to the council and Skill India
// Digital Hub instead of asserting that something is running near the user.
//
// PROVENANCE
// Same two-tier trust model as lib/wageFloor.js: an entry is either 'verified'
// against a primary source with a verifiedDate, or 'pending' — mapping is sound
// but the council URL and job-role catalogue have not had a verification pass.
// The UI degrades its own language for pending and stale entries. Do not
// promote an entry to 'verified' without checking the council's own site.

export const STALE_AFTER_MONTHS = 12;

export const SKILL_INDIA_HUB = 'https://www.skillindiadigital.gov.in/';
export const NCVET_URL = 'https://ncvet.gov.in/';

// ── Council registry ─────────────────────────────────────────────────────────
// Proper names are kept in English; SSCs are referred to in English in India
// including in Hindi-language government material.
export const COUNCILS = {
  ASCI: {
    name: 'Agriculture Skill Council of India',
    abbr: 'ASCI',
    covers: 'Crop production, plantation crops, fisheries and aquaculture, livestock',
    coversHi: 'फसल उत्पादन, बागान फसलें, मत्स्य पालन और जलकृषि, पशुधन',
    url: 'https://www.asci-india.com/',
  },
  HCSSC: {
    name: 'Handicrafts and Carpet Sector Skill Council',
    abbr: 'HCSSC',
    covers: 'Ceramics, stonecrafts, bamboo and cane handicrafts, carpets',
    coversHi: 'सिरेमिक, पत्थर शिल्प, बांस और बेंत हस्तशिल्प, कालीन',
    url: 'https://hcssc.in/',
  },
  TSC: {
    name: 'Textile Sector Skill Council',
    abbr: 'TSC',
    covers: 'Spinning, weaving, processing, handloom',
    coversHi: 'कताई, बुनाई, प्रसंस्करण, हथकरघा',
    url: 'https://www.txtscd.in/',
  },
  AMHSSC: {
    name: 'Apparel, Made-ups and Home Furnishing Sector Skill Council',
    abbr: 'AMHSSC',
    covers: 'Garment stitching, made-ups, home furnishing',
    coversHi: 'परिधान सिलाई, मेड-अप्स, गृह सज्जा',
    url: 'https://amhssc.in/',
  },
  GJSCI: {
    name: 'Gem and Jewellery Skill Council of India',
    abbr: 'GJSCI',
    covers: 'Gemstone cutting and polishing, goldsmithing, jewellery setting',
    coversHi: 'रत्न कटाई और पॉलिशिंग, स्वर्णकारी, आभूषण जड़ाई',
    url: 'https://gjsci.org/',
  },
  CSDCI: {
    name: 'Construction Skill Development Council of India',
    abbr: 'CSDCI',
    covers: 'Masonry, bar bending, shuttering carpentry, site supervision',
    coversHi: 'चिनाई, बार बेंडिंग, शटरिंग बढ़ईगीरी, साइट पर्यवेक्षण',
    url: 'https://csdcindia.org/',
  },
  DWSSC: {
    name: 'Domestic Workers Sector Skill Council',
    abbr: 'DWSSC',
    covers: 'General housekeeping, cooking, elder and child care support',
    coversHi: 'सामान्य गृह व्यवस्था, खाना पकाना, बुजुर्ग और शिशु देखभाल सहायता',
    url: 'https://dwsscindia.in/',
  },
  LSC: {
    name: 'Logistics Sector Skill Council',
    abbr: 'LSC',
    covers: 'Warehousing, freight handling, transport operations',
    coversHi: 'भंडारण, माल ढुलाई, परिवहन संचालन',
    url: 'https://lsc-india.com/',
  },
  ASDC: {
    name: 'Automotive Skills Development Council',
    abbr: 'ASDC',
    covers: 'Auto component manufacturing, vehicle service and repair',
    coversHi: 'ऑटो कंपोनेंट विनिर्माण, वाहन सेवा और मरम्मत',
    url: 'https://asdc.org.in/',
  },
  THSC: {
    name: 'Tourism and Hospitality Skill Council',
    abbr: 'THSC',
    covers: 'Food and beverage service, housekeeping, front office, kitchen',
    coversHi: 'खाद्य और पेय सेवा, हाउसकीपिंग, फ्रंट ऑफिस, रसोई',
    url: 'https://thsc.in/',
  },
  RASCI: {
    name: "Retailers Association's Skill Council of India",
    abbr: 'RASCI',
    covers: 'Store operations, sales associate, cashier, stock handling',
    coversHi: 'स्टोर संचालन, बिक्री सहयोगी, कैशियर, स्टॉक प्रबंधन',
    url: 'https://www.rasci.in/',
  },
  SSSDC: {
    name: 'Security Sector Skill Development Council',
    abbr: 'SSSDC',
    covers: 'Unarmed security guard, supervisor, control room operations',
    coversHi: 'निहत्थे सुरक्षा गार्ड, पर्यवेक्षक, नियंत्रण कक्ष संचालन',
    url: 'https://sssdc.in/',
  },
  SCMS: {
    name: 'Skill Council for Mining Sector',
    abbr: 'SCMS',
    covers: 'Surface and underground mining operations, mine safety',
    coversHi: 'सतही और भूमिगत खनन संचालन, खान सुरक्षा',
    url: 'https://scms.org.in/',
  },
};

// ── Industry → council mapping ───────────────────────────────────────────────
//
// status: 'verified'  — council, scope and any listed job roles checked against
//                       a primary source on verifiedDate.
//         'pending'   — council ownership of the trade is sound, but the URL and
//                       job-role catalogue have not been checked. UI says so.
//
// jobRoles: NSQF job roles within the same council, for progression. Left empty
//   where not yet verified — an empty array renders as "not yet listed" rather
//   than being invented. Never add a role without seeing it in the council's own
//   qualification pack listing.
//
// DELIBERATE GAPS — these industries are absent because no Sector Skill Council
// owns the trade, not because the mapping is outstanding. Do not fill them in
// with a loosely adjacent council:
//   Brick_Kiln           — no council; work is largely unorganised, often bonded.
//   Salt_Farming         — no council.
//   Beedi_Manufacturing  — no council.
//   Government_PSU       — recruitment is via Pay Commission grades, not NSQF.
//   Education_Private    — teacher qualification runs through NCTE, not NSDC.
// White-collar sectors (IT, finance, legal, media, pharma) have councils but are
// out of scope for this page's audience; add them only if that decision changes.

export const INDUSTRY_UPSKILLING = {
  Pottery_Handicraft: {
    councilId: 'HCSSC',
    subSectors: ['Ceramics', 'Stonecrafts', 'Bamboo and cane handicrafts'],
    subSectorsHi: ['सिरेमिक', 'पत्थर शिल्प', 'बांस और बेंत हस्तशिल्प'],
    rplNote:
      'HCSSC is an NCVET-recognised awarding body, jointly promoted by EPCH, CEPC and NSDC under MSDE.',
    rplNoteHi:
      'HCSSC एक NCVET-मान्यता प्राप्त पुरस्कार निकाय है, जिसे MSDE के अंतर्गत EPCH, CEPC और NSDC द्वारा संयुक्त रूप से बढ़ावा दिया गया है।',
    jobRoles: [],
    status: 'verified',
    source: 'HCSSC / EPCH / CEPC / NSDC under MSDE — NCVET awarding body listing',
    verifiedDate: '2026-08-14',
  },
  Textiles_Garment: {
    councilId: 'TSC',
    subSectors: ['Spinning', 'Weaving', 'Processing', 'Handloom'],
    subSectorsHi: ['कताई', 'बुनाई', 'प्रसंस्करण', 'हथकरघा'],
    rplNote:
      'The Textile Sector Skill Council runs RPL projects across spinning, weaving, processing and handloom.',
    rplNoteHi:
      'वस्त्र क्षेत्र कौशल परिषद कताई, बुनाई, प्रसंस्करण और हथकरघा में RPL परियोजनाएं चलाती है।',
    jobRoles: [{ title: 'Jacquard Weaver — Handloom', titleHi: 'जैकार्ड बुनकर — हथकरघा', nsqf: null }],
    status: 'verified',
    source: 'Textile Sector Skill Council — RPL project scope and job-role listing',
    verifiedDate: '2026-08-14',
  },

  // ── Pending verification pass ──────────────────────────────────────────────
  Agriculture:         { councilId:'ASCI',  subSectors:[], jobRoles:[], status:'pending' },
  Plantations:         { councilId:'ASCI',  subSectors:[], jobRoles:[], status:'pending' },
  Aquaculture_Seafood: { councilId:'ASCI',  subSectors:[], jobRoles:[], status:'pending' },
  Gems_Jewellery:      { councilId:'GJSCI', subSectors:[], jobRoles:[], status:'pending' },
  Construction:        { councilId:'CSDCI', subSectors:[], jobRoles:[], status:'pending' },
  Domestic_Workers:    { councilId:'DWSSC', subSectors:[], jobRoles:[], status:'pending' },
  Transport_Logistics: { councilId:'LSC',   subSectors:[], jobRoles:[], status:'pending' },
  Auto_Components:     { councilId:'ASDC',  subSectors:[], jobRoles:[], status:'pending' },
  Hospitality:         { councilId:'THSC',  subSectors:[], jobRoles:[], status:'pending' },
  Retail_Trade:        { councilId:'RASCI', subSectors:[], jobRoles:[], status:'pending' },
  Security_Services:   { councilId:'SSSDC', subSectors:[], jobRoles:[], status:'pending' },
  Mining:              { councilId:'SCMS',  subSectors:[], jobRoles:[], status:'pending' },
};

// Industries that have any upskilling data at all — drives the dropdown.
export const UPSKILLING_INDUSTRIES = Object.keys(INDUSTRY_UPSKILLING);

export function hasUpskilling(industry) {
  return Boolean(industry && INDUSTRY_UPSKILLING[industry]);
}

// True when an entry was verified longer ago than STALE_AFTER_MONTHS, so the UI
// can soften its claims instead of presenting an out-of-date catalogue as current.
export function isStale(verifiedDate, now = new Date()) {
  if (!verifiedDate) return false;
  const then = new Date(verifiedDate);
  if (Number.isNaN(then.getTime())) return false;
  const months = (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth());
  return months >= STALE_AFTER_MONTHS;
}

// Resolves an industry to its council plus display-relevant trust flags.
// Returns null when the industry has no council, which is a real answer.
export function getUpskilling(industry, now = new Date()) {
  const entry = INDUSTRY_UPSKILLING[industry];
  if (!entry) return null;
  const council = COUNCILS[entry.councilId];
  if (!council) return null;

  const stale = isStale(entry.verifiedDate, now);
  return {
    ...entry,
    council,
    stale,
    // Verified but past the staleness window is treated as pending for display:
    // the mapping still holds, the catalogue may not.
    effectiveStatus: entry.status === 'verified' && !stale ? 'verified' : 'pending',
  };
}
