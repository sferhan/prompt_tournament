from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from backend.auth_views import TokenLogin, TokenSignup, TokenLogout
from backend.views.prompt import PromptViewSet
from backend.views.vote import VoteViewSet
from backend.views.contest import ContestViewSet
from backend.views.battle import next_battle
from backend.views.user import Me, Login, Logout, Signup

router = DefaultRouter()
router.register(r"contests", ContestViewSet, basename="contest")
router.register(r"votes", VoteViewSet, basename="vote")
router.register(r"prompts", PromptViewSet, basename="prompt")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(router.urls)),

    path("api/auth/me/", Me.as_view()),
    path("api/auth/login/", Login.as_view()),
    path("api/auth/logout/", Logout.as_view()),
    path("api/auth/signup/", Signup.as_view()),
    path("api/auth/token/login/", TokenLogin.as_view()),
    path("api/auth/token/signup/", TokenSignup.as_view()),
    path("api/auth/token/logout/", TokenLogout.as_view()),
    # expose backend.views.get_battle
    path('api/next_battle/', next_battle, name='next_battle')
]
