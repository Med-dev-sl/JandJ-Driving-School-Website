from django.db import migrations

from config.country_data import COUNTRIES
from config.region_data import COUNTRY_REGIONS


def seed_regions_cities(apps, schema_editor):
    Country = apps.get_model('config', 'Country')
    Region = apps.get_model('config', 'Region')
    City = apps.get_model('config', 'City')

    # Upsert regions/cities from COUNTRY_REGIONS mapping
    for country_name, regions in COUNTRY_REGIONS.items():
        try:
            country = Country.objects.get(name=country_name)
        except Country.DoesNotExist:
            continue
        for region_name, cities in regions:
            region, _ = Region.objects.get_or_create(
                country=country, name=region_name, defaults={'is_active': True}
            )
            for city_name in cities:
                City.objects.get_or_create(
                    country=country, region=region, name=city_name, defaults={'is_active': True}
                )

    # For every other country, ensure at least one placeholder region exists
    # so the nationality -> region cascade always has an option.
    for country_name, iso2, _cc, _digits in COUNTRIES:
        try:
            country = Country.objects.get(name=country_name)
        except Country.DoesNotExist:
            continue
        if not Region.objects.filter(country=country).exists():
            region, _ = Region.objects.get_or_create(
                country=country, name=f"{country_name} Region", defaults={'is_active': True}
            )
            City.objects.get_or_create(
                country=country, region=region, name=f"{country_name} City", defaults={'is_active': True}
            )


def unseed_regions_cities(apps, schema_editor):
    Region = apps.get_model('config', 'Region')
    City = apps.get_model('config', 'City')
    City.objects.all().delete()
    Region.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('config', '0007_studentapplication_birth_city_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_regions_cities, unseed_regions_cities),
    ]
