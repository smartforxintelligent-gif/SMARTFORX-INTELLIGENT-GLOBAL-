import type { GlobalCountryHoliday, HolidayRegion } from '../types';

export interface CountryHolidaySeed {
  code: string;
  name: string;
  region: HolidayRegion;
  nationalDay: { month: number; day: number; label: string; category: GlobalCountryHoliday['holidayCategory'] };
  secondaryHolidays: { month: number; day: number; label: string; category: GlobalCountryHoliday['holidayCategory'] }[];
}

export function codeToFlagEmoji(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌍';
  return String.fromCodePoint(
    0x1f1e6 + (upper.charCodeAt(0) - 65),
    0x1f1e6 + (upper.charCodeAt(1) - 65),
  );
}

// Comprehensive 195 Sovereign Nations Worldwide (Africa 54, Europe 44, Americas 35, Asia-Pacific 47, Middle East 15)
export const ALL_COUNTRIES_HOLIDAY_SEEDS: CountryHolidaySeed[] = [
  // AFRICA (54)
  { code: 'DZ', name: 'Algeria', region: 'Africa', nationalDay: { month: 11, day: 1, label: 'Revolution Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 5, label: 'Independence Day', category: 'Independence' }] },
  { code: 'AO', name: 'Angola', region: 'Africa', nationalDay: { month: 11, day: 11, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 4, label: 'Peace & Reconciliation Day', category: 'Cultural & Unity' }] },
  { code: 'BJ', name: 'Benin', region: 'Africa', nationalDay: { month: 8, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 10, label: 'Vodoun Heritage Day', category: 'Heritage & Faith' }] },
  { code: 'BW', name: 'Botswana', region: 'Africa', nationalDay: { month: 9, day: 30, label: 'Botswana Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 1, label: 'Sir Seretse Khama Day', category: 'National Day' }] },
  { code: 'BF', name: 'Burkina Faso', region: 'Africa', nationalDay: { month: 12, day: 11, label: 'Proclamation of the Republic', category: 'National Day' }, secondaryHolidays: [{ month: 8, day: 5, label: 'Independence Day', category: 'Independence' }] },
  { code: 'BI', name: 'Burundi', region: 'Africa', nationalDay: { month: 7, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 5, label: 'Unity Day', category: 'Cultural & Unity' }] },
  { code: 'CV', name: 'Cabo Verde', region: 'Africa', nationalDay: { month: 7, day: 5, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 13, label: 'Democracy Day', category: 'National Day' }] },
  { code: 'CM', name: 'Cameroon', region: 'Africa', nationalDay: { month: 5, day: 20, label: 'National Unity Day', category: 'National Day' }, secondaryHolidays: [{ month: 2, day: 11, label: 'Youth Day', category: 'Cultural & Unity' }] },
  { code: 'CF', name: 'Central African Republic', region: 'Africa', nationalDay: { month: 12, day: 1, label: 'Republic Day', category: 'National Day' }, secondaryHolidays: [{ month: 8, day: 13, label: 'Independence Day', category: 'Independence' }] },
  { code: 'TD', name: 'Chad', region: 'Africa', nationalDay: { month: 8, day: 11, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 28, label: 'Republic Day', category: 'National Day' }] },
  { code: 'KM', name: 'Comoros', region: 'Africa', nationalDay: { month: 7, day: 6, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 12, label: 'Maore Day', category: 'National Day' }] },
  { code: 'CG', name: 'Republic of the Congo', region: 'Africa', nationalDay: { month: 8, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 28, label: 'Republic Day', category: 'National Day' }] },
  { code: 'CD', name: 'DR Congo', region: 'Africa', nationalDay: { month: 6, day: 30, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 17, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'CI', name: "Cote d'Ivoire", region: 'Africa', nationalDay: { month: 8, day: 7, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 15, label: 'National Peace Day', category: 'Cultural & Unity' }] },
  { code: 'DJ', name: 'Djibouti', region: 'Africa', nationalDay: { month: 6, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 1, label: 'Labour Day', category: 'International' }] },
  { code: 'EG', name: 'Egypt', region: 'Africa', nationalDay: { month: 7, day: 23, label: 'Revolution Day', category: 'National Day' }, secondaryHolidays: [{ month: 10, day: 6, label: 'Armed Forces Day', category: 'National Day' }] },
  { code: 'GQ', name: 'Equatorial Guinea', region: 'Africa', nationalDay: { month: 10, day: 12, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 3, label: 'Freedom Day', category: 'National Day' }] },
  { code: 'ER', name: 'Eritrea', region: 'Africa', nationalDay: { month: 5, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 1, label: 'Revolution Day', category: 'National Day' }] },
  { code: 'SZ', name: 'Eswatini', region: 'Africa', nationalDay: { month: 9, day: 6, label: 'Somhlolo Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 25, label: 'National Flag Day', category: 'National Day' }] },
  { code: 'ET', name: 'Ethiopia', region: 'Africa', nationalDay: { month: 3, day: 2, label: 'Adwa Victory Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 28, label: 'National Day', category: 'National Day' }] },
  { code: 'GA', name: 'Gabon', region: 'Africa', nationalDay: { month: 8, day: 17, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 17, label: "Women's Rights Day", category: 'Cultural & Unity' }] },
  { code: 'GM', name: 'Gambia', region: 'Africa', nationalDay: { month: 2, day: 18, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 22, label: 'Republic Day', category: 'National Day' }] },
  { code: 'GH', name: 'Ghana', region: 'Africa', nationalDay: { month: 3, day: 6, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 1, label: 'Republic Day', category: 'National Day' }] },
  { code: 'GN', name: 'Guinea', region: 'Africa', nationalDay: { month: 10, day: 2, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 3, label: 'Second Republic Day', category: 'National Day' }] },
  { code: 'GW', name: 'Guinea-Bissau', region: 'Africa', nationalDay: { month: 9, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 3, label: 'Pidjiguiti Martyrs Day', category: 'National Day' }] },
  { code: 'KE', name: 'Kenya', region: 'Africa', nationalDay: { month: 12, day: 12, label: 'Jamhuri (Independence) Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 1, label: 'Madaraka Day', category: 'National Day' }, { month: 10, day: 20, label: 'Mashujaa Day', category: 'Cultural & Unity' }, { month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }, { month: 12, day: 26, label: 'Utamaduni / Boxing Day', category: 'Cultural & Unity' }] },
  { code: 'LS', name: 'Lesotho', region: 'Africa', nationalDay: { month: 10, day: 4, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 11, label: 'Moshoeshoe Day', category: 'Cultural & Unity' }] },
  { code: 'LR', name: 'Liberia', region: 'Africa', nationalDay: { month: 7, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 24, label: 'National Flag Day', category: 'National Day' }] },
  { code: 'LY', name: 'Libya', region: 'Africa', nationalDay: { month: 12, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 17, label: 'Revolution Day', category: 'National Day' }] },
  { code: 'MG', name: 'Madagascar', region: 'Africa', nationalDay: { month: 6, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 29, label: 'Commemoration Day', category: 'National Day' }] },
  { code: 'MW', name: 'Malawi', region: 'Africa', nationalDay: { month: 7, day: 6, label: 'Independence & Republic Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 3, label: "Martyrs' Day", category: 'National Day' }] },
  { code: 'ML', name: 'Mali', region: 'Africa', nationalDay: { month: 9, day: 22, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 20, label: 'Armed Forces Day', category: 'National Day' }] },
  { code: 'MR', name: 'Mauritania', region: 'Africa', nationalDay: { month: 11, day: 28, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 25, label: 'Africa Day', category: 'Cultural & Unity' }] },
  { code: 'MU', name: 'Mauritius', region: 'Africa', nationalDay: { month: 3, day: 12, label: 'Independence & Republic Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 1, label: 'Abolition of Slavery Day', category: 'Cultural & Unity' }] },
  { code: 'MA', name: 'Morocco', region: 'Africa', nationalDay: { month: 7, day: 30, label: 'Throne Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 18, label: 'Independence Day', category: 'Independence' }] },
  { code: 'MZ', name: 'Mozambique', region: 'Africa', nationalDay: { month: 6, day: 25, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 4, label: 'Peace & Reconciliation Day', category: 'Cultural & Unity' }] },
  { code: 'NA', name: 'Namibia', region: 'Africa', nationalDay: { month: 3, day: 21, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 26, label: 'Heroes Day', category: 'National Day' }] },
  { code: 'NE', name: 'Niger', region: 'Africa', nationalDay: { month: 12, day: 18, label: 'Republic Day', category: 'National Day' }, secondaryHolidays: [{ month: 8, day: 3, label: 'Independence Day', category: 'Independence' }] },
  { code: 'NG', name: 'Nigeria', region: 'Africa', nationalDay: { month: 10, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 12, label: 'Democracy Day', category: 'National Day' }] },
  { code: 'RW', name: 'Rwanda', region: 'Africa', nationalDay: { month: 7, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 4, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'ST', name: 'Sao Tome & Principe', region: 'Africa', nationalDay: { month: 7, day: 12, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 6, label: 'Armed Forces Day', category: 'National Day' }] },
  { code: 'SN', name: 'Senegal', region: 'Africa', nationalDay: { month: 4, day: 4, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 25, label: 'Africa Unity Day', category: 'Cultural & Unity' }] },
  { code: 'SC', name: 'Seychelles', region: 'Africa', nationalDay: { month: 6, day: 29, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 18, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'SL', name: 'Sierra Leone', region: 'Africa', nationalDay: { month: 4, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 18, label: 'Armed Forces Day', category: 'National Day' }] },
  { code: 'SO', name: 'Somalia', region: 'Africa', nationalDay: { month: 7, day: 1, label: 'Independence & Union Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 26, label: 'Northern Independence Day', category: 'Independence' }] },
  { code: 'ZA', name: 'South Africa', region: 'Africa', nationalDay: { month: 4, day: 27, label: 'Freedom Day', category: 'National Day' }, secondaryHolidays: [{ month: 9, day: 24, label: 'Heritage Day', category: 'Cultural & Unity' }, { month: 12, day: 16, label: 'Day of Reconciliation', category: 'Cultural & Unity' }] },
  { code: 'SS', name: 'South Sudan', region: 'Africa', nationalDay: { month: 7, day: 9, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 16, label: 'SPLA Day', category: 'National Day' }] },
  { code: 'SD', name: 'Sudan', region: 'Africa', nationalDay: { month: 1, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 19, label: 'National Revolution Day', category: 'National Day' }] },
  { code: 'TZ', name: 'Tanzania', region: 'Africa', nationalDay: { month: 4, day: 26, label: 'Union Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 9, label: 'Independence Day', category: 'Independence' }] },
  { code: 'TG', name: 'Togo', region: 'Africa', nationalDay: { month: 4, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 21, label: 'Martyrs Day', category: 'National Day' }] },
  { code: 'TN', name: 'Tunisia', region: 'Africa', nationalDay: { month: 3, day: 20, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 25, label: 'Republic Day', category: 'National Day' }] },
  { code: 'UG', name: 'Uganda', region: 'Africa', nationalDay: { month: 10, day: 9, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 26, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'ZM', name: 'Zambia', region: 'Africa', nationalDay: { month: 10, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 25, label: 'Africa Freedom Day', category: 'Cultural & Unity' }] },
  { code: 'ZW', name: 'Zimbabwe', region: 'Africa', nationalDay: { month: 4, day: 18, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 22, label: 'National Unity Day', category: 'Cultural & Unity' }] },

  // EUROPE (44)
  { code: 'AL', name: 'Albania', region: 'Europe', nationalDay: { month: 11, day: 28, label: 'Flag & Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 29, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'AD', name: 'Andorra', region: 'Europe', nationalDay: { month: 9, day: 8, label: 'Our Lady of Meritxell Day', category: 'National Day' }, secondaryHolidays: [{ month: 3, day: 14, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'AT', name: 'Austria', region: 'Europe', nationalDay: { month: 10, day: 26, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 8, label: 'Heritage Day', category: 'Heritage & Faith' }] },
  { code: 'BY', name: 'Belarus', region: 'Europe', nationalDay: { month: 7, day: 3, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 15, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'BE', name: 'Belgium', region: 'Europe', nationalDay: { month: 7, day: 21, label: 'Belgian National Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 11, label: 'Armistice Day', category: 'National Day' }] },
  { code: 'BA', name: 'Bosnia & Herzegovina', region: 'Europe', nationalDay: { month: 3, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 25, label: 'Statehood Day', category: 'National Day' }] },
  { code: 'BG', name: 'Bulgaria', region: 'Europe', nationalDay: { month: 3, day: 3, label: 'Liberation Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 6, label: 'Unification Day', category: 'National Day' }] },
  { code: 'HR', name: 'Croatia', region: 'Europe', nationalDay: { month: 5, day: 30, label: 'Statehood Day', category: 'National Day' }, secondaryHolidays: [{ month: 8, day: 5, label: 'Victory & Homeland Day', category: 'National Day' }] },
  { code: 'CZ', name: 'Czechia', region: 'Europe', nationalDay: { month: 10, day: 28, label: 'Independent State Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 28, label: 'Czech Statehood Day', category: 'National Day' }] },
  { code: 'DK', name: 'Denmark', region: 'Europe', nationalDay: { month: 6, day: 5, label: 'Constitution Day', category: 'National Day' }, secondaryHolidays: [{ month: 6, day: 15, label: 'Valdemar Flag Day', category: 'Cultural & Unity' }] },
  { code: 'EE', name: 'Estonia', region: 'Europe', nationalDay: { month: 2, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 20, label: 'Restoration of Independence', category: 'Independence' }] },
  { code: 'FI', name: 'Finland', region: 'Europe', nationalDay: { month: 12, day: 6, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 20, label: 'Midsummer & Flag Day', category: 'Cultural & Unity' }] },
  { code: 'FR', name: 'France', region: 'Europe', nationalDay: { month: 7, day: 14, label: 'Bastille Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 8, label: 'Victory in Europe Day', category: 'National Day' }] },
  { code: 'DE', name: 'Germany', region: 'Europe', nationalDay: { month: 10, day: 3, label: 'German Unity Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 9, label: 'Europe Day', category: 'Cultural & Unity' }] },
  { code: 'GR', name: 'Greece', region: 'Europe', nationalDay: { month: 3, day: 25, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 28, label: 'Ochi Day', category: 'National Day' }] },
  { code: 'VA', name: 'Holy See (Vatican City)', region: 'Europe', nationalDay: { month: 3, day: 13, label: 'Papal Anniversary Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Solemnity', category: 'Heritage & Faith' }] },
  { code: 'HU', name: 'Hungary', region: 'Europe', nationalDay: { month: 8, day: 20, label: 'St. Stephen State Foundation Day', category: 'National Day' }, secondaryHolidays: [{ month: 3, day: 15, label: '1848 Revolution Day', category: 'National Day' }] },
  { code: 'IS', name: 'Iceland', region: 'Europe', nationalDay: { month: 6, day: 17, label: 'Icelandic National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 1, label: 'Sovereignty Day', category: 'Independence' }] },
  { code: 'IE', name: 'Ireland', region: 'Europe', nationalDay: { month: 3, day: 17, label: "St. Patrick's Day", category: 'National Day' }, secondaryHolidays: [{ month: 2, day: 1, label: "St. Brigid's Day", category: 'Cultural & Unity' }] },
  { code: 'IT', name: 'Italy', region: 'Europe', nationalDay: { month: 6, day: 2, label: 'Festa della Repubblica', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 25, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'LV', name: 'Latvia', region: 'Europe', nationalDay: { month: 11, day: 18, label: 'Proclamation of the Republic', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 4, label: 'Restoration of Independence', category: 'Independence' }] },
  { code: 'LI', name: 'Liechtenstein', region: 'Europe', nationalDay: { month: 8, day: 15, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'LT', name: 'Lithuania', region: 'Europe', nationalDay: { month: 2, day: 16, label: 'Restoration of the State Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 6, label: 'Statehood Day', category: 'National Day' }] },
  { code: 'LU', name: 'Luxembourg', region: 'Europe', nationalDay: { month: 6, day: 23, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 9, label: 'Europe Day', category: 'Cultural & Unity' }] },
  { code: 'MT', name: 'Malta', region: 'Europe', nationalDay: { month: 9, day: 21, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 13, label: 'Republic Day', category: 'National Day' }] },
  { code: 'MD', name: 'Moldova', region: 'Europe', nationalDay: { month: 8, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 31, label: 'National Language Day', category: 'Cultural & Unity' }] },
  { code: 'MC', name: 'Monaco', region: 'Europe', nationalDay: { month: 11, day: 19, label: "Prince's Sovereign Day", category: 'National Day' }, secondaryHolidays: [{ month: 1, day: 27, label: 'Sainte Devote Day', category: 'Heritage & Faith' }] },
  { code: 'ME', name: 'Montenegro', region: 'Europe', nationalDay: { month: 7, day: 13, label: 'Statehood Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 21, label: 'Independence Day', category: 'Independence' }] },
  { code: 'NL', name: 'Netherlands', region: 'Europe', nationalDay: { month: 4, day: 27, label: "King's Day", category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 5, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'MK', name: 'North Macedonia', region: 'Europe', nationalDay: { month: 9, day: 8, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 2, label: 'Republic Day', category: 'National Day' }] },
  { code: 'NO', name: 'Norway', region: 'Europe', nationalDay: { month: 5, day: 17, label: 'Constitution Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'PL', name: 'Poland', region: 'Europe', nationalDay: { month: 11, day: 11, label: 'National Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 3, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'PT', name: 'Portugal', region: 'Europe', nationalDay: { month: 6, day: 10, label: 'Portugal Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 25, label: 'Freedom Day', category: 'National Day' }] },
  { code: 'RO', name: 'Romania', region: 'Europe', nationalDay: { month: 12, day: 1, label: 'Great Union Day', category: 'National Day' }, secondaryHolidays: [{ month: 1, day: 24, label: 'Unification Day', category: 'Cultural & Unity' }] },
  { code: 'RU', name: 'Russia', region: 'Europe', nationalDay: { month: 6, day: 12, label: 'Russia Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 4, label: 'Unity Day', category: 'Cultural & Unity' }] },
  { code: 'SM', name: 'San Marino', region: 'Europe', nationalDay: { month: 9, day: 3, label: 'Foundation of the Republic Day', category: 'National Day' }, secondaryHolidays: [{ month: 3, day: 25, label: 'Arezzo Anniversary', category: 'Cultural & Unity' }] },
  { code: 'RS', name: 'Serbia', region: 'Europe', nationalDay: { month: 2, day: 15, label: 'Statehood Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 11, label: 'Armistice Day', category: 'National Day' }] },
  { code: 'SK', name: 'Slovakia', region: 'Europe', nationalDay: { month: 9, day: 1, label: 'Constitution Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 17, label: 'Struggle for Freedom Day', category: 'National Day' }] },
  { code: 'SI', name: 'Slovenia', region: 'Europe', nationalDay: { month: 6, day: 25, label: 'Statehood Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 26, label: 'Independence & Unity Day', category: 'Independence' }] },
  { code: 'ES', name: 'Spain', region: 'Europe', nationalDay: { month: 10, day: 12, label: 'Hispanic National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 6, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'SE', name: 'Sweden', region: 'Europe', nationalDay: { month: 6, day: 6, label: 'National Day of Sweden', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'CH', name: 'Switzerland', region: 'Europe', nationalDay: { month: 8, day: 1, label: 'Swiss National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'UA', name: 'Ukraine', region: 'Europe', nationalDay: { month: 8, day: 24, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 28, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'GB', name: 'United Kingdom', region: 'Europe', nationalDay: { month: 4, day: 23, label: 'National Heritage Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }, { month: 12, day: 26, label: 'Boxing Day', category: 'Cultural & Unity' }] },

  // AMERICAS (35)
  { code: 'AG', name: 'Antigua & Barbuda', region: 'Americas', nationalDay: { month: 11, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 9, label: 'National Heroes Day', category: 'Cultural & Unity' }] },
  { code: 'AR', name: 'Argentina', region: 'Americas', nationalDay: { month: 7, day: 9, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 25, label: 'May Revolution Day', category: 'National Day' }] },
  { code: 'BS', name: 'Bahamas', region: 'Americas', nationalDay: { month: 7, day: 10, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 12, label: 'National Heroes Day', category: 'National Day' }] },
  { code: 'BB', name: 'Barbados', region: 'Americas', nationalDay: { month: 11, day: 30, label: 'Independence & Republic Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 28, label: 'National Heroes Day', category: 'Cultural & Unity' }] },
  { code: 'BZ', name: 'Belize', region: 'Americas', nationalDay: { month: 9, day: 21, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 10, label: "St. George's Caye Day", category: 'National Day' }] },
  { code: 'BO', name: 'Bolivia', region: 'Americas', nationalDay: { month: 8, day: 6, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 22, label: 'Plurinational State Day', category: 'National Day' }] },
  { code: 'BR', name: 'Brazil', region: 'Americas', nationalDay: { month: 9, day: 7, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 15, label: 'Republic Proclamation Day', category: 'National Day' }] },
  { code: 'CA', name: 'Canada', region: 'Americas', nationalDay: { month: 7, day: 1, label: 'Canada Day', category: 'National Day' }, secondaryHolidays: [{ month: 9, day: 30, label: 'Truth & Reconciliation Day', category: 'Cultural & Unity' }] },
  { code: 'CL', name: 'Chile', region: 'Americas', nationalDay: { month: 9, day: 18, label: 'Fiestas Patrias', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 21, label: 'Navy Day', category: 'National Day' }] },
  { code: 'CO', name: 'Colombia', region: 'Americas', nationalDay: { month: 7, day: 20, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 7, label: 'Battle of Boyaca Day', category: 'National Day' }] },
  { code: 'CR', name: 'Costa Rica', region: 'Americas', nationalDay: { month: 9, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 1, label: 'Army Abolition & Peace Day', category: 'Cultural & Unity' }] },
  { code: 'CU', name: 'Cuba', region: 'Americas', nationalDay: { month: 1, day: 1, label: 'Liberation Day', category: 'National Day' }, secondaryHolidays: [{ month: 10, day: 10, label: 'Independence Struggle Day', category: 'Independence' }] },
  { code: 'DM', name: 'Dominica', region: 'Americas', nationalDay: { month: 11, day: 3, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 4, label: 'Community Service Day', category: 'Cultural & Unity' }] },
  { code: 'DO', name: 'Dominican Republic', region: 'Americas', nationalDay: { month: 2, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 16, label: 'Restoration Day', category: 'National Day' }] },
  { code: 'EC', name: 'Ecuador', region: 'Americas', nationalDay: { month: 8, day: 10, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 24, label: 'Pichincha Day', category: 'National Day' }] },
  { code: 'SV', name: 'El Salvador', region: 'Americas', nationalDay: { month: 9, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 6, label: 'Salvador del Mundo Day', category: 'Cultural & Unity' }] },
  { code: 'GD', name: 'Grenada', region: 'Americas', nationalDay: { month: 2, day: 7, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 25, label: 'Thanksgiving Day', category: 'Cultural & Unity' }] },
  { code: 'GT', name: 'Guatemala', region: 'Americas', nationalDay: { month: 9, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 20, label: 'Revolution Day', category: 'National Day' }] },
  { code: 'GY', name: 'Guyana', region: 'Americas', nationalDay: { month: 5, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 23, label: 'Mashramani Republic Day', category: 'National Day' }] },
  { code: 'HT', name: 'Haiti', region: 'Americas', nationalDay: { month: 1, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 18, label: 'Flag & Universities Day', category: 'Cultural & Unity' }] },
  { code: 'HN', name: 'Honduras', region: 'Americas', nationalDay: { month: 9, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 3, label: 'Morazan Day', category: 'National Day' }] },
  { code: 'JM', name: 'Jamaica', region: 'Americas', nationalDay: { month: 8, day: 6, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 8, day: 1, label: 'Emancipation Day', category: 'Cultural & Unity' }] },
  { code: 'MX', name: 'Mexico', region: 'Americas', nationalDay: { month: 9, day: 16, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 20, label: 'Revolution Day', category: 'National Day' }] },
  { code: 'NI', name: 'Nicaragua', region: 'Americas', nationalDay: { month: 9, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 19, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'PA', name: 'Panama', region: 'Americas', nationalDay: { month: 11, day: 3, label: 'Separation & National Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 28, label: 'Independence Day', category: 'Independence' }] },
  { code: 'PY', name: 'Paraguay', region: 'Americas', nationalDay: { month: 5, day: 14, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 12, label: 'Chaco Peace Day', category: 'Cultural & Unity' }] },
  { code: 'PE', name: 'Peru', region: 'Americas', nationalDay: { month: 7, day: 28, label: 'Independence Day (Fiestas Patrias)', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 7, label: 'Flag Day', category: 'National Day' }] },
  { code: 'KN', name: 'Saint Kitts & Nevis', region: 'Americas', nationalDay: { month: 9, day: 19, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 16, label: 'National Heroes Day', category: 'Cultural & Unity' }] },
  { code: 'LC', name: 'Saint Lucia', region: 'Americas', nationalDay: { month: 2, day: 22, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 13, label: 'National Day', category: 'National Day' }] },
  { code: 'VC', name: 'Saint Vincent & the Grenadines', region: 'Americas', nationalDay: { month: 10, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 14, label: 'National Heroes Day', category: 'Cultural & Unity' }] },
  { code: 'SR', name: 'Suriname', region: 'Americas', nationalDay: { month: 11, day: 25, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 1, label: 'Keti Koti Day', category: 'Cultural & Unity' }] },
  { code: 'TT', name: 'Trinidad & Tobago', region: 'Americas', nationalDay: { month: 8, day: 31, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 24, label: 'Republic Day', category: 'National Day' }] },
  { code: 'US', name: 'United States', region: 'Americas', nationalDay: { month: 7, day: 4, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 19, label: 'Juneteenth National Independence Day', category: 'Cultural & Unity' }, { month: 11, day: 11, label: 'Veterans Day', category: 'National Day' }, { month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'UY', name: 'Uruguay', region: 'Americas', nationalDay: { month: 8, day: 25, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 18, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'VE', name: 'Venezuela', region: 'Americas', nationalDay: { month: 7, day: 5, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 19, label: 'Declaration of Independence', category: 'National Day' }] },

  // ASIA-PACIFIC (47)
  { code: 'AF', name: 'Afghanistan', region: 'Asia-Pacific', nationalDay: { month: 8, day: 19, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 21, label: 'Nowruz Spring Festival', category: 'Cultural & Unity' }] },
  { code: 'AM', name: 'Armenia', region: 'Asia-Pacific', nationalDay: { month: 9, day: 21, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 28, label: 'Republic Day', category: 'National Day' }] },
  { code: 'AU', name: 'Australia', region: 'Asia-Pacific', nationalDay: { month: 1, day: 26, label: 'Australia Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 25, label: 'ANZAC Day', category: 'National Day' }, { month: 12, day: 26, label: 'Boxing Day', category: 'Cultural & Unity' }] },
  { code: 'AZ', name: 'Azerbaijan', region: 'Asia-Pacific', nationalDay: { month: 5, day: 28, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 18, label: 'Restoration of Independence', category: 'National Day' }] },
  { code: 'BD', name: 'Bangladesh', region: 'Asia-Pacific', nationalDay: { month: 3, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 16, label: 'Victory Day', category: 'National Day' }] },
  { code: 'BT', name: 'Bhutan', region: 'Asia-Pacific', nationalDay: { month: 12, day: 17, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Winter Solstice Holiday', category: 'Cultural & Unity' }] },
  { code: 'BN', name: 'Brunei', region: 'Asia-Pacific', nationalDay: { month: 2, day: 23, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 7, day: 15, label: "Sultan's Birthday", category: 'National Day' }] },
  { code: 'KH', name: 'Cambodia', region: 'Asia-Pacific', nationalDay: { month: 11, day: 9, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 14, label: 'Khmer New Year', category: 'Cultural & Unity' }] },
  { code: 'CN', name: 'China', region: 'Asia-Pacific', nationalDay: { month: 10, day: 1, label: 'National Day of China', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 1, label: 'International Workers Day', category: 'International' }] },
  { code: 'CY', name: 'Cyprus', region: 'Asia-Pacific', nationalDay: { month: 10, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 1, label: 'National Day', category: 'National Day' }] },
  { code: 'FJ', name: 'Fiji', region: 'Asia-Pacific', nationalDay: { month: 10, day: 10, label: 'Fiji Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 7, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'GE', name: 'Georgia', region: 'Asia-Pacific', nationalDay: { month: 5, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 9, label: 'National Unity Day', category: 'Cultural & Unity' }] },
  { code: 'IN', name: 'India', region: 'Asia-Pacific', nationalDay: { month: 8, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 1, day: 26, label: 'Republic Day', category: 'National Day' }, { month: 10, day: 2, label: 'Gandhi Jayanti', category: 'Cultural & Unity' }] },
  { code: 'ID', name: 'Indonesia', region: 'Asia-Pacific', nationalDay: { month: 8, day: 17, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 1, label: 'Pancasila Day', category: 'National Day' }] },
  { code: 'JP', name: 'Japan', region: 'Asia-Pacific', nationalDay: { month: 2, day: 11, label: 'National Foundation Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 3, label: 'Constitution Memorial Day', category: 'National Day' }, { month: 11, day: 3, label: 'Culture Day', category: 'Cultural & Unity' }] },
  { code: 'KZ', name: 'Kazakhstan', region: 'Asia-Pacific', nationalDay: { month: 10, day: 25, label: 'Republic Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 16, label: 'Independence Day', category: 'Independence' }] },
  { code: 'KI', name: 'Kiribati', region: 'Asia-Pacific', nationalDay: { month: 7, day: 12, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 8, label: "Women's Day", category: 'International' }] },
  { code: 'KG', name: 'Kyrgyzstan', region: 'Asia-Pacific', nationalDay: { month: 8, day: 31, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 21, label: 'Nooruz Heritage Day', category: 'Cultural & Unity' }] },
  { code: 'LA', name: 'Laos', region: 'Asia-Pacific', nationalDay: { month: 12, day: 2, label: 'Lao National Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 14, label: 'Pi Mai New Year', category: 'Cultural & Unity' }] },
  { code: 'MY', name: 'Malaysia', region: 'Asia-Pacific', nationalDay: { month: 8, day: 31, label: 'Hari Merdeka (Independence Day)', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 16, label: 'Malaysia Day', category: 'National Day' }] },
  { code: 'MV', name: 'Maldives', region: 'Asia-Pacific', nationalDay: { month: 7, day: 26, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 11, label: 'Republic Day', category: 'National Day' }] },
  { code: 'MH', name: 'Marshall Islands', region: 'Asia-Pacific', nationalDay: { month: 5, day: 1, label: 'Constitution Day', category: 'National Day' }, secondaryHolidays: [{ month: 10, day: 21, label: 'Compact Independence Day', category: 'Independence' }] },
  { code: 'FM', name: 'Micronesia', region: 'Asia-Pacific', nationalDay: { month: 11, day: 3, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 10, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'MN', name: 'Mongolia', region: 'Asia-Pacific', nationalDay: { month: 7, day: 11, label: 'Naadam National Day', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 26, label: 'Republic Proclamation Day', category: 'National Day' }] },
  { code: 'MM', name: 'Myanmar', region: 'Asia-Pacific', nationalDay: { month: 1, day: 4, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 2, day: 12, label: 'Union Day', category: 'Cultural & Unity' }] },
  { code: 'NR', name: 'Nauru', region: 'Asia-Pacific', nationalDay: { month: 1, day: 31, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 17, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'NP', name: 'Nepal', region: 'Asia-Pacific', nationalDay: { month: 9, day: 19, label: 'Constitution & National Day', category: 'National Day' }, secondaryHolidays: [{ month: 5, day: 29, label: 'Republic Day', category: 'National Day' }] },
  { code: 'NZ', name: 'New Zealand', region: 'Asia-Pacific', nationalDay: { month: 2, day: 6, label: 'Waitangi Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 25, label: 'ANZAC Day', category: 'National Day' }] },
  { code: 'KP', name: 'North Korea', region: 'Asia-Pacific', nationalDay: { month: 9, day: 9, label: 'Foundation Day', category: 'National Day' }, secondaryHolidays: [{ month: 8, day: 15, label: 'Liberation Day', category: 'Independence' }] },
  { code: 'PK', name: 'Pakistan', region: 'Asia-Pacific', nationalDay: { month: 8, day: 14, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 23, label: 'Pakistan Resolution Day', category: 'National Day' }] },
  { code: 'PW', name: 'Palau', region: 'Asia-Pacific', nationalDay: { month: 10, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 9, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'PG', name: 'Papua New Guinea', region: 'Asia-Pacific', nationalDay: { month: 9, day: 16, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 7, day: 23, label: 'Remembrance Day', category: 'Cultural & Unity' }] },
  { code: 'PH', name: 'Philippines', region: 'Asia-Pacific', nationalDay: { month: 6, day: 12, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 30, label: 'Rizal Day', category: 'Cultural & Unity' }] },
  { code: 'WS', name: 'Samoa', region: 'Asia-Pacific', nationalDay: { month: 6, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'SG', name: 'Singapore', region: 'Asia-Pacific', nationalDay: { month: 8, day: 9, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'SB', name: 'Solomon Islands', region: 'Asia-Pacific', nationalDay: { month: 7, day: 7, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 26, label: 'National Thanksgiving', category: 'Cultural & Unity' }] },
  { code: 'KR', name: 'South Korea', region: 'Asia-Pacific', nationalDay: { month: 8, day: 15, label: 'Gwangbokjeol (Liberation Day)', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 3, label: 'National Foundation Day', category: 'National Day' }, { month: 10, day: 9, label: 'Hangul Day', category: 'Cultural & Unity' }] },
  { code: 'LK', name: 'Sri Lanka', region: 'Asia-Pacific', nationalDay: { month: 2, day: 4, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 4, day: 14, label: 'Sinhala & Tamil New Year', category: 'Cultural & Unity' }] },
  { code: 'TJ', name: 'Tajikistan', region: 'Asia-Pacific', nationalDay: { month: 9, day: 9, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 6, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'TH', name: 'Thailand', region: 'Asia-Pacific', nationalDay: { month: 12, day: 5, label: 'Thailand National Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 13, label: 'Songkran Festival', category: 'Cultural & Unity' }] },
  { code: 'TL', name: 'Timor-Leste', region: 'Asia-Pacific', nationalDay: { month: 5, day: 20, label: 'Restoration of Independence', category: 'Independence' }, secondaryHolidays: [{ month: 11, day: 28, label: 'Proclamation of Independence', category: 'Independence' }] },
  { code: 'TO', name: 'Tonga', region: 'Asia-Pacific', nationalDay: { month: 11, day: 4, label: 'Constitution Day', category: 'National Day' }, secondaryHolidays: [{ month: 6, day: 4, label: 'Emancipation Day', category: 'Independence' }] },
  { code: 'TM', name: 'Turkmenistan', region: 'Asia-Pacific', nationalDay: { month: 9, day: 27, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 12, label: 'Neutrality Day', category: 'National Day' }] },
  { code: 'TV', name: 'Tuvalu', region: 'Asia-Pacific', nationalDay: { month: 10, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 25, label: 'Christmas Day', category: 'Heritage & Faith' }] },
  { code: 'UZ', name: 'Uzbekistan', region: 'Asia-Pacific', nationalDay: { month: 9, day: 1, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 8, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'VU', name: 'Vanuatu', region: 'Asia-Pacific', nationalDay: { month: 7, day: 30, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 10, day: 5, label: 'Constitution Day', category: 'National Day' }] },
  { code: 'VN', name: 'Vietnam', region: 'Asia-Pacific', nationalDay: { month: 9, day: 2, label: 'National Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 30, label: 'Reunification Day', category: 'Cultural & Unity' }] },

  // MIDDLE EAST (15)
  { code: 'BH', name: 'Bahrain', region: 'Middle East', nationalDay: { month: 12, day: 16, label: 'Bahrain National Day', category: 'National Day' }, secondaryHolidays: [{ month: 12, day: 17, label: 'Accession Day', category: 'National Day' }] },
  { code: 'IR', name: 'Iran', region: 'Middle East', nationalDay: { month: 3, day: 21, label: 'Nowruz Heritage Day', category: 'Cultural & Unity' }, secondaryHolidays: [{ month: 2, day: 11, label: 'National Day', category: 'National Day' }] },
  { code: 'IQ', name: 'Iraq', region: 'Middle East', nationalDay: { month: 10, day: 3, label: 'Iraqi National Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 21, label: 'Nowruz Spring Day', category: 'Cultural & Unity' }] },
  { code: 'IL', name: 'Israel', region: 'Middle East', nationalDay: { month: 5, day: 14, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 9, day: 21, label: 'Peace & Heritage Day', category: 'Cultural & Unity' }] },
  { code: 'JO', name: 'Jordan', region: 'Middle East', nationalDay: { month: 5, day: 25, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 6, day: 10, label: 'Army & Heritage Day', category: 'National Day' }] },
  { code: 'KW', name: 'Kuwait', region: 'Middle East', nationalDay: { month: 2, day: 25, label: 'Kuwait National Day', category: 'National Day' }, secondaryHolidays: [{ month: 2, day: 26, label: 'Liberation Day', category: 'Independence' }] },
  { code: 'LB', name: 'Lebanon', region: 'Middle East', nationalDay: { month: 11, day: 22, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 5, day: 25, label: 'Liberation Day', category: 'National Day' }] },
  { code: 'OM', name: 'Oman', region: 'Middle East', nationalDay: { month: 11, day: 18, label: 'Oman National Day', category: 'National Day' }, secondaryHolidays: [{ month: 7, day: 23, label: 'Renaissance Day', category: 'National Day' }] },
  { code: 'PS', name: 'Palestine', region: 'Middle East', nationalDay: { month: 11, day: 15, label: 'Independence Day', category: 'Independence' }, secondaryHolidays: [{ month: 3, day: 21, label: 'Mother & Heritage Day', category: 'Cultural & Unity' }] },
  { code: 'QA', name: 'Qatar', region: 'Middle East', nationalDay: { month: 12, day: 18, label: 'Qatar National Day', category: 'National Day' }, secondaryHolidays: [{ month: 2, day: 11, label: 'National Sport Day', category: 'Cultural & Unity' }] },
  { code: 'SA', name: 'Saudi Arabia', region: 'Middle East', nationalDay: { month: 9, day: 23, label: 'Saudi National Day', category: 'National Day' }, secondaryHolidays: [{ month: 2, day: 22, label: 'Saudi Founding Day', category: 'National Day' }] },
  { code: 'SY', name: 'Syria', region: 'Middle East', nationalDay: { month: 4, day: 17, label: 'Independence / Evacuation Day', category: 'Independence' }, secondaryHolidays: [{ month: 12, day: 8, label: 'Freedom & Unity Day', category: 'National Day' }] },
  { code: 'TR', name: 'Turkiye', region: 'Middle East', nationalDay: { month: 10, day: 29, label: 'Republic Day', category: 'National Day' }, secondaryHolidays: [{ month: 4, day: 23, label: "National Sovereignty & Children's Day", category: 'Cultural & Unity' }, { month: 8, day: 30, label: 'Victory Day', category: 'National Day' }] },
  { code: 'AE', name: 'United Arab Emirates', region: 'Middle East', nationalDay: { month: 12, day: 2, label: 'UAE National Day (Eid Al Etihad)', category: 'National Day' }, secondaryHolidays: [{ month: 11, day: 3, label: 'UAE Flag Day', category: 'Cultural & Unity' }] },
  { code: 'YE', name: 'Yemen', region: 'Middle East', nationalDay: { month: 5, day: 22, label: 'National Unity Day', category: 'National Day' }, secondaryHolidays: [{ month: 9, day: 26, label: 'Revolution Day', category: 'National Day' }] },
];

export const INTERNATIONAL_OFFICIAL_HOLIDAYS: {
  month: number;
  day: number;
  name: string;
  category: GlobalCountryHoliday['holidayCategory'];
  wishTemplate: string;
}[] = [
  {
    month: 1,
    day: 1,
    name: "New Year's Day",
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER wishes every nation and citizen worldwide a prosperous, zero-friction New Year!',
  },
  {
    month: 3,
    day: 8,
    name: "International Women's Day",
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER salutes women leaders, builders, and innovators across every country today!',
  },
  {
    month: 5,
    day: 1,
    name: "International Workers' & Labour Day",
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER honors workers and enterprise builders across all 195 nations worldwide!',
  },
  {
    month: 9,
    day: 21,
    name: 'International Day of Peace',
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER wishes enduring peace, harmony, and shared prosperity to every country on Earth!',
  },
  {
    month: 10,
    day: 24,
    name: 'United Nations Global Unity Day',
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER celebrates global cooperation and diplomatic progress across all 195 countries!',
  },
  {
    month: 12,
    day: 5,
    name: 'International Economic & Volunteer Progress Day',
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER sends warm official greetings to every nation building resilient communities today!',
  },
  {
    month: 12,
    day: 10,
    name: 'International Human Rights Day',
    category: 'International',
    wishTemplate: 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER affirms dignity, justice, and transparent governance across every nation worldwide!',
  },
];

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getNextOccurrence(refDate: Date, month: number, day: number): { dateIso: string; daysUntil: number; isToday: boolean } {
  const refUtc = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  let targetYear = refDate.getUTCFullYear();
  let targetUtc = Date.UTC(targetYear, month - 1, day);
  if (targetUtc < refUtc) {
    targetYear += 1;
    targetUtc = Date.UTC(targetYear, month - 1, day);
  }
  const daysUntil = Math.round((targetUtc - refUtc) / 86400000);
  return {
    dateIso: formatDateIso(targetYear, month, day),
    daysUntil,
    isToday: daysUntil === 0,
  };
}

export function buildOfficialWish(
  countryName: string,
  holidayName: string,
  companySignature = 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
): string {
  return `Warm Official Wishes from ${companySignature} to the people & leaders of ${countryName} on ${holidayName}! May your nation thrive with zero operational friction, unity, and enduring prosperity.`;
}

function buildInternationalWish(
  rawTemplate: string,
  companySignature: string,
): string {
  return rawTemplate.replace(/SMARTFORX INTELLIGENT · C\.E\.O THE FOUNDER/g, companySignature);
}

export function computeGlobalHolidaysSnapshot(
  referenceDateInput?: Date,
  companySignature = 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER',
): {
  totalCountriesCount: number;
  todayCount: number;
  todayHolidays: GlobalCountryHoliday[];
  upcomingHolidays: GlobalCountryHoliday[];
  allCountriesNationalHolidays: GlobalCountryHoliday[];
  regionCounts: Record<HolidayRegion, number>;
  referenceDateIso: string;
} {
  const cleanCompany = companySignature.trim() || 'SMARTFORX INTELLIGENT · C.E.O THE FOUNDER';
  const ref = referenceDateInput ?? new Date();
  const refMonth = ref.getUTCMonth() + 1;
  const refDay = ref.getUTCDate();
  const refYear = ref.getUTCFullYear();
  const referenceDateIso = formatDateIso(refYear, refMonth, refDay);

  const regionCounts: Record<HolidayRegion, number> = {
    Africa: 0,
    Europe: 0,
    Americas: 0,
    'Asia-Pacific': 0,
    'Middle East': 0,
  };

  const todayHolidays: GlobalCountryHoliday[] = [];
  const upcomingPool: GlobalCountryHoliday[] = [];
  const allCountriesNationalHolidays: GlobalCountryHoliday[] = [];

  for (const seed of ALL_COUNTRIES_HOLIDAY_SEEDS) {
    regionCounts[seed.region] += 1;
    const flagEmoji = codeToFlagEmoji(seed.code);

    const countryEvents = [
      seed.nationalDay,
      ...seed.secondaryHolidays,
    ];

    // Evaluate primary national day for full 195-country registry
    const primaryOcc = getNextOccurrence(ref, seed.nationalDay.month, seed.nationalDay.day);
    const primaryItem: GlobalCountryHoliday = {
      countryCode: seed.code,
      countryName: seed.name,
      flagEmoji,
      region: seed.region,
      holidayName: seed.nationalDay.label,
      holidayCategory: seed.nationalDay.category,
      dateIso: primaryOcc.dateIso,
      displayDate: `${MONTH_ABBR[seed.nationalDay.month - 1]} ${seed.nationalDay.day}`,
      isToday: primaryOcc.isToday,
      daysUntil: primaryOcc.daysUntil,
      officialWish: buildOfficialWish(seed.name, seed.nationalDay.label, cleanCompany),
    };
    allCountriesNationalHolidays.push(primaryItem);

    // Check all holidays for this country (National + Secondary + International shared)
    for (const evt of countryEvents) {
      const occ = getNextOccurrence(ref, evt.month, evt.day);
      const entry: GlobalCountryHoliday = {
        countryCode: seed.code,
        countryName: seed.name,
        flagEmoji,
        region: seed.region,
        holidayName: evt.label,
        holidayCategory: evt.category,
        dateIso: occ.dateIso,
        displayDate: `${MONTH_ABBR[evt.month - 1]} ${evt.day}`,
        isToday: occ.isToday,
        daysUntil: occ.daysUntil,
        officialWish: buildOfficialWish(seed.name, evt.label, cleanCompany),
      };
      if (occ.isToday) {
        todayHolidays.push(entry);
      } else if (occ.daysUntil > 0 && occ.daysUntil <= 45) {
        upcomingPool.push(entry);
      }
    }
  }

  // Also include shared International Official Holidays across all nations if today or within 45 days
  for (const intl of INTERNATIONAL_OFFICIAL_HOLIDAYS) {
    const occ = getNextOccurrence(ref, intl.month, intl.day);
    const globalCard: GlobalCountryHoliday = {
      countryCode: 'UN',
      countryName: 'All 195 Countries Worldwide',
      flagEmoji: '🌍',
      region: 'Africa',
      holidayName: intl.name,
      holidayCategory: intl.category,
      dateIso: occ.dateIso,
      displayDate: `${MONTH_ABBR[intl.month - 1]} ${intl.day}`,
      isToday: occ.isToday,
      daysUntil: occ.daysUntil,
      officialWish: buildInternationalWish(intl.wishTemplate, cleanCompany),
    };
    if (occ.isToday) {
      todayHolidays.unshift(globalCard);
    } else if (occ.daysUntil > 0 && occ.daysUntil <= 45) {
      upcomingPool.push(globalCard);
    }
  }

  upcomingPool.sort((a, b) => a.daysUntil - b.daysUntil || a.countryName.localeCompare(b.countryName));
  allCountriesNationalHolidays.sort((a, b) => a.daysUntil - b.daysUntil || a.countryName.localeCompare(b.countryName));

  return {
    totalCountriesCount: ALL_COUNTRIES_HOLIDAY_SEEDS.length,
    todayCount: todayHolidays.length,
    todayHolidays,
    upcomingHolidays: upcomingPool.slice(0, 60),
    allCountriesNationalHolidays,
    regionCounts,
    referenceDateIso,
  };
}
