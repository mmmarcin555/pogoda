from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .models import City
from .serializers import CitySerializer
from .utils import fetch_weather, fetch_location_name, search_locations


@api_view(['GET'])
def weather_view(request):
    try:
        lat = float(request.query_params['lat'])
        lon = float(request.query_params['lon'])
    except (KeyError, ValueError):
        return Response({'error': 'lat and lon are required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        data = fetch_weather(lat, lon)
        return Response(data)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


@api_view(['GET'])
def reverse_geocode_view(request):
    try:
        lat = float(request.query_params['lat'])
        lon = float(request.query_params['lon'])
    except (KeyError, ValueError):
        return Response({'error': 'lat and lon are required'}, status=status.HTTP_400_BAD_REQUEST)

    data = fetch_location_name(lat, lon)
    return Response(data)


@api_view(['GET'])
def geocode_search_view(request):
    query = request.query_params.get('q', '').strip()
    if not query:
        return Response({'error': 'q is required'}, status=status.HTTP_400_BAD_REQUEST)

    results = search_locations(query)
    return Response(results)


@api_view(['GET'])
def cities_view(request):
    cities = City.objects.all()
    serializer = CitySerializer(cities, many=True)
    return Response(serializer.data)
