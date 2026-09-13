from django.db import migrations

from config.country_data import COUNTRIES


def seed_countries(apps, schema_editor):
    Country = apps.get_model('config', 'Country')
    to_create = [Country(name=name, iso2=iso2, calling_code=cc, national_digits=digits)
                 for name, iso2, cc, digits in COUNTRIES]
    Country.objects.bulk_create(to_create, ignore_conflicts=True)


def unseed_countries(apps, schema_editor):
    Country = apps.get_model('config', 'Country')
    Country.objects.filter(iso2__in=[c[1] for c in COUNTRIES]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0005_country'),
    ]

    operations = [
        migrations.RunPython(seed_countries, unseed_countries),
    ]
