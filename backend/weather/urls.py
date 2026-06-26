from django.urls import path
from . import views

urlpatterns = [
    path('weather/', views.weather_view),
    path('reverse/', views.reverse_geocode_view),
    path('geocode/', views.geocode_search_view),
    path('cities/', views.cities_view),
]
