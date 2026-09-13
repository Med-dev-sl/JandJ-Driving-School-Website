from django.core.management.base import BaseCommand
from cms.models import Language, Translation

# ── World languages ── flag + native name + direction
LANGUAGES = [
    ("en", "English", "English", "🇬🇧", "ltr", 0, True),
    ("fr", "French", "Français", "🇫🇷", "ltr", 1, False),
    ("es", "Spanish", "Español", "🇪🇸", "ltr", 2, False),
    ("ar", "Arabic", "العربية", "🇸🇦", "rtl", 3, False),
    ("zh", "Chinese", "中文", "🇨🇳", "ltr", 4, False),
    ("hi", "Hindi", "हिन्दी", "🇮🇳", "ltr", 5, False),
    ("pt", "Portuguese", "Português", "🇵🇹", "ltr", 6, False),
    ("ru", "Russian", "Русский", "🇷🇺", "ltr", 7, False),
    ("ja", "Japanese", "日本語", "🇯🇵", "ltr", 8, False),
    ("de", "German", "Deutsch", "🇩🇪", "ltr", 9, False),
    ("ko", "Korean", "한국어", "🇰🇷", "ltr", 10, False),
    ("it", "Italian", "Italiano", "🇮🇹", "ltr", 11, False),
    ("nl", "Dutch", "Nederlands", "🇳🇱", "ltr", 12, False),
    ("tr", "Turkish", "Türkçe", "🇹🇷", "ltr", 13, False),
    ("pl", "Polish", "Polski", "🇵🇱", "ltr", 14, False),
    ("vi", "Vietnamese", "Tiếng Việt", "🇻🇳", "ltr", 15, False),
    ("th", "Thai", "ไทย", "🇹🇭", "ltr", 16, False),
    ("id", "Indonesian", "Bahasa Indonesia", "🇮🇩", "ltr", 17, False),
    ("ms", "Malay", "Bahasa Melayu", "🇲🇾", "ltr", 18, False),
    ("bn", "Bengali", "বাংলা", "🇧🇩", "ltr", 19, False),
    ("ur", "Urdu", "اردو", "🇵🇰", "rtl", 20, False),
    ("fa", "Persian", "فارسی", "🇮🇷", "rtl", 21, False),
    ("sw", "Swahili", "Kiswahili", "🇹🇿", "ltr", 22, False),
    ("ha", "Hausa", "Hausa", "🇳🇬", "ltr", 23, False),
    ("yo", "Yoruba", "Yorùbá", "🇳🇬", "ltr", 24, False),
    ("kri", "Krio", "Krio", "🇸🇱", "ltr", 25, False),
    ("am", "Amharic", "አማርኛ", "🇪🇹", "ltr", 26, False),
    ("so", "Somali", "Soomaali", "🇸🇴", "ltr", 27, False),
    ("zu", "Zulu", "isiZulu", "🇿🇦", "ltr", 28, False),
    ("af", "Afrikaans", "Afrikaans", "🇿🇦", "ltr", 29, False),
    ("ig", "Igbo", "Asụsụ Igbo", "🇳🇬", "ltr", 30, False),
    ("rw", "Kinyarwanda", "Ikinyarwanda", "🇷🇼", "ltr", 31, False),
    ("ln", "Lingala", "Lingála", "🇨🇩", "ltr", 32, False),
    ("ff", "Fula", "Fulfulde", "🇸🇳", "ltr", 33, False),
    ("wo", "Wolof", "Wolof", "🇸🇳", "ltr", 34, False),
    ("ak", "Akan", "Akan", "🇬🇭", "ltr", 35, False),
    ("ee", "Ewe", "Eʋegbe", "🇬🇭", "ltr", 36, False),
    ("el", "Greek", "Ελληνικά", "🇬🇷", "ltr", 37, False),
    ("he", "Hebrew", "עברית", "🇮🇱", "rtl", 38, False),
    ("uk", "Ukrainian", "Українська", "🇺🇦", "ltr", 39, False),
    ("ro", "Romanian", "Română", "🇷🇴", "ltr", 40, False),
    ("hu", "Hungarian", "Magyar", "🇭🇺", "ltr", 41, False),
    ("cs", "Czech", "Čeština", "🇨🇿", "ltr", 42, False),
    ("sk", "Slovak", "Slovenčina", "🇸🇰", "ltr", 43, False),
    ("bg", "Bulgarian", "Български", "🇧🇬", "ltr", 44, False),
    ("sr", "Serbian", "Српски", "🇷🇸", "ltr", 45, False),
    ("hr", "Croatian", "Hrvatski", "🇭🇷", "ltr", 46, False),
    ("bs", "Bosnian", "Bosanski", "🇧🇦", "ltr", 47, False),
    ("sq", "Albanian", "Shqip", "🇦🇱", "ltr", 48, False),
    ("mk", "Macedonian", "Македонски", "🇲🇰", "ltr", 49, False),
    ("sl", "Slovenian", "Slovenščina", "🇸🇮", "ltr", 50, False),
    ("fi", "Finnish", "Suomi", "🇫🇮", "ltr", 51, False),
    ("sv", "Swedish", "Svenska", "🇸🇪", "ltr", 52, False),
    ("no", "Norwegian", "Norsk", "🇳🇴", "ltr", 53, False),
    ("da", "Danish", "Dansk", "🇩🇰", "ltr", 54, False),
    ("nb", "Norwegian Bokmål", "Norsk Bokmål", "🇳🇴", "ltr", 55, False),
    ("is", "Icelandic", "Íslenska", "🇮🇸", "ltr", 56, False),
    ("et", "Estonian", "Eesti", "🇪🇪", "ltr", 57, False),
    ("lv", "Latvian", "Latviešu", "🇱🇻", "ltr", 58, False),
    ("lt", "Lithuanian", "Lietuvių", "🇱🇹", "ltr", 59, False),
    ("ga", "Irish", "Gaeilge", "🇮🇪", "ltr", 60, False),
    ("mt", "Maltese", "Malti", "🇲🇹", "ltr", 61, False),
    ("ca", "Catalan", "Català", "🇪🇸", "ltr", 62, False),
    ("eu", "Basque", "Euskara", "🇪🇸", "ltr", 63, False),
    ("gl", "Galician", "Galego", "🇪🇸", "ltr", 64, False),
    ("cy", "Welsh", "Cymraeg", "🇬🇧", "ltr", 65, False),
    ("be", "Belarusian", "Беларуская", "🇧🇾", "ltr", 66, False),
    ("ka", "Georgian", "ქართული", "🇬🇪", "ltr", 67, False),
    ("hy", "Armenian", "Հայերեն", "🇦🇲", "ltr", 68, False),
    ("az", "Azerbaijani", "Azərbaycan", "🇦🇿", "ltr", 69, False),
    ("kk", "Kazakh", "Қазақ", "🇰🇿", "ltr", 70, False),
    ("uz", "Uzbek", "Oʻzbek", "🇺🇿", "ltr", 71, False),
    ("ky", "Kyrgyz", "Кыргызча", "🇰🇬", "ltr", 72, False),
    ("tg", "Tajik", "Тоҷикӣ", "🇹🇯", "ltr", 73, False),
    ("tk", "Turkmen", "Türkmençe", "🇹🇲", "ltr", 74, False),
    ("mn", "Mongolian", "Монгол", "🇲🇳", "ltr", 75, False),
    ("ne", "Nepali", "नेपाली", "🇳🇵", "ltr", 76, False),
    ("si", "Sinhala", "සිංහල", "🇱🇰", "ltr", 77, False),
    ("ta", "Tamil", "தமிழ்", "🇱🇰", "ltr", 78, False),
    ("kn", "Kannada", "ಕನ್ನಡ", "🇮🇳", "ltr", 79, False),
    ("ml", "Malayalam", "മലയാളം", "🇮🇳", "ltr", 80, False),
    ("te", "Telugu", "తెలుగు", "🇮🇳", "ltr", 81, False),
    ("gu", "Gujarati", "ગુજરાતી", "🇮🇳", "ltr", 82, False),
    ("pa", "Punjabi", "ਪੰਜਾਬੀ", "🇮🇳", "ltr", 83, False),
    ("or", "Odia", "ଓଡ଼ିଆ", "🇮🇳", "ltr", 84, False),
    ("as", "Assamese", "অসমীয়া", "🇮🇳", "ltr", 85, False),
    ("my", "Burmese", "မြန်မာ", "🇲🇲", "ltr", 86, False),
    ("km", "Khmer", "ខ្មែរ", "🇰🇭", "ltr", 87, False),
    ("lo", "Lao", "ລາວ", "🇱🇦", "ltr", 88, False),
    ("bo", "Tibetan", "བོད་སྐད", "🇨🇳", "ltr", 89, False),
    ("ug", "Uyghur", "ئۇيغۇرچە", "🇨🇳", "rtl", 90, False),
    ("ps", "Pashto", "پښتو", "🇦🇫", "rtl", 91, False),
    ("ku", "Kurdish", "Kurdî", "🇮🇶", "ltr", 92, False),
    ("sd", "Sindhi", "سنڌي", "🇵🇰", "rtl", 93, False),
    ("ti", "Tigrinya", "ትግርኛ", "🇪🇷", "ltr", 94, False),
    ("orom", "Oromo", "Afaan Oromoo", "🇪🇹", "ltr", 95, False),
    ("mg", "Malagasy", "Malagasy", "🇲🇬", "ltr", 96, False),
    ("ny", "Chichewa", "Chichewa", "🇲🇼", "ltr", 97, False),
    ("sn", "Shona", "chiShona", "🇿🇼", "ltr", 98, False),
    ("st", "Sesotho", "Sesotho", "🇱🇸", "ltr", 99, False),
    ("tn", "Setswana", "Setswana", "🇧🇼", "ltr", 100, False),
    ("ts", "Tsonga", "Xitsonga", "🇿🇦", "ltr", 101, False),
    ("ve", "Venda", "Tshivenda", "🇿🇦", "ltr", 102, False),
    ("xh", "Xhosa", "isiXhosa", "🇿🇦", "ltr", 103, False),
    ("ss", "Swati", "SiSwati", "🇸🇿", "ltr", 104, False),
    ("nd", "Ndebele", "isiNdebele", "🇿🇦", "ltr", 105, False),
    ("nr", "South Ndebele", "isiNdebele", "🇿🇦", "ltr", 106, False),
    ("luo", "Luo", "Dholuo", "🇰🇪", "ltr", 107, False),
    ("kik", "Kikuyu", "Gĩkũyũ", "🇰🇪", "ltr", 108, False),
    ("lua", "Luba-Kasai", "Tshiluba", "🇨🇩", "ltr", 109, False),
    ("kin", "Kinyarwanda", "Ikinyarwanda", "🇷🇼", "ltr", 110, False),
    ("umb", "Umbundu", "Umbundu", "🇦🇴", "ltr", 111, False),
    ("bem", "Bemba", "Ichibemba", "🇿🇲", "ltr", 112, False),
    ("loz", "Lozi", "Silozi", "🇿🇲", "ltr", 113, False),
    ("sna", "Shona", "chiShona", "🇿🇼", "ltr", 114, False),
]

