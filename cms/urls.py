from django.urls import path
from .views import home_banner_api, statistics_api, programs_api, about_api

urlpatterns = [
    path('banner/', home_banner_api, name='home-banner'),
    path('statistics/', statistics_api, name='statistics'),
    path('programs/', programs_api, name='programs'),
    path('about/', about_api, name='about'),
]