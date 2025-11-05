from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth import authenticate
from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token

User = get_user_model()

class TokenLogin(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        u = request.data.get("username", "").strip()
        p = request.data.get("password", "")
        user = authenticate(username=u, password=p)
        if not user:
            return Response({"detail": "Invalid credentials"}, status=400)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": {"id": user.id, "username": user.username}})

class TokenSignup(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        u = request.data.get("username", "").strip()
        p = request.data.get("password", "")
        if not u or not p:
            return Response({"detail":"username and password required"}, status=400)
        if User.objects.filter(username=u).exists():
            return Response({"detail":"username already taken"}, status=400)
        user = User.objects.create_user(username=u, password=p)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": {"id": user.id, "username": user.username}}, status=201)

class TokenLogout(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        # revoke current token
        Token.objects.filter(user=request.user).delete()
        return Response({"ok": True})