from django.contrib import admin
from django.urls import path
from app import views

urlpatterns = [
    path('api/current_bot_settings/<id>', views.current_bot_settings, name='current_bot_settings'),
    path('api/admin_dashboard_stats/', views.admin_dashboard_stats, name='admin_dashboard_stats'),
    path('api/operator_stats/<int:operator_id>/', views.operator_stats, name='operator_stats'),
    path('api/current_bot_settings/', views.current_bot_settings, name='current_bot_settings'),
    path('api/answer_documents/', views.answer_documents, name='answer_documents'),
    path('api/keyword_answer/', views.keyword_answer, name='keyword_answer'),
    path('api/top_questions/', views.top_questions, name='top_questions'),
    path('api/calls_by_hour/', views.calls_by_hour, name='calls_by_hour'),
    path('api/authorization/', views.authorization, name='authorization'),
    path('api/categories/<id>', views.categories, name='categories'),
    path('api/documents/<id>', views.documents, name='documents'),
    path('api/categories/', views.categories, name='categories'),
    path('api/keywords/<id>', views.keywords, name='keywords'),
    path('api/synonyms/<id>', views.synonyms, name='synonyms'),
    path('api/documents/', views.documents, name='documents'),
    path('api/answers/<id>', views.answers, name='answers'),
    path('api/problem/<id>', views.problem, name='problem'),
    path('api/calls/', views.calls_list, name='calls_list'),
    path('api/keywords/', views.keywords, name='keywords'),
    path('api/get_csrf/', views.get_csrf, name='get_csrf'),
    path('api/synonyms/', views.synonyms, name='synonyms'),
    path('api/answers/', views.answers, name='answers'),
    path('api/problem/', views.problem, name='problem'),
    path('api/users/<id>', views.users, name='users'),
    path('api/device/', views.device, name='device'),
    path('api/voice/', views.voice, name='voice'),
    path('api/users/', views.users, name='users'),
]
