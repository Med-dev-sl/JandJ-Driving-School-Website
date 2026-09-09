from django.urls import path
from .views import home_banner_api

urlpatterns = [
    path('', home_banner_api, name='home-banner'),
]