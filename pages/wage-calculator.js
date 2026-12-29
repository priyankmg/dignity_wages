// pages/wage-calculator.js — Full 8-language support via lib/i18n
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { INDUSTRIES } from "../lib/industries";
import { STATES_IN, LOCATION_I18N, allLocationsInState, placeFromRegionId } from "../lib/locations";
import SiteNav from "../components/SiteNav";
import { useLanguage } from "../components/LanguageProvider";
import SiteFooter from "../components/SiteFooter";
import DwiSummary from "../components/DwiSummary";
import SavingsAdvice from "../components/SavingsAdvice";
import {
  CATEGORY_TIER, CATEGORY_ORDER,
  TIER_ORDER, TIER_COLOR, classifyCategory,
} from "../lib/maslowTiers";
import LocationCombobox from "../components/LocationCombobox";
import { UI, tl, tlf } from "../lib/i18n";
import { MapPin, Landmark, Check, CircleAlert, CircleCheck, ThumbsUp, ThumbsDown } from "lucide-react";
import CategoryIcon, { ICON_PROPS } from "../components/CategoryIcon";

const COUNTRY = "IN";
const SYM = "₹";
const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));

// ── Session tracking ──────────────────────────────────────────────────────────
function genUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
async function sendAudit(payload) {
  try { await fetch("/api/audit", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), keepalive:true }); } catch {}
}

// ── Priority Hierarchy — styling only; labels come from i18n ─────────────────
const HIERARCHY_TIER_STYLE = {
  1: { bg:"var(--bg-paper)", border:"var(--accent-olive)", text:"var(--accent-olive)", badge:"var(--accent-olive)" },
  2: { bg:"var(--bg-paper)", border:"var(--accent-olive)", text:"var(--ink-primary)", badge:"var(--accent-olive)" },
  3: { bg:"var(--bg-paper)", border:"var(--accent-terracotta)", text:"var(--accent-terracotta)", badge:"var(--accent-terracotta)" },
  4: { bg:"var(--bg-paper)", border:"var(--accent-terracotta)", text:"var(--accent-terracotta)", badge:"var(--accent-terracotta)" },
};

function getHierarchyTier(result) {
  const { realWageP50:p, effectiveMinWage:m } = result.wages;
  const dwi = result.dwi.monthly, basket = result.costBasket.totalWithBuffer;
  if (m >= basket && p >= m) return 2;
  if (m >= basket && p < m)  return 4;
  if (p >= dwi) return 1;
  if (p < basket && p < m) return 4;
  return 3;
}

const MASLOW_COLORS = TIER_COLOR;

// ── Industry name maps for all 8 languages ─────────────────────────────────────
const IND_NAMES = {
  hi: { IT_Software:"आईटी / सॉफ्टवेयर",Finance_Banking:"वित्त और बैंकिंग",Legal_Consulting:"कानूनी और परामर्श",Ecommerce:"ई-कॉमर्स",Media_Entertainment:"मीडिया और मनोरंजन",Pharmaceuticals:"फार्मास्यूटिकल्स",Healthcare_Private:"स्वास्थ्य सेवा (निजी)",Government_PSU:"सरकार / सार्वजनिक क्षेत्र",Education_Private:"शिक्षा (निजी)",Manufacturing_Heavy:"विनिर्माण (भारी)",Mining:"खनन",Retail_Trade:"खुदरा और व्यापार",Transport_Logistics:"परिवहन और लॉजिस्टिक्स",Hospitality:"आतिथ्य",Manufacturing_Light:"विनिर्माण (हल्का)",Construction:"निर्माण",Textiles_Garment:"वस्त्र और परिधान",Pottery_Handicraft:"मिट्टी के बर्तन और हस्तशिल्प",Aquaculture_Seafood:"जलकृषि और समुद्री भोजन",Domestic_Workers:"घरेलू कामगार",Brick_Kiln:"ईंट भट्ठा",Salt_Farming:"नमक खेती",Beedi_Manufacturing:"बीड़ी निर्माण",Gems_Jewellery:"रत्न और आभूषण",Security_Services:"सुरक्षा सेवाएं",Auto_Components:"ऑटो कंपोनेंट्स",Agriculture:"कृषि",Plantations:"बागान",Electronics_Assembly:"इलेक्ट्रॉनिक्स असेंबली",Footwear_Leather:"जूते और चमड़ा",Fisheries:"मत्स्य पालन" },
  bn: { IT_Software:"আইটি / সফটওয়্যার",Finance_Banking:"অর্থ ও ব্যাংকিং",Legal_Consulting:"আইন ও পরামর্শ",Ecommerce:"ই-কমার্স",Media_Entertainment:"মিডিয়া ও বিনোদন",Pharmaceuticals:"ফার্মাসিউটিক্যালস",Healthcare_Private:"স্বাস্থ্যসেবা (বেসরকারি)",Government_PSU:"সরকার / সরকারি খাত",Education_Private:"শিক্ষা (বেসরকারি)",Manufacturing_Heavy:"উৎপাদন (ভারী)",Mining:"খনন",Retail_Trade:"খুচরা ও বাণিজ্য",Transport_Logistics:"পরিবহন ও লজিস্টিকস",Hospitality:"আতিথেয়তা",Manufacturing_Light:"উৎপাদন (হালকা)",Construction:"নির্মাণ",Textiles_Garment:"বস্ত্র ও পোশাক",Pottery_Handicraft:"মৃৎশিল্প ও হস্তশিল্প",Aquaculture_Seafood:"মৎস্যচাষ ও সামুদ্রিক খাদ্য",Domestic_Workers:"গৃহকর্মী",Brick_Kiln:"ইটভাটা",Salt_Farming:"লবণ চাষ",Beedi_Manufacturing:"বিড়ি নির্মাণ",Gems_Jewellery:"রত্ন ও অলংকার",Security_Services:"নিরাপত্তা পরিষেবা",Auto_Components:"অটো কম্পোনেন্ট",Agriculture:"কৃষি",Plantations:"বাগান",Electronics_Assembly:"ইলেকট্রনিক্স অ্যাসেম্বলি",Footwear_Leather:"জুতো ও চামড়া",Fisheries:"মৎস্য" },
  mr: { IT_Software:"आयटी / सॉफ्टवेअर",Finance_Banking:"वित्त आणि बँकिंग",Legal_Consulting:"कायदा आणि सल्ला",Ecommerce:"ई-कॉमर्स",Media_Entertainment:"मीडिया आणि मनोरंजन",Pharmaceuticals:"फार्मास्युटिकल्स",Healthcare_Private:"आरोग्य सेवा (खाजगी)",Government_PSU:"सरकार / सार्वजनिक क्षेत्र",Education_Private:"शिक्षण (खाजगी)",Manufacturing_Heavy:"उत्पादन (जड)",Mining:"खनन",Retail_Trade:"किरकोळ आणि व्यापार",Transport_Logistics:"परिवहन आणि लॉजिस्टिक्स",Hospitality:"आतिथ्य",Manufacturing_Light:"उत्पादन (हलके)",Construction:"बांधकाम",Textiles_Garment:"वस्त्र आणि परिधान",Pottery_Handicraft:"मातीची भांडी आणि हस्तकला",Aquaculture_Seafood:"जलसंवर्धन आणि सागरी अन्न",Domestic_Workers:"घरकामगार",Brick_Kiln:"वीट भट्टी",Salt_Farming:"मीठ शेती",Beedi_Manufacturing:"बीडी निर्मिती",Gems_Jewellery:"रत्ने आणि दागिने",Security_Services:"सुरक्षा सेवा",Auto_Components:"ऑटो कंपोनेंट्स",Agriculture:"शेती",Plantations:"बागा",Electronics_Assembly:"इलेक्ट्रॉनिक्स असेंब्ली",Footwear_Leather:"बुट आणि चामडे",Fisheries:"मत्स्यपालन" },
  te: { IT_Software:"ఐటీ / సాఫ్ట్‌వేర్",Finance_Banking:"ఆర్థిక మరియు బ్యాంకింగ్",Legal_Consulting:"న్యాయ మరియు సలహా",Ecommerce:"ఈ-కామర్స్",Media_Entertainment:"మీడియా మరియు వినోదం",Pharmaceuticals:"ఫార్మాస్యూటికల్స్",Healthcare_Private:"ఆరోగ్య సేవ (ప్రైవేట్)",Government_PSU:"ప్రభుత్వం / ప్రభుత్వ రంగం",Education_Private:"విద్య (ప్రైవేట్)",Manufacturing_Heavy:"తయారీ (భారీ)",Mining:"గనులు",Retail_Trade:"రిటైల్ మరియు వాణిజ్యం",Transport_Logistics:"రవాణా మరియు లాజిస్టిక్స్",Hospitality:"ఆతిథ్యం",Manufacturing_Light:"తయారీ (తేలిక)",Construction:"నిర్మాణం",Textiles_Garment:"వస్త్రాలు మరియు దుస్తులు",Pottery_Handicraft:"కుమ్మరి మరియు చేతిపనులు",Aquaculture_Seafood:"ఆక్వాకల్చర్ మరియు సముద్ర ఆహారం",Domestic_Workers:"గృహ కార్మికులు",Brick_Kiln:"ఇటుక కొలిమి",Salt_Farming:"ఉప్పు వ్యవసాయం",Beedi_Manufacturing:"బీడీ తయారీ",Gems_Jewellery:"రత్నాలు మరియు ఆభరణాలు",Security_Services:"భద్రతా సేవలు",Auto_Components:"ఆటో కాంపోనెంట్స్",Agriculture:"వ్యవసాయం",Plantations:"తోటలు",Electronics_Assembly:"ఎలక్ట్రానిక్స్ అసెంబ్లీ",Footwear_Leather:"పాదరక్షలు మరియు తోలు",Fisheries:"మత్స్య సంపద" },
  ta: { IT_Software:"ஐடி / மென்பொருள்",Finance_Banking:"நிதி மற்றும் வங்கி",Legal_Consulting:"சட்டம் மற்றும் ஆலோசனை",Ecommerce:"இ-காமர்ஸ்",Media_Entertainment:"ஊடகம் மற்றும் பொழுதுபோக்கு",Pharmaceuticals:"மருந்துத் துறை",Healthcare_Private:"சுகாதாரம் (தனியார்)",Government_PSU:"அரசு / பொதுத்துறை",Education_Private:"கல்வி (தனியார்)",Manufacturing_Heavy:"உற்பத்தி (கனமான)",Mining:"சுரங்கம்",Retail_Trade:"சில்லறை மற்றும் வர்த்தகம்",Transport_Logistics:"போக்குவரத்து மற்றும் தளவாடம்",Hospitality:"விருந்தோம்பல்",Manufacturing_Light:"உற்பத்தி (இலகு)",Construction:"கட்டுமானம்",Textiles_Garment:"ஆடை மற்றும் ஜவுளி",Pottery_Handicraft:"மட்பாண்டம் மற்றும் கைவினை",Aquaculture_Seafood:"நீர்வாழ் வளர்ப்பு மற்றும் கடல் உணவு",Domestic_Workers:"வீட்டுத் தொழிலாளர்கள்",Brick_Kiln:"செங்கல் சூளை",Salt_Farming:"உப்பு விவசாயம்",Beedi_Manufacturing:"பீடி உற்பத்தி",Gems_Jewellery:"ரத்தினம் மற்றும் நகை",Security_Services:"பாதுகாப்பு சேவைகள்",Auto_Components:"ஆட்டோ கூறுகள்",Agriculture:"விவசாயம்",Plantations:"தோட்டங்கள்",Electronics_Assembly:"எலக்ட்ரானிக்ஸ் அசெம்பிளி",Footwear_Leather:"காலணி மற்றும் தோல்",Fisheries:"மீன்பிடி" },
  gu: { IT_Software:"આઇટી / સોફ્ટવેર",Finance_Banking:"નાણાં અને બૅન્કિંગ",Legal_Consulting:"કાનૂની અને સલાહ",Ecommerce:"ઈ-કોમર્સ",Media_Entertainment:"મીડિયા અને મનોરંજન",Pharmaceuticals:"ફાર્માસ્યુટિકલ્સ",Healthcare_Private:"આરોગ્ય સેવા (ખાનગી)",Government_PSU:"સરકાર / જાહેર ક્ષેત્ર",Education_Private:"શિક્ષણ (ખાનગી)",Manufacturing_Heavy:"ઉત્પાદન (ભારે)",Mining:"ખાણકામ",Retail_Trade:"રિટેલ અને વેપાર",Transport_Logistics:"પરિવહન અને લોજિસ્ટિક્સ",Hospitality:"આતિથ્ય",Manufacturing_Light:"ઉત્પાદન (હળવું)",Construction:"બાંધકામ",Textiles_Garment:"વસ્ત્ર અને પોશાક",Pottery_Handicraft:"માટીના વાસણ અને હસ્તકલા",Aquaculture_Seafood:"જળકૃષિ અને સમુદ્રી ખોરાક",Domestic_Workers:"ઘરેલુ કામદાર",Brick_Kiln:"ઈંટ ભઠ્ઠી",Salt_Farming:"મીઠું ખેતી",Beedi_Manufacturing:"બીડી ઉત્પાદન",Gems_Jewellery:"રત્ન અને આભૂષણ",Security_Services:"સુરક્ષા સેવાઓ",Auto_Components:"ઓટો કમ્પોનન્ટ્સ",Agriculture:"ખેતી",Plantations:"વાડીઓ",Electronics_Assembly:"ઈલેક્ટ્રોનિક્સ એસેમ્બલી",Footwear_Leather:"જૂતા અને ચામડું",Fisheries:"મત્સ્ય ઉદ્યોગ" },
  kn: { IT_Software:"ಐಟಿ / ಸಾಫ್ಟ್‌ವೇರ್",Finance_Banking:"ಹಣಕಾಸು ಮತ್ತು ಬ್ಯಾಂಕಿಂಗ್",Legal_Consulting:"ಕಾನೂನು ಮತ್ತು ಸಲಹೆ",Ecommerce:"ಇ-ಕಾಮರ್ಸ್",Media_Entertainment:"ಮಾಧ್ಯಮ ಮತ್ತು ಮನರಂಜನೆ",Pharmaceuticals:"ಫಾರ್ಮಾಸ್ಯುಟಿಕಲ್ಸ್",Healthcare_Private:"ಆರೋಗ್ಯ ಸೇವೆ (ಖಾಸಗಿ)",Government_PSU:"ಸರ್ಕಾರ / ಸಾರ್ವಜನಿಕ ವಲಯ",Education_Private:"ಶಿಕ್ಷಣ (ಖಾಸಗಿ)",Manufacturing_Heavy:"ತಯಾರಿಕೆ (ಭಾರೀ)",Mining:"ಗಣಿಗಾರಿಕೆ",Retail_Trade:"ಚಿಲ್ಲರೆ ಮತ್ತು ವ್ಯಾಪಾರ",Transport_Logistics:"ಸಾರಿಗೆ ಮತ್ತು ಲಾಜಿಸ್ಟಿಕ್ಸ್",Hospitality:"ಆತಿಥ್ಯ",Manufacturing_Light:"ತಯಾರಿಕೆ (ಹಗುರ)",Construction:"ನಿರ್ಮಾಣ",Textiles_Garment:"ವಸ್ತ್ರ ಮತ್ತು ಉಡುಪು",Pottery_Handicraft:"ಮಣ್ಣಿನ ಪಾತ್ರೆ ಮತ್ತು ಕರಕುಶಲ",Aquaculture_Seafood:"ಜಲಕೃಷಿ ಮತ್ತು ಸಮುದ್ರ ಆಹಾರ",Domestic_Workers:"ಗೃಹ ಕಾರ್ಮಿಕರು",Brick_Kiln:"ಇಟ್ಟಿಗೆ ಕುಲುಮೆ",Salt_Farming:"ಉಪ್ಪು ಕೃಷಿ",Beedi_Manufacturing:"ಬೀಡಿ ತಯಾರಿಕೆ",Gems_Jewellery:"ರತ್ನ ಮತ್ತು ಆಭರಣ",Security_Services:"ಭದ್ರತಾ ಸೇವೆಗಳು",Auto_Components:"ಆಟೋ ಘಟಕಗಳು",Agriculture:"ಕೃಷಿ",Plantations:"ತೋಟಗಳು",Electronics_Assembly:"ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ಅಸೆಂಬ್ಲಿ",Footwear_Leather:"ಪಾದರಕ್ಷೆ ಮತ್ತು ಚರ್ಮ",Fisheries:"ಮೀನುಗಾರಿಕೆ" },
};

