import { useCallback, useEffect, useState } from 'react';
import type { PlatformNotificationItem, WalletSummary } from '../types';
import { emitBuyerPaymentNotification } from './buyerNotifications';
import { getOperatorHeaders } from './operatorHeaders';
import { WORLD_TRANSLATIONS } from './worldTranslations';

export interface WorldLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  region: string;
  dir: 'ltr' | 'rtl';
}

export interface WorldCurrencyOption {
  code: string;
  symbol: string;
  name: string;
  country: string;
  decimals: number;
  usdRate: number;
}

export const ALL_WORLD_LANGUAGES: WorldLanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'Global', dir: 'ltr' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', region: 'East Africa', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', region: 'Europe & Africa', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', region: 'Americas & Europe', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', region: 'Middle East & North Africa', dir: 'rtl' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文', region: 'Asia-Pacific', dir: 'ltr' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', region: 'Asia-Pacific', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'South Asia', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', region: 'Americas, Europe & Africa', dir: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', region: 'Europe', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', region: 'East Asia', dir: 'ltr' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', region: 'East Asia', dir: 'ltr' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', region: 'Eurasia', dir: 'ltr' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', region: 'Europe', dir: 'ltr' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', region: 'Eurasia', dir: 'ltr' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', region: 'Europe', dir: 'ltr' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', region: 'East Africa', dir: 'ltr' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali', region: 'Horn of Africa', dir: 'ltr' },
  { code: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo', region: 'East Africa', dir: 'ltr' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', region: 'East Africa', dir: 'ltr' },
  { code: 'lg', name: 'Luganda', nativeName: 'Luganda', region: 'East Africa', dir: 'ltr' },
  { code: 'ki', name: 'Kikuyu', nativeName: 'Gĩkũyũ', region: 'East Africa', dir: 'ltr' },
  { code: 'luo', name: 'Luo (Dholuo)', nativeName: 'Dholuo', region: 'East Africa', dir: 'ltr' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', region: 'West Africa', dir: 'ltr' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo', region: 'West Africa', dir: 'ltr' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', region: 'West Africa', dir: 'ltr' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', region: 'Southern Africa', dir: 'ltr' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', region: 'Southern Africa', dir: 'ltr' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', region: 'Southern Africa', dir: 'ltr' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona', region: 'Southern Africa', dir: 'ltr' },
  { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa', region: 'Southern Africa', dir: 'ltr' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy', region: 'Indian Ocean', dir: 'ltr' },
  { code: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ', region: 'Horn of Africa', dir: 'ltr' },
  { code: 'wo', name: 'Wolof', nativeName: 'Wolof', region: 'West Africa', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'South Asia', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'South Asia', dir: 'rtl' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'South Asia', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'South Asia', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'South Asia', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'South Asia', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'South Asia', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'South Asia', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'South Asia', dir: 'ltr' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', region: 'South Asia', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', region: 'South Asia', dir: 'ltr' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'tl', name: 'Filipino (Tagalog)', nativeName: 'Filipino', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာဘာသာ', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'km', name: 'Khmer', nativeName: 'ភាសាខ្មែរ', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ', region: 'Southeast Asia', dir: 'ltr' },
  { code: 'fa', name: 'Persian (Farsi)', nativeName: 'فارسی', region: 'Middle East', dir: 'rtl' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', region: 'Middle East', dir: 'rtl' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', region: 'Central Asia', dir: 'rtl' },
  { code: 'ku', name: 'Kurdish', nativeName: 'Kurdî', region: 'Middle East', dir: 'ltr' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', region: 'Europe', dir: 'ltr' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', region: 'Europe', dir: 'ltr' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', region: 'Europe', dir: 'ltr' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', region: 'Europe', dir: 'ltr' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', region: 'Europe', dir: 'ltr' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', region: 'Europe', dir: 'ltr' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', region: 'Nordics', dir: 'ltr' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', region: 'Nordics', dir: 'ltr' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', region: 'Nordics', dir: 'ltr' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', region: 'Nordics', dir: 'ltr' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', region: 'Nordics', dir: 'ltr' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', region: 'Europe', dir: 'ltr' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', region: 'Europe', dir: 'ltr' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', region: 'Europe', dir: 'ltr' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', region: 'Europe', dir: 'ltr' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', region: 'Europe', dir: 'ltr' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', region: 'Baltics', dir: 'ltr' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', region: 'Baltics', dir: 'ltr' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', region: 'Baltics', dir: 'ltr' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip', region: 'Europe', dir: 'ltr' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', region: 'Caucasus', dir: 'ltr' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', region: 'Caucasus', dir: 'ltr' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', region: 'Caucasus', dir: 'ltr' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', region: 'Central Asia', dir: 'ltr' },
  { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbek', region: 'Central Asia', dir: 'ltr' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', region: 'East Asia', dir: 'ltr' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', region: 'Europe', dir: 'ltr' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', region: 'Europe', dir: 'ltr' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', region: 'Europe', dir: 'ltr' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti', region: 'Europe', dir: 'ltr' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', region: 'Caribbean', dir: 'ltr' },
  { code: 'mi', name: 'Māori', nativeName: 'Te Reo Māori', region: 'Oceania', dir: 'ltr' },
];

export const ALL_WORLD_CURRENCIES: WorldCurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', country: 'United States & Global', decimals: 2, usdRate: 1 },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', country: 'Kenya', decimals: 0, usdRate: 130 },
  { code: 'EUR', symbol: '€', name: 'Euro', country: 'Eurozone (20 Countries)', decimals: 2, usdRate: 0.92 },
  { code: 'GBP', symbol: '£', name: 'British Pound Sterling', country: 'United Kingdom', decimals: 2, usdRate: 0.79 },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', country: 'United Arab Emirates', decimals: 2, usdRate: 3.67 },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', country: 'Saudi Arabia', decimals: 2, usdRate: 3.75 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', country: 'Japan', decimals: 0, usdRate: 152 },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan Renminbi', country: 'China', decimals: 2, usdRate: 7.24 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', country: 'India', decimals: 2, usdRate: 84.5 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', country: 'South Africa', decimals: 2, usdRate: 18.1 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', country: 'Nigeria', decimals: 2, usdRate: 1620 },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling', country: 'Tanzania', decimals: 0, usdRate: 2660 },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling', country: 'Uganda', decimals: 0, usdRate: 3680 },
  { code: 'RWF', symbol: 'FRw', name: 'Rwandan Franc', country: 'Rwanda', decimals: 0, usdRate: 1365 },
  { code: 'ETB', symbol: 'Br', name: 'Ethiopian Birr', country: 'Ethiopia', decimals: 2, usdRate: 124 },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi', country: 'Ghana', decimals: 2, usdRate: 15.8 },
  { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', country: 'Egypt', decimals: 2, usdRate: 49.5 },
  { code: 'MAD', symbol: 'د.م.', name: 'Moroccan Dirham', country: 'Morocco', decimals: 2, usdRate: 9.95 },
  { code: 'XOF', symbol: 'CFA', name: 'West African CFA Franc', country: 'WAEMU (8 Countries)', decimals: 0, usdRate: 604 },
  { code: 'XAF', symbol: 'FCFA', name: 'Central African CFA Franc', country: 'CEMAC (6 Countries)', decimals: 0, usdRate: 604 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', country: 'Canada', decimals: 2, usdRate: 1.41 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', country: 'Australia', decimals: 2, usdRate: 1.54 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', country: 'Switzerland', decimals: 2, usdRate: 0.88 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', country: 'Singapore', decimals: 2, usdRate: 1.34 },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', country: 'Hong Kong', decimals: 2, usdRate: 7.78 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', country: 'South Korea', decimals: 0, usdRate: 1405 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', country: 'Brazil', decimals: 2, usdRate: 5.85 },
  { code: 'MXN', symbol: 'Mex$', name: 'Mexican Peso', country: 'Mexico', decimals: 2, usdRate: 20.3 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', country: 'Turkey', decimals: 2, usdRate: 34.8 },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble', country: 'Russia', decimals: 2, usdRate: 98.5 },
  { code: 'PLN', symbol: 'zł', name: 'Polish Zloty', country: 'Poland', decimals: 2, usdRate: 4.05 },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', country: 'Sweden', decimals: 2, usdRate: 10.9 },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', country: 'Norway', decimals: 2, usdRate: 11.1 },
  { code: 'DKK', symbol: 'kr', name: 'Danish Krone', country: 'Denmark', decimals: 2, usdRate: 6.89 },
  { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', country: 'Czechia', decimals: 2, usdRate: 23.8 },
  { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint', country: 'Hungary', decimals: 0, usdRate: 388 },
  { code: 'RON', symbol: 'lei', name: 'Romanian Leu', country: 'Romania', decimals: 2, usdRate: 4.62 },
  { code: 'BGN', symbol: 'лв', name: 'Bulgarian Lev', country: 'Bulgaria', decimals: 2, usdRate: 1.81 },
  { code: 'ILS', symbol: '₪', name: 'Israeli New Shekel', country: 'Israel', decimals: 2, usdRate: 3.68 },
  { code: 'QAR', symbol: 'ر.ق', name: 'Qatari Riyal', country: 'Qatar', decimals: 2, usdRate: 3.64 },
  { code: 'KWD', symbol: 'د.ك', name: 'Kuwaiti Dinar', country: 'Kuwait', decimals: 3, usdRate: 0.307 },
  { code: 'BHD', symbol: '.د.ب', name: 'Bahraini Dinar', country: 'Bahrain', decimals: 3, usdRate: 0.376 },
  { code: 'OMR', symbol: 'ر.ع.', name: 'Omani Rial', country: 'Oman', decimals: 3, usdRate: 0.385 },
  { code: 'JOD', symbol: 'د.ا', name: 'Jordanian Dinar', country: 'Jordan', decimals: 3, usdRate: 0.709 },
  { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', country: 'Pakistan', decimals: 2, usdRate: 278 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', country: 'Bangladesh', decimals: 2, usdRate: 119.5 },
  { code: 'LKR', symbol: 'Rs', name: 'Sri Lankan Rupee', country: 'Sri Lanka', decimals: 2, usdRate: 292 },
  { code: 'NPR', symbol: 'रू', name: 'Nepalese Rupee', country: 'Nepal', decimals: 2, usdRate: 135 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', country: 'Thailand', decimals: 2, usdRate: 34.5 },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', country: 'Vietnam', decimals: 0, usdRate: 25350 },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', country: 'Indonesia', decimals: 0, usdRate: 15850 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', country: 'Malaysia', decimals: 2, usdRate: 4.46 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', country: 'Philippines', decimals: 2, usdRate: 58.6 },
  { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar', country: 'Taiwan', decimals: 2, usdRate: 32.4 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', country: 'New Zealand', decimals: 2, usdRate: 1.69 },
  { code: 'ARS', symbol: 'ARS$', name: 'Argentine Peso', country: 'Argentina', decimals: 2, usdRate: 1010 },
  { code: 'CLP', symbol: 'CLP$', name: 'Chilean Peso', country: 'Chile', decimals: 0, usdRate: 975 },
  { code: 'COP', symbol: 'COL$', name: 'Colombian Peso', country: 'Colombia', decimals: 0, usdRate: 4380 },
  { code: 'PEN', symbol: 'S/', name: 'Peruvian Sol', country: 'Peru', decimals: 2, usdRate: 3.76 },
  { code: 'UYU', symbol: '$U', name: 'Uruguayan Peso', country: 'Uruguay', decimals: 2, usdRate: 42.8 },
  { code: 'VES', symbol: 'Bs.', name: 'Venezuelan Bolívar', country: 'Venezuela', decimals: 2, usdRate: 46.5 },
  { code: 'BOB', symbol: 'Bs', name: 'Bolivian Boliviano', country: 'Bolivia', decimals: 2, usdRate: 6.91 },
  { code: 'PYG', symbol: '₲', name: 'Paraguayan Guarani', country: 'Paraguay', decimals: 0, usdRate: 7810 },
  { code: 'CRC', symbol: '₡', name: 'Costa Rican Colón', country: 'Costa Rica', decimals: 2, usdRate: 509 },
  { code: 'GTQ', symbol: 'Q', name: 'Guatemalan Quetzal', country: 'Guatemala', decimals: 2, usdRate: 7.72 },
  { code: 'HNL', symbol: 'L', name: 'Honduran Lempira', country: 'Honduras', decimals: 2, usdRate: 25.3 },
  { code: 'NIO', symbol: 'C$', name: 'Nicaraguan Córdoba', country: 'Nicaragua', decimals: 2, usdRate: 36.8 },
  { code: 'PAB', symbol: 'B/.', name: 'Panamanian Balboa', country: 'Panama', decimals: 2, usdRate: 1 },
  { code: 'DOP', symbol: 'RD$', name: 'Dominican Peso', country: 'Dominican Republic', decimals: 2, usdRate: 60.4 },
  { code: 'JMD', symbol: 'J$', name: 'Jamaican Dollar', country: 'Jamaica', decimals: 2, usdRate: 158 },
  { code: 'TTD', symbol: 'TT$', name: 'Trinidad & Tobago Dollar', country: 'Trinidad & Tobago', decimals: 2, usdRate: 6.78 },
  { code: 'BBD', symbol: 'Bds$', name: 'Barbadian Dollar', country: 'Barbados', decimals: 2, usdRate: 2 },
  { code: 'BSD', symbol: 'B$', name: 'Bahamian Dollar', country: 'Bahamas', decimals: 2, usdRate: 1 },
  { code: 'BZD', symbol: 'BZ$', name: 'Belize Dollar', country: 'Belize', decimals: 2, usdRate: 2 },
  { code: 'HTG', symbol: 'G', name: 'Haitian Gourde', country: 'Haiti', decimals: 2, usdRate: 131 },
  { code: 'XCD', symbol: 'EC$', name: 'East Caribbean Dollar', country: 'OECS (8 Territories)', decimals: 2, usdRate: 2.7 },
  { code: 'CUP', symbol: '₱', name: 'Cuban Peso', country: 'Cuba', decimals: 2, usdRate: 24 },
  { code: 'GYD', symbol: 'G$', name: 'Guyanese Dollar', country: 'Guyana', decimals: 2, usdRate: 209 },
  { code: 'SRD', symbol: 'Sr$', name: 'Surinamese Dollar', country: 'Suriname', decimals: 2, usdRate: 35.4 },
  { code: 'DZD', symbol: 'د.ج', name: 'Algerian Dinar', country: 'Algeria', decimals: 2, usdRate: 133 },
  { code: 'TND', symbol: 'د.ت', name: 'Tunisian Dinar', country: 'Tunisia', decimals: 3, usdRate: 3.14 },
  { code: 'LYD', symbol: 'ل.د', name: 'Libyan Dinar', country: 'Libya', decimals: 3, usdRate: 4.86 },
  { code: 'SDG', symbol: 'ج.س.', name: 'Sudanese Pound', country: 'Sudan', decimals: 2, usdRate: 601 },
  { code: 'SSP', symbol: 'SS£', name: 'South Sudanese Pound', country: 'South Sudan', decimals: 2, usdRate: 3550 },
  { code: 'SOS', symbol: 'Sh.So.', name: 'Somali Shilling', country: 'Somalia', decimals: 0, usdRate: 571 },
  { code: 'DJF', symbol: 'Fdj', name: 'Djiboutian Franc', country: 'Djibouti', decimals: 0, usdRate: 177.7 },
  { code: 'ERN', symbol: 'Nfk', name: 'Eritrean Nakfa', country: 'Eritrea', decimals: 2, usdRate: 15 },
  { code: 'BIF', symbol: 'FBu', name: 'Burundian Franc', country: 'Burundi', decimals: 0, usdRate: 2945 },
  { code: 'CDF', symbol: 'FC', name: 'Congolese Franc', country: 'DR Congo', decimals: 2, usdRate: 2855 },
  { code: 'AOA', symbol: 'Kz', name: 'Angolan Kwanza', country: 'Angola', decimals: 2, usdRate: 912 },
  { code: 'MZN', symbol: 'MT', name: 'Mozambican Metical', country: 'Mozambique', decimals: 2, usdRate: 63.9 },
  { code: 'ZMW', symbol: 'ZK', name: 'Zambian Kwacha', country: 'Zambia', decimals: 2, usdRate: 27.3 },
  { code: 'ZWG', symbol: 'ZiG', name: 'Zimbabwe Gold', country: 'Zimbabwe', decimals: 2, usdRate: 25.8 },
  { code: 'BWP', symbol: 'P', name: 'Botswana Pula', country: 'Botswana', decimals: 2, usdRate: 13.7 },
  { code: 'NAD', symbol: 'N$', name: 'Namibian Dollar', country: 'Namibia', decimals: 2, usdRate: 18.1 },
  { code: 'SZL', symbol: 'E', name: 'Swazi Lilangeni', country: 'Eswatini', decimals: 2, usdRate: 18.1 },
  { code: 'LSL', symbol: 'L', name: 'Lesotho Loti', country: 'Lesotho', decimals: 2, usdRate: 18.1 },
  { code: 'MWK', symbol: 'MK', name: 'Malawian Kwacha', country: 'Malawi', decimals: 2, usdRate: 1735 },
  { code: 'MGA', symbol: 'Ar', name: 'Malagasy Ariary', country: 'Madagascar', decimals: 0, usdRate: 4650 },
  { code: 'MUR', symbol: '₨', name: 'Mauritian Rupee', country: 'Mauritius', decimals: 2, usdRate: 46.8 },
  { code: 'SCR', symbol: 'SR', name: 'Seychellois Rupee', country: 'Seychelles', decimals: 2, usdRate: 13.9 },
  { code: 'KMF', symbol: 'CF', name: 'Comorian Franc', country: 'Comoros', decimals: 0, usdRate: 453 },
  { code: 'CVE', symbol: 'Esc', name: 'Cape Verdean Escudo', country: 'Cape Verde', decimals: 2, usdRate: 102 },
  { code: 'GMD', symbol: 'D', name: 'Gambian Dalasi', country: 'Gambia', decimals: 2, usdRate: 71.2 },
  { code: 'GNF', symbol: 'FG', name: 'Guinean Franc', country: 'Guinea', decimals: 0, usdRate: 8620 },
  { code: 'LRD', symbol: 'L$', name: 'Liberian Dollar', country: 'Liberia', decimals: 2, usdRate: 192 },
  { code: 'SLE', symbol: 'Le', name: 'Sierra Leonean Leone', country: 'Sierra Leone', decimals: 2, usdRate: 22.6 },
  { code: 'STN', symbol: 'Db', name: 'São Tomé & Príncipe Dobra', country: 'São Tomé & Príncipe', decimals: 2, usdRate: 22.6 },
  { code: 'MRU', symbol: 'UM', name: 'Mauritanian Ouguiya', country: 'Mauritania', decimals: 2, usdRate: 39.8 },
  { code: 'ISK', symbol: 'kr', name: 'Icelandic Króna', country: 'Iceland', decimals: 0, usdRate: 138 },
  { code: 'ALL', symbol: 'L', name: 'Albanian Lek', country: 'Albania', decimals: 2, usdRate: 92.8 },
  { code: 'BAM', symbol: 'KM', name: 'Bosnia-Herzegovina Mark', country: 'Bosnia & Herzegovina', decimals: 2, usdRate: 1.81 },
  { code: 'MKD', symbol: 'ден', name: 'Macedonian Denar', country: 'North Macedonia', decimals: 2, usdRate: 56.9 },
  { code: 'RSD', symbol: 'дин', name: 'Serbian Dinar', country: 'Serbia', decimals: 2, usdRate: 108 },
  { code: 'MDL', symbol: 'L', name: 'Moldovan Leu', country: 'Moldova', decimals: 2, usdRate: 18.2 },
  { code: 'UAH', symbol: '₴', name: 'Ukrainian Hryvnia', country: 'Ukraine', decimals: 2, usdRate: 41.5 },
  { code: 'BYN', symbol: 'Br', name: 'Belarusian Ruble', country: 'Belarus', decimals: 2, usdRate: 3.29 },
  { code: 'GEL', symbol: '₾', name: 'Georgian Lari', country: 'Georgia', decimals: 2, usdRate: 2.74 },
  { code: 'AMD', symbol: '֏', name: 'Armenian Dram', country: 'Armenia', decimals: 2, usdRate: 392 },
  { code: 'AZN', symbol: '₼', name: 'Azerbaijani Manat', country: 'Azerbaijan', decimals: 2, usdRate: 1.7 },
  { code: 'KZT', symbol: '₸', name: 'Kazakhstani Tenge', country: 'Kazakhstan', decimals: 2, usdRate: 508 },
  { code: 'UZS', symbol: 'soʻm', name: 'Uzbekistani Som', country: 'Uzbekistan', decimals: 0, usdRate: 12850 },
  { code: 'KGS', symbol: 'с', name: 'Kyrgyzstani Som', country: 'Kyrgyzstan', decimals: 2, usdRate: 86.7 },
  { code: 'TJS', symbol: 'SM', name: 'Tajikistani Somoni', country: 'Tajikistan', decimals: 2, usdRate: 10.9 },
  { code: 'TMT', symbol: 'm', name: 'Turkmenistani Manat', country: 'Turkmenistan', decimals: 2, usdRate: 3.5 },
  { code: 'MNT', symbol: '₮', name: 'Mongolian Tögrög', country: 'Mongolia', decimals: 2, usdRate: 3420 },
  { code: 'AFN', symbol: '؋', name: 'Afghan Afghani', country: 'Afghanistan', decimals: 2, usdRate: 68.5 },
  { code: 'IQD', symbol: 'ع.د', name: 'Iraqi Dinar', country: 'Iraq', decimals: 0, usdRate: 1310 },
  { code: 'IRR', symbol: '﷼', name: 'Iranian Rial', country: 'Iran', decimals: 0, usdRate: 42100 },
  { code: 'LBP', symbol: 'ل.ل', name: 'Lebanese Pound', country: 'Lebanon', decimals: 0, usdRate: 89500 },
  { code: 'SYP', symbol: '£S', name: 'Syrian Pound', country: 'Syria', decimals: 0, usdRate: 13000 },
  { code: 'YER', symbol: '﷼', name: 'Yemeni Rial', country: 'Yemen', decimals: 2, usdRate: 250 },
  { code: 'MMK', symbol: 'K', name: 'Myanmar Kyat', country: 'Myanmar', decimals: 0, usdRate: 2100 },
  { code: 'KHR', symbol: '៛', name: 'Cambodian Riel', country: 'Cambodia', decimals: 0, usdRate: 4050 },
  { code: 'LAK', symbol: '₭', name: 'Lao Kip', country: 'Laos', decimals: 0, usdRate: 21900 },
  { code: 'BND', symbol: 'B$', name: 'Brunei Dollar', country: 'Brunei', decimals: 2, usdRate: 1.34 },
  { code: 'MVR', symbol: 'Rf', name: 'Maldivian Rufiyaa', country: 'Maldives', decimals: 2, usdRate: 15.4 },
  { code: 'BTN', symbol: 'Nu.', name: 'Bhutanese Ngultrum', country: 'Bhutan', decimals: 2, usdRate: 84.5 },
  { code: 'MOP', symbol: 'MOP$', name: 'Macanese Pataca', country: 'Macau', decimals: 2, usdRate: 8.01 },
  { code: 'FJD', symbol: 'FJ$', name: 'Fijian Dollar', country: 'Fiji', decimals: 2, usdRate: 2.27 },
  { code: 'PGK', symbol: 'K', name: 'Papua New Guinean Kina', country: 'Papua New Guinea', decimals: 2, usdRate: 3.98 },
  { code: 'SBD', symbol: 'SI$', name: 'Solomon Islands Dollar', country: 'Solomon Islands', decimals: 2, usdRate: 8.45 },
  { code: 'TOP', symbol: 'T$', name: 'Tongan Paʻanga', country: 'Tonga', decimals: 2, usdRate: 2.38 },
  { code: 'VUV', symbol: 'VT', name: 'Vanuatu Vatu', country: 'Vanuatu', decimals: 0, usdRate: 121 },
  { code: 'WST', symbol: 'WS$', name: 'Samoan Tālā', country: 'Samoa', decimals: 2, usdRate: 2.77 },
  { code: 'XPF', symbol: '₣', name: 'CFP Franc', country: 'French Polynesia & New Caledonia', decimals: 0, usdRate: 110 },
  { code: 'AWG', symbol: 'ƒ', name: 'Aruban Florin', country: 'Aruba', decimals: 2, usdRate: 1.79 },
  { code: 'ANG', symbol: 'ƒ', name: 'Netherlands Antillean Guilder', country: 'Curaçao & Sint Maarten', decimals: 2, usdRate: 1.79 },
  { code: 'BMD', symbol: 'BD$', name: 'Bermudian Dollar', country: 'Bermuda', decimals: 2, usdRate: 1 },
  { code: 'KYD', symbol: 'CI$', name: 'Cayman Islands Dollar', country: 'Cayman Islands', decimals: 2, usdRate: 0.83 },
  { code: 'GIP', symbol: '£', name: 'Gibraltar Pound', country: 'Gibraltar', decimals: 2, usdRate: 0.79 },
  { code: 'FKP', symbol: '£', name: 'Falkland Islands Pound', country: 'Falkland Islands', decimals: 2, usdRate: 0.79 },
  { code: 'SHP', symbol: '£', name: 'Saint Helena Pound', country: 'Saint Helena', decimals: 2, usdRate: 0.79 },
  { code: 'KPW', symbol: '₩', name: 'North Korean Won', country: 'North Korea', decimals: 0, usdRate: 900 },
  { code: 'KGS2', symbol: 'с', name: 'Somoni Reserve Unit', country: 'Central Asia Clearing', decimals: 2, usdRate: 86.7 },
].filter((c) => c.code !== 'KGS2');

export const TRANSLATIONS: Record<string, Record<string, string>> = WORLD_TRANSLATIONS;

const LANG_STORAGE_KEY = 'smartforx_lang_code_v1';
const CURRENCY_STORAGE_KEY = 'smartforx_currency_code_v1';
const WALLET_CLIENT_ID_KEY = 'smartforx_wallet_client_ref_v1';

let liveRatesMap: Record<string, number> = Object.fromEntries(
  ALL_WORLD_CURRENCIES.map((c) => [c.code, c.usdRate]),
);

let inMemoryWalletClientId: string | null = null;

function getInitialLanguageCode(): string {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && ALL_WORLD_LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // Restricted storage environment
  }
  return 'en';
}

