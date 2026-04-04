// ── US States ──────────────────────────────────────────────────────────────
export const US_STATE_CODES = new Set([
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC',
]);

export const US_STATE_FULL_NAMES = new Set([
  'alabama','alaska','arizona','arkansas','california','colorado','connecticut',
  'delaware','florida','georgia','hawaii','idaho','illinois','indiana','iowa',
  'kansas','kentucky','louisiana','maine','maryland','massachusetts','michigan',
  'minnesota','mississippi','missouri','montana','nebraska','nevada',
  'new hampshire','new jersey','new mexico','new york','north carolina',
  'north dakota','ohio','oklahoma','oregon','pennsylvania','rhode island',
  'south carolina','south dakota','tennessee','texas','utah','vermont',
  'virginia','washington','west virginia','wisconsin','wyoming',
  'district of columbia',
]);

// ── Canadian Provinces ─────────────────────────────────────────────────────
export const CA_PROVINCE_CODES = new Set([
  'AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','QC','SK','YT',
]);

export const CA_PROVINCE_FULL_NAMES = new Set([
  'alberta','british columbia','manitoba','new brunswick','newfoundland and labrador',
  'nova scotia','northwest territories','nunavut','ontario',
  'prince edward island','quebec','saskatchewan','yukon',
]);

// ── Australian States ──────────────────────────────────────────────────────
export const AU_STATE_CODES = new Set([
  'NSW','VIC','QLD','WA','SA','TAS','ACT','NT',
]);

export const AU_STATE_FULL_NAMES = new Set([
  'new south wales','victoria','queensland','western australia',
  'south australia','tasmania','australian capital territory','northern territory',
]);

// ── All region codes and full names (US + CA + AU) ─────────────────────────
export const ALL_REGION_CODES: Set<string> = new Set([
  ...US_STATE_CODES,
  ...CA_PROVINCE_CODES,
  ...AU_STATE_CODES,
]);

export const ALL_REGION_FULL_NAMES: Set<string> = new Set([
  ...US_STATE_FULL_NAMES,
  ...CA_PROVINCE_FULL_NAMES,
  ...AU_STATE_FULL_NAMES,
]);

// ── Major countries (~55) ──────────────────────────────────────────────────
export const COUNTRY_NAMES = new Set([
  // South Asia
  'india','pakistan','bangladesh','sri lanka','nepal',
  // Southeast Asia
  'singapore','malaysia','philippines','indonesia','thailand','vietnam',
  // East Asia
  'china','japan','south korea','hong kong','taiwan',
  // Middle East
  'uae','united arab emirates','saudi arabia','qatar','kuwait','bahrain','israel','jordan',
  // West Europe
  'uk','united kingdom','germany','france','netherlands','switzerland','sweden',
  'norway','denmark','ireland','belgium','austria','spain','italy','portugal','finland',
  // East Europe
  'poland','ukraine','romania','czech republic','hungary',
  // Oceania
  'australia','new zealand',
  // Africa
  'nigeria','kenya','ghana','south africa','egypt',
  // Americas (non-US/CA)
  'brazil','mexico','argentina','colombia',
  // North America
  'united states','canada',
]);

