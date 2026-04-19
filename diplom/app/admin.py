# from django.contrib import admin
# from app.models import Answer,AnswerDocuments,Category,CurrentBotSettings,Documents,Device,Keyword,KeywordAnswer,ProblemIntents,SwitchingPhrases,User
# # Register your models here.
# class AnswerDocumentsInline(admin.TabularInline):
#     model=AnswerDocuments
#     extra=2
# class KeywordAnswerInline(admin.TabularInline):
#     model=KeywordAnswer
#     extra=2
# class DocumentsAdmin(admin.ModelAdmin):
#     list_display = ('name', 'link')
# class CategoryAdmin(admin.ModelAdmin):
#     list_display=('name',)
# class CurrentBotSettingsAdmin(admin.ModelAdmin):
#     list_display = ('fk_device', 'fk_voice')
# class DeviceAdmin(admin.ModelAdmin):
#     list_display = ('name',)
# class KeywordAdmin(admin.ModelAdmin):
#     list_display = ('word',)
# class ProblemIntentsAdmin(admin.ModelAdmin):
#     list_display = ('intent_name', 'first_detected','last_occurrence', 'status')
# class SwitchingPhrasesAdmin(admin.ModelAdmin):
#     list_display = ('switching',)
# class UserAdmin(admin.ModelAdmin):
#     list_display = ('pk_user', 'login','is_admin')
# class AnswerAdmin(admin.ModelAdmin):
#     list_display = ('fk_category', 'text')
#     inlines=(AnswerDocumentsInline,KeywordAnswerInline)
# admin.site.register(Answer,AnswerAdmin)
# admin.site.register(Category,CategoryAdmin)
# admin.site.register(Device,DeviceAdmin)
# admin.site.register(Documents,DocumentsAdmin)
# admin.site.register(Keyword,KeywordAdmin)
# admin.site.register(ProblemIntents,ProblemIntentsAdmin)
# admin.site.register(SwitchingPhrases,SwitchingPhrasesAdmin)
# admin.site.register(User,UserAdmin)
# admin.site.register(CurrentBotSettings,CurrentBotSettingsAdmin)
