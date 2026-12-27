// lib/confidenceSummary.js — Plain-language summary + confidence model
// Supports: en · hi · bn · mr · te · ta · gu · kn

import { STATES_IN } from './locations.js';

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
    IT_Software: "आईटी / सॉफ्टवेयर",
    Finance_Banking: "वित्त और बैंकिंग",
    Legal_Consulting: "कानूनी और परामर्श",
    Ecommerce: "ई-कॉमर्स",
    Media_Entertainment: "मीडिया और मनोरंजन",
    Pharmaceuticals: "फार्मास्यूटिकल्स",
    Healthcare_Private: "स्वास्थ्य सेवा (निजी)",
    Government_PSU: "सरकार / सार्वजनिक क्षेत्र",
    Education_Private: "शिक्षा (निजी)",
    Manufacturing_Heavy: "विनिर्माण (भारी)",
    Mining: "खनन",
    Retail_Trade: "खुदरा और व्यापार",
    Transport_Logistics: "परिवहन और लॉजिस्टिक्स",
    Hospitality: "आतिथ्य",
    Manufacturing_Light: "विनिर्माण (हल्का)",
    Construction: "निर्माण",
    Textiles_Garment: "वस्त्र और परिधान",
    Pottery_Handicraft: "मिट्टी के बर्तन और हस्तशिल्प",
    Aquaculture_Seafood: "जलकृषि और समुद्री भोजन",
    Domestic_Workers: "घरेलू कामगार",
    Brick_Kiln: "ईंट भट्ठा",
    Salt_Farming: "नमक खेती",
    Beedi_Manufacturing: "बीड़ी निर्माण",
    Gems_Jewellery: "रत्न और आभूषण",
    Security_Services: "सुरक्षा सेवाएं",
    Auto_Components: "ऑटो कंपोनेंट्स",
    Agriculture: "कृषि",
    Plantations: "बागान",
    Electronics_Assembly: "इलेक्ट्रॉनिक्स असेंबली",
    Footwear_Leather: "जूते और चमड़ा",
    Fisheries: "मत्स्य पालन",
  },
  bn: {
    IT_Software: "আইটি / সফটওয়্যার",
    Finance_Banking: "অর্থ ও ব্যাংকিং",
    Legal_Consulting: "আইন ও পরামর্শ",
    Ecommerce: "ই-কমার্স",
    Media_Entertainment: "মিডিয়া ও বিনোদন",
    Pharmaceuticals: "ফার্মাসিউটিক্যালস",
    Healthcare_Private: "স্বাস্থ্যসেবা (বেসরকারি)",
    Government_PSU: "সরকার / সরকারি খাত",
    Education_Private: "শিক্ষা (বেসরকারি)",
    Manufacturing_Heavy: "উৎপাদন (ভারী)",
    Mining: "খনন",
    Retail_Trade: "খুচরা ও বাণিজ্য",
    Transport_Logistics: "পরিবহন ও লজিস্টিকস",
    Hospitality: "আতিথেয়তা",
    Manufacturing_Light: "উৎপাদন (হালকা)",
    Construction: "নির্মাণ",
    Textiles_Garment: "বস্ত্র ও পোশাক",
    Pottery_Handicraft: "মৃৎশিল্প ও হস্তশিল্প",
    Aquaculture_Seafood: "মৎস্যচাষ ও সামুদ্রিক খাদ্য",
    Domestic_Workers: "গৃহকর্মী",
    Brick_Kiln: "ইটভাটা",
    Salt_Farming: "লবণ চাষ",
    Beedi_Manufacturing: "বিড়ি নির্মাণ",
    Gems_Jewellery: "রত্ন ও অলংকার",
    Security_Services: "নিরাপত্তা পরিষেবা",
    Auto_Components: "অটো কম্পোনেন্ট",
    Agriculture: "কৃষি",
    Plantations: "বাগান",
    Electronics_Assembly: "ইলেকট্রনিক্স অ্যাসেম্বলি",
    Footwear_Leather: "জুতো ও চামড়া",
    Fisheries: "মৎস্য",
  },
  mr: {
    IT_Software: "आयटी / सॉफ्टवेअर",
    Finance_Banking: "वित्त आणि बँकिंग",
    Legal_Consulting: "कायदा आणि सल्ला",
    Ecommerce: "ई-कॉमर्स",
    Media_Entertainment: "मीडिया आणि मनोरंजन",
    Pharmaceuticals: "फार्मास्युटिकल्स",
    Healthcare_Private: "आरोग्य सेवा (खाजगी)",
    Government_PSU: "सरकार / सार्वजनिक क्षेत्र",
    Education_Private: "शिक्षण (खाजगी)",
    Manufacturing_Heavy: "उत्पादन (जड)",
    Mining: "खनन",
    Retail_Trade: "किरकोळ आणि व्यापार",
    Transport_Logistics: "परिवहन आणि लॉजिस्टिक्स",
    Hospitality: "आतिथ्य",
    Manufacturing_Light: "उत्पादन (हलके)",
    Construction: "बांधकाम",
    Textiles_Garment: "वस्त्र आणि परिधान",
    Pottery_Handicraft: "मातीची भांडी आणि हस्तकला",
    Aquaculture_Seafood: "जलसंवर्धन आणि सागरी अन्न",
    Domestic_Workers: "घरकामगार",
    Brick_Kiln: "वीट भट्टी",
    Salt_Farming: "मीठ शेती",
    Beedi_Manufacturing: "बीडी निर्मिती",
    Gems_Jewellery: "रत्ने आणि दागिने",
    Security_Services: "सुरक्षा सेवा",
    Auto_Components: "ऑटो कंपोनेंट्स",
    Agriculture: "शेती",
    Plantations: "बागा",
    Electronics_Assembly: "इलेक्ट्रॉनिक्स असेंब्ली",
    Footwear_Leather: "बुट आणि चामडे",
    Fisheries: "मत्स्यपालन",
  },
  te: {
    IT_Software: "ఐటీ / సాఫ్ట్‌వేర్",
    Finance_Banking: "ఆర్థిక మరియు బ్యాంకింగ్",
    Legal_Consulting: "న్యాయ మరియు సలహా",
    Ecommerce: "ఈ-కామర్స్",
    Media_Entertainment: "మీడియా మరియు వినోదం",
    Pharmaceuticals: "ఫార్మాస్యూటికల్స్",
    Healthcare_Private: "ఆరోగ్య సేవ (ప్రైవేట్)",
    Government_PSU: "ప్రభుత్వం / ప్రభుత్వ రంగం",
    Education_Private: "విద్య (ప్రైవేట్)",
    Manufacturing_Heavy: "తయారీ (భారీ)",
    Mining: "గనులు",
    Retail_Trade: "రిటైల్ మరియు వాణిజ్యం",
    Transport_Logistics: "రవాణా మరియు లాజిస్టిక్స్",
    Hospitality: "ఆతిథ్యం",
    Manufacturing_Light: "తయారీ (తేలిక)",
    Construction: "నిర్మాణం",
    Textiles_Garment: "వస్త్రాలు మరియు దుస్తులు",
    Pottery_Handicraft: "కుమ్మరి మరియు చేతిపనులు",
    Aquaculture_Seafood: "ఆక్వాకల్చర్ మరియు సముద్ర ఆహారం",
    Domestic_Workers: "గృహ కార్మికులు",
    Brick_Kiln: "ఇటుక కొలిమి",
    Salt_Farming: "ఉప్పు వ్యవసాయం",
    Beedi_Manufacturing: "బీడీ తయారీ",
    Gems_Jewellery: "రత్నాలు మరియు ఆభరణాలు",
    Security_Services: "భద్రతా సేవలు",
    Auto_Components: "ఆటో కాంపోనెంట్స్",
    Agriculture: "వ్యవసాయం",
    Plantations: "తోటలు",
    Electronics_Assembly: "ఎలక్ట్రానిక్స్ అసెంబ్లీ",
    Footwear_Leather: "పాదరక్షలు మరియు తోలు",
    Fisheries: "మత్స్య సంపద",
  },
  ta: {
    IT_Software: "ஐடி / மென்பொருள்",
    Finance_Banking: "நிதி மற்றும் வங்கி",
    Legal_Consulting: "சட்டம் மற்றும் ஆலோசனை",
    Ecommerce: "இ-காமர்ஸ்",
    Media_Entertainment: "ஊடகம் மற்றும் பொழுதுபோக்கு",
    Pharmaceuticals: "மருந்துத் துறை",
    Healthcare_Private: "சுகாதாரம் (தனியார்)",
    Government_PSU: "அரசு / பொதுத்துறை",
    Education_Private: "கல்வி (தனியார்)",
    Manufacturing_Heavy: "உற்பத்தி (கனமான)",
    Mining: "சுரங்கம்",
    Retail_Trade: "சில்லறை மற்றும் வர்த்தகம்",
    Transport_Logistics: "போக்குவரத்து மற்றும் தளவாடம்",
    Hospitality: "விருந்தோம்பல்",
    Manufacturing_Light: "உற்பத்தி (இலகு)",
    Construction: "கட்டுமானம்",
    Textiles_Garment: "ஆடை மற்றும் ஜவுளி",
    Pottery_Handicraft: "மட்பாண்டம் மற்றும் கைவினை",
    Aquaculture_Seafood: "நீர்வாழ் வளர்ப்பு மற்றும் கடல் உணவு",
    Domestic_Workers: "வீட்டுத் தொழிலாளர்கள்",
    Brick_Kiln: "செங்கல் சூளை",
    Salt_Farming: "உப்பு விவசாயம்",
    Beedi_Manufacturing: "பீடி உற்பத்தி",
    Gems_Jewellery: "ரத்தினம் மற்றும் நகை",
    Security_Services: "பாதுகாப்பு சேவைகள்",
    Auto_Components: "ஆட்டோ கூறுகள்",
    Agriculture: "விவசாயம்",
    Plantations: "தோட்டங்கள்",
    Electronics_Assembly: "எலக்ட்ரானிக்ஸ் அசெம்பிளி",
    Footwear_Leather: "காலணி மற்றும் தோல்",
    Fisheries: "மீன்பிடி",
  },
  gu: {
    IT_Software: "આઇટી / સોફ્ટવેર",
    Finance_Banking: "નાણાં અને બૅન્કિંગ",
    Legal_Consulting: "કાનૂની અને સલાહ",
    Ecommerce: "ઈ-કોમર્સ",
    Media_Entertainment: "મીડિયા અને મનોરંજન",
    Pharmaceuticals: "ફાર્માસ્યુટિકલ્સ",
    Healthcare_Private: "આરોગ્ય સેવા (ખાનગી)",
    Government_PSU: "સરકાર / જાહેર ક્ષેત્ર",
    Education_Private: "શિક્ષણ (ખાનગી)",
    Manufacturing_Heavy: "ઉત્પાદન (ભારે)",
    Mining: "ખાણકામ",
    Retail_Trade: "રિટેલ અને વેપાર",
    Transport_Logistics: "પરિવહન અને લોજિસ્ટિક્સ",
    Hospitality: "આતિથ્ય",
    Manufacturing_Light: "ઉત્પાદન (હળવું)",
    Construction: "બાંધકામ",
    Textiles_Garment: "વસ્ત્ર અને પોશાક",
    Pottery_Handicraft: "માટીના વાસણ અને હસ્તકલા",
    Aquaculture_Seafood: "જળકૃષિ અને સમુદ્રી ખોરાક",
    Domestic_Workers: "ઘરેલુ કામદાર",
    Brick_Kiln: "ઈંટ ભઠ્ઠી",
    Salt_Farming: "મીઠું ખેતી",
    Beedi_Manufacturing: "બીડી ઉત્પાદન",
    Gems_Jewellery: "રત્ન અને આભૂષણ",
    Security_Services: "સુરક્ષા સેવાઓ",
    Auto_Components: "ઓટો કમ્પોનન્ટ્સ",
    Agriculture: "ખેતી",
    Plantations: "વાડીઓ",
    Electronics_Assembly: "ઈલેક્ટ્રોનિક્સ એસેમ્બલી",
    Footwear_Leather: "જૂતા અને ચામડું",
    Fisheries: "મત્સ્ય ઉદ્યોગ",
  },
  kn: {
    IT_Software: "ಐಟಿ / ಸಾಫ್ಟ್‌ವೇರ್",
    Finance_Banking: "ಹಣಕಾಸು ಮತ್ತು ಬ್ಯಾಂಕಿಂಗ್",
    Legal_Consulting: "ಕಾನೂನು ಮತ್ತು ಸಲಹೆ",
    Ecommerce: "ಇ-ಕಾಮರ್ಸ್",
    Media_Entertainment: "ಮಾಧ್ಯಮ ಮತ್ತು ಮನರಂಜನೆ",
    Pharmaceuticals: "ಫಾರ್ಮಾಸ್ಯುಟಿಕಲ್ಸ್",
    Healthcare_Private: "ಆರೋಗ್ಯ ಸೇವೆ (ಖಾಸಗಿ)",
    Government_PSU: "ಸರ್ಕಾರ / ಸಾರ್ವಜನಿಕ ವಲಯ",
    Education_Private: "ಶಿಕ್ಷಣ (ಖಾಸಗಿ)",
    Manufacturing_Heavy: "ತಯಾರಿಕೆ (ಭಾರೀ)",
    Mining: "ಗಣಿಗಾರಿಕೆ",
    Retail_Trade: "ಚಿಲ್ಲರೆ ಮತ್ತು ವ್ಯಾಪಾರ",
    Transport_Logistics: "ಸಾರಿಗೆ ಮತ್ತು ಲಾಜಿಸ್ಟಿಕ್ಸ್",
    Hospitality: "ಆತಿಥ್ಯ",
    Manufacturing_Light: "ತಯಾರಿಕೆ (ಹಗುರ)",
    Construction: "ನಿರ್ಮಾಣ",
    Textiles_Garment: "ವಸ್ತ್ರ ಮತ್ತು ಉಡುಪು",
    Pottery_Handicraft: "ಮಣ್ಣಿನ ಪಾತ್ರೆ ಮತ್ತು ಕರಕುಶಲ",
    Aquaculture_Seafood: "ಜಲಕೃಷಿ ಮತ್ತು ಸಮುದ್ರ ಆಹಾರ",
    Domestic_Workers: "ಗೃಹ ಕಾರ್ಮಿಕರು",
    Brick_Kiln: "ಇಟ್ಟಿಗೆ ಕುಲುಮೆ",
    Salt_Farming: "ಉಪ್ಪು ಕೃಷಿ",
    Beedi_Manufacturing: "ಬೀಡಿ ತಯಾರಿಕೆ",
    Gems_Jewellery: "ರತ್ನ ಮತ್ತು ಆಭರಣ",
    Security_Services: "ಭದ್ರತಾ ಸೇವೆಗಳು",
    Auto_Components: "ಆಟೋ ಘಟಕಗಳು",
    Agriculture: "ಕೃಷಿ",
    Plantations: "ತೋಟಗಳು",
    Electronics_Assembly: "ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ಅಸೆಂಬ್ಲಿ",
    Footwear_Leather: "ಪಾದರಕ್ಷೆ ಮತ್ತು ಚರ್ಮ",
    Fisheries: "ಮೀನುಗಾರಿಕೆ",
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
  Nagpur:'Nagpur', Nashik:'Nashik', Kochi:'Kochi', Gurgaon:'Gurugram',
  Coimbatore:'Coimbatore', Surat:'Surat', Noida:'Noida', Indore:'Indore', Agra:'Agra', Vijayawada:'Vijayawada', Tiruppur:'Tiruppur', Erode:'Erode', Karur:'Karur', Madurai:'Madurai', Ambur:'Ambur', Sivakasi:'Sivakasi', Bhadohi:'Bhadohi', Varanasi:'Varanasi', Moradabad:'Moradabad', Ludhiana:'Ludhiana', Panipat:'Panipat', Vapi:'Vapi', Ichalkaranji:'Ichalkaranji',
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
    Delhi: "दिल्ली",
    Mumbai: "मुंबई",
    Bangalore: "बेंगलुरु",
    Kolkata: "कोलकाता",
    Chennai: "चेन्नई",
    Chandigarh: "चंडीगढ़",
    Pune: "पुणे",
    Patna: "पटना",
    Hyderabad: "हैदराबाद",
    Kanpur: "कानपुर",
    Jaipur: "जयपुर",
    Lucknow: "लखनऊ",
    Ahmedabad: "अहमदाबाद",
    Bhopal: "भोपाल",
    Bhubaneswar: "भुवनेश्वर",
    Guwahati: "गुवाहाटी",
    Thiruvananthapuram: "तिरुवनंतपुरम",
    Dehradun: "देहरादून",
    Raipur: "रायपुर",
    Ranchi: "रांची",
    Srinagar: "श्रीनगर",
    Nagpur: "नागपुर",
    Nashik: "नासिक",
    Kochi: "कोच्चि",
    Gurgaon: "गुरुग्राम",
    Coimbatore: "कोयंबटूर", Surat: "सूरत", Noida: "नोएडा", Indore: "इंदौर",
    Agra: "आगरा", Vijayawada: "विजयवाड़ा", Tiruppur: "तिरुपूर", Erode: "इरोड", Karur: "करूर",
    Madurai: "मदुरै", Ambur: "अम्बूर", Sivakasi: "शिवकाशी", Bhadohi: "भदोही", Varanasi: "वाराणसी",
    Moradabad: "मुरादाबाद", Ludhiana: "लुधियाना", Panipat: "पानीपत", Vapi: "वापी", Ichalkaranji: "इचलकरंजी",
    Maharashtra: "महाराष्ट्र",
    Karnataka: "कर्नाटक",
    Tamil_Nadu: "तमिल नाडु",
    Telangana: "तेलंगाना",
    Gujarat: "गुजरात",
    Haryana: "हरियाणा",
    Punjab: "पंजाब",
    Kerala: "केरल",
    Andhra_Pradesh: "आंध्र प्रदेश",
    West_Bengal: "पश्चिम बंगाल",
    Rajasthan: "राजस्थान",
    Uttar_Pradesh: "उत्तर प्रदेश",
    Madhya_Pradesh: "मध्य प्रदेश",
    Bihar: "बिहार",
    Odisha: "ओडिशा",
    Assam: "असम",
    Jharkhand: "झारखंड",
    Chhattisgarh: "छत्तीसगढ़",
    Uttarakhand: "उत्तराखंड",
    Goa: "गोवा",
    Himachal_Pradesh: "हिमाचल प्रदेश",
    Tripura: "त्रिपुरा",
    Meghalaya: "मेघालय",
    Manipur: "मणिपुर",
    Nagaland: "नागालैंड",
    Mizoram: "मिज़ोरम",
    Arunachal_Pradesh: "अरुणाचल प्रदेश",
    Sikkim: "सिक्किम",
    Jammu_Kashmir: "जम्मू और कश्मीर",
    Ladakh: "लद्दाख",
    Puducherry: "पुडुचेरी",
    Andaman_Nicobar: "अंडमान और निकोबार",
    Rural_UP: "ग्रामीण उत्तर प्रदेश",
    Rural_Bihar: "ग्रामीण बिहार",
    Rural_Rajasthan: "ग्रामीण राजस्थान",
    Rural_MP: "ग्रामीण मध्य प्रदेश",
    Rural_Odisha: "ग्रामीण ओडिशा",
    Rural_Assam: "ग्रामीण असम",
    Rural_WB: "ग्रामीण पश्चिम बंगाल",
    Rural_Jharkhand: "ग्रामीण झारखंड",
    Rural_Maharashtra: "ग्रामीण महाराष्ट्र",
    Rural_Karnataka: "ग्रामीण कर्नाटक",
    Rural_AP: "ग्रामीण आंध्र प्रदेश",
    Rural_TN: "ग्रामीण तमिल नाडु",
    Rural_Gujarat: "ग्रामीण गुजरात (कच्छ)",
    Rural_Uttar_Pradesh: "ग्रामीण उत्तर प्रदेश",
    Rural_Madhya_Pradesh: "ग्रामीण मध्य प्रदेश",
    Rural_West_Bengal: "ग्रामीण पश्चिम बंगाल",
  },
  bn: {
    Delhi: "দিল্লি",
    Mumbai: "মুম্বাই",
    Bangalore: "বেঙ্গালুরু",
    Kolkata: "কলকাতা",
    Chennai: "চেন্নাই",
    Chandigarh: "চণ্ডীগড়",
    Pune: "পুণে",
    Patna: "পাটনা",
    Hyderabad: "হায়দরাবাদ",
    Kanpur: "কানপুর",
    Jaipur: "জয়পুর",
    Lucknow: "লখনউ",
    Ahmedabad: "আহমেদাবাদ",
    Bhopal: "ভোপাল",
    Bhubaneswar: "ভুবনেশ্বর",
    Guwahati: "গুয়াহাটি",
    Thiruvananthapuram: "তিরুবনন্তপুরম",
    Dehradun: "দেহরাদুন",
    Raipur: "রায়পুর",
    Ranchi: "রাঁচি",
    Srinagar: "শ্রীনগর",
    Nagpur: "নাগপুর",
    Kochi: "কোচি",
    Gurgaon: "গুরুগ্রাম",
    Nashik: "নাসিক", Coimbatore: "কোয়েম্বাটুর", Surat: "সুরাট", Noida: "নয়ডা", Indore: "ইন্দোর",
    Agra: "আগ্রা", Vijayawada: "বিজয়ওয়াড়া", Tiruppur: "তিরুপ্পুর", Erode: "ইরোড", Karur: "কারুর",
    Madurai: "মাদুরাই", Ambur: "আম্বর", Sivakasi: "শিবকাশী", Bhadohi: "ভদোহী", Varanasi: "বারাণসী",
    Moradabad: "মুরাদাবাদ", Ludhiana: "লুধিয়ানা", Panipat: "পানিপথ", Vapi: "ভাপি", Ichalkaranji: "ইচলকরঞ্জি",
    Maharashtra: "মহারাষ্ট্র",
    Karnataka: "কর্ণাটক",
    Tamil_Nadu: "তামিলনাড়ু",
    Telangana: "তেলেঙ্গানা",
    Gujarat: "গুজরাত",
    Haryana: "হরিয়ানা",
    Punjab: "পাঞ্জাব",
    Kerala: "কেরল",
    Andhra_Pradesh: "অন্ধ্রপ্রদেশ",
    West_Bengal: "পশ্চিমবঙ্গ",
    Rajasthan: "রাজস্থান",
    Uttar_Pradesh: "উত্তরপ্রদেশ",
    Madhya_Pradesh: "মধ্যপ্রদেশ",
    Bihar: "বিহার",
    Odisha: "ওড়িশা",
    Assam: "আসাম",
    Jharkhand: "ঝাড়খণ্ড",
    Chhattisgarh: "ছত্তিশগড়",
    Uttarakhand: "উত্তরাখণ্ড",
    Goa: "গোয়া",
    Himachal_Pradesh: "হিমাচল প্রদেশ",
    Tripura: "ত্রিপুরা",
    Meghalaya: "মেঘালয়",
    Manipur: "মণিপুর",
    Nagaland: "নাগাল্যান্ড",
    Mizoram: "মিজোরাম",
    Arunachal_Pradesh: "অরুণাচল প্রদেশ",
    Sikkim: "সিক্কিম",
    Jammu_Kashmir: "জম্মু ও কাশ্মীর",
    Ladakh: "লাদাখ",
    Puducherry: "পুদুচেরি",
    Andaman_Nicobar: "আন্দামান ও নিকোবর",
    Rural_UP: "গ্রামীণ উত্তরপ্রদেশ",
    Rural_Bihar: "গ্রামীণ বিহার",
    Rural_Rajasthan: "গ্রামীণ রাজস্থান",
    Rural_MP: "গ্রামীণ মধ্যপ্রদেশ",
    Rural_Odisha: "গ্রামীণ ওড়িশা",
    Rural_Assam: "গ্রামীণ আসাম",
    Rural_WB: "গ্রামীণ পশ্চিমবঙ্গ",
    Rural_Jharkhand: "গ্রামীণ ঝাড়খণ্ড",
    Rural_Maharashtra: "গ্রামীণ মহারাষ্ট্র",
    Rural_Karnataka: "গ্রামীণ কর্ণাটক",
    Rural_AP: "গ্রামীণ অন্ধ্রপ্রদেশ",
    Rural_TN: "গ্রামীণ তামিলনাড়ু",
    Rural_Gujarat: "গ্রামীণ গুজরাত (কচ্ছ)",
    Rural_Uttar_Pradesh: "গ্রামীণ উত্তরপ্রদেশ",
    Rural_Madhya_Pradesh: "গ্রামীণ মধ্যপ্রদেশ",
    Rural_West_Bengal: "গ্রামীণ পশ্চিমবঙ্গ",
  },
  mr: {
    Delhi: "दिल्ली",
    Mumbai: "मुंबई",
    Bangalore: "बेंगलुरु",
    Kolkata: "कोलकाता",
    Chennai: "चेन्नई",
    Chandigarh: "चंडीगड",
    Pune: "पुणे",
    Patna: "पटना",
    Hyderabad: "हैदराबाद",
    Kanpur: "कानपूर",
    Jaipur: "जयपूर",
    Lucknow: "लखनौ",
    Ahmedabad: "अहमदाबाद",
    Bhopal: "भोपाळ",
    Bhubaneswar: "भुवनेश्वर",
    Guwahati: "गुवाहाटी",
    Thiruvananthapuram: "तिरुवनंतपुरम",
    Dehradun: "देहरादून",
    Raipur: "रायपूर",
    Ranchi: "रांची",
    Srinagar: "श्रीनगर",
    Nagpur: "नागपूर",
    Kochi: "कोची",
    Gurgaon: "गुरुग्राम",
    Nashik: "नाशिक", Coimbatore: "कोईम्बतूर", Surat: "सूरत", Noida: "नोएडा", Indore: "इंदूर",
    Agra: "आग्रा", Vijayawada: "विजयवाडा", Tiruppur: "तिरुपूर", Erode: "इरोड", Karur: "करूर",
    Madurai: "मदुराई", Ambur: "अंबूर", Sivakasi: "शिवकाशी", Bhadohi: "भदोही", Varanasi: "वाराणसी",
    Moradabad: "मुरादाबाद", Ludhiana: "लुधियाना", Panipat: "पानीपत", Vapi: "वापी", Ichalkaranji: "इचलकरंजी",
    Maharashtra: "महाराष्ट्र",
    Karnataka: "कर्नाटक",
    Tamil_Nadu: "तमिळनाडू",
    Telangana: "तेलंगणा",
    Gujarat: "गुजरात",
    Haryana: "हरियाणा",
    Punjab: "पंजाब",
    Kerala: "केरळ",
    Andhra_Pradesh: "आंध्र प्रदेश",
    West_Bengal: "पश्चिम बंगाल",
    Rajasthan: "राजस्थान",
    Uttar_Pradesh: "उत्तर प्रदेश",
    Madhya_Pradesh: "मध्य प्रदेश",
    Bihar: "बिहार",
    Odisha: "ओडिशा",
    Assam: "आसाम",
    Jharkhand: "झारखंड",
    Chhattisgarh: "छत्तीसगड",
    Uttarakhand: "उत्तराखंड",
    Goa: "गोवा",
    Himachal_Pradesh: "हिमाचल प्रदेश",
    Tripura: "त्रिपुरा",
    Meghalaya: "मेघालय",
    Manipur: "मणिपूर",
    Nagaland: "नागालँड",
    Mizoram: "मिझोरम",
    Arunachal_Pradesh: "अरुणाचल प्रदेश",
    Sikkim: "सिक्कीम",
    Jammu_Kashmir: "जम्मू आणि काश्मीर",
    Ladakh: "लडाख",
    Puducherry: "पुदुच्चेरी",
    Andaman_Nicobar: "अंदमान आणि निकोबार",
    Rural_UP: "ग्रामीण उत्तर प्रदेश",
    Rural_Bihar: "ग्रामीण बिहार",
    Rural_Rajasthan: "ग्रामीण राजस्थान",
    Rural_MP: "ग्रामीण मध्य प्रदेश",
    Rural_Odisha: "ग्रामीण ओडिशा",
    Rural_Assam: "ग्रामीण आसाम",
    Rural_WB: "ग्रामीण पश्चिम बंगाल",
    Rural_Jharkhand: "ग्रामीण झारखंड",
    Rural_Maharashtra: "ग्रामीण महाराष्ट्र",
    Rural_Karnataka: "ग्रामीण कर्नाटक",
    Rural_AP: "ग्रामीण आंध्र प्रदेश",
    Rural_TN: "ग्रामीण तमिळनाडू",
    Rural_Gujarat: "ग्रामीण गुजरात (कच्छ)",
    Rural_Uttar_Pradesh: "ग्रामीण उत्तर प्रदेश",
    Rural_Madhya_Pradesh: "ग्रामीण मध्य प्रदेश",
    Rural_West_Bengal: "ग्रामीण पश्चिम बंगाल",
  },
  te: {
    Delhi: "ఢిల్లీ",
    Mumbai: "ముంబై",
    Bangalore: "బెంగళూరు",
    Kolkata: "కోల్‌కతా",
    Chennai: "చెన్నై",
    Chandigarh: "చండీగఢ్",
    Pune: "పూణే",
    Patna: "పాట్నా",
    Hyderabad: "హైదరాబాద్",
    Kanpur: "కాన్పూర్",
    Jaipur: "జైపూర్",
    Lucknow: "లక్నో",
    Ahmedabad: "అహ్మదాబాద్",
    Bhopal: "భోపాల్",
    Bhubaneswar: "భువనేశ్వర్",
    Guwahati: "గువాహటి",
    Thiruvananthapuram: "తిరువనంతపురం",
    Dehradun: "దేహ్రాదూన్",
    Raipur: "రాయ్‌పూర్",
    Ranchi: "రాంచీ",
    Srinagar: "శ్రీనగర్",
    Nagpur: "నాగ్‌పూర్",
    Kochi: "కొచ్చి",
    Gurgaon: "గురుగ్రామ్",
    Nashik: "నాసిక్", Coimbatore: "కోయంబత్తూరు", Surat: "సూరత్", Noida: "నోయిడా", Indore: "ఇండోర్",
    Agra: "ఆగ్రా", Vijayawada: "విజయవాడ", Tiruppur: "తిరుప్పూర్", Erode: "ఈరోడ్", Karur: "కరూర్",
    Madurai: "మదురై", Ambur: "అంబూర్", Sivakasi: "శివకాశి", Bhadohi: "భదోహి", Varanasi: "వారణాసి",
    Moradabad: "మొరాదాబాద్", Ludhiana: "లూధియానా", Panipat: "పానిపట్", Vapi: "వాపి", Ichalkaranji: "ఇచల్కరంజి",
    Maharashtra: "మహారాష్ట్ర",
    Karnataka: "కర్ణాటక",
    Tamil_Nadu: "తమిళనాడు",
    Telangana: "తెలంగాణ",
    Gujarat: "గుజరాత్",
    Haryana: "హర్యానా",
    Punjab: "పంజాబ్",
    Kerala: "కేరళ",
    Andhra_Pradesh: "ఆంధ్రప్రదేశ్",
    West_Bengal: "పశ్చిమ బెంగాల్",
    Rajasthan: "రాజస్థాన్",
    Uttar_Pradesh: "ఉత్తర ప్రదేశ్",
    Madhya_Pradesh: "మధ్య ప్రదేశ్",
    Bihar: "బీహార్",
    Odisha: "ఒడిశా",
    Assam: "అస్సాం",
    Jharkhand: "జార్ఖండ్",
    Chhattisgarh: "ఛత్తీస్‌గఢ్",
    Uttarakhand: "ఉత్తరాఖండ్",
    Goa: "గోవా",
    Himachal_Pradesh: "హిమాచల్ ప్రదేశ్",
    Tripura: "త్రిపుర",
    Meghalaya: "మేఘాలయ",
    Manipur: "మణిపూర్",
    Nagaland: "నాగాలాండ్",
    Mizoram: "మిజోరం",
    Arunachal_Pradesh: "అరుణాచల్ ప్రదేశ్",
    Sikkim: "సిక్కిం",
    Jammu_Kashmir: "జమ్మూ మరియు కాశ్మీర్",
    Ladakh: "లడఖ్",
    Puducherry: "పుదుచ్చేరి",
    Andaman_Nicobar: "అండమాన్ మరియు నికోబార్",
    Rural_UP: "గ్రామీణ ఉత్తర ప్రదేశ్",
    Rural_Bihar: "గ్రామీణ బీహార్",
    Rural_Rajasthan: "గ్రామీణ రాజస్థాన్",
    Rural_MP: "గ్రామీణ మధ్య ప్రదేశ్",
    Rural_Odisha: "గ్రామీణ ఒడిశా",
    Rural_Assam: "గ్రామీణ అస్సాం",
    Rural_WB: "గ్రామీణ పశ్చిమ బెంగాల్",
    Rural_Jharkhand: "గ్రామీణ జార్ఖండ్",
    Rural_Maharashtra: "గ్రామీణ మహారాష్ట్ర",
    Rural_Karnataka: "గ్రామీణ కర్ణాటక",
    Rural_AP: "గ్రామీణ ఆంధ్రప్రదేశ్",
    Rural_TN: "గ్రామీణ తమిళనాడు",
    Rural_Gujarat: "గ్రామీణ గుజరాత్ (కచ్)",
    Rural_Uttar_Pradesh: "గ్రామీణ ఉత్తర ప్రదేశ్",
    Rural_Madhya_Pradesh: "గ్రామీణ మధ్య ప్రదేశ్",
    Rural_West_Bengal: "గ్రామీణ పశ్చిమ బెంగాల్",
  },
  ta: {
    Delhi: "டெல்லி",
    Mumbai: "மும்பை",
    Bangalore: "பெங்களூரு",
    Kolkata: "கொல்கத்தா",
    Chennai: "சென்னை",
    Chandigarh: "சண்டிகர்",
    Pune: "புனே",
    Patna: "பாட்னா",
    Hyderabad: "ஹைதராபாத்",
    Kanpur: "கான்பூர்",
    Jaipur: "ஜெய்ப்பூர்",
    Lucknow: "லக்னோ",
    Ahmedabad: "அகமதாபாத்",
    Bhopal: "போபால்",
    Bhubaneswar: "புவனேஸ்வர்",
    Guwahati: "குவாஹாட்டி",
    Thiruvananthapuram: "திருவனந்தபுரம்",
    Dehradun: "டேராடூன்",
    Raipur: "ராய்ப்பூர்",
    Ranchi: "ராஞ்சி",
    Srinagar: "ஸ்ரீநகர்",
    Nagpur: "நாக்பூர்",
    Kochi: "கொச்சி",
    Gurgaon: "குருகிராம்",
    Nashik: "நாசிக்", Coimbatore: "கோயம்புத்தூர்", Surat: "சூரத்", Noida: "நொய்டா", Indore: "இந்தூர்",
    Agra: "ஆக்ரா", Vijayawada: "விஜயவாடா", Tiruppur: "திருப்பூர்", Erode: "ஈரோடு", Karur: "கரூர்",
    Madurai: "மதுரை", Ambur: "ஆம்பூர்", Sivakasi: "சிவகாசி", Bhadohi: "பதோஹி", Varanasi: "வாரணாசி",
    Moradabad: "முராதாபாத்", Ludhiana: "லூதியானா", Panipat: "பானிபட்", Vapi: "வாபி", Ichalkaranji: "இசல்கரஞ்சி",
    Maharashtra: "மகாராஷ்டிரா",
    Karnataka: "கர்நாடகா",
    Tamil_Nadu: "தமிழ்நாடு",
    Telangana: "தெலங்காணா",
    Gujarat: "குஜராத்",
    Haryana: "ஹரியானா",
    Punjab: "பஞ்சாப்",
    Kerala: "கேரளா",
    Andhra_Pradesh: "ஆந்திரப்பிரதேசம்",
    West_Bengal: "மேற்கு வங்காளம்",
    Rajasthan: "ராஜஸ்தான்",
    Uttar_Pradesh: "உத்தரப் பிரதேசம்",
    Madhya_Pradesh: "மத்தியப் பிரதேசம்",
    Bihar: "பீகார்",
    Odisha: "ஒடிசா",
    Assam: "அசாம்",
    Jharkhand: "ஜார்க்கண்ட்",
    Chhattisgarh: "சத்தீஸ்கர்",
    Uttarakhand: "உத்தராகண்ட்",
    Goa: "கோவா",
    Himachal_Pradesh: "இமாச்சலப் பிரதேசம்",
    Tripura: "திரிபுரா",
    Meghalaya: "மேகாலயா",
    Manipur: "மணிப்பூர்",
    Nagaland: "நாகாலாந்து",
    Mizoram: "மிசோரம்",
    Arunachal_Pradesh: "அருணாசலப் பிரதேசம்",
    Sikkim: "சிக்கிம்",
    Jammu_Kashmir: "ஜம்மு காஷ்மீர்",
    Ladakh: "லடாக்",
    Puducherry: "புதுச்சேரி",
    Andaman_Nicobar: "அந்தமான் நிக்கோபார்",
    Rural_UP: "கிராமப்புற உத்தரப் பிரதேசம்",
    Rural_Bihar: "கிராமப்புற பீகார்",
    Rural_Rajasthan: "கிராமப்புற ராஜஸ்தான்",
    Rural_MP: "கிராமப்புற மத்தியப் பிரதேசம்",
    Rural_Odisha: "கிராமப்புற ஒடிசா",
    Rural_Assam: "கிராமப்புற அசாம்",
    Rural_WB: "கிராமப்புற மேற்கு வங்காளம்",
    Rural_Jharkhand: "கிராமப்புற ஜார்க்கண்ட்",
    Rural_Maharashtra: "கிராமப்புற மகாராஷ்டிரா",
    Rural_Karnataka: "கிராமப்புற கர்நாடகா",
    Rural_AP: "கிராமப்புற ஆந்திரப்பிரதேசம்",
    Rural_TN: "கிராமப்புற தமிழ்நாடு",
    Rural_Gujarat: "கிராமப்புற குஜராத் (கட்ச்)",
    Rural_Uttar_Pradesh: "கிராமப்புற உத்தரப் பிரதேசம்",
    Rural_Madhya_Pradesh: "கிராமப்புற மத்தியப் பிரதேசம்",
    Rural_West_Bengal: "கிராமப்புற மேற்கு வங்காளம்",
  },
  gu: {
    Delhi: "દિલ્હી",
    Mumbai: "મુંબઈ",
    Bangalore: "બેંગલુરુ",
    Kolkata: "કોલકાતા",
    Chennai: "ચેન્નઈ",
    Chandigarh: "ચંડીગઢ",
    Pune: "પુણે",
    Patna: "પટના",
    Hyderabad: "હૈદરાબાદ",
    Kanpur: "કાનપુર",
    Jaipur: "જયપુર",
    Lucknow: "લખનૌ",
    Ahmedabad: "અમદાવાદ",
    Bhopal: "ભોપાલ",
    Bhubaneswar: "ભુવનેશ્વર",
    Guwahati: "ગુવાહાટી",
    Thiruvananthapuram: "તિરુવનંતપુરમ",
    Dehradun: "દેહરાદૂન",
    Raipur: "રાયપુર",
    Ranchi: "રાંચી",
    Srinagar: "શ્રીનગર",
    Nagpur: "નાગપુર",
    Kochi: "કોચી",
    Gurgaon: "ગુરુગ્રામ",
    Nashik: "નાસિક", Coimbatore: "કોઈમ્બતુર", Surat: "સુરત", Noida: "નોઈડા", Indore: "ઇન્દોર",
    Agra: "આગ્રા", Vijayawada: "વિજયવાડા", Tiruppur: "તિરુપુર", Erode: "ઈરોડ", Karur: "કરૂર",
    Madurai: "મદુરાઈ", Ambur: "અમ્બૂર", Sivakasi: "શિવકાશી", Bhadohi: "ભદોહી", Varanasi: "વારાણસી",
    Moradabad: "મુરાદાબાદ", Ludhiana: "લુધિયાણા", Panipat: "પાણીપત", Vapi: "વાપી", Ichalkaranji: "ઇચલકરંજી",
    Maharashtra: "મહારાષ્ટ્ર",
    Karnataka: "કર્ણાટક",
    Tamil_Nadu: "તમિલનાડુ",
    Telangana: "તેલંગાણા",
    Gujarat: "ગુજરાત",
    Haryana: "હરિયાણા",
    Punjab: "પંજાબ",
    Kerala: "કેરળ",
    Andhra_Pradesh: "આંધ્ર પ્રદેશ",
    West_Bengal: "પશ્ચિમ બંગાળ",
    Rajasthan: "રાજસ્થાન",
    Uttar_Pradesh: "ઉત્તર પ્રદેશ",
    Madhya_Pradesh: "મધ્ય પ્રદેશ",
    Bihar: "બિહાર",
    Odisha: "ઓડિશા",
    Assam: "આસામ",
    Jharkhand: "ઝારખંડ",
    Chhattisgarh: "છત્તીસગઢ",
    Uttarakhand: "ઉત્તરાખંડ",
    Goa: "ગોવા",
    Himachal_Pradesh: "હિમાચલ પ્રદેશ",
    Tripura: "ત્રિપુરા",
    Meghalaya: "મેઘાલય",
    Manipur: "મણિપુર",
    Nagaland: "નાગાલેન્ડ",
    Mizoram: "મિઝોરમ",
    Arunachal_Pradesh: "અરુણાચલ પ્રદેશ",
    Sikkim: "સિક્કિમ",
    Jammu_Kashmir: "જમ્મુ અને કાશ્મીર",
    Ladakh: "લદાખ",
    Puducherry: "પુદુચેરી",
    Andaman_Nicobar: "અંદામાન અને નિકોબાર",
    Rural_UP: "ગ્રામીણ ઉત્તર પ્રદેશ",
    Rural_Bihar: "ગ્રામીણ બિહાર",
    Rural_Rajasthan: "ગ્રામીણ રાજસ્થાન",
    Rural_MP: "ગ્રામીણ મધ્ય પ્રદેશ",
    Rural_Odisha: "ગ્રામીણ ઓડિશા",
    Rural_Assam: "ગ્રામીણ આસામ",
    Rural_WB: "ગ્રામીણ પશ્ચિમ બંગાળ",
    Rural_Jharkhand: "ગ્રામીણ ઝારખંડ",
    Rural_Maharashtra: "ગ્રામીણ મહારાષ્ટ્ર",
    Rural_Karnataka: "ગ્રામીણ કર્ણાટક",
    Rural_AP: "ગ્રામીણ આંધ્ર પ્રદેશ",
    Rural_TN: "ગ્રામીણ તમિલનાડુ",
    Rural_Gujarat: "ગ્રામીણ ગુજરાત (કચ્છ)",
    Rural_Uttar_Pradesh: "ગ્રામીણ ઉત્તર પ્રદેશ",
    Rural_Madhya_Pradesh: "ગ્રામીણ મધ્ય પ્રદેશ",
    Rural_West_Bengal: "ગ્રામીણ પશ્ચિમ બંગાળ",
  },
  kn: {
    Delhi: "ದೆಹಲಿ",
    Mumbai: "ಮುಂಬೈ",
    Bangalore: "ಬೆಂಗಳೂರು",
    Kolkata: "ಕೋಲ್ಕತ್ತಾ",
    Chennai: "ಚೆನ್ನೈ",
    Chandigarh: "ಚಂಡೀಗಢ",
    Pune: "ಪುಣೆ",
    Patna: "ಪಾಟ್ನಾ",
    Hyderabad: "ಹೈದರಾಬಾದ್",
    Kanpur: "ಕಾನ್ಪುರ",
    Jaipur: "ಜೈಪುರ",
    Lucknow: "ಲಕ್ನೋ",
    Ahmedabad: "ಅಹಮದಾಬಾದ್",
    Bhopal: "ಭೋಪಾಲ",
    Bhubaneswar: "ಭುವನೇಶ್ವರ",
    Guwahati: "ಗುವಾಹಾಟಿ",
    Thiruvananthapuram: "ತಿರುವನಂತಪುರಂ",
    Dehradun: "ದೆಹ್ರದೂನ್",
    Raipur: "ರಾಯ್‌ಪುರ",
    Ranchi: "ರಾಂಚಿ",
    Srinagar: "ಶ್ರೀನಗರ",
    Nagpur: "ನಾಗಪುರ",
    Kochi: "ಕೊಚ್ಚಿ",
    Gurgaon: "ಗುರುಗ್ರಾಮ",
    Nashik: "ನಾಸಿಕ್", Coimbatore: "ಕೊಯಮತ್ತೂರು", Surat: "ಸೂರತ್", Noida: "ನೋಯ್ಡಾ", Indore: "ಇಂದೋರ್",
    Agra: "ಆಗ್ರಾ", Vijayawada: "ವಿಜಯವಾಡ", Tiruppur: "ತಿರುಪ್ಪೂರ್", Erode: "ಈರೋಡ್", Karur: "ಕರೂರ್",
    Madurai: "ಮಧುರೈ", Ambur: "ಅಂಬೂರ್", Sivakasi: "ಶಿವಕಾಶಿ", Bhadohi: "ಭದೋಹಿ", Varanasi: "ವಾರಣಾಸಿ",
    Moradabad: "ಮೊರಾದಾಬಾದ್", Ludhiana: "ಲುಧಿಯಾನ", Panipat: "ಪಾನಿಪಟ್", Vapi: "ವಾಪಿ", Ichalkaranji: "ಇಚಲಕರಂಜಿ",
    Maharashtra: "ಮಹಾರಾಷ್ಟ್ರ",
    Karnataka: "ಕರ್ನಾಟಕ",
    Tamil_Nadu: "ತಮಿಳುನಾಡು",
    Telangana: "ತೆಲಂಗಾಣ",
    Gujarat: "ಗುಜರಾತ್",
    Haryana: "ಹರಿಯಾಣ",
    Punjab: "ಪಂಜಾಬ್",
    Kerala: "ಕೇರಳ",
    Andhra_Pradesh: "ಆಂಧ್ರಪ್ರದೇಶ",
    West_Bengal: "ಪಶ್ಚಿಮ ಬಂಗಾಳ",
    Rajasthan: "ರಾಜಸ್ಥಾನ",
    Uttar_Pradesh: "ಉತ್ತರ ಪ್ರದೇಶ",
    Madhya_Pradesh: "ಮಧ್ಯಪ್ರದೇಶ",
    Bihar: "ಬಿಹಾರ",
    Odisha: "ಒಡಿಶಾ",
    Assam: "ಅಸ್ಸಾಂ",
    Jharkhand: "ಝಾರ್ಖಂಡ್",
    Chhattisgarh: "ಛತ್ತೀಸ್‌ಗಢ",
    Uttarakhand: "ಉತ್ತರಾಖಂಡ",
    Goa: "ಗೋವಾ",
    Himachal_Pradesh: "ಹಿಮಾಚಲ ಪ್ರದೇಶ",
    Tripura: "ತ್ರಿಪುರ",
    Meghalaya: "ಮೇಘಾಲಯ",
    Manipur: "ಮಣಿಪುರ",
    Nagaland: "ನಾಗಾಲ್ಯಾಂಡ್",
    Mizoram: "ಮಿಜೋರಾಮ್",
    Arunachal_Pradesh: "ಅರುಣಾಚಲ ಪ್ರದೇಶ",
    Sikkim: "ಸಿಕ್ಕಿಂ",
    Jammu_Kashmir: "ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ",
    Ladakh: "ಲಡಾಖ್",
    Puducherry: "ಪುದುಚೇರಿ",
    Andaman_Nicobar: "ಅಂಡಮಾನ್ ಮತ್ತು ನಿಕೋಬಾರ್",
    Rural_UP: "ಗ್ರಾಮೀಣ ಉತ್ತರ ಪ್ರದೇಶ",
    Rural_Bihar: "ಗ್ರಾಮೀಣ ಬಿಹಾರ",
    Rural_Rajasthan: "ಗ್ರಾಮೀಣ ರಾಜಸ್ಥಾನ",
    Rural_MP: "ಗ್ರಾಮೀಣ ಮಧ್ಯಪ್ರದೇಶ",
    Rural_Odisha: "ಗ್ರಾಮೀಣ ಒಡಿಶಾ",
    Rural_Assam: "ಗ್ರಾಮೀಣ ಅಸ್ಸಾಂ",
    Rural_WB: "ಗ್ರಾಮೀಣ ಪಶ್ಚಿಮ ಬಂಗಾಳ",
    Rural_Jharkhand: "ಗ್ರಾಮೀಣ ಝಾರ್ಖಂಡ್",
    Rural_Maharashtra: "ಗ್ರಾಮೀಣ ಮಹಾರಾಷ್ಟ್ರ",
    Rural_Karnataka: "ಗ್ರಾಮೀಣ ಕರ್ನಾಟಕ",
    Rural_AP: "ಗ್ರಾಮೀಣ ಆಂಧ್ರಪ್ರದೇಶ",
    Rural_TN: "ಗ್ರಾಮೀಣ ತಮಿಳುನಾಡು",
    Rural_Gujarat: "ಗ್ರಾಮೀಣ ಗುಜರಾತ್ (ಕಚ್ಛ)",
    Rural_Uttar_Pradesh: "ಗ್ರಾಮೀಣ ಉತ್ತರ ಪ್ರದೇಶ",
    Rural_Madhya_Pradesh: "ಗ್ರಾಮೀಣ ಮಧ್ಯಪ್ರದೇಶ",
    Rural_West_Bengal: "ಗ್ರಾಮೀಣ ಪಶ್ಚಿಮ ಬಂಗಾಳ",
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
  // Looked-up places have ids like Dyn_Tamil_Nadu_Dindigul: show only the place.
  const dynState = STATES_IN.find((st) => String(region).startsWith(`Dyn_${st.value}_`));
  if (dynState) return String(region).slice(`Dyn_${dynState.value}_`.length).replace(/_/g, ' ');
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
    gap_neg: (min, monthly) =>
      `এই মডেল অনুমান ₹${monthly}/মাস। সরকার নির্ধারিত ন্যূনতম মজুরি ₹${min}/মাস বেশি। দেখানো জীবনযাত্রার ব্যয় মডেলের নিজস্ব অনুমান; আইনি সর্বনিম্ন পাশে দেখানো আছে এবং বৈধ মেঝে হিসেবে থাকে। `,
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
    gap_neg: (min, monthly) =>
      `हा मॉडेल अंदाज ₹${monthly}/महिना आहे. सरकारने निश्चित केलेले किमान वेतन ₹${min}/महिना जास्त आहे. दाखवलेला जीवनखर्च मॉडेलचा स्वतःचा अंदाज आहे; कायदेशीर किमान बाजूला दाखवले आहे आणि वैधानिक तळ म्हणून राहते. `,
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
    gap_neg: (min, monthly) =>
      `ఈ మోడల్ అంచనా నెలకు ₹${monthly}. ప్రభుత్వం నిర్ణయించిన కనీస వేతనం ₹${min}/నెల ఎక్కువ. చూపిన జీవన వ్యయం మోడల్ సొంత అంచనా; చట్టపరమైన కనీసం పక్కన చూపబడింది మరియు చట్టబద్ధమైన అంచుగా ఉంటుంది. `,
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
    gap_neg: (min, monthly) =>
      `இந்த மாதிரி மதிப்பீடு மாதம் ₹${monthly}. அரசு நிர்ணயித்த குறைந்தபட்ச ஊதியம் ₹${min}/மாதம் அதிகம். காட்டப்படும் வாழ்க்கைச் செலவு மாதிரியின் சொந்த மதிப்பீடு; சட்ட குறைந்தபட்சம் அருகில் காட்டப்படுகிறது மற்றும் சட்டப்பூர்வ தளமாகவே இருக்கும். `,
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
    gap_neg: (min, monthly) =>
      `આ મોડેલ અંદાજ ₹${monthly}/માસ છે. સરકારે નક્કી કરેલ ન્યૂનતમ વેતન ₹${min}/માસ વધુ છે. બતાવેલ જીવનખર્ચ મોડેલનો પોતાનો અંદાજ છે; કાયદાકીય ન્યૂનતમ બાજુમાં બતાવેલ છે અને કાયદાકીય ફ્લોર રહે છે. `,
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
    gap_neg: (min, monthly) =>
      `ಈ ಮಾದರಿ ಅಂದಾಜು ₹${monthly}/ತಿಂಗಳು. ಸರ್ಕಾರ ನಿಗದಿಪಡಿಸಿದ ಕನಿಷ್ಠ ವೇತನ ₹${min}/ತಿಂಗಳು ಹೆಚ್ಚು. ತೋರಿಸಿದ ಜೀವನ ವೆಚ್ಚ ಮಾದರಿಯ ಸ್ವಂತ ಅಂದಾಜು; ಕಾನೂನು ಕನಿಷ್ಠ ಪಕ್ಕದಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ ಮತ್ತು ಶಾಸನಬದ್ಧ ನೆಲೆಯಾಗಿ ಉಳಿಯುತ್ತದೆ. `,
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
    s += `This model estimate is ₹${fmtInr(monthly)}/month. The government-set minimum wage of ₹${fmtInr(legalMin)}/month is higher. The living cost shown is the model's own estimate; the legal minimum is shown beside it and remains the statutory floor. `;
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
    s += `यह मॉडल अनुमान ₹${fmtInr(monthly)}/माह है। सरकार द्वारा निर्धारित न्यूनतम वेतन ₹${fmtInr(legalMin)}/माह इससे अधिक है। दिखाई गई जीवन लागत मॉडल का अपना अनुमान है; कानूनी न्यूनतम उसके पास दिखाया गया है और वैधानिक फर्श बना रहता है। `;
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
    s += tpl.gap_neg(fmtInr(legalMin), fmtInr(monthly));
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
