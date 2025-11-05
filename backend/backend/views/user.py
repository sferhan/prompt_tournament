from rest_framework.response import Response
from backend.models import User
from rest_framework.views import APIView
from django.contrib.auth import authenticate, login, logout


class Me(APIView):
    def get(self, request):
        if request.user.is_authenticated:
            return Response({"id": request.user.id, "username": request.user.username})
        return Response({"id": None, "username": None})

class Login(APIView):
    def post(self, request):
        u = authenticate(username=request.data.get("username"), password=request.data.get("password"))
        if not u:
            return Response({"detail":"Invalid credentials"}, status=400)
        login(request, u)
        return Response({"id": u.id, "username": u.username})

class Logout(APIView):
    def post(self, request):
        logout(request)
        return Response({"ok": True})

class Signup(APIView):
    def post(self, request):
        u = request.data.get("username", "").strip()
        p = request.data.get("password", "")
        if not u or not p:
            return Response({"detail": "username and password required"}, status=400)
        if User.objects.filter(username=u).exists():
            return Response({"detail": "username already taken"}, status=400)
        user = User.objects.create_user(username=u, password=p)
        login(request, user)  # auto sign-in
        return Response({"id": user.id, "username": user.username}, status=201)