function getInitialCurrencyCode(): string {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved && ALL_WORLD_CURRENCIES.some((c) => c.code === saved)) return saved;
  } catch {
    // Restricted storage environment
  }
  return 'USD';
}

export function getWalletClientId(): string {
  if (typeof window === 'undefined') return 'browser-default';
  let existing: string | null = inMemoryWalletClientId;
  try {
    const stored = window.localStorage.getItem(WALLET_CLIENT_ID_KEY);
    if (stored) existing = stored;
  } catch {
    // Restricted storage environment
  }
  if (!existing || !/^[A-Za-z0-9_-]{8,48}$/.test(existing)) {
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 18)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    existing = `WLT_${rand}`.toUpperCase();
    try {
      window.localStorage.setItem(WALLET_CLIENT_ID_KEY, existing);
    } catch {
      // Ignore quota/security errors
    }
  }
  inMemoryWalletClientId = existing;
  return existing;
}

export function getLanguageOption(code: string): WorldLanguageOption {
  return ALL_WORLD_LANGUAGES.find((l) => l.code === code) || ALL_WORLD_LANGUAGES[0];
}

export function getCurrencyOption(code: string): WorldCurrencyOption {
  return ALL_WORLD_CURRENCIES.find((c) => c.code === code) || ALL_WORLD_CURRENCIES[0];
}