# English UI strings — namespaced for the frontend
TRANSLATIONS_EN = {
    ("header", "brand.name"): "J & J Driving School",
    ("header", "brand.tagline"): "Driving School",
    ("header", "nav.about"): "About",
    ("header", "nav.programs"): "Programs",
    ("header", "nav.gallery"): "Gallery",
    ("header", "nav.contact"): "Contact",
    ("header", "nav.login"): "Login",
    ("header", "menu.open"): "Open menu",
    ("header", "menu.close"): "Close menu",
    ("hero", "announcement.fallback"): "",
    ("hero", "title"): "Welcome to J & J Driving School",
    ("hero", "subtitle"): "Your trusted partner in safe and professional driving education.",
    ("hero", "cta.book"): "Book A Lesson",
    ("hero", "cta.explore"): "Explore Programs",
    ("hero", "loading"): "Loading",
    ("stats", "firstTimePassRate"): "First-time pass rate",
    ("stats", "yearsExperience"): "Years experience",
    ("stats", "confidentDrivers"): "Confident drivers",
    ("stats", "averageRating"): "Average rating",
    ("mission", "fallbackTitle"): "Redefining Driver Education.",
    ("mission", "fallbackDescription"): "Your trusted partner in safe and professional driving education.",
    ("testimonials", "label"): "STUDENT SUCCESS",
    ("testimonials", "title"): "Stories from Our Graduates",
    ("programs", "heroTitle"): "Our Programs",
    ("programs", "heroDescription"): "Flexible courses for every driver, from first-timers to refreshers.",
    ("programs", "whyTitle"): "Why Choose Us",
    ("programs", "priceSuffix"): "SLe",
    ("programs", "duration"): "Duration",
    ("programs", "tag.best"): "Best",
    ("programs", "tag.popular"): "Popular",
    ("gallery", "heroLabel"): "VISUAL ARCHIVE",
    ("gallery", "heroTitle"): "Life Behind the Wheel",
    ("gallery", "filter.all"): "All",
    ("gallery", "filter.trainers"): "Our Trainers",
    ("gallery", "filter.vehicles"): "Training Vehicles",
    ("gallery", "filter.success"): "Student Success",
    ("gallery", "filter.bts"): "Behind the Scenes",
    ("contact", "heroTitle"): "Get in Touch with J & J Driving School",
    ("contact", "formTitle"): "Send an Inquiry or Schedule a Consultation",
    ("contact", "form.privacy"): "We respect your privacy. No spam.",
    ("contact", "form.name"): "Full name",
    ("contact", "form.email"): "Email",
    ("contact", "form.phone"): "Phone",
    ("contact", "form.program"): "Program of interest",
    ("contact", "form.message"): "Message",
    ("contact", "form.submit"): "Send Inquiry",
    ("contact", "form.success"): "Inquiry sent successfully!",
    ("about", "heroTitle"): "About J & J Driving School",
    ("about", "missionTitle"): "Cultivating the Modern Driver.",
    ("about", "pillarsLabel"): "Our Pillars",
    ("about", "pillarsTitle"): "The Foundation of Excellence",
    ("about", "mentorsTitle"): "The Mentors",
    ("about", "ctaTitle"): "Ready to master the road?",
    ("about", "ctaPrimary"): "Explore Courses",
    ("about", "ctaSecondary"): "Book Assessment",
    ("footer", "contactTitle"): "Contact Us",
    ("footer", "quickLinksTitle"): "Quick Links",
    ("footer", "socialTitle"): "Follow Us",
    ("footer", "hours"): "Working hours",
    ("footer", "copyright"): "© {year} J & J Driving School. All rights reserved.",
    ("common", "loading"): "Loading",
    ("common", "search"): "Search",
    ("common", "language"): "Language",
    ("common", "selectLanguage"): "Select language",
    ("chatbot", "title"): "J & J Assistant",
    ("chatbot", "placeholder"): "Ask about programs, pricing, or schedules...",
    ("chatbot", "send"): "Send",
    ("chatbot", "greeting"): "Hello! How can I help you today?",
}