const REG_NAMES = {
  hi: { Delhi:"दिल्ली",Mumbai:"मुंबई",Bangalore:"बेंगलुरु",Kolkata:"कोलकाता",Chennai:"चेन्नई",Chandigarh:"चंडीगढ़",Pune:"पुणे",Patna:"पटना",Hyderabad:"हैदराबाद",Kanpur:"कानपुर",Jaipur:"जयपुर",Lucknow:"लखनऊ",Ahmedabad:"अहमदाबाद",Bhopal:"भोपाल",Bhubaneswar:"भुवनेश्वर",Guwahati:"गुवाहाटी",Thiruvananthapuram:"तिरुवनंतपुरम",Dehradun:"देहरादून",Raipur:"रायपुर",Ranchi:"रांची",Srinagar:"श्रीनगर",Nagpur:"नागपुर",Kochi:"कोच्चि",Gurgaon:"गुरुग्राम",Maharashtra:"महाराष्ट्र",Karnataka:"कर्नाटक",Tamil_Nadu:"तमिल नाडु",Telangana:"तेलंगाना",Gujarat:"गुजरात",Haryana:"हरियाणा",Punjab:"पंजाब",Kerala:"केरल",Andhra_Pradesh:"आंध्र प्रदेश",West_Bengal:"पश्चिम बंगाल",Rajasthan:"राजस्थान",Uttar_Pradesh:"उत्तर प्रदेश",Madhya_Pradesh:"मध्य प्रदेश",Bihar:"बिहार",Odisha:"ओडिशा",Assam:"असम",Jharkhand:"झारखंड",Chhattisgarh:"छत्तीसगढ़",Uttarakhand:"उत्तराखंड",Goa:"गोवा",Himachal_Pradesh:"हिमाचल प्रदेश",Tripura:"त्रिपुरा",Meghalaya:"मेघालय",Manipur:"मणिपुर",Nagaland:"नागालैंड",Mizoram:"मिज़ोरम",Arunachal_Pradesh:"अरुणाचल प्रदेश",Sikkim:"सिक्किम",Jammu_Kashmir:"जम्मू और कश्मीर",Ladakh:"लद्दाख",Puducherry:"पुडुचेरी",Andaman_Nicobar:"अंडमान और निकोबार",Rural_UP:"ग्रामीण उत्तर प्रदेश",Rural_Bihar:"ग्रामीण बिहार",Rural_Rajasthan:"ग्रामीण राजस्थान",Rural_MP:"ग्रामीण मध्य प्रदेश",Rural_Odisha:"ग्रामीण ओडिशा",Rural_Assam:"ग्रामीण असम",Rural_WB:"ग्रामीण पश्चिम बंगाल",Rural_Jharkhand:"ग्रामीण झारखंड",Rural_Maharashtra:"ग्रामीण महाराष्ट्र",Rural_Karnataka:"ग्रामीण कर्नाटक",Rural_AP:"ग्रामीण आंध्र प्रदेश",Rural_TN:"ग्रामीण तमिल नाडु",Rural_Gujarat:"ग्रामीण गुजरात" },
  bn: { Delhi:"দিল্লি",Mumbai:"মুম্বাই",Bangalore:"বেঙ্গালুরু",Kolkata:"কলকাতা",Chennai:"চেন্নাই",Chandigarh:"চণ্ডীগড়",Pune:"পুণে",Patna:"পাটনা",Hyderabad:"হায়দরাবাদ",Kanpur:"কানপুর",Jaipur:"জয়পুর",Lucknow:"লখনউ",Ahmedabad:"আহমেদাবাদ",Bhopal:"ভোপাল",Bhubaneswar:"ভুবনেশ্বর",Guwahati:"গুয়াহাটি",Thiruvananthapuram:"তিরুবনন্তপুরম",Dehradun:"দেহরাদুন",Raipur:"রায়পুর",Ranchi:"রাঁচি",Srinagar:"শ্রীনগর",Nagpur:"নাগপুর",Kochi:"কোচি",Gurgaon:"গুরুগ্রাম",Maharashtra:"মহারাষ্ট্র",Karnataka:"কর্ণাটক",Tamil_Nadu:"তামিলনাড়ু",Telangana:"তেলেঙ্গানা",Gujarat:"গুজরাত",Haryana:"হরিয়ানা",Punjab:"পাঞ্জাব",Kerala:"কেরল",Andhra_Pradesh:"অন্ধ্রপ্রদেশ",West_Bengal:"পশ্চিমবঙ্গ",Rajasthan:"রাজস্থান",Uttar_Pradesh:"উত্তরপ্রদেশ",Madhya_Pradesh:"মধ্যপ্রদেশ",Bihar:"বিহার",Odisha:"ওড়িশা",Assam:"আসাম",Jharkhand:"ঝাড়খণ্ড",Chhattisgarh:"ছত্তিশগড়",Uttarakhand:"উত্তরাখণ্ড",Goa:"গোয়া",Himachal_Pradesh:"হিমাচল প্রদেশ",Tripura:"ত্রিপুরা",Meghalaya:"মেঘালয়",Manipur:"মণিপুর",Nagaland:"নাগাল্যান্ড",Mizoram:"মিজোরাম",Arunachal_Pradesh:"অরুণাচল প্রদেশ",Sikkim:"সিক্কিম",Jammu_Kashmir:"জম্মু ও কাশ্মীর",Ladakh:"লাদাখ",Puducherry:"পুদুচেরি",Andaman_Nicobar:"আন্দামান ও নিকোবর",Rural_UP:"গ্রামীণ উত্তরপ্রদেশ",Rural_Bihar:"গ্রামীণ বিহার",Rural_Rajasthan:"গ্রামীণ রাজস্থান",Rural_MP:"গ্রামীণ মধ্যপ্রদেশ",Rural_Odisha:"গ্রামীণ ওড়িশা",Rural_Assam:"গ্রামীণ আসাম",Rural_WB:"গ্রামীণ পশ্চিমবঙ্গ",Rural_Jharkhand:"গ্রামীণ ঝাড়খণ্ড",Rural_Maharashtra:"গ্রামীণ মহারাষ্ট্র",Rural_Karnataka:"গ্রামীণ কর্ণাটক",Rural_AP:"গ্রামীণ অন্ধ্রপ্রদেশ",Rural_TN:"গ্রামীণ তামিলনাড়ু",Rural_Gujarat:"গ্রামীণ গুজরাত" },
  mr: { Delhi:"दिल्ली",Mumbai:"मुंबई",Bangalore:"बेंगलुरु",Kolkata:"कोलकाता",Chennai:"चेन्नई",Chandigarh:"चंडीगड",Pune:"पुणे",Patna:"पटना",Hyderabad:"हैदराबाद",Kanpur:"कानपूर",Jaipur:"जयपूर",Lucknow:"लखनौ",Ahmedabad:"अहमदाबाद",Bhopal:"भोपाळ",Bhubaneswar:"भुवनेश्वर",Guwahati:"गुवाहाटी",Thiruvananthapuram:"तिरुवनंतपुरम",Dehradun:"देहरादून",Raipur:"रायपूर",Ranchi:"रांची",Srinagar:"श्रीनगर",Nagpur:"नागपूर",Kochi:"कोची",Gurgaon:"गुरुग्राम",Maharashtra:"महाराष्ट्र",Karnataka:"कर्नाटक",Tamil_Nadu:"तमिळनाडू",Telangana:"तेलंगणा",Gujarat:"गुजरात",Haryana:"हरियाणा",Punjab:"पंजाब",Kerala:"केरळ",Andhra_Pradesh:"आंध्र प्रदेश",West_Bengal:"पश्चिम बंगाल",Rajasthan:"राजस्थान",Uttar_Pradesh:"उत्तर प्रदेश",Madhya_Pradesh:"मध्य प्रदेश",Bihar:"बिहार",Odisha:"ओडिशा",Assam:"आसाम",Jharkhand:"झारखंड",Chhattisgarh:"छत्तीसगड",Uttarakhand:"उत्तराखंड",Goa:"गोवा",Himachal_Pradesh:"हिमाचल प्रदेश",Tripura:"त्रिपुरा",Meghalaya:"मेघालय",Manipur:"मणिपूर",Nagaland:"नागालँड",Mizoram:"मिझोरम",Arunachal_Pradesh:"अरुणाचल प्रदेश",Sikkim:"सिक्कीम",Jammu_Kashmir:"जम्मू आणि काश्मीर",Ladakh:"लडाख",Puducherry:"पुदुच्चेरी",Andaman_Nicobar:"अंदमान आणि निकोबार",Rural_UP:"ग्रामीण उत्तर प्रदेश",Rural_Bihar:"ग्रामीण बिहार",Rural_Rajasthan:"ग्रामीण राजस्थान",Rural_MP:"ग्रामीण मध्य प्रदेश",Rural_Odisha:"ग्रामीण ओडिशा",Rural_Assam:"ग्रामीण आसाम",Rural_WB:"ग्रामीण पश्चिम बंगाल",Rural_Jharkhand:"ग्रामीण झारखंड",Rural_Maharashtra:"ग्रामीण महाराष्ट्र",Rural_Karnataka:"ग्रामीण कर्नाटक",Rural_AP:"ग्रामीण आंध्र प्रदेश",Rural_TN:"ग्रामीण तमिळनाडू",Rural_Gujarat:"ग्रामीण गुजरात" },
  te: { Delhi:"ఢిల్లీ",Mumbai:"ముంబై",Bangalore:"బెంగళూరు",Kolkata:"కోల్‌కతా",Chennai:"చెన్నై",Chandigarh:"చండీగఢ్",Pune:"పూణే",Patna:"పాట్నా",Hyderabad:"హైదరాబాద్",Kanpur:"కాన్పూర్",Jaipur:"జైపూర్",Lucknow:"లక్నో",Ahmedabad:"అహ్మదాబాద్",Bhopal:"భోపాల్",Bhubaneswar:"భువనేశ్వర్",Guwahati:"గువాహటి",Thiruvananthapuram:"తిరువనంతపురం",Dehradun:"దేహ్రాదూన్",Raipur:"రాయ్‌పూర్",Ranchi:"రాంచీ",Srinagar:"శ్రీనగర్",Nagpur:"నాగ్‌పూర్",Kochi:"కొచ్చి",Gurgaon:"గురుగ్రామ్",Maharashtra:"మహారాష్ట్ర",Karnataka:"కర్ణాటక",Tamil_Nadu:"తమిళనాడు",Telangana:"తెలంగాణ",Gujarat:"గుజరాత్",Haryana:"హర్యానా",Punjab:"పంజాబ్",Kerala:"కేరళ",Andhra_Pradesh:"ఆంధ్రప్రదేశ్",West_Bengal:"పశ్చిమ బెంగాల్",Rajasthan:"రాజస్థాన్",Uttar_Pradesh:"ఉత్తర ప్రదేశ్",Madhya_Pradesh:"మధ్య ప్రదేశ్",Bihar:"బీహార్",Odisha:"ఒడిశా",Assam:"అస్సాం",Jharkhand:"జార్ఖండ్",Chhattisgarh:"ఛత్తీస్‌గఢ్",Uttarakhand:"ఉత్తరాఖండ్",Goa:"గోవా",Himachal_Pradesh:"హిమాచల్ ప్రదేశ్",Tripura:"త్రిపుర",Meghalaya:"మేఘాలయ",Manipur:"మణిపూర్",Nagaland:"నాగాలాండ్",Mizoram:"మిజోరం",Arunachal_Pradesh:"అరుణాచల్ ప్రదేశ్",Sikkim:"సిక్కిం",Jammu_Kashmir:"జమ్మూ మరియు కాశ్మీర్",Ladakh:"లడఖ్",Puducherry:"పుదుచ్చేరి",Andaman_Nicobar:"అండమాన్ మరియు నికోబార్",Rural_UP:"గ్రామీణ ఉత్తర ప్రదేశ్",Rural_Bihar:"గ్రామీణ బీహార్",Rural_Rajasthan:"గ్రామీణ రాజస్థాన్",Rural_MP:"గ్రామీణ మధ్య ప్రదేశ్",Rural_Odisha:"గ్రామీణ ఒడిశా",Rural_Assam:"గ్రామీణ అస్సాం",Rural_WB:"గ్రామీణ పశ్చిమ బెంగాల్",Rural_Jharkhand:"గ్రామీణ జార్ఖండ్",Rural_Maharashtra:"గ్రామీణ మహారాష్ట్ర",Rural_Karnataka:"గ్రామీణ కర్ణాటక",Rural_AP:"గ్రామీణ ఆంధ్రప్రదేశ్",Rural_TN:"గ్రామీణ తమిళనాడు",Rural_Gujarat:"గ్రామీణ గుజరాత్" },
  ta: { Delhi:"டெல்லி",Mumbai:"மும்பை",Bangalore:"பெங்களூரு",Kolkata:"கொல்கத்தா",Chennai:"சென்னை",Chandigarh:"சண்டிகர்",Pune:"புனே",Patna:"பாட்னா",Hyderabad:"ஹைதராபாத்",Kanpur:"கான்பூர்",Jaipur:"ஜெய்ப்பூர்",Lucknow:"லக்னோ",Ahmedabad:"அகமதாபாத்",Bhopal:"போபால்",Bhubaneswar:"புவனேஸ்வர்",Guwahati:"குவாஹாட்டி",Thiruvananthapuram:"திருவனந்தபுரம்",Dehradun:"டேராடூன்",Raipur:"ராய்ப்பூர்",Ranchi:"ராஞ்சி",Srinagar:"ஸ்ரீநகர்",Nagpur:"நாக்பூர்",Kochi:"கொச்சி",Gurgaon:"குருகிராம்",Maharashtra:"மகாராஷ்டிரா",Karnataka:"கர்நாடகா",Tamil_Nadu:"தமிழ்நாடு",Telangana:"தெலங்காணா",Gujarat:"குஜராத்",Haryana:"ஹரியானா",Punjab:"பஞ்சாப்",Kerala:"கேரளா",Andhra_Pradesh:"ஆந்திரப்பிரதேசம்",West_Bengal:"மேற்கு வங்காளம்",Rajasthan:"ராஜஸ்தான்",Uttar_Pradesh:"உத்தரப் பிரதேசம்",Madhya_Pradesh:"மத்தியப் பிரதேசம்",Bihar:"பீகார்",Odisha:"ஒடிசா",Assam:"அசாம்",Jharkhand:"ஜார்க்கண்ட்",Chhattisgarh:"சத்தீஸ்கர்",Uttarakhand:"உத்தராகண்ட்",Goa:"கோவா",Himachal_Pradesh:"இமாச்சலப் பிரதேசம்",Tripura:"திரிபுரா",Meghalaya:"மேகாலயா",Manipur:"மணிப்பூர்",Nagaland:"நாகாலாந்து",Mizoram:"மிசோரம்",Arunachal_Pradesh:"அருணாசலப் பிரதேசம்",Sikkim:"சிக்கிம்",Jammu_Kashmir:"ஜம்மு காஷ்மீர்",Ladakh:"லடாக்",Puducherry:"புதுச்சேரி",Andaman_Nicobar:"அந்தமான் நிக்கோபார்",Rural_UP:"கிராமப்புற உத்தரப் பிரதேசம்",Rural_Bihar:"கிராமப்புற பீகார்",Rural_Rajasthan:"கிராமப்புற ராஜஸ்தான்",Rural_MP:"கிராமப்புற மத்தியப் பிரதேசம்",Rural_Odisha:"கிராமப்புற ஒடிசா",Rural_Assam:"கிராமப்புற அசாம்",Rural_WB:"கிராமப்புற மேற்கு வங்காளம்",Rural_Jharkhand:"கிராமப்புற ஜார்க்கண்ட்",Rural_Maharashtra:"கிராமப்புற மகாராஷ்டிரா",Rural_Karnataka:"கிராமப்புற கர்நாடகா",Rural_AP:"கிராமப்புற ஆந்திரப்பிரதேசம்",Rural_TN:"கிராமப்புற தமிழ்நாடு",Rural_Gujarat:"கிராமப்புற குஜராத்" },
  gu: { Delhi:"દિલ્હી",Mumbai:"મુંબઈ",Bangalore:"બેંગલુરુ",Kolkata:"કોલકાતા",Chennai:"ચેન્નઈ",Chandigarh:"ચંડીગઢ",Pune:"પુણે",Patna:"પટના",Hyderabad:"હૈદરાબાદ",Kanpur:"કાનપુર",Jaipur:"જયપુર",Lucknow:"લખનૌ",Ahmedabad:"અમદાવાદ",Bhopal:"ભોપાલ",Bhubaneswar:"ભુવનેશ્વર",Guwahati:"ગુવાહાટી",Thiruvananthapuram:"તિરુવનંતપુરમ",Dehradun:"દેહરાદૂન",Raipur:"રાયપુર",Ranchi:"રાંચી",Srinagar:"શ્રીનગર",Nagpur:"નાગપુર",Kochi:"કોચી",Gurgaon:"ગુરુગ્રામ",Maharashtra:"મહારાષ્ટ્ર",Karnataka:"કર્ણાટક",Tamil_Nadu:"તમિલનાડુ",Telangana:"તેલંગાણા",Gujarat:"ગુજરાત",Haryana:"હરિયાણા",Punjab:"પંજાબ",Kerala:"કેરળ",Andhra_Pradesh:"આંધ્ર પ્રદેશ",West_Bengal:"પશ્ચિમ બંગાળ",Rajasthan:"રાજસ્થાન",Uttar_Pradesh:"ઉત્તર પ્રદેશ",Madhya_Pradesh:"મધ્ય પ્રદેશ",Bihar:"બિહાર",Odisha:"ઓડિશા",Assam:"આસામ",Jharkhand:"ઝારખંડ",Chhattisgarh:"છત્તીસગઢ",Uttarakhand:"ઉત્તરાખંડ",Goa:"ગોવા",Himachal_Pradesh:"હિમાચલ પ્રદેશ",Tripura:"ત્રિપુરા",Meghalaya:"મેઘાલય",Manipur:"મણિપુર",Nagaland:"નાગાલેન્ડ",Mizoram:"મિઝોરમ",Arunachal_Pradesh:"અરુણાચલ પ્રદેશ",Sikkim:"સિક્કિમ",Jammu_Kashmir:"જમ્મુ અને કાશ્મીર",Ladakh:"લદાખ",Puducherry:"પુદુચેરી",Andaman_Nicobar:"અંદામાન અને નિકોબાર",Rural_UP:"ગ્રામીણ ઉત્તર પ્રદેશ",Rural_Bihar:"ગ્રામીણ બિહાર",Rural_Rajasthan:"ગ્રામીણ રાજસ્થાન",Rural_MP:"ગ્રામીણ મધ્ય પ્રદેશ",Rural_Odisha:"ગ્રામીણ ઓડિશા",Rural_Assam:"ગ્રામીણ આસામ",Rural_WB:"ગ્રામીણ પશ્ચિમ બંગાળ",Rural_Jharkhand:"ગ્રામીણ ઝારખંડ",Rural_Maharashtra:"ગ્રામીણ મહારાષ્ટ્ર",Rural_Karnataka:"ગ્રામીણ કર્ણાટક",Rural_AP:"ગ્રામીણ આંધ્ર પ્રદેશ",Rural_TN:"ગ્રામીણ તમિલનાડુ",Rural_Gujarat:"ગ્રામીણ ગુજરાત" },
  kn: { Delhi:"ದೆಹಲಿ",Mumbai:"ಮುಂಬೈ",Bangalore:"ಬೆಂಗಳೂರು",Kolkata:"ಕೋಲ್ಕತ್ತಾ",Chennai:"ಚೆನ್ನೈ",Chandigarh:"ಚಂಡೀಗಢ",Pune:"ಪುಣೆ",Patna:"ಪಾಟ್ನಾ",Hyderabad:"ಹೈದರಾಬಾದ್",Kanpur:"ಕಾನ್ಪುರ",Jaipur:"ಜೈಪುರ",Lucknow:"ಲಕ್ನೋ",Ahmedabad:"ಅಹಮದಾಬಾದ್",Bhopal:"ಭೋಪಾಲ",Bhubaneswar:"ಭುವನೇಶ್ವರ",Guwahati:"ಗುವಾಹಾಟಿ",Thiruvananthapuram:"ತಿರುವನಂತಪುರಂ",Dehradun:"ದೆಹ್ರದೂನ್",Raipur:"ರಾಯ್‌ಪುರ",Ranchi:"ರಾಂಚಿ",Srinagar:"ಶ್ರೀನಗರ",Nagpur:"ನಾಗಪುರ",Kochi:"ಕೊಚ್ಚಿ",Gurgaon:"ಗುರುಗ್ರಾಮ",Maharashtra:"ಮಹಾರಾಷ್ಟ್ರ",Karnataka:"ಕರ್ನಾಟಕ",Tamil_Nadu:"ತಮಿಳುನಾಡು",Telangana:"ತೆಲಂಗಾಣ",Gujarat:"ಗುಜರಾತ್",Haryana:"ಹರಿಯಾಣ",Punjab:"ಪಂಜಾಬ್",Kerala:"ಕೇರಳ",Andhra_Pradesh:"ಆಂಧ್ರಪ್ರದೇಶ",West_Bengal:"ಪಶ್ಚಿಮ ಬಂಗಾಳ",Rajasthan:"ರಾಜಸ್ಥಾನ",Uttar_Pradesh:"ಉತ್ತರ ಪ್ರದೇಶ",Madhya_Pradesh:"ಮಧ್ಯಪ್ರದೇಶ",Bihar:"ಬಿಹಾರ",Odisha:"ಒಡಿಶಾ",Assam:"ಅಸ್ಸಾಂ",Jharkhand:"ಝಾರ್ಖಂಡ್",Chhattisgarh:"ಛತ್ತೀಸ್‌ಗಢ",Uttarakhand:"ಉತ್ತರಾಖಂಡ",Goa:"ಗೋವಾ",Himachal_Pradesh:"ಹಿಮಾಚಲ ಪ್ರದೇಶ",Tripura:"ತ್ರಿಪುರ",Meghalaya:"ಮೇಘಾಲಯ",Manipur:"ಮಣಿಪುರ",Nagaland:"ನಾಗಾಲ್ಯಾಂಡ್",Mizoram:"ಮಿಜೋರಾಮ್",Arunachal_Pradesh:"ಅರುಣಾಚಲ ಪ್ರದೇಶ",Sikkim:"ಸಿಕ್ಕಿಂ",Jammu_Kashmir:"ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ",Ladakh:"ಲಡಾಖ್",Puducherry:"ಪುದುಚೇರಿ",Andaman_Nicobar:"ಅಂಡಮಾನ್ ಮತ್ತು ನಿಕೋಬಾರ್",Rural_UP:"ಗ್ರಾಮೀಣ ಉತ್ತರ ಪ್ರದೇಶ",Rural_Bihar:"ಗ್ರಾಮೀಣ ಬಿಹಾರ",Rural_Rajasthan:"ಗ್ರಾಮೀಣ ರಾಜಸ್ಥಾನ",Rural_MP:"ಗ್ರಾಮೀಣ ಮಧ್ಯಪ್ರದೇಶ",Rural_Odisha:"ಗ್ರಾಮೀಣ ಒಡಿಶಾ",Rural_Assam:"ಗ್ರಾಮೀಣ ಅಸ್ಸಾಂ",Rural_WB:"ಗ್ರಾಮೀಣ ಪಶ್ಚಿಮ ಬಂಗಾಳ",Rural_Jharkhand:"ಗ್ರಾಮೀಣ ಝಾರ್ಖಂಡ್",Rural_Maharashtra:"ಗ್ರಾಮೀಣ ಮಹಾರಾಷ್ಟ್ರ",Rural_Karnataka:"ಗ್ರಾಮೀಣ ಕರ್ನಾಟಕ",Rural_AP:"ಗ್ರಾಮೀಣ ಆಂಧ್ರಪ್ರದೇಶ",Rural_TN:"ಗ್ರಾಮೀಣ ತಮಿಳುನಾಡು",Rural_Gujarat:"ಗ್ರಾಮೀಣ ಗುಜರಾತ್" },
};