export function getUsdRate(currencyCode: string): number {
  const upper = (currencyCode || 'USD').toUpperCase();
  return liveRatesMap[upper] || getCurrencyOption(upper).usdRate || 1;
}

export function convertFromUsd(usdAmount: number, targetCurrencyCode: string): number {
  const rate = getUsdRate(targetCurrencyCode);
  const opt = getCurrencyOption(targetCurrencyCode);
  const raw = usdAmount * rate;
  const factor = Math.pow(10, opt.decimals);
  return Math.round(raw * factor) / factor;
}

export function convertFromKes(kesAmount: number, targetCurrencyCode: string): number {
  const kesRate = getUsdRate('KES') || 130;
  return convertFromUsd(kesAmount / kesRate, targetCurrencyCode);
}

export function convertBetweenCurrencies(amount: number, fromCode: string, toCode: string): number {
  const fromRate = getUsdRate(fromCode) || 1;
  const usd = amount / fromRate;
  return convertFromUsd(usd, toCode);
}

const STANDALONE_CURRENCY_CODES = new Set(['USD', 'EUR', 'GBP', 'KES', 'NGN', 'INR', 'TRY', 'RUB', 'ZAR', 'TZS', 'UGX', 'RWF', 'GHS', 'AED', 'SAR']);

export function formatCurrencyValue(amount: number, currencyCode: string): string {
  const opt = getCurrencyOption(currencyCode);
  const safeNum = Number.isFinite(amount) ? amount : 0;
  const formattedNumber = safeNum.toLocaleString(undefined, {
    minimumFractionDigits: opt.decimals,
    maximumFractionDigits: opt.decimals,
  });
  if (opt.code === 'USD') return `$${formattedNumber}`;
  if (opt.code === 'EUR') return `€${formattedNumber}`;
  if (opt.code === 'GBP') return `£${formattedNumber}`;
  if (STANDALONE_CURRENCY_CODES.has(opt.code)) {
    return `${opt.symbol} ${formattedNumber}`;
  }
  return `${opt.symbol} ${formattedNumber} ${opt.code}`;
}