// ── Country alias map: abbreviation/ISO code → canonical full name ────────
// Used to (a) recognise ISO 2-letter codes as valid country identifiers and
// (b) detect inconsistency like "London, UK" vs "Berlin, United Kingdom",
//     or "Dhaka, Bangladesh" vs "Dhaka, BD".
export const COUNTRY_ALIASES: Record<string, string> = {
  // Common abbreviations
  'uk':  'united kingdom',
  'uae': 'united arab emirates',
  'us':  'united states',
  'usa': 'united states',
  // ISO 3166-1 alpha-2 codes for all countries in COUNTRY_NAMES
  'gb':  'united kingdom',
  'de':  'germany',
  'fr':  'france',
  'nl':  'netherlands',
  'ch':  'switzerland',
  'se':  'sweden',
  'no':  'norway',
  'dk':  'denmark',
  'ie':  'ireland',
  'be':  'belgium',
  'at':  'austria',
  'es':  'spain',
  'it':  'italy',
  'pt':  'portugal',
  'fi':  'finland',
  'pl':  'poland',
  'ua':  'ukraine',
  'ro':  'romania',
  'cz':  'czech republic',
  'hu':  'hungary',
  'in':  'india',
  'pk':  'pakistan',
  'bd':  'bangladesh',
  'lk':  'sri lanka',
  'np':  'nepal',
  'sg':  'singapore',
  'my':  'malaysia',
  'ph':  'philippines',
  'id':  'indonesia',
  'th':  'thailand',
  'vn':  'vietnam',
  'cn':  'china',
  'jp':  'japan',
  'kr':  'south korea',
  'hk':  'hong kong',
  'tw':  'taiwan',
  'ae':  'united arab emirates',
  'sa':  'saudi arabia',
  'qa':  'qatar',
  'kw':  'kuwait',
  'bh':  'bahrain',
  'il':  'israel',
  'jo':  'jordan',
  'au':  'australia',
  'nz':  'new zealand',
  'ng':  'nigeria',
  'ke':  'kenya',
  'gh':  'ghana',
  'za':  'south africa',
  'eg':  'egypt',
  'br':  'brazil',
  'mx':  'mexico',
  'ar':  'argentina',
  'co':  'colombia',
  'ca':  'canada',
};

// ── World capitals (for the ~55 countries above) ───────────────────────────
export const WORLD_CAPITALS = new Set([
  // South Asia
  'new delhi','islamabad','dhaka','colombo','kathmandu',
  // Southeast Asia
  'singapore','kuala lumpur','manila','jakarta','bangkok','hanoi',
  // East Asia
  'beijing','tokyo','seoul','hong kong','taipei',
  // Middle East
  'abu dhabi','dubai','riyadh','doha','kuwait city','manama','jerusalem','amman',
  // West Europe
  'london','berlin','paris','amsterdam','bern','stockholm','oslo','copenhagen',
  'dublin','brussels','vienna','madrid','rome','lisbon','helsinki',
  // East Europe
  'warsaw','kyiv','bucharest','prague','budapest',
  // Oceania
  'canberra','wellington',
  // Africa
  'abuja','nairobi','accra','pretoria','cairo',
  // Americas
  'brasilia','mexico city','buenos aires','bogota',
  // North America
  'washington','ottawa',
]);

// ── Major US cities ────────────────────────────────────────────────────────
export const US_CITIES = new Set([
  'new york','los angeles','chicago','houston','phoenix','philadelphia',
  'san antonio','san diego','dallas','san jose','austin','jacksonville',
  'fort worth','columbus','charlotte','san francisco','indianapolis','seattle',
  'denver','washington','nashville','oklahoma city','el paso','boston',
  'portland','las vegas','memphis','louisville','baltimore','milwaukee',
  'albuquerque','tucson','fresno','mesa','sacramento','atlanta','kansas city',
  'omaha','colorado springs','raleigh','long beach','virginia beach','minneapolis',
  'tampa','new orleans','honolulu','anaheim','lexington','aurora','santa ana',
  'corpus christi','riverside','st. louis','pittsburgh','anchorage','stockton',
  'cincinnati','st. paul','toledo','greensboro','newark','plano','henderson',
  'lincoln','buffalo','fort wayne','jersey city','chula vista','orlando',
  'st. petersburg','norfolk','chandler','laredo','madison','durham','lubbock',
  'winston-salem','garland','glendale','hialeah','reno','baton rouge','irvine',
  'chesapeake','scottsdale','north las vegas','fremont','gilbert','birmingham',
  'rochester','san bernardino','spokane','detroit','miami','cleveland',
  'minneapolis','tulsa','arlington','bakersfield','aurora',
  // College towns and mid-size cities commonly appearing in education sections
  'duluth','faribault','ann arbor','boulder','chapel hill','champaign','columbia',
  'eugene','fayetteville','gainesville','ithaca','knoxville','lansing',
  'lawrence','missoula','mobile','norman','provo','pullman','salt lake city',
  'tallahassee','tempe','troy','tuscaloosa','waco','wilmington',
  'worcester','athens','evanston','fort collins','princeton','new haven',
  'cambridge','palo alto','pasadena','stanford','charlottesville',
]);