function indName(val, lang) { return (IND_NAMES[lang] || {})[val] || null; }
function regName(val, lang) { return (REG_NAMES[lang] || {})[val] || null; }
function stateName(val, lang) { return (REG_NAMES[lang] || {})[val] || STATES_IN.find(s => s.value === val)?.label || val; }
function locName(loc, lang) {
  const key = loc.nameKey || loc.value;
  return (LOCATION_I18N[lang] || {})[key] || (REG_NAMES[lang] || {})[key] || loc.label;
}

function regionLabel(id, lang, fallback) {
  const key = String(id || "");
  const named = (LOCATION_I18N[lang] || {})[key] || (REG_NAMES[lang] || {})[key];
  if (named) return named;
  if (fallback) return fallback;
  const place = placeFromRegionId(key);
  if (place) return place.name;
  return key.replace(/_/g, " ");
}

function placeList(places, lang) {
  const names = (places || []).map((p) => {
    const city = regionLabel(p.city, lang);
    return p.km > 0 ? tlf(lang, "costNote_place", { city, km: p.km }) : city;
  });
  return new Intl.ListFormat(lang, { type: "conjunction" }).format(names);
}

function costSourceNote(src, lang) {
  if (!src?.type) return null;
  const city = src.displayName || regionLabel(src.city, lang);
  if (src.type === "city_numbeo_scaled") {
    return src.housingSource === "own"
      ? tlf(lang, "costNote_cityRent", { city, n: src.listings })
      : tlf(lang, "costNote_numbeo", { city });
  }
  if (src.type === "derived_from_capital") {
    const capital = regionLabel(src.capital, lang, src.capital);
    return tlf(lang, "costNote_capital", { city, capital, km: src.kmFromCapital ?? "" });
  }
  if (src.type === "village_estimate") {
    return tlf(lang, "costNote_rural", { city, n: src.towns });
  }
  if (src.type === "adjusted_city") {
    return tlf(lang, "costNote_adjusted", { city, places: placeList(src.housingFrom, lang) });
  }
  if (src.type === "two_city") {
    const parts = [
      tlf(lang, `costNote_${src.housingSource}`, {
        city, n: src.listings, places: placeList(src.housingFrom, lang),
      }),
    ];
    if (src.nearMetro) parts.push(tlf(lang, "costNote_nearMetro", { city, metro: regionLabel(src.nearMetro.city, lang) }));
    parts.push(tlf(lang, "costNote_other", { places: placeList(src.otherFrom, lang) }));
    return parts.join(" ");
  }
  return null;
}

