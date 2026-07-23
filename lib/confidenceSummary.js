// Overall confidence tier + plain-language Summary (EN / HI).

export function overallConfidence({
  dataCoverageLevel,
  verdictConfidence,
  wageFloorConfidence,
  verdict,
}) {
  if (
    dataCoverageLevel === 'high' &&
    verdictConfidence >= 0.85 &&
    wageFloorConfidence === 'verified'
  ) {
    return 'high';
  }
  if (dataCoverageLevel === 'none' || verdictConfidence < 0.55) return 'low';
  if (wageFloorConfidence === 'unverified_generic' && verdict === 'cost_adjusted_down') {
    return 'low';
  }
  if (dataCoverageLevel === 'low' || verdictConfidence < 0.75) return 'low';
  return 'medium';
}

export function buildConfidence({
  dataCoverageLevel,
  verdictConfidence,
  wageFloorConfidence,
  wageFloorSource,
  verdict,
}) {
  return {
    overall: overallConfidence({
      dataCoverageLevel,
      verdictConfidence,
      wageFloorConfidence,
      verdict,
    }),
    wageFloorSource,
  };
}

const INDUSTRY_SUMMARY_EN = {
  IT_Software: 'IT/software',
  Finance_Banking: 'finance and banking',
  Legal_Consulting: 'legal and consulting',
  Ecommerce: 'e-commerce',
  Media_Entertainment: 'media and entertainment',
  Pharmaceuticals: 'pharmaceuticals',
  Healthcare_Private: 'private healthcare',
  Government_PSU: 'government / public-sector',
  Education_Private: 'private education',
  Manufacturing_Heavy: 'heavy manufacturing',
  Mining: 'mining',
  Auto_Components: 'auto components',
  Retail_Trade: 'retail and trade',
  Transport_Logistics: 'transport and logistics',
  Hospitality: 'hospitality',
  Manufacturing_Light: 'light manufacturing',
  Security_Services: 'security services',
  Gems_Jewellery: 'gems and jewellery',
  Construction: 'construction',
  Textiles_Garment: 'garment',
  Pottery_Handicraft: 'pottery and handicraft',
  Aquaculture_Seafood: 'aquaculture and seafood',
  Plantations: 'plantation',
  Brick_Kiln: 'brick kiln',
  Domestic_Workers: 'domestic work',
  Beedi_Manufacturing: 'beedi manufacturing',
  Salt_Farming: 'salt farming',
  Agriculture: 'agriculture',
  Electronics_Assembly: 'electronics assembly',
  Footwear_Leather: 'footwear and leather',
  Fisheries: 'fisheries',
};

const INDUSTRY_SUMMARY_HI = {
  IT_Software: 'आईटी/सॉफ्टवेयर',
  Finance_Banking: 'वित्त और बैंकिंग',
  Legal_Consulting: 'कानूनी और परामर्श',
  Ecommerce: 'ई-कॉमर्स',
  Media_Entertainment: 'मीडिया और मनोरंजन',
  Pharmaceuticals: 'फार्मास्यूटिकल्स',
  Healthcare_Private: 'निजी स्वास्थ्य सेवा',
  Government_PSU: 'सरकारी / सार्वजनिक क्षेत्र',
  Education_Private: 'निजी शिक्षा',
  Manufacturing_Heavy: 'भारी विनिर्माण',
  Mining: 'खनन',
  Auto_Components: 'ऑटो कंपोनेंट्स',
  Retail_Trade: 'खुदरा और व्यापार',
  Transport_Logistics: 'परिवहन और लॉजिस्टिक्स',
  Hospitality: 'आतिथ्य',
  Manufacturing_Light: 'हल्का विनिर्माण',
  Security_Services: 'सुरक्षा सेवा',
  Gems_Jewellery: 'रत्न और आभूषण',
  Construction: 'निर्माण',
  Textiles_Garment: 'परिधान',
  Pottery_Handicraft: 'मिट्टी के बर्तन और हस्तशिल्प',
  Aquaculture_Seafood: 'जलकृषि और समुद्री भोजन',
  Plantations: 'बागान',
  Brick_Kiln: 'ईंट भट्ठा',
  Domestic_Workers: 'घरेलू काम',
  Beedi_Manufacturing: 'बीड़ी निर्माण',
  Salt_Farming: 'नमक खेती',
  Agriculture: 'कृषि',
  Electronics_Assembly: 'इलेक्ट्रॉनिक्स असेंबली',
  Footwear_Leather: 'जूते और चमड़ा',
  Fisheries: 'मत्स्य पालन',
};

