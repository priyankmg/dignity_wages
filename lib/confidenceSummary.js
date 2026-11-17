// lib/confidenceSummary.js — Plain-language summary + confidence model
// Supports: en · hi · bn · mr · te · ta · gu · kn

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

// ─────────────────────────────────────────────────────────────────────────────
// Industry display names per language
// ─────────────────────────────────────────────────────────────────────────────

const INDUSTRY_NAMES = {
  en: {
    IT_Software:'IT/software', Finance_Banking:'finance and banking',
    Legal_Consulting:'legal and consulting', Ecommerce:'e-commerce',
    Media_Entertainment:'media and entertainment', Pharmaceuticals:'pharmaceuticals',
    Healthcare_Private:'private healthcare', Government_PSU:'government / public-sector',
    Education_Private:'private education', Manufacturing_Heavy:'heavy manufacturing',
    Mining:'mining', Auto_Components:'auto components', Retail_Trade:'retail and trade',
    Transport_Logistics:'transport and logistics', Hospitality:'hospitality',
    Manufacturing_Light:'light manufacturing', Security_Services:'security services',
    Gems_Jewellery:'gems and jewellery', Construction:'construction',
    Textiles_Garment:'garment', Pottery_Handicraft:'pottery and handicraft',
    Aquaculture_Seafood:'aquaculture and seafood', Plantations:'plantation',
    Brick_Kiln:'brick kiln', Domestic_Workers:'domestic work',
    Beedi_Manufacturing:'beedi manufacturing', Salt_Farming:'salt farming',
    Agriculture:'agriculture', Electronics_Assembly:'electronics assembly',
    Footwear_Leather:'footwear and leather', Fisheries:'fisheries',
  },
  hi: {
    IT_Software:'आईटी/सॉफ्टवेयर', Finance_Banking:'वित्त और बैंकिंग',
    Legal_Consulting:'कानूनी और परामर्श', Ecommerce:'ई-कॉमर्स',
    Media_Entertainment:'मीडिया और मनोरंजन', Pharmaceuticals:'फार्मास्यूटिकल्स',
    Healthcare_Private:'निजी स्वास्थ्य सेवा', Government_PSU:'सरकारी / सार्वजनिक क्षेत्र',
    Education_Private:'निजी शिक्षा', Manufacturing_Heavy:'भारी विनिर्माण',
    Mining:'खनन', Auto_Components:'ऑटो कंपोनेंट्स', Retail_Trade:'खुदरा और व्यापार',
    Transport_Logistics:'परिवहन और लॉजिस्टिक्स', Hospitality:'आतिथ्य',
    Manufacturing_Light:'हल्का विनिर्माण', Security_Services:'सुरक्षा सेवा',
    Gems_Jewellery:'रत्न और आभूषण', Construction:'निर्माण',
    Textiles_Garment:'परिधान', Pottery_Handicraft:'मिट्टी के बर्तन और हस्तशिल्प',
    Aquaculture_Seafood:'जलकृषि और समुद्री भोजन', Plantations:'बागान',
    Brick_Kiln:'ईंट भट्ठा', Domestic_Workers:'घरेलू काम',
    Beedi_Manufacturing:'बीड़ी निर्माण', Salt_Farming:'नमक खेती',
    Agriculture:'कृषि', Electronics_Assembly:'इलेक्ट्रॉनिक्स असेंबली',
    Footwear_Leather:'जूते और चमड़ा', Fisheries:'मत्स्य पालन',
  },
  bn: {
    IT_Software:'IT/সফটওয়্যার', Finance_Banking:'অর্থ ও ব্যাংকিং',
    Agriculture:'কৃষি', Construction:'নির্মাণ', Textiles_Garment:'পোশাক',
    Domestic_Workers:'গৃহকর্মী', Brick_Kiln:'ইটভাটা', Beedi_Manufacturing:'বিড়ি নির্মাণ',
    Fisheries:'মৎস্য', Plantations:'বাগান', Salt_Farming:'লবণ চাষ',
  },
  mr: {
    IT_Software:'IT/सॉफ्टवेअर', Finance_Banking:'वित्त आणि बँकिंग',
    Agriculture:'शेती', Construction:'बांधकाम', Textiles_Garment:'वस्त्र',
    Domestic_Workers:'घरकाम', Brick_Kiln:'वीट भट्टी', Fisheries:'मत्स्यपालन',
  },
  te: {
    IT_Software:'IT/సాఫ్ట్‌వేర్', Finance_Banking:'ఆర్థిక మరియు బ్యాంకింగ్',
    Agriculture:'వ్యవసాయం', Construction:'నిర్మాణం', Textiles_Garment:'దుస్తులు',
    Domestic_Workers:'గృహ కార్మికులు', Fisheries:'మత్స్య సంపద',
  },
  ta: {
    IT_Software:'IT/மென்பொருள்', Finance_Banking:'நிதி மற்றும் வங்கி',
    Agriculture:'விவசாயம்', Construction:'கட்டுமானம்', Textiles_Garment:'ஆடை',
    Domestic_Workers:'வீட்டு வேலை', Fisheries:'மீன்பிடி',
  },
  gu: {
    IT_Software:'IT/સોફ્ટવેર', Finance_Banking:'નાણાં અને બૅન્કિંગ',
    Agriculture:'ખેતી', Construction:'બાંધકામ', Textiles_Garment:'વસ્ત્ર',
    Domestic_Workers:'ઘરેલુ કામ', Fisheries:'મત્સ્ય ઉદ્યોગ',
  },
  kn: {
    IT_Software:'IT/ಸಾಫ್ಟ್‌ವೇರ್', Finance_Banking:'ಹಣಕಾಸು ಮತ್ತು ಬ್ಯಾಂಕಿಂಗ್',
    Agriculture:'ಕೃಷಿ', Construction:'ನಿರ್ಮಾಣ', Textiles_Garment:'ಬಟ್ಟೆ',
    Domestic_Workers:'ಮನೆಗೆಲಸ', Fisheries:'ಮೀನುಗಾರಿಕೆ',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Region display names per language
// ─────────────────────────────────────────────────────────────────────────────

const BASE_REGIONS = {
  Delhi:'Delhi', Mumbai:'Mumbai', Bangalore:'Bengaluru', Kolkata:'Kolkata',
  Chennai:'Chennai', Chandigarh:'Chandigarh', Pune:'Pune', Patna:'Patna',
  Hyderabad:'Hyderabad', Kanpur:'Kanpur', Jaipur:'Jaipur',
  Lucknow:'Lucknow', Ahmedabad:'Ahmedabad', Bhopal:'Bhopal',
  Bhubaneswar:'Bhubaneswar', Guwahati:'Guwahati',
  Thiruvananthapuram:'Thiruvananthapuram', Dehradun:'Dehradun',
  Raipur:'Raipur', Ranchi:'Ranchi', Srinagar:'Srinagar',
  Nagpur:'Nagpur', Kochi:'Kochi', Gurgaon:'Gurugram',
  Maharashtra:'Maharashtra', Karnataka:'Karnataka',
  Tamil_Nadu:'Tamil Nadu', Telangana:'Telangana', Gujarat:'Gujarat',
  Haryana:'Haryana', Punjab:'Punjab', Kerala:'Kerala',
  West_Bengal:'West Bengal', Rajasthan:'Rajasthan',
  Madhya_Pradesh:'Madhya Pradesh', Uttar_Pradesh:'Uttar Pradesh',
  Andhra_Pradesh:'Andhra Pradesh', Odisha:'Odisha', Jharkhand:'Jharkhand',
  Assam:'Assam', Chhattisgarh:'Chhattisgarh', Bihar:'Bihar',
  Himachal_Pradesh:'Himachal Pradesh', Uttarakhand:'Uttarakhand',
  Goa:'Goa', Tripura:'Tripura', Meghalaya:'Meghalaya', Manipur:'Manipur',
  Nagaland:'Nagaland', Mizoram:'Mizoram', Arunachal_Pradesh:'Arunachal Pradesh',
  Sikkim:'Sikkim', Rural_Bihar:'rural Bihar', Rural_UP:'rural Uttar Pradesh',
  Rural_Uttar_Pradesh:'rural Uttar Pradesh', Rural_Odisha:'rural Odisha',
  Rural_Assam:'rural Assam', Rural_MP:'rural Madhya Pradesh',
  Rural_Madhya_Pradesh:'rural Madhya Pradesh', Rural_Rajasthan:'rural Rajasthan',
  Rural_West_Bengal:'rural West Bengal', Rural_Jharkhand:'rural Jharkhand',
};

const REGION_NAMES = {
  en: BASE_REGIONS,
  hi: {
    Delhi:'दिल्ली', Mumbai:'मुंबई', Bangalore:'बेंगलुरु', Kolkata:'कोलकाता',
    Chennai:'चेन्नई', Chandigarh:'चंडीगढ़', Pune:'पुणे', Patna:'पटना',
    Hyderabad:'हैदराबाद', Kanpur:'कानपुर', Jaipur:'जयपुर',
    Lucknow:'लखनऊ', Ahmedabad:'अहमदाबाद', Bhopal:'भोपाल',
    Bhubaneswar:'भुवनेश्वर', Guwahati:'गुवाहाटी',
    Thiruvananthapuram:'तिरुवनंतपुरम', Dehradun:'देहरादून',
    Raipur:'रायपुर', Ranchi:'रांची', Srinagar:'श्रीनगर',
    Nagpur:'नागपुर', Kochi:'कोच्चि', Gurgaon:'गुरुग्राम',
    Maharashtra:'महाराष्ट्र', Karnataka:'कर्नाटक',
    Tamil_Nadu:'तमिलनाडु', Telangana:'तेलंगाना', Gujarat:'गुजरात',
    Haryana:'हरियाणा', Punjab:'पंजाब', Kerala:'केरल',
    West_Bengal:'पश्चिम बंगाल', Rajasthan:'राजस्थान',
    Madhya_Pradesh:'मध्य प्रदेश', Uttar_Pradesh:'उत्तर प्रदेश',
    Andhra_Pradesh:'आंध्र प्रदेश', Odisha:'ओडिशा', Jharkhand:'झारखंड',
    Assam:'असम', Chhattisgarh:'छत्तीसगढ़', Bihar:'बिहार',
    Himachal_Pradesh:'हिमाचल प्रदेश', Uttarakhand:'उत्तराखंड', Goa:'गोवा',
    Tripura:'त्रिपुरा', Meghalaya:'मेघालय', Manipur:'मणिपुर',
    Nagaland:'नागालैंड', Mizoram:'मिजोरम', Arunachal_Pradesh:'अरुणाचल प्रदेश',
    Sikkim:'सिक्किम', Rural_Bihar:'ग्रामीण बिहार', Rural_UP:'ग्रामीण उत्तर प्रदेश',
    Rural_Uttar_Pradesh:'ग्रामीण उत्तर प्रदेश', Rural_Odisha:'ग्रामीण ओडिशा',
    Rural_Assam:'ग्रामीण असम', Rural_MP:'ग्रामीण मध्य प्रदेश',
    Rural_Madhya_Pradesh:'ग्रामीण मध्य प्रदेश', Rural_Rajasthan:'ग्रामीण राजस्थान',
    Rural_West_Bengal:'ग्रामीण पश्चिम बंगाल', Rural_Jharkhand:'ग्रामीण झारखंड',
  },
  bn: {
    West_Bengal:'পশ্চিমবঙ্গ', Delhi:'দিল্লি', Maharashtra:'মহারাষ্ট্র',
    Karnataka:'কর্ণাটক', Tamil_Nadu:'তামিলনাড়ু', Telangana:'তেলেঙ্গানা',
    Gujarat:'গুজরাত', Assam:'আসাম', Bihar:'বিহার', Odisha:'ওড়িশা',
    Uttar_Pradesh:'উত্তরপ্রদেশ', Rural_West_Bengal:'গ্রামীণ পশ্চিমবঙ্গ',
    Rural_Bihar:'গ্রামীণ বিহার', Rural_Assam:'গ্রামীণ আসাম',
  },
  mr: {
    Maharashtra:'महाराष्ट्र', Delhi:'दिल्ली', Gujarat:'गुजरात',
    Karnataka:'कर्नाटक', Goa:'गोवा', Madhya_Pradesh:'मध्य प्रदेश',
    Uttar_Pradesh:'उत्तर प्रदेश', Bihar:'बिहार', Rural_MP:'ग्रामीण मध्य प्रदेश',
  },
  te: {
    Telangana:'తెలంగాణ', Andhra_Pradesh:'ఆంధ్రప్రదేశ్', Karnataka:'కర్ణాటక',
    Tamil_Nadu:'తమిళనాడు', Delhi:'ఢిల్లీ', Maharashtra:'మహారాష్ట్ర',
  },
  ta: {
    Tamil_Nadu:'தமிழ்நாடு', Telangana:'తెలంగాణ', Karnataka:'கர்நாடகா',
    Kerala:'கேரளா', Delhi:'டெல்லி', Andhra_Pradesh:'ஆந்திரப்பிரதேசம்',
  },
  gu: {
    Gujarat:'ગુજરાત', Maharashtra:'મહારાષ્ટ્ર', Delhi:'દિલ્હી',
    Rajasthan:'રાજસ્થાન', Madhya_Pradesh:'મધ્ય પ્રદેશ',
  },
  kn: {
    Karnataka:'ಕರ್ನಾಟಕ', Tamil_Nadu:'ತಮಿಳುನಾಡು', Telangana:'ತೆಲಂಗಾಣ',
    Kerala:'ಕೇರಳ', Andhra_Pradesh:'ಆಂಧ್ರಪ್ರದೇಶ', Delhi:'ದಿಲ್ಲಿ',
  },
};

function humanizeIndustry(industry, lang = 'en') {
  const map = INDUSTRY_NAMES[lang] || {};
  const fallback = INDUSTRY_NAMES.en;
  const name = map[industry] ?? fallback[industry];
  if (name) return name;
  return String(industry || '').replace(/_/g, ' ').toLowerCase();
}

function humanizeRegion(region, lang = 'en') {
  const map = REGION_NAMES[lang] || {};
  const fallback = REGION_NAMES.en;
  const name = map[region] ?? fallback[region];
  if (name) return name;
  const prefix = { hi:'ग्रामीण ', bn:'গ্রামীণ ', mr:'ग्रामीण ', te:'గ్రామీణ ', ta:'கிராமப்புற ', gu:'ગ્રામીણ ', kn:'ಗ್ರಾಮೀಣ ' };
  return String(region || '')
    .replace(/^Rural_/, lang !== 'en' ? (prefix[lang] || 'rural ') : 'rural ')
    .replace(/_/g, ' ');
}

function fmtInr(n) {
  return Number(n || 0).toLocaleString('en-IN');
}

// ─────────────────────────────────────────────────────────────────────────────
// Confidence word per language
// ─────────────────────────────────────────────────────────────────────────────

const CONF_WORDS = {
  en: { high:'high', medium:'medium', low:'low' },
  hi: { high:'उच्च', medium:'मध्यम', low:'कम' },
  bn: { high:'উচ্চ', medium:'মাঝারি', low:'কম' },
  mr: { high:'उच्च', medium:'मध्यम', low:'कमी' },
  te: { high:'అధిక', medium:'మధ్యమ', low:'తక్కువ' },
  ta: { high:'அதிக', medium:'நடுத்தர', low:'குறைந்த' },
  gu: { high:'ઉચ્ચ', medium:'મધ્યમ', low:'ઓછો' },
  kn: { high:'ಹೆಚ್ಚಿನ', medium:'ಮಧ್ಯಮ', low:'ಕಡಿಮೆ' },
};

function confWord(conf, lang) {
  return (CONF_WORDS[lang] || CONF_WORDS.en)[conf] || (CONF_WORDS[lang] || CONF_WORDS.en).medium;
}

// ─────────────────────────────────────────────────────────────────────────────
// Verdict context per language
// ─────────────────────────────────────────────────────────────────────────────

const VERDICT_CONTEXT = {
  en: {
    dignity_crisis: 'Many workers in this industry and region earn well below both this estimate and the legal minimum — this points to a serious, ongoing gap that needs urgent attention.',
    cost_accurate_pos: 'Workers earning at least this amount should be able to cover essential needs like food, housing, healthcare, and family costs.',
    cost_accurate_neg: 'The law already sets a wage floor at or above what we calculate is needed here.',
    false_negative_risk: 'Wages actually paid in this sector are already well above our estimate, which suggests this number may be a cautious, lower-bound figure.',
    cost_adjusted_down: 'This particular industry-region combination shows unusual wage data, so we have lower confidence in this number and recommend treating it as approximate.',
  },
  hi: {
    dignity_crisis: 'इस उद्योग और क्षेत्र में कई कामगार इस अनुमान और कानूनी न्यूनतम दोनों से काफी नीचे कमाते हैं — यह एक गंभीर, जारी अंतर दर्शाता है जिस पर तत्काल ध्यान देने की जरूरत है।',
    cost_accurate_pos: 'कम से कम इतना कमाने वाले कामगार भोजन, आवास, स्वास्थ्य सेवा और पारिवारिक खर्च जैसी जरूरी जरूरतें पूरी कर सकेंगे।',
    cost_accurate_neg: 'कानून यहाँ पहले से ही उतना या उससे अधिक वेतन न्यूनतम तय करता है जितना हम आवश्यक मानते हैं।',
    false_negative_risk: 'इस क्षेत्र में वास्तव में दिए जाने वाले वेतन हमारे अनुमान से काफी ऊपर हैं, इसलिए यह आंकड़ा सतर्क, निचली सीमा वाला अनुमान हो सकता है।',
    cost_adjusted_down: 'इस उद्योग-क्षेत्र संयोजन के वेतन आंकड़े असामान्य हैं, इसलिए इस संख्या पर हमारा विश्वास कम है और इसे अनुमानित मानना बेहतर है।',
  },
  bn: {
    dignity_crisis: 'এই শিল্প ও অঞ্চলের অনেক কর্মী এই অনুমান ও আইনি সর্বনিম্ন উভয়ের চেয়ে অনেক কম উপার্জন করেন — এটি একটি গুরুতর ও চলমান ব্যবধান যা জরুরি মনোযোগ দাবি করে।',
    cost_accurate_pos: 'কমপক্ষে এই পরিমাণ উপার্জনকারী কর্মীরা খাদ্য, আবাসন, স্বাস্থ্যসেবা ও পারিবারিক ব্যয়ের মতো প্রয়োজনীয় চাহিদা পূরণ করতে পারবেন।',
    cost_accurate_neg: 'আইন ইতিমধ্যেই এই পরিমাণে বা তার বেশি মজুরি নির্ধারণ করে।',
    false_negative_risk: 'এই খাতে প্রকৃত মজুরি আমাদের অনুমানের চেয়ে বেশি, যা নির্দেশ করে এই সংখ্যাটি একটি সতর্ক নিম্ন-সীমার অনুমান হতে পারে।',
    cost_adjusted_down: 'এই শিল্প-অঞ্চলের মজুরির তথ্য অস্বাভাবিক, তাই এই সংখ্যাটিকে আনুমানিক হিসেবে বিবেচনা করুন।',
  },
  mr: {
    dignity_crisis: 'या उद्योगातील अनेक कामगार या अनुमान आणि कायदेशीर किमान दोन्हीपेक्षा खूप कमी कमावतात — हे एक गंभीर अंतर दर्शवते.',
    cost_accurate_pos: 'किमान इतके कमावणारे कामगार अन्न, निवारा, आरोग्यसेवा आणि कौटुंबिक खर्च पूर्ण करू शकतील.',
    cost_accurate_neg: 'कायदा येथे आधीच आमच्या गणनेइतकाच किंवा त्यापेक्षा जास्त वेतन निश्चित करतो.',
    false_negative_risk: 'या क्षेत्रातील वास्तविक वेतन आमच्या अनुमानापेक्षा जास्त आहे, त्यामुळे ही आकडेवारी सतर्क, खालची-मर्यादा असू शकते.',
    cost_adjusted_down: 'या उद्योग-क्षेत्राच्या संयोजनात असामान्य वेतन डेटा आहे, त्यामुळे ही आकडेवारी अंदाजे मानावी.',
  },
  te: {
    dignity_crisis: 'ఈ పరిశ్రమ మరియు ప్రాంతంలో చాలా మంది కార్మికులు ఈ అంచనా మరియు చట్టపరమైన కనీస వేతనం కంటే చాలా తక్కువ సంపాదిస్తున్నారు.',
    cost_accurate_pos: 'కనీసం ఈ మొత్తం సంపాదించే కార్మికులు ఆహారం, నివాసం, ఆరోగ్య సంరక్షణ మరియు కుటుంబ ఖర్చులను పూర్తి చేయగలరు.',
    cost_accurate_neg: 'చట్టం ఇప్పటికే ఇక్కడ అవసరమైన దానికి సమానమైన లేదా ఎక్కువ వేతనాన్ని నిర్ణయిస్తుంది.',
    false_negative_risk: 'ఈ రంగంలో వాస్తవ వేతనాలు మా అంచనా కంటే ఎక్కువగా ఉన్నాయి.',
    cost_adjusted_down: 'ఈ పరిశ్రమ-ప్రాంత కలయికలో అసాధారణ వేతన డేటా ఉంది, కాబట్టి ఈ సంఖ్యను సుమారుగా భావించండి.',
  },
  ta: {
    dignity_crisis: 'இந்த தொழில் மற்றும் பிராந்தியத்தில் பல தொழிலாளர்கள் இந்த மதிப்பீட்டிற்கும் சட்ட குறைந்தபட்சத்திற்கும் கீழே சம்பாதிக்கின்றனர் — இது அவசர கவனம் தேவைப்படும் தீவிர இடைவெளியைக் காட்டுகிறது.',
    cost_accurate_pos: 'குறைந்தபட்சம் இந்த அளவு சம்பாதிக்கும் தொழிலாளர்கள் உணவு, வீடு, சுகாதாரம் மற்றும் குடும்பச் செலவுகளை ஈடுகட்ட முடியும்.',
    cost_accurate_neg: 'சட்டம் ஏற்கனவே இங்கு தேவையான அளவுக்கு சம்பளம் நிர்ணயித்துள்ளது.',
    false_negative_risk: 'இந்த துறையில் உண்மையான ஊதியங்கள் எங்கள் மதிப்பீட்டை விட அதிகமாக உள்ளன.',
    cost_adjusted_down: 'இந்த தொழில்-பகுதி கலவையில் அசாதாரண ஊதிய தரவு உள்ளது, எனவே இந்த எண்ணை தோராயமாக கருதுங்கள்.',
  },
  gu: {
    dignity_crisis: 'આ ઉદ્યોગ અને ક્ષેત્રમાં ઘણા કામદારો આ અંદાજ અને કાયદાકીય ન્યૂનતમ બંને કરતાં ઘણું ઓછું કમાય છે — આ એક ગંભીર, ચાલુ અંતર દર્શાવે છે.',
    cost_accurate_pos: 'ઓછામાં ઓછી આ રકમ કમાનારા કામદારો ખોરાક, આવાસ, આરોગ્ય સંભાળ અને કૌટુંબિક ખર્ચ પૂર્ણ કરી શકશે.',
    cost_accurate_neg: 'કાયદો અહીં પહેલેથી જ જોઈતા જેટલું વેતન નક્કી કરે છે.',
    false_negative_risk: 'આ ક્ષેત્રમાં વાસ્તવિક વેતન અમારા અંદાજ કરતાં વધારે છે.',
    cost_adjusted_down: 'આ ઉદ્યોગ-ક્ષેત્ર સંયોજનમાં અસામાન્ય વેતન ડેટા છે, તેથી આ આંકડાને આશરે ગણો.',
  },
  kn: {
    dignity_crisis: 'ಈ ಉದ್ಯಮ ಮತ್ತು ಪ್ರದೇಶದ ಅನೇಕ ಕಾರ್ಮಿಕರು ಈ ಅಂದಾಜು ಮತ್ತು ಕಾನೂನು ಕನಿಷ್ಠ ಎರಡಕ್ಕಿಂತ ಕಡಿಮೆ ಗಳಿಸುತ್ತಾರೆ.',
    cost_accurate_pos: 'ಕನಿಷ್ಠ ಈ ಮೊತ್ತ ಗಳಿಸುವ ಕಾರ್ಮಿಕರು ಆಹಾರ, ವಸತಿ, ಆರೋಗ್ಯ ಮತ್ತು ಕುಟುಂಬ ವೆಚ್ಚಗಳನ್ನು ಭರಿಸಬಹುದು.',
    cost_accurate_neg: 'ಕಾನೂನು ಇಲ್ಲಿ ಈಗಾಗಲೇ ಅಗತ್ಯವಾದ ವೇತನ ನಿಗದಿ ಮಾಡಿದೆ.',
    false_negative_risk: 'ಈ ವಲಯದಲ್ಲಿ ನಿಜ ವೇತನಗಳು ನಮ್ಮ ಅಂದಾಜಿಗಿಂತ ಹೆಚ್ಚಿವೆ.',
    cost_adjusted_down: 'ಈ ಉದ್ಯಮ-ಪ್ರದೇಶ ಸಂಯೋಜನೆಯಲ್ಲಿ ಅಸಾಮಾನ್ಯ ವೇತನ ಡೇಟಾ ಇದೆ, ಆದ್ದರಿಂದ ಈ ಸಂಖ್ಯೆಯನ್ನು ಅಂದಾಜು ಎಂದು ಪರಿಗಣಿಸಿ.',
  },
};

function getVerdictContext(assessment, gap, lang) {
  const ctx = VERDICT_CONTEXT[lang] || VERDICT_CONTEXT.en;
  if (assessment === 'dignity_crisis') return ctx.dignity_crisis;
  if (assessment === 'cost_accurate') return gap > 0 ? ctx.cost_accurate_pos : ctx.cost_accurate_neg;
  if (assessment === 'false_negative_risk') return ctx.false_negative_risk;
  if (assessment === 'cost_adjusted_down') return ctx.cost_adjusted_down;
  return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// Low-confidence reason strings per language
// ─────────────────────────────────────────────────────────────────────────────

const LOW_CONF_GENERIC = {
  en: { generic:'the government wage figure we are comparing against is a general reference rather than a rate we have specifically verified for this industry and state', data:'there is limited wage data available for this specific industry-region combination' },
  hi: { generic:'जिस सरकारी वेतन आंकड़े से हम तुलना कर रहे हैं वह सामान्य संदर्भ है, न कि इस उद्योग और राज्य के लिए विशेष रूप से सत्यापित दर', data:'इस विशिष्ट उद्योग-क्षेत्र संयोजन के लिए सीमित वेतन डेटा उपलब्ध है' },
  bn: { generic:'সরকারি মজুরির তথ্য একটি সাধারণ সূত্র, এই শিল্প ও রাজ্যের জন্য বিশেষভাবে যাচাইকৃত নয়', data:'এই শিল্প-অঞ্চলের জন্য সীমিত মজুরির তথ্য পাওয়া যায়' },
  mr: { generic:'तुलना केलेला सरकारी वेतन आकडा सामान्य संदर्भ आहे, या उद्योग व राज्यासाठी विशेषत: सत्यापित नाही', data:'या उद्योग-क्षेत्राच्या संयोजनासाठी मर्यादित वेतन डेटा उपलब्ध आहे' },
  te: { generic:'మేము పోల్చిన ప్రభుత్వ వేతన డేటా సాధారణ సూచన, ఈ పరిశ్రమ మరియు రాష్ట్రానికి నిర్దిష్టంగా ధృవీకరించబడలేదు', data:'ఈ పరిశ్రమ-ప్రాంత కలయికకు పరిమిత వేతన డేటా అందుబాటులో ఉంది' },
  ta: { generic:'நாம் ஒப்பிடும் அரசு ஊதிய தரவு ஒரு பொதுவான குறிப்பு மட்டுமே', data:'இந்த தொழில்-பகுதிக்கு குறைந்த ஊதிய தரவு உள்ளது' },
  gu: { generic:'સરકારી વેતન ડેટા સાધારણ સંદર્ભ છે, ખાસ ઉદ્યોગ-રાજ્ય માટે ચકાસાયેલ નથી', data:'આ ઉદ્યોગ-ક્ષેત્ર માટે મર્યાદિત ડેટા ઉપલબ્ધ છે' },
  kn: { generic:'ಹೋಲಿಕೆ ಮಾಡಿದ ಸರ್ಕಾರಿ ವೇತನ ಡೇಟಾ ಸಾಮಾನ್ಯ ಉಲ್ಲೇಖ, ಈ ಉದ್ಯಮ-ರಾಜ್ಯಕ್ಕೆ ನಿರ್ದಿಷ್ಟವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ', data:'ಈ ಉದ್ಯಮ-ಪ್ರದೇಶ ಸಂಯೋಜನೆಗೆ ಸೀಮಿತ ವೇತನ ಡೇಟಾ ಲಭ್ಯವಿದೆ' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Summary sentence templates per language
// ─────────────────────────────────────────────────────────────────────────────

const SUMMARY_TEMPLATES = {
  bn: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `আমরা ${conf} আস্থা সহ অনুমান করি যে ${region}-এ একজন ${industry} কর্মীকে সম্মানের সাথে বাঁচতে প্রায় ₹${hourly}/ঘণ্টা (₹${monthly}/মাস) উপার্জন করতে হবে। `,
    gap_pos: (gap, min) =>
      `এটি সরকার নির্ধারিত ন্যূনতম মজুরি ₹${min}/মাসের চেয়ে মাসে প্রায় ₹${gap} বেশি। `,
    gap_neg: (min) =>
      `সরকার নির্ধারিত ন্যূনতম মজুরি ₹${min}/মাস এই অনুমান পূরণ করে বা অতিক্রম করে। `,
    gap_eq: (min) =>
      `এটি সরকার নির্ধারিত ন্যূনতম মজুরি ₹${min}/মাসের সমান। `,
    low_conf: (conf, reason) =>
      `আমরা এই অনুমানকে ${conf} আস্থার মূল্যায়ন করি কারণ ${reason}।`,
  },
  mr: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `आम्ही ${conf} विश्वासाने अनुमान करतो की ${region} मधील एका ${industry} कामगाराने गरिमेने जगण्यासाठी दर तास सुमारे ₹${hourly} (₹${monthly}/महिना) कमवावे. `,
    gap_pos: (gap, min) =>
      `हे सरकारने निश्चित केलेल्या किमान वेतन ₹${min}/महिन्यापेक्षा सुमारे ₹${gap} प्रति महिना जास्त आहे. `,
    gap_neg: (min) =>
      `सरकारने निश्चित केलेले किमान वेतन ₹${min}/महिना हे अनुमान पूर्ण करते. `,
    gap_eq: (min) =>
      `हे सरकारने निश्चित केलेल्या किमान वेतन ₹${min}/महिन्याशी जुळते. `,
    low_conf: (conf, reason) =>
      `आम्ही हे अनुमान ${conf} विश्वास असे मूल्यांकन देतो कारण ${reason}.`,
  },
  te: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `${region}లో ${industry} కార్మికుడు గరిమతో జీవించడానికి గంటకు దాదాపు ₹${hourly} (నెలకు ₹${monthly}) సంపాదించాలని మేము ${conf} విశ్వాసంతో అంచనా వేస్తున్నాము. `,
    gap_pos: (gap, min) =>
      `ఇది ప్రభుత్వం నిర్ణయించిన కనిష్ట వేతనం ₹${min}/నెల కంటే నెలకు దాదాపు ₹${gap} ఎక్కువ. `,
    gap_neg: (min) =>
      `ప్రభుత్వం నిర్ణయించిన కనిష్ట వేతనం ₹${min}/నెల ఈ అంచనాను చేరుకుంటుంది లేదా మించిపోతుంది. `,
    gap_eq: (min) =>
      `ఇది ప్రభుత్వం నిర్ణయించిన కనిష్ట వేతనం ₹${min}/నెలకు సమానం. `,
    low_conf: (conf, reason) =>
      `ఈ అంచనాను ${conf} విశ్వాసంగా మేము రేట్ చేస్తున్నాము, ఎందుకంటే ${reason}.`,
  },
  ta: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `${region}-ல் ${industry} தொழிலாளி மாண்புடன் வாழ மணிக்கு சுமார் ₹${hourly} (மாதம் ₹${monthly}) சம்பாதிக்க வேண்டும் என்று ${conf} நம்பிக்கையுடன் மதிப்பிடுகிறோம். `,
    gap_pos: (gap, min) =>
      `இது அரசு நிர்ணயித்த குறைந்தபட்ச ஊதியம் ₹${min}/மாதத்தை விட மாதம் சுமார் ₹${gap} அதிகம். `,
    gap_neg: (min) =>
      `அரசு நிர்ணயித்த குறைந்தபட்ச ஊதியம் ₹${min}/மாதம் இந்த மதிப்பீட்டை பூர்த்தி செய்கிறது. `,
    gap_eq: (min) =>
      `இது அரசு நிர்ணயித்த குறைந்தபட்ச ஊதியம் ₹${min}/மாதத்திற்கு சமம். `,
    low_conf: (conf, reason) =>
      `${reason} என்பதால் இந்த மதிப்பீட்டை ${conf} நம்பிக்கை என மதிப்பிடுகிறோம்.`,
  },
  gu: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `${region}માં ${industry} કામદારે ગૌરવ સાથે જીવવા માટે કલાક દીઠ આશરે ₹${hourly} (₹${monthly}/માસ) કમાવવા જોઈએ એવો અમે ${conf} ભરોસા સાથે અંદાજ કરીએ છીએ. `,
    gap_pos: (gap, min) =>
      `આ સરકારે નક્કી કરેલ ન્યૂનતમ વેતન ₹${min}/માસ કરતાં માસ દીઠ આશરે ₹${gap} વધારે છે. `,
    gap_neg: (min) =>
      `સરકારે નક્કી કરેલ ન્યૂનતમ વેતન ₹${min}/માસ આ અંદાજ પૂર્ણ કરે છે. `,
    gap_eq: (min) =>
      `આ સરકારે નક્કી કરેલ ન્યૂનતમ વેતન ₹${min}/માસ જેટલું છે. `,
    low_conf: (conf, reason) =>
      `${reason} હોવાથી અમે આ અંદાજને ${conf} ભરોસા ગણીએ છીએ.`,
  },
  kn: {
    estimate: (conf, industry, region, hourly, monthly) =>
      `${region}ನಲ್ಲಿ ${industry} ಕಾರ್ಮಿಕರು ಘನತೆಯಿಂದ ಬದುಕಲು ಗಂಟೆಗೆ ಸುಮಾರು ₹${hourly} (₹${monthly}/ತಿಂಗಳು) ಗಳಿಸಬೇಕು ಎಂದು ${conf} ವಿಶ್ವಾಸದಿಂದ ಅಂದಾಜಿಸುತ್ತೇವೆ. `,
    gap_pos: (gap, min) =>
      `ಇದು ಸರ್ಕಾರ ನಿಗದಿಪಡಿಸಿದ ಕನಿಷ್ಠ ವೇತನ ₹${min}/ತಿಂಗಳಿಗಿಂತ ತಿಂಗಳಿಗೆ ಸುಮಾರು ₹${gap} ಹೆಚ್ಚು. `,
    gap_neg: (min) =>
      `ಸರ್ಕಾರ ನಿಗದಿಪಡಿಸಿದ ಕನಿಷ್ಠ ವೇತನ ₹${min}/ತಿಂಗಳು ಈ ಅಂದಾಜನ್ನು ಪೂರೈಸುತ್ತದೆ. `,
    gap_eq: (min) =>
      `ಇದು ಸರ್ಕಾರ ನಿಗದಿಪಡಿಸಿದ ಕನಿಷ್ಠ ವೇತನ ₹${min}/ತಿಂಗಳಿಗೆ ಸಮನಾಗಿದೆ. `,
    low_conf: (conf, reason) =>
      `${reason} ಆದ್ದರಿಂದ ಈ ಅಂದಾಜನ್ನು ${conf} ವಿಶ್ವಾಸ ಎಂದು ಮೌಲ್ಯಮಾಪನ ಮಾಡುತ್ತೇವೆ.`,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// English and Hindi generators (unchanged from original)
// ─────────────────────────────────────────────────────────────────────────────

export function generateSummary(result) {
  const { industry, region } = result.input;
  const hourly = result.dwi.hourly;
  const monthly = result.dwi.monthly;
  const legalMin = result.wages.effectiveMinWage;
  const gap = result.dwi.gap;
  const surplus = result.dwi.surplus;
  const conf = result.confidence?.overall || 'medium';

  const industryLabel = humanizeIndustry(industry, 'en');
  const regionLabel = humanizeRegion(region, 'en');

  let s =
    `We estimate with ${confWord(conf, 'en')} confidence that a ${industryLabel} worker in ${regionLabel} ` +
    `should earn about ₹${hourly}/hour (₹${fmtInr(monthly)}/month) to live with dignity. `;

  if (gap > 0) {
    s += `That is about ₹${fmtInr(gap)} more per month than the government-set minimum wage of ₹${fmtInr(legalMin)}/month. `;
  } else if (surplus > 0) {
    s += `The government-set minimum wage of ₹${fmtInr(legalMin)}/month already meets or exceeds this estimate. `;
  } else {
    s += `This matches the government-set minimum wage of ₹${fmtInr(legalMin)}/month. `;
  }

  s += getVerdictContext(result.verdict.assessment, gap, 'en') + ' ';

  if (conf !== 'high') {
    const isGeneric = result.confidence?.wageFloorSource?.type === 'unverified_generic';
    const reason = isGeneric
      ? LOW_CONF_GENERIC.en.generic
      : LOW_CONF_GENERIC.en.data;
    s += `We rate this estimate as ${confWord(conf, 'en')} confidence because ${reason}.`;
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

  const industryLabel = humanizeIndustry(industry, 'hi');
  const regionLabel = humanizeRegion(region, 'hi');

  let s =
    `हम ${confWord(conf, 'hi')} विश्वास के साथ अनुमान लगाते हैं कि ${regionLabel} में एक ${industryLabel} कामगार को गरिमा के साथ जीने के लिए लगभग ₹${hourly}/घंटा (₹${fmtInr(monthly)}/माह) कमाना चाहिए। `;

  if (gap > 0) {
    s += `यह सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह से लगभग ₹${fmtInr(gap)} प्रति माह अधिक है। `;
  } else if (surplus > 0) {
    s += `सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह पहले से ही इस अनुमान के बराबर या उससे अधिक है। `;
  } else {
    s += `यह सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह के बराबर है। `;
  }

  s += getVerdictContext(result.verdict.assessment, gap, 'hi') + ' ';

  if (conf !== 'high') {
    const isGeneric = result.confidence?.wageFloorSource?.type === 'unverified_generic';
    const reason = isGeneric
      ? LOW_CONF_GENERIC.hi.generic
      : LOW_CONF_GENERIC.hi.data;
    s += `हम इस अनुमान को ${confWord(conf, 'hi')} विश्वास का दर्जा देते हैं क्योंकि ${reason}।`;
  }

  return s.trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// Generic generator for bn · mr · te · ta · gu · kn
// ─────────────────────────────────────────────────────────────────────────────

function generateSummaryGeneric(result, lang) {
  const { industry, region } = result.input;
  const hourly = result.dwi.hourly;
  const monthly = result.dwi.monthly;
  const legalMin = result.wages.effectiveMinWage;
  const gap = result.dwi.gap;
  const surplus = result.dwi.surplus;
  const conf = result.confidence?.overall || 'medium';

  const industryLabel = humanizeIndustry(industry, lang);
  const regionLabel = humanizeRegion(region, lang);
  const cw = confWord(conf, lang);
  const tpl = SUMMARY_TEMPLATES[lang];

  let s = tpl.estimate(cw, industryLabel, regionLabel, hourly, fmtInr(monthly));

  if (gap > 0) {
    s += tpl.gap_pos(fmtInr(gap), fmtInr(legalMin));
  } else if (surplus > 0) {
    s += tpl.gap_neg(fmtInr(legalMin));
  } else {
    s += tpl.gap_eq(fmtInr(legalMin));
  }

  s += getVerdictContext(result.verdict.assessment, gap, lang) + ' ';

  if (conf !== 'high') {
    const lcg = LOW_CONF_GENERIC[lang] || LOW_CONF_GENERIC.en;
    const isGeneric = result.confidence?.wageFloorSource?.type === 'unverified_generic';
    const reason = isGeneric ? lcg.generic : lcg.data;
    s += tpl.low_conf(cw, reason);
  }

  return s.trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// Public dispatch
// ─────────────────────────────────────────────────────────────────────────────

export function summaryForLang(result, lang = 'en') {
  if (lang === 'en') return generateSummary(result);
  if (lang === 'hi') return generateSummaryHi(result);
  if (SUMMARY_TEMPLATES[lang]) return generateSummaryGeneric(result, lang);
  return generateSummary(result); // fallback
}