function verdictPolicyText(result, lang) {
  const assessment = result?.verdict?.assessment;
  if (!assessment) return result?.verdict?.policy || "";
  const key = (result.employmentType === "own_account_household" ? "policy_oa_" : "policy_") + assessment;
  const translated = tl(lang, key);
  return translated && translated !== key ? translated : (result.verdict.policy || "");
}

function resolveErrorMessage(picked, lang, stateVal) {
  if (picked?.code === "wrong_state") {
    return tlf(lang, "calc_wrongState", {
      city: picked.maybeOtherState?.cityLabel || "",
      foundState: stateName(picked.maybeOtherState?.state, lang) || picked.maybeOtherState?.stateLabel || "",
      state: stateName(stateVal, lang),
    });
  }
  const byCode = {
    not_found: "calc_cityNotFound",
    geocode_unavailable: "calc_geocodeUnavailable",
    geocode_failed: "calc_geocodeFailed",
    missing_input: "calc_errBoth",
    unmapped: "calc_cityUnmapped",
    cost_unavailable: "calc_cityCostFail",
  };
  const key = byCode[picked?.code];
  if (key) return tl(lang, key);
  return tl(lang, "calc_cityNotFound");
}

function lookupHint(picked, lang) {
  if (!picked?.ok || picked.method !== "town") return "";
  return tlf(lang, "locHint_town", { city: picked.cityLabel || "" });
}

function suggestionLabel(item, lang, stateVal) {
  const loc = allLocationsInState(stateVal).find((c) => c.value === item.value);
  return loc ? locName(loc, lang) : item.label;
}

// ── Sub-components ────────────────────────────────────────────────────────────