const REGION_SUMMARY_EN = {
  Delhi: 'Delhi',
  Maharashtra: 'Maharashtra',
  Karnataka: 'Karnataka',
  Tamil_Nadu: 'Tamil Nadu',
  Telangana: 'Telangana',
  Gujarat: 'Gujarat',
  Haryana: 'Haryana',
  Punjab: 'Punjab',
  Kerala: 'Kerala',
  West_Bengal: 'West Bengal',
  Rajasthan: 'Rajasthan',
  Madhya_Pradesh: 'Madhya Pradesh',
  Uttar_Pradesh: 'Uttar Pradesh',
  Andhra_Pradesh: 'Andhra Pradesh',
  Odisha: 'Odisha',
  Jharkhand: 'Jharkhand',
  Assam: 'Assam',
  Chhattisgarh: 'Chhattisgarh',
  Bihar: 'Bihar',
  Himachal_Pradesh: 'Himachal Pradesh',
  Uttarakhand: 'Uttarakhand',
  Goa: 'Goa',
  Tripura: 'Tripura',
  Meghalaya: 'Meghalaya',
  Manipur: 'Manipur',
  Nagaland: 'Nagaland',
  Mizoram: 'Mizoram',
  Arunachal_Pradesh: 'Arunachal Pradesh',
  Sikkim: 'Sikkim',
  Rural_Bihar: 'rural Bihar',
  Rural_UP: 'rural Uttar Pradesh',
  Rural_Uttar_Pradesh: 'rural Uttar Pradesh',
  Rural_Odisha: 'rural Odisha',
  Rural_Assam: 'rural Assam',
  Rural_MP: 'rural Madhya Pradesh',
  Rural_Madhya_Pradesh: 'rural Madhya Pradesh',
  Rural_Rajasthan: 'rural Rajasthan',
  Rural_West_Bengal: 'rural West Bengal',
  Rural_Jharkhand: 'rural Jharkhand',
};

const REGION_SUMMARY_HI = {
  Delhi: 'दिल्ली',
  Maharashtra: 'महाराष्ट्र',
  Karnataka: 'कर्नाटक',
  Tamil_Nadu: 'तमिलनाडु',
  Telangana: 'तेलंगाना',
  Gujarat: 'गुजरात',
  Haryana: 'हरियाणा',
  Punjab: 'पंजाब',
  Kerala: 'केरल',
  West_Bengal: 'पश्चिम बंगाल',
  Rajasthan: 'राजस्थान',
  Madhya_Pradesh: 'मध्य प्रदेश',
  Uttar_Pradesh: 'उत्तर प्रदेश',
  Andhra_Pradesh: 'आंध्र प्रदेश',
  Odisha: 'ओडिशा',
  Jharkhand: 'झारखंड',
  Assam: 'असम',
  Chhattisgarh: 'छत्तीसगढ़',
  Bihar: 'बिहार',
  Himachal_Pradesh: 'हिमाचल प्रदेश',
  Uttarakhand: 'उत्तराखंड',
  Goa: 'गोवा',
  Tripura: 'त्रिपुरा',
  Meghalaya: 'मेघालय',
  Manipur: 'मणिपुर',
  Nagaland: 'नागालैंड',
  Mizoram: 'मिजोरम',
  Arunachal_Pradesh: 'अरुणाचल प्रदेश',
  Sikkim: 'सिक्किम',
  Rural_Bihar: 'ग्रामीण बिहार',
  Rural_UP: 'ग्रामीण उत्तर प्रदेश',
  Rural_Uttar_Pradesh: 'ग्रामीण उत्तर प्रदेश',
  Rural_Odisha: 'ग्रामीण ओडिशा',
  Rural_Assam: 'ग्रामीण असम',
  Rural_MP: 'ग्रामीण मध्य प्रदेश',
  Rural_Madhya_Pradesh: 'ग्रामीण मध्य प्रदेश',
  Rural_Rajasthan: 'ग्रामीण राजस्थान',
  Rural_West_Bengal: 'ग्रामीण पश्चिम बंगाल',
  Rural_Jharkhand: 'ग्रामीण झारखंड',
};