export function formatUsdInCurrency(usdAmount: number, currencyCode: string): string {
  return formatCurrencyValue(convertFromUsd(usdAmount, currencyCode), currencyCode);
}

export function formatKesInCurrency(kesAmount: number, currencyCode: string): string {
  return formatCurrencyValue(convertFromKes(kesAmount, currencyCode), currencyCode);
}

interface GlobalLocaleState {
  languageCode: string;
  currencyCode: string;
  wallet: WalletSummary | null;
  walletLoading: boolean;
  ratesUpdatedAt: string | null;
}

const state: GlobalLocaleState = {
  languageCode: getInitialLanguageCode(),
  currencyCode: getInitialCurrencyCode(),
  wallet: null,
  walletLoading: false,
  ratesUpdatedAt: null,
};

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) {
    fn();
  }
}

function applyDocumentLocale(languageCode: string) {
  if (typeof document === 'undefined') return;
  const langOpt = getLanguageOption(languageCode);
  document.documentElement.lang = langOpt.code;
  document.documentElement.dir = langOpt.dir;
}

applyDocumentLocale(state.languageCode);

async function pushLocaleSyncToServer(languageCode: string, currencyCode: string, route = 'overview') {
  try {
    const lang = getLanguageOption(languageCode);
    await fetch('/api/locale/sync', {
      method: 'POST',
      headers: getOperatorHeaders({
        'Content-Type': 'application/json',
        'X-Wallet-Client-Id': getWalletClientId(),
      }),
      body: JSON.stringify({
        languageCode: lang.code,
        languageName: lang.name,
        currencyCode: getCurrencyOption(currencyCode).code,
        route,
      }),
    });
  } catch {
    // Non-fatal telemetry sync
  }
}

