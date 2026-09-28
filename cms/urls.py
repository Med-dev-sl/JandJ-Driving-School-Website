from django.urls import path
from .views import (home_banner_api, statistics_api, programs_api, about_api, mission_api,
                    testimonials_api, contact_api, inquiry_api, footer_api, gallery_api, chat_api,
                    languages_api, translations_api, countries_api, regions_api, cities_api, public_registration_api,
                    portal_login_api, portal_schedules_api, verify_api)

urlpatterns = [
    path('banner/', home_banner_api, name='home-banner'),
    path('statistics/', statistics_api, name='statistics'),
    path('programs/', programs_api, name='programs'),
    path('about/', about_api, name='about'),
    path('mission/', mission_api, name='mission'),
    path('testimonials/', testimonials_api, name='testimonials'),
    path('contact/', contact_api, name='contact'),
    path('inquiries/', inquiry_api, name='inquiries'),
    path('footer/', footer_api, name='footer'),
    path('gallery/', gallery_api, name='gallery'),
    path('chat/', chat_api, name='chat'),
    path('languages/', languages_api, name='languages'),
    path('translations/', translations_api, name='translations'),
    path('countries/', countries_api, name='public-countries'),
    path('regions/', regions_api, name='public-regions'),
    path('cities/', cities_api, name='public-cities'),
    path('register/', public_registration_api, name='public-register'),
    path('portal/login/', portal_login_api, name='portal-login'),
    path('portal/schedules/', portal_schedules_api, name='portal-schedules'),
    path('verify/<str:application_number>/', verify_api, name='verify'),
]