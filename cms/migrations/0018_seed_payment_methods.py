from django.db import migrations
from django.utils.text import slugify

DEFAULT_METHODS = [
    {"name": "Orange Money", "pay_number": "", "order": 0},
    {"name": "Africell Money", "pay_number": "", "order": 1},
]


def seed_payment_methods(apps, schema_editor):
    PaymentMethod = apps.get_model("cms", "PaymentMethod")
    for m in DEFAULT_METHODS:
        PaymentMethod.objects.get_or_create(
            name=m["name"],
            defaults={"code": slugify(m["name"]), "pay_number": m["pay_number"], "order": m["order"], "is_active": True},
        )


def unseed_payment_methods(apps, schema_editor):
    PaymentMethod = apps.get_model("cms", "PaymentMethod")
    for m in DEFAULT_METHODS:
        PaymentMethod.objects.filter(name=m["name"], pay_number="").delete()


class Migration(migrations.Migration):
    dependencies = [("cms", "0017_paymentmethod_payment")]
    operations = [migrations.RunPython(seed_payment_methods, unseed_payment_methods)]