// ─── My Income Analysis panel (Use Case 2) ────────────────────────────────
function IncomeAnalysisPanel({ result, fmt, SYM, toUnit, ul, lang, startOpen = false }) {
  const [open, setOpen]             = useState(startOpen);
  const [incomeStr, setIncomeStr]   = useState('');
  const [incomeUnit, setIncomeUnit] = useState('monthly');
  const [userAlloc, setUserAlloc]   = useState({});
  const [loansStr, setLoansStr]     = useState('0');
  const [allocView, setAllocView]   = useState('benchmark');

  const toMonthly = (str, unit) => {
    const n = Number(str) || 0;
    if (unit === 'hourly')  return Math.round(n * 8 * 25);
    if (unit === 'annual')  return Math.round(n / 12);
    return n;
  };
  const userMonthly = toMonthly(incomeStr, incomeUnit);
  const uf = m => `${SYM}${fmt(toUnit(m))}${ul}`;

  const redistribute = (monthly) => {
    const s = {};
    CATEGORY_ORDER.forEach(cat => {
      s[cat] = String(Math.round((result.spendingShares?.[cat] || 0) / 100 * monthly));
    });
    setUserAlloc(s);
  };

  // Auto-redistribute whenever income changes
  useEffect(() => {
    if (userMonthly > 0) redistribute(userMonthly);
  }, [userMonthly]); // eslint-disable-line

  const loans      = Number(loansStr) || 0;
  const catList    = CATEGORY_ORDER.filter(c => (result.spendingShares?.[c] || 0) > 0);
  const totalAlloc = catList.reduce((s, c) => s + (Number(userAlloc[c]) || 0), 0) + loans;
  const surplus    = userMonthly - totalAlloc;

  const dlcAmt  = cat => Math.round((result.spendingShares?.[cat] || 0) / 100 * result.dwi.monthly);
  const userAmt = cat => Number(userAlloc[cat]) || 0;

  const percentileOf = income => {
    const p25 = result.wages.wageP25 ?? result.wages.realWageP25;
    const p50 = result.wages.wageP50 ?? result.wages.realWageP50;
    const p75 = result.wages.wageP75 ?? result.wages.realWageP75;
    if (!p25 || !p50 || !p75 || income <= 0) return null;
    if (income >= p75) return Math.min(99, Math.round(75 + (income - p75) / p75 * 20));
    if (income >= p50) return Math.round(50 + (income - p50) / (p75 - p50) * 25);
    if (income >= p25) return Math.round(25 + (income - p25) / (p50 - p25) * 25);
    return Math.max(1, Math.round(income / p25 * 25));
  };
  const userPx = percentileOf(userMonthly);

  // Include "Your income" in the list so sorting places it beside its natural Px neighbours
  const benchmarks = [
    { key:'user',  label: tl(lang,'income_your'), val:userMonthly,                     color:'var(--ink-primary)', bold:true },
    { key:'dlc',   label: tl(lang,'dwiLabel') || 'DLC', val:result.dwi.monthly, color:'var(--accent-terracotta)' },
    { key:'legal', label: tl(lang,'legalMin'),   val:result.wages.effectiveMinWage,   color:'var(--accent-olive)' },
    { key:'p25',   label: tl(lang,'wc_p25'), val:result.wages.wageP25 ?? result.wages.realWageP25, color:'var(--ink-secondary)' },
    { key:'p50',   label: tl(lang,'wc_p50'), val:result.wages.wageP50 ?? result.wages.realWageP50, color:'var(--ink-secondary)' },
    { key:'p75',   label: tl(lang,'wc_p75'), val:result.wages.wageP75 ?? result.wages.realWageP75, color:'var(--ink-secondary)' },
  ].filter(b => b.val > 0).sort((a, b) => b.val - a.val);
  const maxBench    = Math.max(...benchmarks.map(b => b.val), 1);
  const maxCatScale = Math.max(...catList.map(c => Math.max(dlcAmt(c), userAmt(c))), 1);

  const allocViews = [
    { key:'benchmark', label: tl(lang,'income_bench') },
    { key:'vs-dlc',    label: tl(lang,'income_vs_dlc') },
    { key:'vs-maslow', label: tl(lang,'income_maslow') },
  ];

  return (
    <div style={{ background:"var(--bg-paper)", border:"1px solid var(--rule-hairline)", borderRadius:2, padding:"20px 24px", marginTop:20 }}>
      {/* Collapsible header */}
      <button onClick={() => setOpen(o => !o)}
        style={{ width:"100%", display:"flex", justifyContent:"space-between",
          alignItems:"center", background:"transparent", border:"none",
          cursor:"pointer", padding:0, fontFamily:"inherit", marginBottom: open ? 16 : 0 }}>
        <div style={{ textAlign:"left" }}>
          <div style={{ fontWeight:600, fontSize:13, color:"var(--ink-primary)" }}>
            {lang === 'en' ? tl(lang, 'home_does_u2t') : tl(lang,'income_title')}
          </div>
          <div style={{ fontSize:11, color:"var(--ink-secondary)", marginTop:2 }}>
            {open ? tl(lang,'income_sub_open') : tl(lang,'income_sub_closed')}
          </div>
        </div>
        <span className={open ? "disclosure is-open" : "disclosure"} aria-hidden="true" />
      </button>

      {open && (
        <>
          {/* ── Income input ── */}
          <div style={{ background:"var(--bg-paper)", borderRadius:2, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ fontSize:11, color:"var(--ink-secondary)", marginBottom:8 }}>{tl(lang,'income_your')}</div>
            <div style={{ display:"flex", gap:6, alignItems:"center" }}>
              <div style={{ display:"flex", alignItems:"center", flex:1, minHeight:40,
                background:"#fff", borderRadius:2,
                border:"1px solid var(--rule-hairline)", padding:"8px 10px", gap:4 }}>
                <span style={{ fontSize:13, color:"var(--ink-secondary)" }}>{SYM}</span>
                <input
                  type="text" inputMode="numeric" placeholder="0"
                  value={incomeStr}
                  onChange={e => setIncomeStr(e.target.value.replace(/[^\d]/g,''))}
                  style={{ flex:1, border:"none", background:"transparent", fontSize:16,
                    fontWeight:600, color:"var(--ink-primary)", outline:"none",
                    fontFamily:"inherit", minWidth:0 }} />
              </div>
              <div style={{ display:"flex", gap:2, background:"var(--bg-panel)", borderRadius:2, padding:2 }}>
                {[['monthly', tl(lang,'income_mo')],['hourly', tl(lang,'income_hr')],['annual', tl(lang,'income_yr')]].map(([k,l]) => (
                  <button key={k} onClick={() => setIncomeUnit(k)}
                    style={{ padding:"5px 8px", borderRadius:2, border:"none", fontSize:11,
                      fontWeight:incomeUnit===k?600:400,
                      background:incomeUnit===k?"var(--ink-primary)":"transparent",
                      color:incomeUnit===k?"#fff":"var(--ink-secondary)",
                      cursor:"pointer", fontFamily:"inherit",
                      transition:"all 0.1s" }}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {userMonthly > 0 && incomeUnit !== 'monthly' && (
              <div style={{ fontSize:11, color:"var(--ink-secondary)", marginTop:6 }}>
                {tl(lang,'income_approx_mo').replace('{n}', uf(userMonthly))}
              </div>
            )}
          </div>

          {userMonthly > 0 && (
            <>
              {/* ── Category allocation grid ── */}
              <div style={{ marginBottom:14 }}>
                <div style={{ display:"flex", justifyContent:"space-between",
                  alignItems:"center", marginBottom:8 }}>
                  <div style={{ fontSize:11, fontWeight:600, color:"var(--ink-secondary)",
                    textTransform:"uppercase", letterSpacing:"0.06em" }}>
                    {tl(lang,'income_alloc')}
                  </div>
                  <button onClick={() => redistribute(userMonthly)}
                    style={{ fontSize:10, color:"var(--ink-secondary)", background:"transparent",
                      border:"1px solid var(--rule-hairline)", borderRadius:2, padding:"3px 8px",
                      cursor:"pointer", fontFamily:"inherit" }}>
                    {tl(lang,'income_reset')}
                  </button>
                </div>

                <div style={{ display:"grid",
                  gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:7 }}>
                  {catList.map(cat => {
                    const color = MASLOW_COLORS[CATEGORY_TIER[cat]] || 'var(--ink-secondary)';
                    return (
                      <div key={cat} style={{ padding:"9px 11px", background:"var(--bg-paper)",
                        borderRadius:2, border:"1px solid var(--rule-hairline)" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:5 }}>
                          <CategoryIcon category={cat} />
                          <span style={{ fontSize:11, color:"var(--ink-secondary)", flex:1,
                            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                            {tl(lang,'cat_'+cat)}
                          </span>
                          <span style={{
                            fontSize:8, fontWeight:600, letterSpacing:"0.05em",
                            textTransform:"uppercase",
                            color: classifyCategory(cat, result.lifestyle?.score) === 'want' ? "var(--accent-terracotta)" : "var(--accent-olive)",
                          }}>
                            {classifyCategory(cat, result.lifestyle?.score) === 'want' ? tl(lang,'sav_want') : tl(lang,'sav_need')}
                          </span>
                          <span style={{ width:6, height:6, background:color,
                            borderRadius:2, flexShrink:0, display:"block" }} />
                        </div>
                        <div style={{ display:"flex", alignItems:"center", gap:3 }}>
                          <span style={{ fontSize:11, color:"var(--ink-secondary)" }}>{SYM}</span>
                          <input
                            type="text" inputMode="numeric"
                            value={userAlloc[cat] ?? '0'}
                            onChange={e => setUserAlloc(a => ({
                              ...a, [cat]: e.target.value.replace(/[^\d]/g,'')
                            }))}
                            style={{ flex:1, border:"none", background:"transparent",
                              fontSize:13, fontWeight:600, color:"var(--ink-primary)",
                              outline:"none", fontFamily:"inherit", minWidth:0 }} />
                          <span style={{ fontSize:10, color:"var(--ink-secondary)" }}>{tl(lang,'unit_mo')}</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Loans / EMI */}
                  <div style={{ padding:"9px 11px", background:"var(--bg-paper)",
                    borderRadius:2, border:"1px solid var(--rule-hairline)" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:5 }}>
                      <Landmark {...ICON_PROPS} />
                      <span style={{ fontSize:11, color:"var(--accent-terracotta)", flex:1 }}>{tl(lang,'income_loans')}</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:3 }}>
                      <span style={{ fontSize:11, color:"var(--ink-secondary)" }}>{SYM}</span>
                      <input
                        type="text" inputMode="numeric"
                        value={loansStr}
                        onChange={e => setLoansStr(e.target.value.replace(/[^\d]/g,''))}
                        style={{ flex:1, border:"none", background:"transparent",
                          fontSize:13, fontWeight:600, color:"var(--accent-terracotta)",
                          outline:"none", fontFamily:"inherit", minWidth:0 }} />
                      <span style={{ fontSize:10, color:"var(--ink-secondary)" }}>{tl(lang,'unit_mo')}</span>
                    </div>
                  </div>
                </div>

                {/* Budget summary */}
                <div style={{ marginTop:10, display:"flex", gap:8, flexWrap:"wrap" }}>
                  {[
                    { label: tl(lang,'income_total_alloc'), val:uf(totalAlloc),  col:"var(--ink-primary)" },
                    { label: tl(lang,'income_your'),      val:uf(userMonthly), col:"var(--ink-primary)" },
                    { label: surplus >= 0 ? tl(lang,'income_unallocated') : tl(lang,'income_overbudget'),
                      val:(surplus>=0?"+":"")+uf(Math.abs(surplus))+(surplus<0?` ${tl(lang,'income_over')}`:""),
                      col: surplus >= 0 ? "var(--accent-olive)" : "var(--accent-terracotta)" },
                  ].map(c => (
                    <div key={c.label} style={{ flex:"1 1 100px", padding:"8px 10px",
                      background:"var(--bg-paper)", borderRadius:2 }}>
                      <div style={{ fontSize:10, color:"var(--ink-secondary)", marginBottom:3 }}>{c.label}</div>
                      <div style={{ fontSize:14, fontWeight:600, color:c.col }}>{c.val}</div>
                    </div>
                  ))}
                </div>
                {surplus > 0 && (
                  <div style={{ marginTop:10, padding:"8px 12px", background:"var(--bg-paper)",
                    borderRadius:2, fontSize:12, color:"var(--accent-olive)", lineHeight:1.6 }}>
                    {tl(lang,'sav_unallocated').replace('{n}', uf(surplus))}
                  </div>
                )}
              </div>

              {/* ── Three analysis views ── */}
              <div style={{ display:"flex", gap:4, marginBottom:14,
                background:"var(--bg-paper)", borderRadius:2, padding:3 }}>
                {allocViews.map(v => (
                  <button key={v.key} onClick={() => setAllocView(v.key)}
                    style={{ flex:1, padding:"6px 8px", borderRadius:2, border:"none",
                      fontSize:11, fontWeight:allocView===v.key?600:400,
                      background:allocView===v.key?"var(--ink-primary)":"transparent",
                      color:allocView===v.key?"#fff":"var(--ink-secondary)",
                      cursor:"pointer",
                      transition:"all 0.15s", fontFamily:"inherit" }}>
                    {v.label}
                  </button>
                ))}
              </div>

              {/* View 1 — Income Benchmark */}
              {allocView === 'benchmark' && (
                <div>
                  {userPx !== null && (
                    <div style={{ marginBottom:12, padding:"8px 12px", borderRadius:2,
                      fontSize:12, lineHeight:1.6,
                      background: userMonthly >= result.dwi.monthly ? "var(--bg-paper)" : "var(--bg-paper)",
                      color: userMonthly >= result.dwi.monthly ? "var(--accent-olive)" : "var(--accent-terracotta)" }}>
                      {tl(lang,'income_at_p').replace('{p}', userPx)}
                      {userMonthly >= result.dwi.monthly
                        ? tl(lang,'income_meets_dlc').replace('{n}', uf(result.dwi.monthly))
                        : tl(lang,'income_below_dlc').replace('{n}', uf(result.dwi.monthly - userMonthly))}
                    </div>
                  )}
                  {benchmarks.map(b => (
                    <div key={b.key} style={{ display:"flex", alignItems:"center",
                      gap:8, marginBottom:5 }}>
                      <div style={{ fontSize:11, width:72, flexShrink:0,
                        color: b.bold ? "var(--ink-primary)" : "var(--ink-secondary)",
                        fontWeight: b.bold ? 700 : 400 }}>
                        {b.label}
                      </div>
                      <div style={{ flex:1, height:7, background:"var(--rule-hairline)",
                        borderRadius:2, overflow:"hidden" }}>
                        <div style={{ height:"100%", width:`${b.val/maxBench*100}%`,
                          background:b.color, borderRadius:2,
                          transition:"width 0.5s ease" }} />
                      </div>
                      <div style={{ fontSize:13, width:90, textAlign:"right", flexShrink:0,
                        color: b.bold ? "var(--ink-primary)" : "var(--ink-secondary)",
                        fontWeight: b.bold ? 700 : 400 }}>
                        {uf(b.val)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* View 2 — DLC vs Actual */}
              {allocView === 'vs-dlc' && (
                <div>
                  <div style={{ display:"flex", gap:14, marginBottom:12, flexWrap:"wrap" }}>
                    {[
                      { color:"var(--ink-secondary)", label: tl(lang,'income_your_alloc') },
                      { color:"var(--accent-terracotta)", label: tl(lang,'income_gap_to') },
                      { color:"var(--accent-olive)", label: tl(lang,'income_surplus_above') },
                    ].map(l => (
                      <div key={l.label} style={{ display:"flex", alignItems:"center", gap:5 }}>
                        <span style={{ width:12, height:5, background:l.color,
                          borderRadius:2, display:"block" }} />
                        <span style={{ fontSize:11, color:"var(--ink-secondary)" }}>{l.label}</span>
                      </div>
                    ))}
                  </div>
                  {catList.map((cat, i) => {
                    const curTier   = CATEGORY_TIER[cat];
                    const showTier  = i === 0 || CATEGORY_TIER[catList[i-1]] !== curTier;
                    const color     = MASLOW_COLORS[curTier] || 'var(--ink-secondary)';
                    const catDlc    = dlcAmt(cat);
                    const catActual = userAmt(cat);
                    const catDiff   = catDlc - catActual; // positive = shortfall
                    const isShort   = catDiff > 0;
                    const isSurp    = catDiff < 0;
                    const baseW     = Math.min(catDlc, catActual) / maxCatScale * 100;
                    const extW      = Math.abs(catDiff) / maxCatScale * 100;

                    return (
                      <div key={cat}>
                        {showTier && (
                          <div style={{ fontSize:10, fontWeight:600, color,
                            textTransform:"uppercase", letterSpacing:"0.06em",
                            marginTop:i===0?0:12, marginBottom:4,
                            borderLeft:`2px solid ${color}`, paddingLeft:7 }}>
                            {tl(lang,'tier_'+curTier)}
                          </div>
                        )}
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                          <div style={{ fontSize:11, color:"var(--ink-secondary)", width:90, flexShrink:0 }}>
                            {tl(lang,'cat_'+cat)}
                          </div>
                          <div style={{ flex:1, height:8, background:"var(--rule-hairline)",
                            borderRadius:2, overflow:"hidden", display:"flex" }}>
                            <div style={{ width:`${baseW}%`, height:"100%",
                              background: isShort ? "var(--ink-secondary)" : color,
                              flexShrink:0, transition:"width 0.5s ease" }} />
                            {extW > 0.3 && (
                              <div style={{ width:`${extW}%`, height:"100%",
                                background: isShort ? "var(--accent-terracotta)" : "var(--accent-olive)",
                                flexShrink:0, transition:"width 0.5s ease" }} />
                            )}
                          </div>
                          <div style={{ fontSize:13, color:"var(--ink-secondary)",
                            width:76, textAlign:"right", flexShrink:0 }}>
                            {uf(catActual)}
                          </div>
                          <div style={{ fontSize:13, fontWeight:600, width:80,
                            textAlign:"right", flexShrink:0,
                            color: isShort ? "var(--accent-terracotta)" : isSurp ? "var(--accent-olive)" : "var(--ink-secondary)" }}>
                            {isShort ? `−${uf(catDiff)}` : isSurp ? `+${uf(-catDiff)}` : '—'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {/* Total */}
                  {(() => {
                    const totalDlc    = catList.reduce((s,c) => s + dlcAmt(c), 0);
                    const totalActual = catList.reduce((s,c) => s + userAmt(c), 0);
                    const gap         = totalDlc - totalActual;
                    return (
                      <div style={{ marginTop:12, padding:"9px 14px", borderRadius:2,
                        display:"flex", justifyContent:"space-between", alignItems:"center",
                        background: gap > 0 ? "var(--bg-paper)" : "var(--bg-paper)",
                        borderLeft:`3px solid ${gap > 0 ? "var(--accent-terracotta)" : "var(--accent-olive)"}` }}>
                        <span style={{ fontSize:12, color: gap > 0 ? "var(--accent-terracotta)" : "var(--accent-olive)" }}>
                          {gap > 0 ? tl(lang,'income_short_of') : tl(lang,'income_meets_or')}
                        </span>
                        <span style={{ fontSize:13, fontWeight:600,
                          color: gap > 0 ? "var(--accent-terracotta)" : "var(--accent-olive)" }}>
                          {gap > 0 ? `−${uf(gap)}` : `+${uf(-gap)}`}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* View 3 — Maslow Fit */}
              {allocView === 'vs-maslow' && (
                <div>
                  <div style={{ fontSize:11, color:"var(--ink-secondary)", marginBottom:12 }}>
                    {tl(lang,'income_pct_vs')}
                    Terracotta = over-weighted · Dark ink = under-weighted.
                  </div>
                  {catList.map((cat, i) => {
                    const curTier     = CATEGORY_TIER[cat];
                    const showTier    = i === 0 || CATEGORY_TIER[catList[i-1]] !== curTier;
                    const color       = MASLOW_COLORS[curTier] || 'var(--ink-secondary)';
                    const recommended = result.spendingShares?.[cat] || 0;
                    const actPct      = userMonthly > 0
                      ? userAmt(cat) / userMonthly * 100 : 0;
                    const diff        = actPct - recommended;

                    return (
                      <div key={cat}>
                        {showTier && (
                          <div style={{ fontSize:10, fontWeight:600, color,
                            textTransform:"uppercase", letterSpacing:"0.06em",
                            marginTop:i===0?0:12, marginBottom:4,
                            borderLeft:`2px solid ${color}`, paddingLeft:7 }}>
                            {tl(lang,'tier_'+curTier)}
                          </div>
                        )}
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                          <div style={{ fontSize:11, color:"var(--ink-secondary)", width:90, flexShrink:0 }}>
                            {tl(lang,'cat_'+cat)}
                          </div>
                          <div style={{ flex:1 }}>
                            {/* Recommended % */}
                            <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:2 }}>
                              <div style={{ fontSize:9, color:"var(--ink-secondary)", width:22, flexShrink:0,
                                textAlign:"right" }}>Rec</div>
                              <div style={{ flex:1, height:5, background:"var(--rule-hairline)",
                                borderRadius:2, overflow:"hidden" }}>
                                <div style={{ height:"100%", width:`${recommended}%`,
                                  background:color, opacity:0.55, borderRadius:2,
                                  transition:"width 0.4s ease" }} />
                              </div>
                              <div style={{ fontSize:10, color:"var(--ink-secondary)", width:28,
                                textAlign:"right", flexShrink:0 }}>
                                {Math.round(recommended)}%
                              </div>
                            </div>
                            {/* Your % */}
                            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                              <div style={{ fontSize:9, color:"var(--ink-primary)", width:22, flexShrink:0,
                                textAlign:"right" }}>You</div>
                              <div style={{ flex:1, height:5, background:"var(--rule-hairline)",
                                borderRadius:2, overflow:"hidden" }}>
                                <div style={{ height:"100%",
                                  width:`${Math.min(actPct, 100)}%`,
                                  background: Math.abs(diff) < 2 ? color
                                    : diff > 0 ? "var(--accent-terracotta)" : "var(--ink-primary)",
                                  borderRadius:2, transition:"width 0.4s ease" }} />
                              </div>
                              <div style={{ fontSize:10, width:28, textAlign:"right",
                                flexShrink:0, fontWeight:600,
                                color: Math.abs(diff) < 2 ? "var(--ink-secondary)"
                                  : diff > 0 ? "var(--accent-terracotta)" : "var(--ink-primary)" }}>
                                {Math.round(actPct)}%
                              </div>
                            </div>
                          </div>
                          {/* Delta */}
                          <div style={{ fontSize:10, fontWeight:600, width:34,
                            textAlign:"right", flexShrink:0,
                            color: Math.abs(diff) < 2 ? "var(--ink-secondary)"
                              : diff > 0 ? "var(--accent-terracotta)" : "var(--ink-primary)" }}>
                            {Math.abs(diff) < 0.5 ? '—'
                              : diff > 0 ? `+${Math.round(diff)}%`
                              : `${Math.round(diff)}%`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

function DignityLedger({ result, lang, fmt, SYM, toUnit, ul, ht }) {
  const s = UI[lang] || UI.en;
  const uf = (m) => `${SYM}${fmt(toUnit(m))}${ul}`;
  const legal = Number(result.wages.effectiveMinWage) || 0;
  const prevailing = Number(result.wages.realWageP50) || 0;
  const dignity = Number(result.dwi.monthly) || 0;
  const max = Math.max(legal, prevailing, dignity, 1);
  const isOA = result.employmentType === "own_account_household";
  const costs = [
    { key: "legal", label: s.legalMinLabel, value: legal, color: "var(--accent-olive)" },
    { key: "prevailing", label: isOA ? s.prevWageOA : tl(lang, "prevWageLabel"), value: prevailing, color: "var(--ink-primary)", subscript: tl(lang, "prevWagePct") },
    { key: "dignity", label: s.dwiLabel, value: dignity, color: "var(--accent-terracotta)", highlight: true },
  ].sort((a, b) => a.value - b.value || a.key.localeCompare(b.key));
  const categories = CATEGORY_ORDER.filter(c => (result.spendingShares?.[c] || 0) > 0);
  const crisis = getHierarchyTier(result) === 4;
  const prevailingAboveDlc = prevailing >= dignity;
  const statusLabel = crisis
    ? ht.shortLabel
    : prevailingAboveDlc
      ? (lang === "en" ? "Prevailing wage is above the dignified living cost" : ht.shortLabel)
      : ht.shortLabel;

  return (
    <>
      <section className="wage-comparison">
        <div className="wage-comparison-head">
          <div className="eyebrow">{lang === "en" ? "Dignity Ledger" : s.dwiLabel}</div>
          {crisis || !prevailingAboveDlc ? (
            <span className="ledger-status is-alert" role="img" aria-label={statusLabel} title={statusLabel}>
              <CircleAlert size={16} strokeWidth={1.5} aria-hidden="true" />
            </span>
          ) : (
            <span className="ledger-status is-ok" role="img" aria-label={statusLabel} title={statusLabel}>
              <CircleCheck size={16} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="wage-comparison-grid">
          {costs.map(item => (
            <div key={item.key} className={item.highlight ? "wage-comparison-item is-dignity" : "wage-comparison-item"}>
              <div className="eyebrow">
                {item.label}
                {item.subscript && <sub className="wage-subscript">{item.subscript}</sub>}
              </div>
              <div className="wage-comparison-value">
                <span className="wage-amount">{SYM}{fmt(toUnit(item.value))}</span>
                <span className="wage-unit">{ul}</span>
              </div>
              <div className="wage-track" aria-hidden="true">
                <div style={{ width: `${Math.max(0, item.value / max * 100)}%`, background: item.color }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="dignity-breakdown">
        <h2>{lang === "en" ? "Itemized cost basket" : tl(lang, "spend_heading")}</h2>
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">{lang === "en" ? "Category" : tl(lang, "spend_heading")}</th>
                <th scope="col" className="ledger-tier">{lang === "en" ? "Need" : tl(lang, "sav_need")}</th>
                <th scope="col" className="numeric">%</th>
                <th scope="col" className="numeric">{s.dwiLabel}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(cat => {
                const share = result.spendingShares?.[cat] || 0;
                return (
                  <tr key={cat}>
                    <td>
                      <span className="ledger-category">
                        <CategoryIcon category={cat} />
                        {tl(lang, "cat_" + cat)}
                      </span>
                    </td>
                    <td className="ledger-tier muted">{tl(lang, "tier_" + CATEGORY_TIER[cat])}</td>
                    <td className="numeric">{share}%</td>
                    <td className="numeric">{uf(Math.round(share / 100 * result.dwi.monthly))}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{s.dwiLabel}</th>
                <td className="ledger-tier" />
                <td />
                <td className="numeric">{uf(result.dwi.monthly)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="source-note">{tl(lang, "sav_buffer")}</p>
      </section>
    </>
  );
}

function ResultPanel({ result, lang }) {
  const [unit, setUnit] = useState("monthly");
  const [resultView, setResultView] = useState("cost");
  const s = UI[lang] || UI.en;
  const isOA = result.employmentType === 'own_account_household';
  const tier = getHierarchyTier(result);
  const style = HIERARCHY_TIER_STYLE[tier] || HIERARCHY_TIER_STYLE[3];
  const ht = {
    ...style,
    label:       tl(lang, `ht${tier}_label`),
    shortLabel:  tl(lang, `ht${tier}_short`),
    // Tier 4 means pay is below the legal minimum. In a few places it still covers the DLC.
    description: tl(lang, tier === 4 && result.wages.realWageP50 >= result.dwi.monthly ? 'ht4_descMin' : `ht${tier}_desc`),
  };

  const toUnit = (m) => unit==="hourly" ? m/208 : unit==="annually" ? m*12 : m;
  const ul = unit==="hourly" ? tl(lang,'unit_hr') : unit==="annually" ? tl(lang,'unit_yr') : tl(lang,'unit_mo');
  const uf = (m) => `${SYM}${fmt(toUnit(m))}${ul}`;

  const diagnosticBody = tl(lang,'diagnosticBody').replace('{n}', String(result.householdNorm?.familySize || 3));
  const asuseMatchLabel = result.asuseContext?.coverageTier === 'asuse_state_match' ? s.asuseStateMatch : s.asuseNational;
  const coverageLabel = result.dataCoverage
    ? (result.dataCoverage.level==="none" ? s.noData
      : result.dataCoverage.level==="low" ? s.lowData
      : result.dataCoverage.level==="high" ? s.goodData
      : s.modData)
    : null;

  useEffect(() => {
    setResultView("cost");
  }, [result]);

  return (
    <div className="calc-results">
      <div className="result-tabs" role="tablist" aria-label={tl(lang, "home_doesH2")}>
        {[
          ["cost", tl(lang, "home_does_u1t")],
          ["compare", tl(lang, "home_does_u2t")],
        ].map(([key, label], i) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`result-tab-${key}`}
            aria-controls={`result-panel-${key}`}
            aria-selected={resultView === key}
            tabIndex={resultView === key ? 0 : -1}
            className={resultView === key ? "is-active" : undefined}
            onClick={() => setResultView(key)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next = key === "cost" ? "compare" : "cost";
                setResultView(next);
                document.getElementById(`result-tab-${next}`)?.focus();
              }
            }}
          >
            <span className="tab-index">0{i + 1}</span> {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="result-panel-cost" aria-labelledby="result-tab-cost" hidden={resultView !== "cost"}>
      <div className="unit-segments" role="group" aria-label={s.monthly}>
        {[["hourly",s.hourly],["monthly",s.monthly],["annually",s.annually]].map(([u,lbl]) => (
          <button key={u} type="button" onClick={() => setUnit(u)} className={unit===u ? "is-active" : undefined} aria-pressed={unit===u}>
            {lbl.charAt(0).toUpperCase() + lbl.slice(1)}
          </button>
        ))}
      </div>

      <DignityLedger result={result} lang={lang} fmt={fmt} SYM={SYM} toUnit={toUnit} ul={ul} ht={ht} />

      <DwiSummary result={result} lang={lang} />

      {result.savingsAdvice && (
        <SavingsAdvice advice={result.savingsAdvice} fmt={fmt} sym={SYM} lang={lang} />
      )}

      <section className="result-note">
        <div className="eyebrow">{s.priorityTier} {tier} · {ht.shortLabel}</div>
        <p>{ht.description}</p>
        <p>{verdictPolicyText(result, lang)}</p>
        {costSourceNote(result.costBasketSource, lang) && (
          <p className="source-note">{costSourceNote(result.costBasketSource, lang)}</p>
        )}
        {result.wages.informality === null && <p className="source-note">{s.informalityNA}</p>}
        {result.wages.informality && <p>{s.informality}</p>}
        {coverageLabel && <p className="source-note">{coverageLabel}</p>}
      </section>

      {isOA && result.asuseContext && (
        <section className="result-note">
          <div className="eyebrow">{s.asuse_title}</div>
          <p>{s.asuse_body} · {asuseMatchLabel} · {result.asuseContext.avgEnterpriseWorkers} {tl(lang, "workers_per_ent")}</p>
        </section>
      )}

      {result.householdNorm && (
        <p className="source-note"><strong>{s.diagnosticNote}</strong> {diagnosticBody}</p>
      )}
      <p className="source-note"><strong>{s.takeHomeTitle}</strong> {s.takeHomeBody}</p>

      {(tier === 2 || tier === 3) && (
        <section className="result-note">
          {tier === 2 && (
            <p>
              {s.t2_maslow} <strong>{tl(lang, `lifestyle_${result.lifestyle.tier.replace("-", "")}`)}{tl(lang, "tier_suffix")}</strong> {s.t2_tier_worker} <strong>{uf(result.costBasket.totalWithBuffer)}</strong>. {s.t2_legal} (<strong>{uf(result.wages.effectiveMinWage)}</strong>) {s.t2_exceeds}
            </p>
          )}
          {tier === 3 && (
            <p>
              {s.t3_prevailing} (<strong>{uf(result.wages.realWageP50)}</strong>) {s.t3_fall_below} (<strong>{uf(result.costBasket.totalWithBuffer)}</strong>). {s.t3_cant_meet}
            </p>
          )}
        </section>
      )}

      {(result.wages.isPieceRate || result.wages.ctcDistortionRisk || result.wages.overtimeRisk) && (
        <section className="result-note">
          <div className="eyebrow">{s.cowTitle}</div>
          {result.wages.isPieceRate && <p>{s.pieceRate}</p>}
          {result.wages.ctcDistortionRisk && <p>{s.ctcRisk}</p>}
          {result.wages.overtimeRisk && <p>{s.overtimeRisk}</p>}
        </section>
      )}

      <p className="source-note"><strong>{s.forRefOnly}</strong> {s.forRefBody}</p>

      </div>

      <div role="tabpanel" id="result-panel-compare" aria-labelledby="result-tab-compare" hidden={resultView !== "compare"}>
        <IncomeAnalysisPanel
          result={result} fmt={fmt} SYM={SYM} toUnit={toUnit} ul={ul} lang={lang}
          startOpen
        />
      </div>
    </div>
  );
}

// ── Feedback Panel ────────────────────────────────────────────────────────────

function parseRupeeInput(value) {
  const trimmed = String(value || "").replace(/,/g, "").trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function FeedbackPanel({ result, lang, sessionId }) {
  const s = UI[lang] || UI.en;
  const [thumbs,    setThumbs]    = useState(null);
  const [text,      setText]      = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [figures,   setFigures]   = useState([]);
  const [rightDlc,  setRightDlc]  = useState("");
  const [rightMin,  setRightMin]  = useState("");
  const [rightPrev, setRightPrev] = useState("");
  const [localRent, setLocalRent] = useState("");
  const [situation, setSituation] = useState("");
  const [shareLoc,  setShareLoc]  = useState(false);
  const [locBusy,   setLocBusy]   = useState(false);
  const [locNote,   setLocNote]   = useState("");
  const [deviceFix, setDeviceFix] = useState(null);

  const shownDlc = Math.round(result.dwi.monthly);
  const shownMin = Math.round(result.wages.effectiveMinWage);
  const shownPrev = Math.round(result.wages.realWageP50);
  const employmentType = result.employmentType || result.input?.employmentType || "wage_employed";
  const disagreeOpen = thumbs === "down";

  const canSubmit = (thumbs !== null || text.trim().length > 0) && !submitted;

  const resetSurvey = () => {
    setFigures([]);
    setRightDlc(""); setRightMin(""); setRightPrev(""); setLocalRent("");
    setSituation("");
    setShareLoc(false); setLocBusy(false); setLocNote(""); setDeviceFix(null);
  };

  const handleClear = () => { setThumbs(null); setText(""); setError(""); resetSurvey(); };

  const toggleFigure = (key) => {
    setFigures((prev) => {
      if (key === "unsure") return prev.includes("unsure") ? [] : ["unsure"];
      const withoutUnsure = prev.filter((k) => k !== "unsure");
      return withoutUnsure.includes(key)
        ? withoutUnsure.filter((k) => k !== key)
        : [...withoutUnsure, key];
    });
  };

  const requestDeviceLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setShareLoc(false);
      setDeviceFix(null);
      setLocNote(s.fb_locationUnavailable);
      return;
    }
    setLocBusy(true);
    setLocNote("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let city = null, regionName = null, stateName = null;
        try {
          const res = await fetch("/api/reverse-geo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat, lon }),
          });
          const data = await res.json();
          if (data?.ok) {
            city = data.cityLabel || null;
            regionName = data.region || null;
            stateName = data.stateLabel || data.state || null;
          }
        } catch { /* coords still stored without a city label */ }
        setDeviceFix({ lat, lon, city, region: regionName, state: stateName });
        setShareLoc(true);
        setLocBusy(false);
        setLocNote(s.fb_locationShared);
      },
      () => {
        setShareLoc(false);
        setDeviceFix(null);
        setLocBusy(false);
        setLocNote(s.fb_locationDenied);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
    );
  };

  const handleShareLoc = (checked) => {
    if (!checked) {
      setShareLoc(false);
      setDeviceFix(null);
      setLocNote("");
      return;
    }
    setShareLoc(true);
    requestDeviceLocation();
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true); setError("");
    try {
      const payload = {
        session_id:  sessionId,
        thumbs,
        comment:     text.trim() || null,
        industry:    result.input.industry,
        region:      result.input.region,
        family_size: result.input.familySize,
        dwi_monthly: result.dwi.monthly,
        employment_type: employmentType,
      };
      if (thumbs === "down") {
        payload.disagree_figures = figures;
        payload.shown_dlc = shownDlc;
        payload.shown_legal_min = shownMin;
        payload.shown_prevailing = shownPrev;
        payload.suggested_dlc = figures.includes("dlc") ? parseRupeeInput(rightDlc) : null;
        payload.suggested_legal_min = figures.includes("legal_min") ? parseRupeeInput(rightMin) : null;
        payload.suggested_prevailing = figures.includes("prevailing") ? parseRupeeInput(rightPrev) : null;
        payload.reported_rent = parseRupeeInput(localRent);
        payload.respondent_situation = situation || null;
        payload.device_location_opt_in = Boolean(shareLoc && deviceFix);
        if (shareLoc && deviceFix) {
          payload.device_lat = deviceFix.lat;
          payload.device_lon = deviceFix.lon;
          payload.device_city = deviceFix.city;
          payload.device_region = deviceFix.region;
          payload.device_state = deviceFix.state;
        }
      }
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Error"); }
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div style={{ margin:"24px 0", padding:"18px 22px", background:"var(--bg-paper)", border:"1px solid var(--rule-hairline)", borderRadius:2, display:"flex", alignItems:"center", gap:12 }}>
        <Check {...ICON_PROPS} />
        <span style={{ fontSize:13, color:"var(--accent-olive)", fontWeight:500 }}>{s.fb_thanks}</span>
      </div>
    );
  }

  return (
    <div style={{ margin:"24px 0", background:"var(--bg-paper)", border:"1px solid var(--rule-hairline)", borderRadius:2, padding:"20px 24px" }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:16, flexWrap:"wrap", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:14, fontWeight:600, color:"var(--ink-primary)", marginBottom:4 }}>{s.fb_heading}</div>
          <div style={{ fontSize:12, color:"var(--ink-secondary)" }}>{s.fb_subtext}</div>
        </div>
        <div style={{ display:"flex", gap:8, flexShrink:0 }}>
          {[
            { val:"up",   Icon:ThumbsUp, label:s.fb_agree,    activeColor:"var(--accent-olive)", activeBg:"var(--bg-paper)" },
            { val:"down", Icon:ThumbsDown, label:s.fb_disagree, activeColor:"var(--accent-terracotta)", activeBg:"var(--bg-paper)" },
          ].map(btn => {
            const active = thumbs === btn.val;
            return (
              <button key={btn.val} onClick={() => {
                  const next = active ? null : btn.val;
                  setThumbs(next);
                  if (next !== "down") resetSurvey();
                }}
                title={btn.label}
                style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:"10px 16px", borderRadius:2, border:`1.5px solid ${active ? btn.activeColor : "var(--rule-hairline)"}`, background:active ? btn.activeBg : "#fff", cursor:"pointer", transition:"all 0.2s", minWidth:56 }}>
                <btn.Icon {...ICON_PROPS} />
                <span style={{ fontSize:10, fontWeight:600, color:active ? btn.activeColor : "var(--ink-secondary)", letterSpacing:"0.04em" }}>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      {disagreeOpen && (
        <div style={{ marginBottom:14, padding:"14px 14px 12px", background:"var(--bg-paper)", border:"1px solid var(--rule-hairline)", borderRadius:2 }}>
          <div style={{ fontSize:13, fontWeight:600, color:"var(--ink-primary)", marginBottom:8 }}>{s.fb_whichOff}</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:12 }}>
            {[
              { key:"dlc", label:s.dwiLabel, shown:shownDlc, value:rightDlc, setValue:setRightDlc },
              { key:"legal_min", label:s.legalMinLabel, shown:shownMin, value:rightMin, setValue:setRightMin },
              { key:"prevailing", label:s.fb_prevailing, shown:shownPrev, value:rightPrev, setValue:setRightPrev },
            ].map((item) => {
              const checked = figures.includes(item.key);
              return (
                <div key={item.key}>
                  <label style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", fontSize:13, color:"var(--ink-primary)" }}>
                    <input type="checkbox" checked={checked} onChange={() => toggleFigure(item.key)} />
                    <span>{item.label}</span>
                    <span style={{ color:"var(--ink-secondary)", fontSize:12 }}>{SYM}{fmt(item.shown)}</span>
                  </label>
                  {checked && (
                    <div style={{ margin:"6px 0 0 24px" }}>
                      <div style={{ fontSize:11, color:"var(--ink-secondary)", marginBottom:4 }}>{s.fb_whatRight}</div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.value}
                        onChange={(e) => item.setValue(e.target.value)}
                        placeholder={s.fb_rupeeOptional}
                        style={{ width:"100%", maxWidth:220, padding:"7px 10px", borderRadius:2, border:"1px solid var(--rule-hairline)", fontSize:13, fontFamily:"inherit", boxSizing:"border-box" }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            <label style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", fontSize:13, color:"var(--ink-primary)" }}>
              <input type="checkbox" checked={figures.includes("unsure")} onChange={() => toggleFigure("unsure")} />
              <span>{s.fb_unsure}</span>
            </label>
          </div>
          <div style={{ marginBottom:12 }}>
            <label htmlFor="fb-rent" style={{ display:"block", fontSize:13, fontWeight:600, color:"var(--ink-primary)", marginBottom:6 }}>{s.fb_rent}</label>
            <input
              id="fb-rent"
              type="text"
              inputMode="numeric"
              value={localRent}
              onChange={(e) => setLocalRent(e.target.value)}
              placeholder={s.fb_rupeeOptional}
              style={{ width:"100%", maxWidth:220, padding:"7px 10px", borderRadius:2, border:"1px solid var(--rule-hairline)", fontSize:13, fontFamily:"inherit", boxSizing:"border-box" }}
            />
          </div>
          <div style={{ fontSize:13, fontWeight:600, color:"var(--ink-primary)", marginBottom:8 }}>{s.fb_whose}</div>
          <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:12 }}>
            {[
              { val:"live_or_work_here", label:s.fb_liveHere },
              { val:"checking_for_someone_else", label:s.fb_checkingOther },
            ].map((opt) => (
              <label key={opt.val} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", fontSize:13, color:"var(--ink-primary)" }}>
                <input type="radio" name="fb-situation" checked={situation === opt.val} onChange={() => setSituation(opt.val)} />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
          <label style={{ display:"flex", alignItems:"flex-start", gap:8, cursor:locBusy ? "default" : "pointer", fontSize:13, color:"var(--ink-primary)" }}>
            <input
              type="checkbox"
              checked={shareLoc}
              disabled={locBusy}
              onChange={(e) => handleShareLoc(e.target.checked)}
              style={{ marginTop:3 }}
            />
            <span>
              <span style={{ fontWeight:500 }}>{s.fb_shareLocation}</span>
              <span style={{ display:"block", fontSize:11, color:"var(--ink-secondary)", lineHeight:1.5, marginTop:3 }}>{s.fb_shareLocationHelp}</span>
            </span>
          </label>
          {locNote && <div style={{ fontSize:11, color:"var(--ink-secondary)", marginTop:6 }}>{locNote}</div>}
        </div>
      )}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={s.fb_placeholder}
        rows={3}
        style={{ width:"100%", padding:"10px 12px", borderRadius:2, border:"1px solid var(--rule-hairline)", fontSize:13, color:"var(--ink-primary)", fontFamily:"inherit", resize:"vertical", outline:"none", boxSizing:"border-box", lineHeight:1.6 }}
        disabled={submitted}
      />
      {error && <div style={{ fontSize:12, color:"var(--accent-terracotta)", marginTop:6 }}>{error}</div>}
      <div style={{ display:"flex", gap:8, marginTop:10, justifyContent:"flex-end" }}>
        <button onClick={handleClear} disabled={!thumbs && !text.trim() && figures.length === 0 && !situation && !shareLoc}
          style={{ padding:"7px 18px", borderRadius:2, border:"1px solid var(--rule-hairline)", background:"transparent", color:"var(--ink-secondary)", fontSize:13, cursor:(!thumbs && !text.trim() && figures.length === 0 && !situation && !shareLoc)?"default":"pointer", fontFamily:"inherit", opacity:(!thumbs && !text.trim() && figures.length === 0 && !situation && !shareLoc)?0.4:1, transition:"opacity 0.2s" }}>
          {s.fb_clear}
        </button>
        <button onClick={handleSubmit} disabled={!canSubmit || loading}
          style={{ padding:"7px 22px", borderRadius:2, border:"none", background:canSubmit&&!loading?"var(--ink-primary)":"var(--ink-secondary)", color:"#fff", fontSize:13, fontWeight:500, cursor:canSubmit&&!loading?"pointer":"default", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6, transition:"background 0.2s" }}>
          {loading && <span style={{ width:11, height:11, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:2, animation:"spin 0.7s linear infinite", display:"inline-block" }}/>}
          {s.fb_submit}
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function WageCalculator() {
  const { lang } = useLanguage();
  const s = UI[lang] || UI.en;
  const [industry,       setIndustry]       = useState("");
  const [state,          setState]          = useState("");
  const [region,         setRegion]         = useState("");
  const [family,         setFamily]         = useState("3");
  const [employmentType, setEmploymentType] = useState(null);
  const [loading,        setLoading]        = useState(false);
  const [result,         setResult]         = useState(null);
  const [error,          setError]          = useState("");
  const [geoNote,        setGeoNote]        = useState("");
  const [locHint,        setLocHint]        = useState("");
  const [locQuery,       setLocQuery]       = useState("");
  const locQueryLive     = useRef("");
  const pendingLoc       = useRef(null);
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [otherStateHint,  setOtherStateHint]  = useState(null);
  const [resolvingCity,   setResolvingCity]   = useState(false);
  const [locating,       setLocating]       = useState(false);
  const sessionRef   = useRef(null);
  const sessionStart = useRef(null);
  const geoTriedRef  = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let sid = sessionStorage.getItem("dwi_session_id");
    if (!sid) { sid = genUUID(); sessionStorage.setItem("dwi_session_id", sid); }
    sessionRef.current = sid;
    sessionStart.current = new Date().toISOString();
    sendAudit({ session_id:sid, event_type:"session_start", session_started_at:sessionStart.current });
    const onUnload = () => navigator.sendBeacon("/api/audit", new Blob([JSON.stringify({ session_id:sid, event_type:"session_end", session_started_at:sessionStart.current })], { type:"application/json" }));
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  const availableIndustries = INDUSTRIES.filter(i => i.available.includes(COUNTRY));
  const industryGroups = useMemo(() => [
    { label:tl(lang,'ig_knowledge'), items:availableIndustries.filter(i => i.lifestyle >= 7) },
    { label:tl(lang,'ig_services'),  items:availableIndustries.filter(i => i.lifestyle >= 4 && i.lifestyle < 7) },
    { label:tl(lang,'ig_informal'),  items:availableIndustries.filter(i => i.lifestyle < 4) },
  ], [lang]);

  // Changing the state clears the old city. When the app itself switches state
  // for a known city, that city is kept in pendingLoc so it is not wiped here.
  useEffect(() => {
    const next = pendingLoc.current?.state === state ? pendingLoc.current : null;
    pendingLoc.current = null;
    setRegion(next?.region || "");
    setResult(null);
    setError("");
    setGeoNote(next?.geoNote || "");
    setLocHint(next?.hint || "");
    locQueryLive.current = "";
    setLocQuery("");
  }, [state]);

  const applyCrossStateLocation = useCallback(
    (match) => {
      const loc = allLocationsInState(match.state).find((c) => c.value === match.region);
      const msg = tlf(lang, "calc_locationAutoState", {
        city: loc ? locName(loc, lang) : match.cityLabel,
        state: stateName(match.state, lang),
      });
      pendingLoc.current = { state: match.state, region: match.region, hint: msg };
      setState(match.state);
      setRegion(match.region);
      setLocHint(msg);
      setError("");
    },
    [lang],
  );

  // Automatic hints only fill an empty form. A tap on "Use my location"
  // (force) replaces whatever state and city were there.
  const stateRef = useRef("");
  stateRef.current = state;
  const applyGeoSuggestion = useCallback((data, force = false) => {
    if (!data?.ok || !data.state) return;
    if (stateRef.current && !force) return;
    const note = tl(lang, "calc_geoApplied");
    pendingLoc.current = { state: data.state, region: data.region, geoNote: note };
    setState(data.state);
    if (data.region) setRegion(data.region);
    setGeoNote(note);
  }, [lang]);

  useEffect(() => {
    if (geoTriedRef.current || typeof window === "undefined") return;
    geoTriedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/geo-hint");
        const data = await res.json();
        if (!cancelled) applyGeoSuggestion(data);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [applyGeoSuggestion]);

  const useDeviceLocation = useCallback(() => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setError(tl(lang, "calc_geoUnavailable"));
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/reverse-geo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            setError(tl(lang, "calc_geoUnavailable"));
          } else {
            applyGeoSuggestion(data, true);
          }
        } catch {
          setError(tl(lang, "calc_geoUnavailable"));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError(tl(lang, "calc_geoDenied"));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
    );
  }, [lang, applyGeoSuggestion]);

  const selectedIndustryMeta = useMemo(() => INDUSTRIES.find(i => i.value === industry), [industry]);
  const showEmpToggle = selectedIndustryMeta?.allows_own_account === true;

  useEffect(() => {
    setEmploymentType(null);
    setResult(null);
    setError("");
  }, [industry]);

  const resolvedEmpType = showEmpToggle ? (employmentType ?? 'wage_employed') : 'wage_employed';

  const handleSubmit = useCallback(async (e) => {
    if (e?.preventDefault) e.preventDefault();
    let stateVal = state;
    let regionVal = region;
    const q = (locQueryLive.current || locQuery).trim();

    setCitySuggestions([]);
    setOtherStateHint(null);
    setLocHint("");

    if (!industry || !stateVal) {
      setError(tl(lang, "calc_errBoth"));
      return;
    }
    if (showEmpToggle && employmentType === null) {
      setError(tl(lang, "calc_errEmpType"));
      return;
    }

    if (q) {
      setResolvingCity(true);
      setError("");
      try {
        const headers = { "Content-Type": "application/json" };
        if (sessionRef.current) headers["X-DWI-Session"] = sessionRef.current;
        const lookup = await fetch("/api/resolve-city", {
          method: "POST",
          headers,
          body: JSON.stringify({ state: stateVal, query: q }),
        });
        const picked = await lookup.json();
        if (!picked.ok) {
          setCitySuggestions(picked.suggestions || []);
          setOtherStateHint(picked.maybeOtherState || null);
          setError(resolveErrorMessage(picked, lang, stateVal));
          setResult(null);
          return;
        }
        regionVal = picked.region;
        if (picked.state && picked.state !== stateVal) {
          stateVal = picked.state;
          applyCrossStateLocation(picked);
        }
        setRegion(regionVal);
        const hint = lookupHint(picked, lang);
        if (hint) setLocHint(hint);
      } catch {
        setError(tl(lang, "calc_geoUnavailable"));
        return;
      } finally {
        setResolvingCity(false);
      }
    }

    if (!regionVal) {
      setError(tl(lang, "calc_errBoth"));
      return;
    }

    setError("");
    setLoading(true);
    setResult(null);
    try {
      const headers = { "Content-Type": "application/json" };
      if (sessionRef.current) headers["X-DWI-Session"] = sessionRef.current;
      const res = await fetch("/api/dwi", {
        method: "POST",
        headers,
        body: JSON.stringify({
          country: COUNTRY,
          industry,
          region: regionVal,
          state: stateVal,
          locationQuery: q || undefined,
          familySize: parseInt(family, 10),
          employment_type: resolvedEmpType,
        }),
      });
      const text = await res.text();
      let data; try { data=JSON.parse(text); } catch { throw new Error(`Server returned an unexpected response (status ${res.status}).`); }
      if (res.status === 429) throw new Error(data.message || tl(lang, "calc_errRateLimit"));
      if (!res.ok) throw new Error(data.error||"Server error");
      setResult(data);
      if (sessionRef.current) sendAudit({session_id:sessionRef.current,event_type:"query",industry,region:regionVal,family_size:parseInt(family),session_started_at:sessionStart.current});
    } catch(err) { setError(err.message); } finally { setLoading(false); }
  }, [industry, state, region, locQuery, family, lang, resolvedEmpType, showEmpToggle, employmentType, applyCrossStateLocation]);

  useEffect(() => { if (result && industry && region) handleSubmit(null); }, [family]); // eslint-disable-line

  return (
    <>
      <Head>
        <title>DWI Calculator — Dignity Wage Index</title>
        <meta name="description" content="Estimate the Dignified Living Cost for any industry and state across India." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <SiteNav />

      {/* Header strip */}
      <div className="container">
        <header className="calc-header">
          <div className="eyebrow">
            {s.india} · {s.minWageUpdate}
          </div>
          <h1>{tl(lang, 'hero_q')}</h1>
          <p>{tl(lang, 'hero_desc')}</p>
        </header>
      </div>

      {/* Main content */}
      <main className="container calc-grid">

        {/* Calculator form */}
        <section className="calc-input">
          <h2>{s.calc_heading}</h2>
          <p className="calc-input-intro">{s.calc_subtext}</p>

          {/* Industry */}
          <div style={{ marginBottom:16 }}>
            <label className="field-label" htmlFor="calc-industry">{s.calc_industry}</label>
            <select id="calc-industry" className="field-control" value={industry} onChange={e => setIndustry(e.target.value)}>
              <option value="">{s.calc_selectIndustry}</option>
              {industryGroups.map(g => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map(i => <option key={i.value} value={i.value}>{indName(i.value, lang) || i.label}</option>)}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Employment type toggle */}
          {showEmpToggle && (
            <div style={{ marginBottom:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:8 }}>
                <span style={{ fontSize:11, fontWeight:600, color:"var(--ink-secondary)", letterSpacing:"0.06em", textTransform:"uppercase" }}>{s.calc_empType}</span>
                <span title={s.emp_tooltip} style={{ width:16, height:16, borderRadius:2, background:"var(--bg-panel)", border:"1px solid var(--rule-hairline)", fontSize:10, fontWeight:600, color:"var(--ink-secondary)", display:"inline-flex", alignItems:"center", justifyContent:"center", cursor:"help", flexShrink:0 }}>ⓘ</span>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }} className="form-row">
                {[
                  { val:"wage_employed",        label:s.emp_waged_label, sub:s.emp_waged_sub },
                  { val:"own_account_household", label:s.emp_oa_label,    sub:s.emp_oa_sub    },
                ].map(opt => {
                  const selected = employmentType === opt.val;
                  return (
                    <button key={opt.val} type="button" onClick={() => setEmploymentType(opt.val)}
                      style={{ display:"flex", alignItems:"flex-start", gap:10, padding:"12px 14px", borderRadius:2, border:`1px solid ${selected?"var(--ink-primary)":"var(--rule-hairline)"}`, background:selected?"var(--ink-primary)":"#fff", cursor:"pointer", textAlign:"left", fontFamily:"inherit", transition:"all 0.15s", width:"100%" }}>
                      <div>
                        <div style={{ fontSize:13, fontWeight:600, color:selected?"#fff":"var(--ink-primary)", marginBottom:3, lineHeight:1.3 }}>{opt.label}</div>
                        <div style={{ fontSize:11, color:selected?"rgba(255,255,255,0.7)":"var(--ink-secondary)", lineHeight:1.4 }}>{opt.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* State, then city / rural */}
          <div className="calc-location-row">
            <div>
              <label className="field-label" htmlFor="calc-state">{s.calc_state}</label>
              <select id="calc-state" className="field-control" value={state} onChange={e => setState(e.target.value)}>
                <option value="">{s.calc_selectState}</option>
                {STATES_IN.map(st => (
                  <option key={st.value} value={st.value}>{stateName(st.value, lang)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="calc-location">{tl(lang,'calc_location')}</label>
              <LocationCombobox
                lang={lang}
                state={state}
                region={region}
                setRegion={setRegion}
                locName={locName}
                disabled={!state}
                onQueryChange={(q) => {
                  locQueryLive.current = q;
                  setLocQuery(q);
                }}
                onCrossStateMatch={applyCrossStateLocation}
              />
            </div>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:10, marginBottom:16, marginTop:-4 }}>
            <button
              type="button"
              onClick={useDeviceLocation}
              disabled={locating}
              className="location-link"
              style={{ cursor: locating ? "wait" : "pointer" }}
            >
              <MapPin {...ICON_PROPS} />
              {locating ? tl(lang, "calc_computing") : tl(lang, "calc_useLocation")}
            </button>
            {geoNote && (
              <span style={{ fontSize:11, color:"var(--ink-secondary)", lineHeight:1.4 }}>{geoNote}</span>
            )}
            {locHint && (
              <span style={{ fontSize:11, color:"var(--accent-olive)", lineHeight:1.4 }}>{locHint}</span>
            )}
          </div>

          {/* Family size */}
          <div className="form-row" style={{ display:"grid", gridTemplateColumns:"1fr", gap:12 }}>
            <div>
              <label style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11, fontWeight:600, color:"var(--ink-secondary)", letterSpacing:"0.06em", textTransform:"uppercase", marginBottom:8 }}>
                <span>{s.calc_familySize}</span>
                <span style={{ fontSize:13, fontWeight:600, color:"var(--ink-primary)", textTransform:"none", letterSpacing:0 }}>
                  {family} {family==="1" ? s.calc_person : s.calc_people}
                </span>
              </label>
              <div style={{ position:"relative", paddingBottom:20 }}>
                <div className="family-segments" role="group" aria-label={s.calc_familySize}>
                  {["1","2","3","4","5","6"].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFamily(n)}
                      aria-pressed={family === n}
                      className={family === n ? "is-active" : undefined}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              {error && (
                <div className="form-error" role="alert" style={{ marginBottom:12 }}>
                  {error}
                  {otherStateHint?.state && (
                    <button
                      type="button"
                      onClick={() => {
                        pendingLoc.current = { state: otherStateHint.state, region: otherStateHint.region };
                        setState(otherStateHint.state);
                        if (otherStateHint.region) setRegion(otherStateHint.region);
                        setOtherStateHint(null);
                        setError("");
                      }}
                      style={{ display:"block", marginTop:8, fontSize:12, color:"var(--accent-olive)", background:"none", border:"none", padding:0, cursor:"pointer", fontFamily:"inherit", textDecoration:"underline" }}
                    >
                      {tlf(lang, "calc_switchState", { state: stateName(otherStateHint.state, lang) })}
                    </button>
                  )}
                  {citySuggestions.length > 0 && (
                    <ul style={{ margin:"8px 0 0", paddingLeft:18, color:"var(--ink-secondary)" }}>
                      {citySuggestions.map((s) => (
                        <li key={s.value} style={{ marginBottom:4 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setRegion(s.value);
                              setLocQuery(suggestionLabel(s, lang, state));
                              locQueryLive.current = "";
                              setCitySuggestions([]);
                              setError("");
                            }}
                            style={{ fontSize:12, color:"var(--accent-olive)", background:"none", border:"none", padding:0, cursor:"pointer", fontFamily:"inherit", textDecoration:"underline" }}
                          >
                            {suggestionLabel(s, lang, state)}{s.kind === "rural" ? ` (${tl(lang, "loc_rural")})` : ""}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <button type="button" onClick={handleSubmit} disabled={loading || resolvingCity} className="btn btn-primary calc-submit">
                {resolvingCity
                  ? tl(lang, "calc_validatingCity")
                  : loading
                  ? (<><span style={{ width:13, height:13, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:2, animation:"spin 0.7s linear infinite", display:"inline-block" }}/>{s.calc_computing}</>)
                  : s.calc_estimate}
              </button>
            </div>
          </div>
        </section>

        <section className="calc-output" aria-live="polite" aria-busy={loading}>
        {!result && !loading && (
          <div className="calc-empty">
            <div className="eyebrow">{lang === "en" ? "Dignity Ledger" : s.dwiLabel}</div>
            <h2>{tl(lang, "home_does_u1t")}</h2>
            <p>{tl(lang, "home_does_u1lead")}</p>
            <table className="ledger-table">
              <tbody>
                {["Physiological", "Safety", "Belonging", "Esteem", "Resilience"].map((tier, i) => (
                  <tr key={tier}>
                    <td className="basket-index">0{i + 1}</td>
                    <td>{tl(lang, `tier_${tier}`)}</td>
                    <td className="numeric muted">{tl(lang, `tierPlain_${tier}`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {loading && <div style={{ textAlign:"center", padding:"60px 0" }}><div style={{ width:44, height:44, border:"3px solid var(--rule-hairline)", borderTopColor:"var(--ink-primary)", borderRadius:2, animation:"spin 0.8s linear infinite", margin:"0 auto 16px" }}/><div style={{ fontSize:15, color:"var(--ink-primary)" }}>{tl(lang,'calc_calculating')}</div></div>}
        {result && !loading && <ResultPanel result={result} lang={lang} />}
        {result && !loading && (
          <div style={{ marginTop:20, marginBottom:8, textAlign:"center", fontSize:12, color:"var(--ink-secondary)", lineHeight:1.6 }}>
            <Link
              href="/disclaimer"
              style={{ color:"var(--accent-olive)", fontWeight:500, textDecoration:"underline", textUnderlineOffset:3 }}
            >
              {tl(lang, "footer_link")}
            </Link>
          </div>
        )}

        {result && <FeedbackPanel result={result} lang={lang} sessionId={sessionRef.current} />}
        </section>
      </main>

      <SiteFooter lang={lang} />

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 640px) {
          .form-row { grid-template-columns: 1fr !important; }
          .detail-grid { grid-template-columns: 1fr !important; }
        }
      ` }} />
    </>
  );
}