function humanizeIndustry(industry, lang = 'en') {
  const map = lang === 'hi' ? INDUSTRY_SUMMARY_HI : INDUSTRY_SUMMARY_EN;
  if (map[industry]) return map[industry];
  return String(industry || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toLowerCase());
}

function humanizeRegion(region, lang = 'en') {
  const map = lang === 'hi' ? REGION_SUMMARY_HI : REGION_SUMMARY_EN;
  if (map[region]) return map[region];
  return String(region || '')
    .replace(/^Rural_/, lang === 'hi' ? 'ग्रामीण ' : 'rural ')
    .replace(/_/g, ' ');
}

function fmtInr(n) {
  return Number(n || 0).toLocaleString('en-IN');
}

function confWord(conf, lang) {
  if (lang === 'hi') {
    return { high: 'उच्च', medium: 'मध्यम', low: 'कम' }[conf] || 'मध्यम';
  }
  return { high: 'high', medium: 'medium', low: 'low' }[conf] || 'medium';
}

function verdictContextEn(assessment, gap) {
  const VERDICT_CONTEXT = {
    dignity_crisis:
      'Many workers in this industry and region earn well below both this estimate and the legal minimum — this points to a serious, ongoing gap that needs urgent attention.',
    cost_accurate:
      gap > 0
        ? 'Workers earning at least this amount should be able to cover essential needs like food, housing, healthcare, and family costs.'
        : 'The law already sets a wage floor at or above what we calculate is needed here.',
    false_negative_risk:
      'Wages actually paid in this sector are already well above our estimate, which suggests this number may be a cautious, lower-bound figure.',
    cost_adjusted_down:
      'This particular industry-region combination shows unusual wage data, so we have lower confidence in this number and recommend treating it as approximate.',
  };
  return VERDICT_CONTEXT[assessment] || '';
}

function verdictContextHi(assessment, gap) {
  const VERDICT_CONTEXT = {
    dignity_crisis:
      'इस उद्योग और क्षेत्र में कई कामगार इस अनुमान और कानूनी न्यूनतम दोनों से काफी नीचे कमाते हैं — यह एक गंभीर, जारी अंतर दर्शाता है जिस पर तत्काल ध्यान देने की जरूरत है।',
    cost_accurate:
      gap > 0
        ? 'कम से कम इतना कमाने वाले कामगार भोजन, आवास, स्वास्थ्य सेवा और पारिवारिक खर्च जैसी जरूरी जरूरतें पूरी कर सकेंगे।'
        : 'कानून यहाँ पहले से ही उतना या उससे अधिक वेतन न्यूनतम तय करता है जितना हम आवश्यक मानते हैं।',
    false_negative_risk:
      'इस क्षेत्र में वास्तव में दिए जाने वाले वेतन हमारे अनुमान से काफी ऊपर हैं, इसलिए यह आंकड़ा सतर्क, निचली सीमा वाला अनुमान हो सकता है।',
    cost_adjusted_down:
      'इस उद्योग-क्षेत्र संयोजन के वेतन आंकड़े असामान्य हैं, इसलिए इस संख्या पर हमारा विश्वास कम है और इसे अनुमानित मानना बेहतर है।',
  };
  return VERDICT_CONTEXT[assessment] || '';
}

