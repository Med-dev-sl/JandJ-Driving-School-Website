# Regions and cities seed for birth-place cascade.
# Regions are per Country (country__name). Cities are per Region.
# Source: ISO 3166-2 + common administrative divisions; Sierra Leone fully covered,
# other countries seeded with their first-level admin regions and capital/main cities
# so the cascade works globally without hard-coding 4k+ cities.

from collections import defaultdict

COUNTRY_REGIONS = {
    "Sierra Leone": [
        ("Eastern Province", ["Kenema", "Koidu", "Kailahun", "Segbwema"]),
        ("Northern Province", ["Makeni", "Kabala", "Kambia", "Port Loko", "Magburaka"]),
        ("North West Province", ["Kambia", "Port Loko", "Kamakwie"]),
        ("Southern Province", ["Bo", "Moyamba", "Pujehun", "Bonthe"]),
        ("Western Area", ["Freetown", "Waterloo", "Goderich", "Hastings", "Wellington"]),
    ],
    "Guinea": [
        ("Conakry Region", ["Conakry"]),
        ("Boké Region", ["Boké", "Boffa", "Fria"]),
        ("Kindia Region", ["Kindia", "Coyah", "Dubréka"]),
        ("Labé Region", ["Labé", "Mali", "Pita"]),
        ("Nzérékoré Region", ["Nzérékoré", "Gueckedou", "Macenta"]),
    ],
    "Liberia": [
        ("Montserrado County", ["Monrovia", "Bensonville"]),
        ("Nimba County", ["Ganta", "Sanniquellie"]),
        ("Bong County", ["Gbarnga", "Ganta"]),
        ("Grand Gedeh County", ["Zwedru"]),
        ("Lofa County", ["Voinjama", "Zorzor"]),
    ],
    "Ghana": [
        ("Greater Accra Region", ["Accra", "Tema", "Madina"]),
        ("Ashanti Region", ["Kumasi", "Obuasi", "Konongo"]),
        ("Western Region", ["Sekondi-Takoradi", "Tarkwa"]),
        ("Eastern Region", ["Koforidua", "Nkawkaw"]),
        ("Northern Region", ["Tamale", "Yendi"]),
    ],
    "Nigeria": [
        ("Lagos State", ["Lagos", "Ikeja", "Badagry"]),
        ("FCT - Abuja", ["Abuja", "Gwagwalada"]),
        ("Kano State", ["Kano", "Wudil"]),
        ("Rivers State", ["Port Harcourt", "Bonny"]),
        ("Oyo State", ["Ibadan", "Oyo"]),
    ],
    "United States": [
        ("California", ["Los Angeles", "San Francisco", "San Diego", "Sacramento"]),
        ("New York", ["New York City", "Buffalo", "Albany"]),
        ("Texas", ["Houston", "Dallas", "Austin"]),
        ("Florida", ["Miami", "Orlando", "Tampa"]),
        ("Illinois", ["Chicago", "Springfield"]),
    ],
    "United Kingdom": [
        ("England", ["London", "Manchester", "Birmingham", "Leeds"]),
        ("Scotland", ["Edinburgh", "Glasgow", "Aberdeen"]),
        ("Wales", ["Cardiff", "Swansea"]),
        ("Northern Ireland", ["Belfast", "Derry"]),
    ],
    "India": [
        ("Maharashtra", ["Mumbai", "Pune", "Nagpur"]),
        ("Delhi", ["New Delhi", "Delhi"]),
        ("Karnataka", ["Bengaluru", "Mysuru"]),
        ("Tamil Nadu", ["Chennai", "Coimbatore"]),
        ("West Bengal", ["Kolkata", "Howrah"]),
    ],
    "China": [
        ("Beijing Municipality", ["Beijing"]),
        ("Shanghai Municipality", ["Shanghai"]),
        ("Guangdong Province", ["Guangzhou", "Shenzhen", "Dongguan"]),
        ("Sichuan Province", ["Chengdu", "Mianyang"]),
    ],
    "Germany": [
        ("Bavaria", ["Munich", "Nuremberg"]),
        ("Berlin", ["Berlin"]),
        ("North Rhine-Westphalia", ["Cologne", "Düsseldorf", "Dortmund"]),
        ("Hesse", ["Frankfurt", "Wiesbaden"]),
    ],
    "France": [
        ("Île-de-France", ["Paris", "Versailles", "Boulogne-Billancourt"]),
        ("Provence-Alpes-Côte d'Azur", ["Marseille", "Nice", "Toulon"]),
        ("Auvergne-Rhône-Alpes", ["Lyon", "Grenoble"]),
        ("Occitanie", ["Toulouse", "Montpellier"]),
    ],
    "South Africa": [
        ("Gauteng", ["Johannesburg", "Pretoria", "Soweto"]),
        ("Western Cape", ["Cape Town", "Stellenbosch"]),
        ("KwaZulu-Natal", ["Durban", "Pietermaritzburg"]),
        ("Eastern Cape", ["Port Elizabeth", "East London"]),
    ],
    "Kenya": [
        ("Nairobi County", ["Nairobi"]),
        ("Mombasa County", ["Mombasa"]),
        ("Kiambu County", ["Kiambu", "Thika"]),
        ("Nakuru County", ["Nakuru", "Naivasha"]),
    ],
    "Senegal": [
        ("Dakar Region", ["Dakar", "Pikine", "Guédiawaye"]),
        ("Thiès Region", ["Thiès", "Mbour"]),
        ("Saint-Louis Region", ["Saint-Louis"]),
        ("Ziguinchor Region", ["Ziguinchor"]),
    ],
    "Mali": [
        ("Bamako District", ["Bamako"]),
        ("Kayes Region", ["Kayes"]),
        ("Sikasso Region", ["Sikasso", "Koutiala"]),
        ("Mopti Region", ["Mopti", "Sévaré"]),
    ],
}

# For remaining countries without explicit regions above, we auto-seed
# a placeholder region "<Country> Region" so the dropdown still populates.
FALLBACK_REGION_SUFFIX = " Region"
FALLBACK_CITY_SUFFIX = " City"
