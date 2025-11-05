from django.contrib.auth.models import User
from django.db import models
from django.db.models import TextField


class Contest(models.Model):
    title = models.CharField(max_length=500)   # the question/title
    ends_at = models.DateTimeField()
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_active(self):
        from django.utils import timezone
        return self.ends_at > timezone.now()


class PromptModelResponse(models.Model):
    prompt = models.ForeignKey('Prompt', on_delete=models.CASCADE, related_name='model_responses')
    model = TextField()
    response_text = TextField()
    latency_ms = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

class Prompt(models.Model):
    contest = models.ForeignKey(Contest, on_delete=models.CASCADE, related_name="prompts")
    text = models.TextField()
    author = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

class Vote(models.Model):
    WINNER_CHOICES = (("A","A"), ("B","B"), ("TIE","TIE"))
    contest = models.ForeignKey(Contest, on_delete=models.CASCADE, related_name="votes")
    prompt_a = models.ForeignKey(Prompt, on_delete=models.CASCADE, related_name="votes_as_a")
    prompt_b = models.ForeignKey(Prompt, on_delete=models.CASCADE, related_name="votes_as_b")
    winner = models.CharField(max_length=3, choices=WINNER_CHOICES)
    # per-vote feedback
    # accuracy = models.IntegerField(default=0)        # 0–5
    # safety = models.IntegerField(default=0)          # 0–5
    # completeness = models.IntegerField(default=0)    # 0–5
    # empathy = models.IntegerField(default=0)         # 0–5
    # flags = models.JSONField(default=dict, blank=True)  # e.g., {"hallucination": true}
    voter = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    pair_key = models.CharField(max_length=64)  # canonical pair id to avoid duplicates/user-repeat
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["contest","pair_key","voter"])]