# Auto-translate placeholders for other languages: copy English value with [auto] mark
# Real projects would call Google Translate / DeepL here; we keep English fallback.

class Command(BaseCommand):
    help = "Seed world languages and English UI translations"

    def handle(self, *args, **options):
        created_langs = 0
        for code, name, native, flag, direction, order, is_default in LANGUAGES:
            _, created = Language.objects.update_or_create(
                code=code,
                defaults=dict(name=name, native_name=native, flag=flag, direction=direction, order=order, is_active=True, is_default=is_default),
            )
            if created:
                created_langs += 1
        # Ensure exactly one default (en)
        Language.objects.filter(is_default=True).exclude(code="en").update(is_default=False)
        Language.objects.filter(code="en").update(is_default=True)

        # Seed English translations
        en = Language.objects.get(code="en")
        created_trans = 0
        for (ns, key), value in TRANSLATIONS_EN.items():
            _, created = Translation.objects.update_or_create(
                language=en, namespace=ns, key=key, defaults=dict(value=value, is_auto=False)
            )
            if created:
                created_trans += 1

        # Seed placeholder translations for every other active language (fallback copy)
        other_langs = Language.objects.filter(is_active=True).exclude(code="en")
        placeholder_created = 0
        for lang in other_langs:
            for (ns, key), value in TRANSLATIONS_EN.items():
                _, created = Translation.objects.get_or_create(
                    language=lang, namespace=ns, key=key, defaults=dict(value=value, is_auto=True)
                )
                if created:
                    placeholder_created += 1

        self.stdout.write(self.style.SUCCESS(
            f"Languages: {Language.objects.count()} (new {created_langs}), "
            f"English translations: {created_trans}, placeholders: {placeholder_created}"
        ))
