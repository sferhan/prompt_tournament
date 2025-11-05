from rest_framework import serializers
from .models import Contest, Prompt, Vote
from django.db.models import Q

class ContestSerializer(serializers.ModelSerializer):
    is_active = serializers.ReadOnlyField()
    class Meta:
        model = Contest
        fields = ["id","title","ends_at","created_by","created_at","is_active"]

class PromptSerializer(serializers.ModelSerializer):
    votes = serializers.IntegerField(source="votes_as_a.count", read_only=True)
    class Meta:
        model = Prompt
        fields = ["id","contest","text","author","created_at","votes"]

class VoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vote
        fields = ["id","contest","prompt_a","prompt_b","winner","voter","pair_key","created_at"]

class PromptDetailSerializer(serializers.ModelSerializer):
    total_votes = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()

    class Meta:
        model = Prompt
        fields = ["id","contest","text","author","created_at","total_votes","rating"]

    def get_total_votes(self, obj):
        return obj.votes_as_a.count() + obj.votes_as_b.count()

    def get_rating(self, obj):
        from django.db.models import Avg
        q = Vote.objects.filter(contest=obj.contest).filter(models.Q(prompt_a=obj)|models.Q(prompt_b=obj))
        agg = q.aggregate(
            accuracy=Avg("accuracy"), safety=Avg("safety"),
            completeness=Avg("completeness"), empathy=Avg("empathy")
        )
        return agg

class ContestListSerializer(serializers.ModelSerializer):
    prompts_count = serializers.IntegerField(read_only=True)
    class Meta:
        model = Contest
        fields = ["id","title","ends_at","created_at","is_active","prompts_count"]

class PromptListSerializer(serializers.ModelSerializer):
    votes = serializers.SerializerMethodField()
    class Meta:
        model = Prompt
        fields = ["id","contest","text","created_at","votes"]

    def get_votes(self, obj):
        return Vote.objects.filter(
            contest=obj.contest
        ).filter(Q(prompt_a=obj, winner="A")|Q(prompt_b=obj, winner="B")).count()
