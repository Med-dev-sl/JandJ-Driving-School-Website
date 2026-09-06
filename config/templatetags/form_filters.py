from django import template

register = template.Library()

@register.filter
def addclass(field, css_class):
    if hasattr(field, 'as_widget'):
        return field.as_widget(attrs={'class': css_class})
    return field

@register.filter
def attr(field, attr_string):
    if hasattr(field, 'as_widget'):
        attrs = {}
        for part in attr_string.split(','):
            if ':' in part:
                key, value = part.split(':', 1)
                attrs[key.strip()] = value.strip()
        return field.as_widget(attrs=attrs)
    return field

@register.filter
def addclass_attr(field, args):
    """Usage: {{ field|addclass_attr:"class_name,attr1:value1,attr2:value2" }}"""
    if hasattr(field, 'as_widget'):
        parts = args.split(',')
        css_class = parts[0]
        attrs = {'class': css_class}
        for part in parts[1:]:
            if ':' in part:
                key, value = part.split(':', 1)
                attrs[key.strip()] = value.strip()
        return field.as_widget(attrs=attrs)
    return field