export function generateSummary(result) {
  const { industry, region } = result.input;
  const hourly = result.dwi.hourly;
  const monthly = result.dwi.monthly;
  const legalMin = result.wages.effectiveMinWage;
  const gap = result.dwi.gap;
  const surplus = result.dwi.surplus;
  const conf = result.confidence?.overall || 'medium';
  const confWordEn = confWord(conf, 'en');

  const industryLabel = humanizeIndustry(industry, 'en');
  const regionLabel = humanizeRegion(region, 'en');

  let s =
    `We estimate with ${confWordEn} confidence that a ${industryLabel} worker in ${regionLabel} ` +
    `should earn about ₹${hourly}/hour (₹${fmtInr(monthly)}/month) to live with dignity. `;

  if (gap > 0) {
    s +=
      `That is about ₹${fmtInr(gap)} more per month than the government-set minimum wage of ₹${fmtInr(legalMin)}/month. `;
  } else if (surplus > 0) {
    s +=
      `The government-set minimum wage of ₹${fmtInr(legalMin)}/month already meets or exceeds this estimate. `;
  } else {
    s +=
      `This matches the government-set minimum wage of ₹${fmtInr(legalMin)}/month. `;
  }

  s += verdictContextEn(result.verdict.assessment, gap) + ' ';

  if (conf !== 'high') {
    const reason =
      result.confidence?.wageFloorSource?.type === 'unverified_generic'
        ? 'the government wage figure we are comparing against is a general reference rather than a rate we have specifically verified for this industry and state'
        : 'there is limited wage data available for this specific industry-region combination';
    s += `We rate this estimate as ${confWordEn} confidence because ${reason}.`;
  }

  return s.trim();
}

export function generateSummaryHi(result) {
  const { industry, region } = result.input;
  const hourly = result.dwi.hourly;
  const monthly = result.dwi.monthly;
  const legalMin = result.wages.effectiveMinWage;
  const gap = result.dwi.gap;
  const surplus = result.dwi.surplus;
  const conf = result.confidence?.overall || 'medium';
  const confWordHi = confWord(conf, 'hi');

  const industryLabel = humanizeIndustry(industry, 'hi');
  const regionLabel = humanizeRegion(region, 'hi');

  let s =
    `हम ${confWordHi} विश्वास के साथ अनुमान लगाते हैं कि ${regionLabel} में एक ${industryLabel} कामगार को गरिमा के साथ जीने के लिए लगभग ₹${hourly}/घंटा (₹${fmtInr(monthly)}/माह) कमाना चाहिए। `;

  if (gap > 0) {
    s +=
      `यह सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह से लगभग ₹${fmtInr(gap)} प्रति माह अधिक है। `;
  } else if (surplus > 0) {
    s +=
      `सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह पहले से ही इस अनुमान के बराबर या उससे अधिक है। `;
  } else {
    s +=
      `यह सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह के बराबर है। `;
  }

  s += verdictContextHi(result.verdict.assessment, gap) + ' ';

  if (conf !== 'high') {
    const reason =
      result.confidence?.wageFloorSource?.type === 'unverified_generic'
        ? 'जिस सरकारी वेतन आंकड़े से हम तुलना कर रहे हैं वह सामान्य संदर्भ है, न कि इस उद्योग और राज्य के लिए हमारे द्वारा विशेष रूप से सत्यापित दर'
        : 'इस विशिष्ट उद्योग-क्षेत्र संयोजन के लिए सीमित वेतन डेटा उपलब्ध है';
    s += `हम इस अनुमान को ${confWordHi} विश्वास का दर्जा देते हैं क्योंकि ${reason}।`;
  }

  return s.trim();
}

export function summaryForLang(result, lang = 'en') {
  return lang === 'hi' ? generateSummaryHi(result) : generateSummary(result);
}