export async function refreshLiveRates(): Promise<void> {
  try {
    const res = await fetch('/api/currencies/rates');
    if (!res.ok) return;
    const data = (await res.json()) as { rates?: Record<string, number>; updatedAt?: string };
    if (data.rates && typeof data.rates === 'object') {
      liveRatesMap = { ...liveRatesMap, ...data.rates };
      state.ratesUpdatedAt = data.updatedAt || new Date().toISOString();
      notifyListeners();
    }
  } catch {
    // Keep built-in currency table
  }
}

export async function refreshGlobalWallet(boardToken?: string | null): Promise<WalletSummary | null> {
  state.walletLoading = true;
  notifyListeners();
  try {
    const headers: Record<string, string> = {
      'X-Wallet-Client-Id': getWalletClientId(),
    };
    if (boardToken) headers.Authorization = `Bearer ${boardToken}`;
    const res = await fetch(
      `/api/wallet/summary?currency=${encodeURIComponent(state.currencyCode)}&language=${encodeURIComponent(state.languageCode)}`,
      {
        headers: getOperatorHeaders(headers),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { wallet?: WalletSummary };
    if (data.wallet) {
      state.wallet = data.wallet;
      notifyListeners();
      return data.wallet;
    }
    return null;
  } catch {
    return null;
  } finally {
    state.walletLoading = false;
    notifyListeners();
  }
}

export function setGlobalLanguage(languageCode: string, route = 'overview'): void {
  const langOpt = getLanguageOption(languageCode);
  state.languageCode = langOpt.code;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, langOpt.code);
    } catch {
      // Ignore storage restrictions
    }
  }
  applyDocumentLocale(langOpt.code);
  notifyListeners();
  void pushLocaleSyncToServer(state.languageCode, state.currencyCode, route);
}

