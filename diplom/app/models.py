# This is an auto-generated Django model module.
# You'll have to do the following manually to clean this up:
#   * Rearrange models' order
#   * Make sure each model has one field with primary_key=True
#   * Make sure each ForeignKey and OneToOneField has `on_delete` set to the desired behavior
#   * Remove `managed = False` lines if you wish to allow Django to create, modify, and delete the table
# Feel free to rename the models, but don't rename db_table values or field names.
from django.db import models


class AnalyticsDaily(models.Model):
    pk_stat = models.AutoField(primary_key=True)
    stat_date = models.DateField(unique=True)
    total_calls = models.IntegerField(blank=True, null=True)
    bot_success_calls = models.IntegerField(blank=True, null=True)
    operator_transfers = models.IntegerField(blank=True, null=True)
    failed_calls = models.IntegerField(blank=True, null=True)
    avg_rating = models.FloatField(blank=True, null=True)
    avg_duration = models.FloatField(blank=True, null=True)
    top_question = models.TextField(blank=True, null=True)
    problem_scenario = models.TextField(blank=True, null=True)
    peak_hour = models.IntegerField(blank=True, null=True)
    success_rate = models.FloatField(blank=True, null=True)
    additional_metrics = models.TextField(blank=True, null=True)
    calculated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'analytics_daily'


class Answer(models.Model):
    pk_answer = models.AutoField(primary_key=True)
    text = models.TextField()
    audio = models.TextField(blank=True, null=True)
    fk_category = models.ForeignKey('Category', models.DO_NOTHING, db_column='fk_category')

    class Meta:
        managed = False
        db_table = 'answer'


class AnswerDocuments(models.Model):
    pk_answer_documentscol = models.AutoField(primary_key=True)
    fk_documents = models.ForeignKey('Documents', models.DO_NOTHING, db_column='fk_documents')
    fk_answer = models.ForeignKey(Answer, models.DO_NOTHING, db_column='fk_answer')

    class Meta:
        managed = False
        db_table = 'answer_documents'


class CallRatings(models.Model):
    pk_rating = models.AutoField(primary_key=True)
    fk_call = models.ForeignKey('Calls', models.DO_NOTHING, db_column='fk_call')
    rating_value = models.IntegerField()
    feedback_text = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'call_ratings'


class CallStatuses(models.Model):
    pk_status = models.AutoField(primary_key=True)
    status_code = models.CharField(unique=True, max_length=50)
    status_name = models.TextField()
    description = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'call_statuses'


class CallTranscripts(models.Model):
    pk_transcript = models.AutoField(primary_key=True)
    fk_call = models.ForeignKey('Calls', models.DO_NOTHING, db_column='fk_call')
    fk_speaker_type = models.ForeignKey('SpeakerTypes', models.DO_NOTHING, db_column='fk_speaker_type')
    message = models.TextField(blank=True, null=True)
    timestamp = models.TimeField(blank=True, null=True)
    recognized_intent = models.TextField(blank=True, null=True)
    confidence_score = models.FloatField(blank=True, null=True)
    additional_metadata = models.TextField(blank=True, null=True)
    sequence_number = models.IntegerField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'call_transcripts'


class Calls(models.Model):
    pk_call = models.AutoField(primary_key=True)
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    start_time = models.DateTimeField(blank=True, null=True)
    end_time = models.DateTimeField(blank=True, null=True)
    duration = models.IntegerField(blank=True, null=True)
    rating = models.IntegerField(blank=True, null=True)
    call_uuid = models.CharField(unique=True, max_length=36, blank=True, null=True)
    channel_data = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)
    fk_status = models.ForeignKey(CallStatuses, models.DO_NOTHING, db_column='fk_status')
    fk_user = models.ForeignKey('User', models.DO_NOTHING, db_column='fk_user')

    class Meta:
        managed = False
        db_table = 'calls'


class Category(models.Model):
    pk_category = models.AutoField(primary_key=True)
    name = models.TextField()

    class Meta:
        managed = False
        db_table = 'category'


class CurrentBotSettings(models.Model):
    pk_current_bot_settings = models.AutoField(primary_key=True)
    fk_device = models.ForeignKey('Device', models.DO_NOTHING, db_column='fk_device')
    fk_voice = models.ForeignKey('Voice', models.DO_NOTHING, db_column='fk_voice')

    class Meta:
        managed = False
        db_table = 'current_bot_settings'


class Device(models.Model):
    pk_device = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255)

    class Meta:
        managed = False
        db_table = 'device'


class Documents(models.Model):
    pk_documents = models.AutoField(primary_key=True)
    name = models.TextField()
    link = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'documents'


class Keyword(models.Model):
    pk_keywords = models.AutoField(primary_key=True)
    word = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'keyword'


class KeywordAnswer(models.Model):
    pk_keyword_answercol = models.AutoField(primary_key=True)
    fk_keywords = models.ForeignKey(Keyword, models.DO_NOTHING, db_column='fk_keywords')
    fk_answer = models.ForeignKey(Answer, models.DO_NOTHING, db_column='fk_answer')

    class Meta:
        managed = False
        db_table = 'keyword_answer'


class ProblemIntents(models.Model):
    pk_problem_intent = models.AutoField(primary_key=True)
    intent_name = models.TextField()
    failure_rate = models.FloatField(blank=True, null=True)
    transfer_rate = models.FloatField(blank=True, null=True)
    avg_confidence = models.FloatField(blank=True, null=True)
    occurrence_count = models.IntegerField(blank=True, null=True)
    first_detected = models.DateField(blank=True, null=True)
    last_occurrence = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=8, blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'problem_intents'


class SpeakerTypes(models.Model):
    pk_speaker_type = models.AutoField(primary_key=True)
    type_code = models.CharField(unique=True, max_length=50)
    type_name = models.TextField()
    description = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'speaker_types'


class SwitchingPhrases(models.Model):
    pk_switching_phrases = models.AutoField(primary_key=True)
    switching = models.TextField()

    class Meta:
        managed = False
        db_table = 'switching_phrases'


class Synonyms(models.Model):
    pk_dsynonyms = models.AutoField(primary_key=True)
    word = models.ForeignKey(Keyword, models.DO_NOTHING, db_column='word')
    synonym = models.ForeignKey(Keyword, models.DO_NOTHING, db_column='synonym', related_name='synonyms_synonym_set')

    class Meta:
        managed = False
        db_table = 'synonyms'
        unique_together = (('word', 'synonym'),)


class User(models.Model):
    pk_user = models.AutoField(primary_key=True)
    lastname = models.CharField(max_length=255)
    firstname = models.CharField(max_length=255)
    middlename = models.CharField(max_length=255)
    login = models.CharField(max_length=255)
    password = models.CharField(max_length=255)
    is_admin = models.IntegerField()

    class Meta:
        managed = False
        db_table = 'user'


class Voice(models.Model):
    pk_voice = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255)

    class Meta:
        managed = False
        db_table = 'voice'
