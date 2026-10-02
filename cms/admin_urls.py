from django.urls import path
from . import admin_api

urlpatterns = [
    # Courses
    path('courses/', admin_api.courses_admin, name='admin-courses-list'),
    path('courses/<int:pk>/', admin_api.courses_admin, name='admin-courses-detail'),
    # Banners
    path('banners/', admin_api.banners_admin, name='admin-banners-list'),
    path('banners/<int:pk>/', admin_api.banners_admin, name='admin-banners-detail'),
    # Gallery
    path('gallery/items/', admin_api.gallery_admin, name='admin-gallery-list'),
    path('gallery/items/<int:pk>/', admin_api.gallery_admin, name='admin-gallery-detail'),
    path('gallery/hero/', admin_api.gallery_hero_admin, name='admin-gallery-hero'),
    # Testimonials
    path('testimonials/', admin_api.testimonials_admin, name='admin-testimonials-list'),
    path('testimonials/<int:pk>/', admin_api.testimonials_admin, name='admin-testimonials-detail'),
    path('testimonial-section/', admin_api.testimonial_section_admin, name='admin-testimonial-section'),
    # Statistics
    path('statistics/', admin_api.statistics_admin, name='admin-statistics'),
    # HomeMission
    path('home-mission/', admin_api.home_mission_admin, name='admin-home-mission'),
    # ProgramHero
    path('program-hero/', admin_api.program_hero_admin, name='admin-program-hero'),
    path('why-choose/', admin_api.why_choose_admin, name='admin-why-choose-list'),
    path('why-choose/<int:pk>/', admin_api.why_choose_admin, name='admin-why-choose-detail'),
    # About
    path('about/', admin_api.about_admin, name='admin-about'),
    path('about/pillars/', admin_api.about_pillars_admin, name='admin-about-pillars-list'),
    path('about/pillars/<int:pk>/', admin_api.about_pillars_admin, name='admin-about-pillars-detail'),
    path('about/mentors/', admin_api.about_mentors_admin, name='admin-about-mentors-list'),
    path('about/mentors/<int:pk>/', admin_api.about_mentors_admin, name='admin-about-mentors-detail'),
    # Contact
    path('contact/', admin_api.contact_page_admin, name='admin-contact'),
    path('contact/cards/', admin_api.contact_cards_admin, name='admin-contact-cards-list'),
    path('contact/cards/<int:pk>/', admin_api.contact_cards_admin, name='admin-contact-cards-detail'),
    path('contact/faqs/', admin_api.faqs_admin, name='admin-contact-faqs-list'),
    path('contact/faqs/<int:pk>/', admin_api.faqs_admin, name='admin-contact-faqs-detail'),
    # Footer
    path('footer/', admin_api.site_footer_admin, name='admin-footer'),
    path('footer/links/', admin_api.footer_links_admin, name='admin-footer-links-list'),
    path('footer/links/<int:pk>/', admin_api.footer_links_admin, name='admin-footer-links-detail'),
    path('footer/socials/', admin_api.footer_socials_admin, name='admin-footer-socials-list'),
    path('footer/socials/<int:pk>/', admin_api.footer_socials_admin, name='admin-footer-socials-detail'),
    # Inquiries
    path('inquiries/', admin_api.inquiries_admin, name='admin-inquiries-list'),
    path('inquiries/<int:pk>/', admin_api.inquiries_admin, name='admin-inquiries-detail'),
    # Languages
    path('languages/', admin_api.languages_admin, name='admin-languages-list'),
    path('languages/<str:pk>/', admin_api.languages_admin, name='admin-languages-detail'),
    path('translations/', admin_api.translations_admin, name='admin-translations-list'),
    path('translations/<int:pk>/', admin_api.translations_admin, name='admin-translations-detail'),
    # Schedules
    path('schedules/stats/', admin_api.schedule_stats_api, name='admin-schedules-stats'),
    path('dashboard/stats/', admin_api.dashboard_stats_api, name='admin-dashboard-stats'),
    path('schedules/', admin_api.schedules_admin, name='admin-schedules-list'),
    path('schedules/<int:pk>/', admin_api.schedules_admin, name='admin-schedules-detail'),
    # Students (approved) + Users for Schedule selects
    path('students/approved/', admin_api.approved_students_admin, name='admin-approved-students'),
    path('students/', admin_api.students_admin, name='admin-students-list'),
    path('students/<int:pk>/', admin_api.students_admin, name='admin-students-detail'),
    path('students/<int:pk>/status/', admin_api.student_status_api, name='admin-students-status'),
    path('students/<int:pk>/document/', admin_api.student_document_api, name='admin-students-document'),
    path('users/', admin_api.users_admin, name='admin-users-list'),
    path('users/<int:pk>/', admin_api.users_admin, name='admin-users-detail'),
    path('groups/', admin_api.groups_admin, name='admin-groups-list'),
    path('groups/<int:pk>/', admin_api.groups_admin, name='admin-groups-detail'),
    path('permissions/', admin_api.permissions_admin, name='admin-permissions'),
    # PIN Tokens (4-digit bulk codes)
    path('pins/', admin_api.pins_admin, name='admin-pins-list'),
    path('pins/<int:pk>/', admin_api.pins_admin, name='admin-pins-detail'),
    # Certificates
    path('certificates/', admin_api.certificates_admin, name='admin-certificates-list'),
    path('certificates/<int:pk>/', admin_api.certificates_admin, name='admin-certificates-detail'),
    path('certificate-template/', admin_api.certificate_template_admin, name='admin-certificate-template'),
    # Payments
    path('payments/', admin_api.payments_admin, name='admin-payments-list'),
    path('payments/<int:pk>/', admin_api.payments_admin, name='admin-payments-detail'),
    path('payments/<int:pk>/receipt/', admin_api.payment_receipt_admin, name='admin-payment-receipt'),
    path('receipt-settings/', admin_api.receipt_settings_admin, name='admin-receipt-settings'),
    path('payment-methods/', admin_api.payment_methods_admin, name='admin-payment-methods-list'),
    path('payment-methods/<int:pk>/', admin_api.payment_methods_admin, name='admin-payment-methods-detail'),
]