export function setGlobalCurrency(currencyCode: string, route = 'overview'): void {
  const curOpt = getCurrencyOption(currencyCode);
  state.currencyCode = curOpt.code;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, curOpt.code);
    } catch {
      // Ignore storage restrictions
    }
  }
  notifyListeners();
  void pushLocaleSyncToServer(state.languageCode, state.currencyCode, route);
  void refreshGlobalWallet();
}

export async function topUpGlobalWallet(params: {
  amount: number;
  currency: string;
  note?: string;
  paymentMethod?: string;
  mpesaPhone?: string;
  confirmedExactAmount?: number;
  boardToken?: string | null;
}): Promise<{ ok: boolean; error?: string; wallet?: WalletSummary; buyerNotification?: PlatformNotificationItem }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Wallet-Client-Id': getWalletClientId(),
    };
    if (params.boardToken) headers.Authorization = `Bearer ${params.boardToken}`;
    const res = await fetch('/api/wallet/topup', {
      method: 'POST',
      headers: getOperatorHeaders(headers),
      body: JSON.stringify({
        amount: params.amount,
        currency: params.currency,
        displayCurrency: state.currencyCode,
        languageCode: state.languageCode,
        paymentMethod: params.paymentMethod || 'card',
        mpesaPhone: params.mpesaPhone || '',
        confirmedExactAmount: params.confirmedExactAmount ?? params.amount,
        note: params.note || '',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || 'Could not add money to wallet.' };
    }
    if (data.wallet) {
      state.wallet = data.wallet as WalletSummary;
      notifyListeners();
    }
    if (data.buyerNotification) {
      emitBuyerPaymentNotification(data.buyerNotification as PlatformNotificationItem);
    }
    return {
      ok: true,
      wallet: data.wallet as WalletSummary,
      buyerNotification: data.buyerNotification as PlatformNotificationItem | undefined,
    };
  } catch {
    return { ok: false, error: 'Network error while updating wallet.' };
  }
}

export async function convertGlobalWalletCurrency(params: {
  amount: number;
  fromCurrency: string;
  toCurrency: string;
  boardToken?: string | null;
}): Promise<{ ok: boolean; error?: string; wallet?: WalletSummary }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Wallet-Client-Id': getWalletClientId(),
    };
    if (params.boardToken) headers.Authorization = `Bearer ${params.boardToken}`;
    const res = await fetch('/api/wallet/convert', {
      method: 'POST',
      headers: getOperatorHeaders(headers),
      body: JSON.stringify({
        amount: params.amount,
        fromCurrency: params.fromCurrency,
        toCurrency: params.toCurrency,
        displayCurrency: state.currencyCode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || 'Could not convert wallet currency.' };
    }
    if (data.wallet) {
      state.wallet = data.wallet as WalletSummary;
      notifyListeners();
    }
    return { ok: true, wallet: data.wallet as WalletSummary };
  } catch {
    return { ok: false, error: 'Network error during currency conversion.' };
  }
}

const I18N_CACHE_STORAGE_KEY = 'smartforx_i18n_cache_v2';

function readTranslationCache(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(I18N_CACHE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeTranslationCacheEntry(cacheKey: string, value: string) {
  if (typeof window === 'undefined') return;
  try {
    const existing = readTranslationCache();
    existing[cacheKey] = value;
    const keys = Object.keys(existing);
    if (keys.length > 400) {
      delete existing[keys[0]];
    }
    window.localStorage.setItem(I18N_CACHE_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // Non-fatal
  }
}

export interface TranslateTextResult {
  translatedText: string;
  fallback: boolean;
  error?: string;
  targetLanguage: WorldLanguageOption;
}

export async function translateTextDetailed(
  text: string,
  targetLanguageCode?: string,
): Promise<TranslateTextResult> {
  const clean = text.trim();
  const target = getLanguageOption(targetLanguageCode || state.languageCode);
  if (!clean) {
    return { translatedText: '', fallback: false, targetLanguage: target };
  }
  const cacheKey = `${target.code.toLowerCase()}::${clean.slice(0, 320)}`;
  const cached = readTranslationCache()[cacheKey];
  if (cached) {
    return { translatedText: cached, fallback: false, targetLanguage: target };
  }
  try {
    const res = await fetch('/api/i18n/translate', {
      method: 'POST',
      headers: getOperatorHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        text: clean,
        targetLanguageCode: target.code,
        targetLanguageName: target.name,
      }),
    });
    if (!res.ok) {
      let errMsg = 'Translation request failed.';
      try {
        const errBody = (await res.json()) as { error?: string };
        if (errBody.error) errMsg = errBody.error;
      } catch {
        // Ignore parse failure
      }
      return { translatedText: clean, fallback: true, error: errMsg, targetLanguage: target };
    }
    const data = (await res.json()) as {
      translatedText?: string;
      fallback?: boolean;
      error?: string;
    };
    const result = (data.translatedText || clean).trim();
    const isFallback = Boolean(data.fallback) || !data.translatedText;
    if (!isFallback && result) {
      writeTranslationCacheEntry(cacheKey, result);
    }
    return {
      translatedText: result || clean,
      fallback: isFallback,
      error: data.error,
      targetLanguage: target,
    };
  } catch {
    return {
      translatedText: clean,
      fallback: true,
      error: 'Network connection interrupted while translating.',
      targetLanguage: target,
    };
  }
}

export async function translateTextWithAi(text: string, targetLanguageCode?: string): Promise<string> {
  const res = await translateTextDetailed(text, targetLanguageCode);
  return res.translatedText;
}

let bootSynced = false;

export function useGlobalLocaleCurrency() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setTick((t) => t + 1);
    listeners.add(onUpdate);
    if (!bootSynced) {
      bootSynced = true;
      void refreshLiveRates();
      void refreshGlobalWallet();
    }
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  const language = getLanguageOption(state.languageCode);
  const currency = getCurrencyOption(state.currencyCode);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const langPack = TRANSLATIONS[state.languageCode];
      if (langPack && langPack[key]) return langPack[key];
      const baseLang = state.languageCode.split('-')[0];
      if (TRANSLATIONS[baseLang] && TRANSLATIONS[baseLang][key]) {
        return TRANSLATIONS[baseLang][key];
      }
      if (TRANSLATIONS.en[key]) return TRANSLATIONS.en[key];
      return fallback ?? key;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.languageCode],
  );

  const formatMoney = useCallback(
    (usdAmount: number, overrideCurrency?: string) =>
      formatUsdInCurrency(usdAmount, overrideCurrency || state.currencyCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.currencyCode],
  );

  const formatKes = useCallback(
    (kesAmount: number, overrideCurrency?: string) => {
      const target = overrideCurrency || state.currencyCode;
      return formatCurrencyValue(convertFromKes(kesAmount, target), target);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.currencyCode],
  );

  const currentBalanceUsd = state.wallet?.balanceUsd ?? 0;
  const currentBalanceFormatted = formatUsdInCurrency(currentBalanceUsd, state.currencyCode);

  return {
    languageCode: state.languageCode,
    language,
    currencyCode: state.currencyCode,
    currency,
    wallet: state.wallet,
    walletLoading: state.walletLoading,
    currentBalanceUsd,
    currentBalanceFormatted,
    ratesUpdatedAt: state.ratesUpdatedAt,
    t,
    formatMoney,
    formatKes,
    convertFromUsd: (usd: number, target?: string) => convertFromUsd(usd, target || state.currencyCode),
    convertBetweenCurrencies,
    formatCurrencyValue,
    setLanguage: setGlobalLanguage,
    setCurrency: setGlobalCurrency,
    refreshWallet: refreshGlobalWallet,
    topUpWallet: topUpGlobalWallet,
    convertWalletCurrency: convertGlobalWalletCurrency,
    translateText: translateTextWithAi,
    translateTextDetailed,
  };
}
