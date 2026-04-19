from datetime import timedelta
from django.contrib.auth.hashers import PBKDF2PasswordHasher
from django.db.models.aggregates import Avg, Count
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.http import JsonResponse
from django.core.signing import TimestampSigner
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.core.paginator import Paginator
from datetime import datetime
from app.models import Synonyms, Answer, AnswerDocuments, CallTranscripts, Calls, Category,CurrentBotSettings,Device,Documents,Keyword, KeywordAnswer,ProblemIntents, SwitchingPhrases,User,Voice
import json
# Create your views here.
def get_csrf(request):
    return JsonResponse({'X-CSRFToken': get_token(request)}, safe=False, status=200)

def is_auth(request):
    try:
        headers=request.headers.get('Authorization')
        if not headers:return False
        token = headers.split(' ')[-1]
        signer = TimestampSigner(salt='django.core.signing')
        id_user = signer.unsign(force_str(urlsafe_base64_decode(token)), max_age=60*60*24)#минута*час*день
        user = User.objects.get(pk_user=id_user)
        if(user==None): return False
        return user
    except: return False

def getuser(id_user=None,login=None,is_admin=None):
    users=User.objects.all()
    if id_user is not None: users=users.filter(pk_user=id_user)
    if login is not None: users=users.filter(login=login)
    if is_admin is not None: users=users.filter(is_admin=is_admin)
    return users

def authorization(request):
    if is_auth(request): return JsonResponse({'status': 403,'message':'вы уже авторизованны'}, safe=False, status=403)
    if request.method == 'POST':
        if request.content_type == 'application/json':
            try: data = json.loads(request.body)
            except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
        else: data = request.POST
        login = data.get("login")
        password = data.get("password")
        is_admin = int(data.get("is_admin"))
        try: user = User.objects.get(login=login)
        except User.DoesNotExist: return JsonResponse({'status': 404,'message': 'Пользователь не найден'}, safe=False, status=404)
        hasher = PBKDF2PasswordHasher()
        if not hasher.verify(password, user.password):
            return JsonResponse({'status': 403,'message':'Пароль неверный'}, safe=False, status=403)
        if user.is_admin<is_admin:
            return JsonResponse({'code':'400','message':'Недостаточно прав'}, safe=False, status=400)
        signer = TimestampSigner(salt='django.core.signing')
        token = urlsafe_base64_encode(force_bytes(signer.sign(str(user.pk_user))))
        return JsonResponse({'status': 200, 'data':{'token':token, 'user':{'pk_user':user.pk_user,'login':user.login,'is_admin':user.is_admin}}}, safe=False, status=200)
    return JsonResponse({'status': 404, 'message': 'не выбран метод'}, safe=False, status=404)

def users(request,id=None):
    user = is_auth(request)
    if id is None:
        if request.method == 'POST': #добавление пользователя
            if not user: return JsonResponse({'status': 403,'message':'Вы авторизованны'}, safe=False, status=403)
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'error': 'Invalid JSON'}, status=400)
            else: data = request.POST
            firstname = data.get('firstname').strip()
            middlename = data.get('middlename').strip()
            lastname = data.get('lastname').strip()
            is_admin = data.get('is_admin')
            login = data.get('login').strip()
            password = data.get('password').strip()
            users = getuser(login=login).values()
            if len(users)>0:
                return JsonResponse({'status': 422, 'message': 'Пользователь с каким логином уже существует'}, status=422)
            errors = {
                "firstname": [],
                "lastname": [],
                "middlename": [],
                "login": [],
                "password": [],
                "is_admin": [],
            }
            if not firstname or ' ' in firstname:errors["firstname"].append('Имя может быть пустым')
            elif firstname[0].islower():errors["firstname"].append('Первая буква не может быть маленькой')
            if not lastname or ' ' in lastname:errors["lastname"].append('Фамилия не может быть пустым')
            elif lastname[0].islower():errors["lastname"].append('Первая буква не может быть маленькой')
            if middlename and middlename[0].islower():errors["middlename"].append('Первая буква не может быть маленькой')
            if not password or ' ' in password:errors["password"].append('Пароль не может быть пустым')
            if not login or ' ' in login:errors["login"].append('Никнейм не может быть пустым')
            if is_admin is None:is_admin=0
            else:is_admin=int(is_admin)
            if is_admin > 1:errors["is_admin"].append('Роль не может быть больше 1')
            if len(password) < 3:errors["password"].append('Пароль должен содержать больше 3х цифр')
            for key in list(errors.keys()):
                if not errors[key]:
                    del errors[key]
            if errors:return JsonResponse({'status':422, 'message': 'Ошибка валидации','data':errors}, safe=False, status=422)
            hasher = PBKDF2PasswordHasher()
            hash_password = hasher.encode(password, salt='extra')
            User(firstname=firstname,lastname=lastname,middlename=middlename,login=login,password=hash_password,is_admin=is_admin).save()
            id_user = getuser(login=login,is_admin=is_admin).values()[0].get('pk_user')
            return JsonResponse({'status':201,'data':{'id_user':id_user}}, safe=False, status=201)
        if request.method == 'GET': #получение информации о пользователе
            if not user:
                return JsonResponse({'status': 403,'message':'Вы не авторизованны'}, safe=False, status=403)
            if user.is_admin!=0:
                users=User.objects.filter(is_admin=0).values()
                if users is None: return JsonResponse({'status': 422, 'message': 'Пользовательи не найден'}, status=422)
                for u in users: u.pop('password', None)
                return JsonResponse({'status':200,'data':{'items':list(users)}}, safe=False, status=200)
            return JsonResponse({'status':403,'message':'Недостаточно прав'}, safe=False, status=200)
    else:
        if not user: return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
        if request.method == 'PATCH': #изменение информации о пользователе
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'status': 'Invalid JSON'}, status=400)
            else: data = request.POST
            firstname = data.get('firstname').strip()
            middlename = data.get('middlename').strip()
            lastname = data.get('lastname').strip()
            login = data.get('login').strip()
            password = data.get('password')
            if len(getuser(login=login).values())>0:return JsonResponse({'status': 422, 'message': 'Пользователь с каким логином уже существует'}, status=422)
            errors = {
                "firstname": [],
                "lastname": [],
                "middlename": [],
                "login": [],
                "password": [],
                "global": [],
            }
            try: user = User.objects.get(pk_user=id)
            except: errors["global"].append('id не может быть пустым')
            if not firstname or ' ' in firstname: errors["firstname"].append('Имя может быть пустым')
            elif firstname[0].islower(): errors["firstname"].append('Первая буква не может быть маленькой')
            if not lastname or ' ' in lastname: errors["lastname"].append('Фамилия не может быть пустым')
            elif lastname[0].islower(): errors["lastname"].append('Первая буква не может быть маленькой')
            if middlename and middlename[0].islower(): errors["middlename"].append('Первая буква не может быть маленькой')
            if password is not None:
                password = password.strip()
                if not password or ' ' in password: errors["password"].append('Пароль не может быть пустым')
                if len(password) < 3: errors["password"].append('Пароль должен содержать больше 3х цифр')
            if not login or ' ' in login: errors["login"].append('Никнейм не может быть пустым')
            for key in list(errors.keys()):
                if not errors[key]:
                    del errors[key]
            if errors:
                errors = errors
                return JsonResponse({'status':200,'errors':errors}, safe=False, status=422)
            user.firstname = firstname
            user.lastname = lastname
            user.middlename = middlename
            user.login = login
            if password is not None:
                hasher = PBKDF2PasswordHasher()
                hash_password = hasher.encode(password, salt='extra')
                user.password = hash_password
            user.save()
            return JsonResponse({'status':201,'data':getuser(id_user=id).values()[0]}, safe=False, status=201)
        if request.method == 'GET': #получение информации о пользователе конкретном
            user_data = getuser(id_user=id).values()[0]
            user_data.pop('password', None)  # Удаляем пароль, если он есть
            return JsonResponse({'status': 200, 'data': user_data}, safe=False, status=200)
        if request.method == 'DELETE': #удаление информации о пользователе конкретном
            if(user.is_admin!=0):
                getuser(id_user=id).delete()
                return JsonResponse({'status': 201}, safe=False, status=201)
            return JsonResponse({'status':403,'message':'Недостаточно прав'}, safe=False, status=200)
    return JsonResponse({'status': 404, 'message': 'Не выбран метод'}, safe=False, status=404)

def keywords(request,id=None):
    if not is_auth(request):
        return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if id is None:
        if request.method == 'GET':
            keywords=Keyword.objects.all().values()
            return JsonResponse({'status': 200, 'data': list(keywords)})
        if request.method == 'POST':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            say = data.get('word').strip()
            if not say:
                return JsonResponse({'status': 422,'message':'Ключевое слово обязательно для заполнения'}, safe=False, status=422)
            existing_keyword = Keyword.objects.filter(word=say.strip()).first()
            if existing_keyword:
                return JsonResponse({'status': 422,'message':'Такое ключевое слово уже существует'}, safe=False, status=422)
            Keyword(word=say).save()
            return JsonResponse({'status': 201,'data':Keyword.objects.filter(word=say.strip()).values().first()}, safe=False, status=201)
    else:
        if request.method == 'DELETE': 
            Keyword.objects.filter(pk_keywords=id).delete()
            return JsonResponse({'status': 201}, safe=False, status=201)
        if request.method == 'PATCH':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            say = data.get('word').strip()
            if not say:
                return JsonResponse({'status': 422,'message':'Ключевое слово обязательно для заполнения'}, safe=False, status=422)
            word = Keyword.objects.get(pk_keywords=id)
            word.word = say
            word.save()
            return JsonResponse({'status':201,'data':Keyword.objects.filter(pk_keywords=id).values().first()}, safe=False, status=201)
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def categories(request,id=None):
    if not is_auth(request):
        return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if id is None:
        if request.method == 'GET':
            category=Category.objects.all().order_by('pk_category')
            data = list(category.values())
            return JsonResponse({'status': 200, 'data': data})
        if request.method == 'POST':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            if not name: return JsonResponse({'status': 422,'message':'Категория обязательна для заполнения'}, safe=False, status=422)
            existing_category = Category.objects.filter(name=name.strip()).first()
            if existing_category: return JsonResponse({'status': 422,'message':'Такая категория уже существует'}, safe=False, status=422)
            Category(name=name).save()
            return JsonResponse({'status': 201,'data':Category.objects.filter(name=name).values().first()}, safe=False, status=201)
    else:
        if request.method == 'DELETE': 
            Category.objects.filter(pk_category=id).delete()
            return JsonResponse({'status': 201}, safe=False, status=201)
        if request.method == 'PATCH':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            if not name: return JsonResponse({'status': 422,'message':'Категория обязательна для заполнения'}, safe=False, status=422)
            category = Category.objects.get(pk_category=id)
            category.name = name
            category.save()
            return JsonResponse({'status':201,'data':Category.objects.filter(pk_category=id).values().first()}, safe=False, status=201)
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def documents(request,id=None):
    if not is_auth(request):
        return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if id is None:
        if request.method == 'GET':
            documents=Documents.objects.all().order_by('pk_documents')
            curr_page=int(request.GET.get('page',1))
            count_int_page=10   #сколько
            paginator = Paginator(documents, count_int_page,(count_int_page+1)//2)
            page_obj = paginator.get_page(curr_page)
            data = {
                    'page': page_obj.number,
                    'total_pages': paginator.num_pages,
                    'total_items': paginator.count,
                    'has_next': page_obj.has_next(),
                    'has_previous': page_obj.has_previous(),
                    'next_page': page_obj.next_page_number() if page_obj.has_next() else None,
                    'previous_page': page_obj.previous_page_number() if page_obj.has_previous() else None,
                    'items': list(page_obj.object_list.values())
                }                
            return JsonResponse({'status': 200, 'data': data})
        if request.method == 'POST':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            link = data.get('link').strip()
            if not name:
                return JsonResponse({'status': 422,'message':'Имя обязательно для заполнения'}, safe=False, status=422)
            if not link:
                return JsonResponse({'status': 422,'message':'Ссылка обязательна для заполнения'}, safe=False, status=422)
            if Documents.objects.filter(name=name.strip(), link=link.strip()).first():
                return JsonResponse({'status': 422,'message':'Такаой документ уже существует'}, safe=False, status=422)
            Documents(name=name,link=link).save()
            return JsonResponse({'status': 201,'data':Documents.objects.filter(name=name).values().first()}, safe=False, status=201)
    else:
        if request.method == 'DELETE': 
            Documents.objects.filter(pk_documents=id).delete()
            return JsonResponse({'status': 201}, safe=False, status=201)
        if request.method == 'PATCH':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            link = data.get('link').strip()
            if not name:
                return JsonResponse({'status': 422,'message':'Имя обязательно для заполнения'}, safe=False, status=422)
            if not link:
                return JsonResponse({'status': 422,'message':'Ссылка обязательна для заполнения'}, safe=False, status=422)
            docunent = Documents.objects.get(pk_documents=id)
            docunent.name = name
            docunent.link = link
            docunent.save()
            return JsonResponse({'status':201,'data':Documents.objects.filter(pk_documents=id).values().first()}, safe=False, status=201)
        if request.method == 'GET':
            docunent=Documents.objects.filter(pk_documents=id).values().first()
            return JsonResponse({'status': 200, 'data': docunent}, safe=False, status=200)
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def voice(request):
    if not is_auth(request):
        return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if request.method == 'GET':
        voice=Voice.objects.all().values()      
        return JsonResponse({'status': 200, 'data': list(voice)})
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def device(request):
    if not is_auth(request):
        return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if request.method == 'GET':
        device=Device.objects.all().values()      
        return JsonResponse({'status': 200, 'data': list(device)})  
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def current_bot_settings(request, id=None):
    if request.method == 'GET':
        settings = CurrentBotSettings.objects.select_related('fk_device', 'fk_voice').first()
        if not settings:
            default_device = Device.objects.first()
            default_voice = Voice.objects.first()
            settings = CurrentBotSettings.objects.create(fk_device=default_device, fk_voice=default_voice)
        phrases = SwitchingPhrases.objects.values_list('switching', flat=True)
        transfer_phrases = '\n'.join(phrases)
        data = {
            'voice': settings.fk_voice.name,
            'device': settings.fk_device.name,
            'transfer_phrases': transfer_phrases,
        }
        return JsonResponse({'status': 200, 'data': data})
    if not is_auth(request): return JsonResponse({'status': 403, 'message': 'вы не авторизованны'}, status=403)
    if request.method == 'PATCH' and id is not None:
        try: data = json.loads(request.body)
        except: return JsonResponse({'status': 400, 'message': 'Invalid JSON'}, status=400)
        if 'device' in data:
            device = Device.objects.filter(name=data['device']).first()
            if device: CurrentBotSettings.objects.filter(pk_current_bot_settings=id).update(fk_device=device)
        if 'voice' in data:
            voice = Voice.objects.filter(name=data['voice']).first()
            if voice: CurrentBotSettings.objects.filter(pk_current_bot_settings=id).update(fk_voice=voice)
        if 'transfer_phrases' in data:
            SwitchingPhrases.objects.all().delete()
            for line in data['transfer_phrases'].split('\n'):
                if line.strip(): SwitchingPhrases.objects.create(switching=line.strip())
        return JsonResponse({'status': 200, 'message': 'Настройки обновлены'})
    
    return JsonResponse({'status': 404, 'message': 'не выбран метод'}, status=404)

def problem(request,id=None):
    if not is_auth(request): return JsonResponse({'status': 403,'message':'вы не авторизованны'}, safe=False, status=403)
    if id is None:
        if request.method == 'GET':
            problem=ProblemIntents.objects.all().order_by('pk_problem_intent')
            curr_page=int(request.GET.get('page',1))
            count_int_page=10   #сколько
            paginator = Paginator(problem, count_int_page,(count_int_page+1)//2)
            page_obj = paginator.get_page(curr_page)
            data = {
                    'page': page_obj.number,
                    'total_pages': paginator.num_pages,
                    'total_items': paginator.count,
                    'has_next': page_obj.has_next(),
                    'has_previous': page_obj.has_previous(),
                    'next_page': page_obj.next_page_number() if page_obj.has_next() else None,
                    'previous_page': page_obj.previous_page_number() if page_obj.has_previous() else None,
                    'items': list(page_obj.object_list.values())
                }                
            return JsonResponse({'status': 200, 'data': data})
        if request.method == 'POST':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            link = data.get('link').strip()
            if not name: return JsonResponse({'status': 422,'message':'Имя обязательно для заполнения'}, safe=False, status=422)
            if not link: return JsonResponse({'status': 422,'message':'Ссылка обязательна для заполнения'}, safe=False, status=422)
            documents,access=Documents.objects.get_or_create(name=name,link=link)
            if access: return JsonResponse({'status': 422,'message':'Такаой документ уже существует'}, safe=False, status=422)
            return JsonResponse({'status': 201,'data':ProblemIntents.objects.filter(pk_documents=documents.pk_documents).values().first()}, safe=False, status=201)
    else:
        if request.method == 'PATCH':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400,'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            name = data.get('name').strip()
            link = data.get('link').strip()
            intent_name = data.get('intent_name').strip()
            failure_rate = data.get('failure_rate').strip()
            transfer_rate = data.get('transfer_rate').strip()
            avg_confidence = data.get('avg_confidence').strip()
            occurrence_count = data.get('occurrence_count').strip()
            first_detected = data.get('first_detected').strip()
            last_occurrence = data.get('last_occurrence').strip()
            status = data.get('status').strip()
            created_at = data.get('created_at').strip()
            updated_at = data.get('updated_at').strip()
            errors = {
                "firstname": [],
                "lastname": [],
                "middlename": [],
                "login": [],
                "password": [],
                "is_admin": [],
            }
            if not intent_name:errors["firstname"].append('Название интента обязательно для заполнения')
            if not failure_rate:errors["firstname"].append('Частота неудач обязательно для заполнения')
            if not transfer_rate:errors["firstname"].append('Частота передачи обязательно для заполнения')
            if not avg_confidence:errors["firstname"].append('Средняя уверенность обязательна для заполнения')
            if not occurrence_count:errors["firstname"].append('Количество случаев обязательно для заполнения')
            if not first_detected:errors["firstname"].append('Дата первого обнаружения обязательна для заполнения')
            if not last_occurrence:errors["firstname"].append('Дата последнего обнаружения обязательна для заполнения')
            if not status:errors["firstname"].append('Статус обязательен для заполнения')
            if not created_at:errors["firstname"].append('Дата создания обязательна для заполнения')
            if not updated_at:errors["firstname"].append('Дата обновления обязательна для заполнения')
            for key in list(errors.keys()):
                if not errors[key]:
                    del errors[key]
            if errors:return JsonResponse({'status':422,'data':errors}, safe=False, status=422)
            docunent = Documents.objects.get(pk_problem_intent=id)
            docunent.name = name
            docunent.link = link
            docunent.save()
            return JsonResponse({'status':201,'data':Documents.objects.filter(pk_problem_intent=id).values().first()}, safe=False, status=201)
    return JsonResponse({'status': 404, 'message': 'не выбранн метод'}, safe=False, status=404)

def operator_stats(request, operator_id):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'Вы не авторизованы'}, status=403)
    if not operator_id: return JsonResponse({'status': 403, 'message': 'Не переданн id'}, status=403)
    operator=User.objects.get(pk_user=operator_id)
    # Оператор может смотреть только свою статистику, администратор – любую
    if user.is_admin == 0 and user.pk_user != operator.pk_user: return JsonResponse({'status': 403, 'message': 'Недостаточно прав'}, status=403)
    calls = Calls.objects.filter(fk_user=operator,start_time__gte=timezone.now() - timedelta(days=30))   # За последние 30 дней
    isnull=calls.filter(rating__isnull=False)
    avg_rating = isnull.aggregate(Avg('rating'))['rating__avg'] or 0    # Средняя оценка (только где есть rating)
    avg_duration = isnull.aggregate(Avg('duration'))['duration__avg'] or 0    # Средняя длительность (минуты)
    stats = {
        'calls_taken': calls.count(),   # Принято звонков
        'avg_rating': round(avg_rating, 2), # Средняя оценка (до 2 цифр после запятой)
        'avg_duration': round(avg_duration / 60, 1) if avg_duration else 0,  # Средняя длительность (минуты)
        'resolved': calls.filter(fk_status__status_code='completed_by_operator').count() #Решено вопросов
    }
    return JsonResponse({'status': 200, 'data': stats}, status=200)

def admin_dashboard_stats(request):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'Вы не авторизованы'}, status=403)
    if user.is_admin == 0: return JsonResponse({'status': 403, 'message': 'Недостаточно прав'}, status=403)
    today = timezone.now().date()
    today_start = timezone.make_aware(datetime.combine(today, datetime.min.time()))
    today_end = timezone.make_aware(datetime.combine(today, datetime.max.time()))
    calls_today = Calls.objects.filter(start_time__range=(today_start, today_end))    
    avg_rating = calls_today.exclude(rating__isnull=True).aggregate(Avg('rating'))['rating__avg'] or 0
    stats = {
        'total_calls_today': calls_today.count(),
        'bot_handled': calls_today.filter(fk_status__status_code='completed_by_bot').count(),
        'transferred': calls_today.filter(fk_status__status_code__in=['transferred_to_operator', 'completed_by_operator']).count(),
        'avg_rating': round(avg_rating, 2),
    }
    return JsonResponse({'status': 200, 'data': stats}, status=200)

def top_questions(request):
    user = is_auth(request)
    if not user:return JsonResponse({'status': 403, 'message': 'Вы не авторизованы'}, status=403)
    period_start = timezone.now() - timedelta(days=30)
    transcripts = CallTranscripts.objects.filter(created_at__gte=period_start,recognized_intent__isnull=False).exclude(recognized_intent='').values('recognized_intent').annotate(count=Count('pk_transcript')).order_by('-count')[:5]
    total = sum(item['count'] for item in transcripts)
    result = []
    for item in transcripts:
        result.append({
            'question': item['recognized_intent'],
            'count': item['count'],
            'percentage': round(item['count'] / total * 100, 1) if total > 0 else 0
        })
    
    return JsonResponse({'status': 200, 'data': result}, status=200)

def calls_by_hour(request):
    user = is_auth(request)
    if not user:return JsonResponse({'status': 403, 'message': 'Вы не авторизованы'}, status=403)
    period_start = timezone.now() - timedelta(days=30)
    calls = Calls.objects.filter(start_time__gte=period_start)
    hourly_data = []
    for hour in range(24):
        count = calls.filter(start_time__hour=hour).count()
        hourly_data.append(count)
    return JsonResponse({'status': 200,'data': hourly_data})

def answers(request, id=None):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'вы не авторизованны'}, safe=False, status=403)
    if id is None:
        if request.method == 'GET':
            category_id = request.GET.get('category')
            qs = Answer.objects.all().order_by('pk_answer').values()
            if category_id: qs = qs.filter(fk_category_id=category_id)
            return JsonResponse({'status': 200, 'data': list(qs)})
        if request.method == 'POST':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400, 'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            text = data.get('text', '').strip()
            audio = data.get('audio', '').strip() or None
            fk_category = data.get('fk_category')
            if not text: return JsonResponse({'status': 422, 'message': 'Текст ответа обязателен'}, status=422)
            if not fk_category: return JsonResponse({'status': 422, 'message': 'Категория обязательна'}, status=422)
            try: category = Category.objects.get(pk_category=fk_category)
            except Category.DoesNotExist: return JsonResponse({'status': 422, 'message': 'Категория не найдена'}, status=422)
            answer = Answer(text=text, audio=audio, fk_category=category)
            answer.save()
            return JsonResponse({'status': 201, 'data': Answer.objects.filter(pk_answer=answer.pk_answer).values().first()}, status=201)
    else:
        try: answer = Answer.objects.get(pk_answer=id)
        except Answer.DoesNotExist:return JsonResponse({'status': 404, 'message': 'Ответ не найден'}, status=404)
        if request.method == 'GET': return JsonResponse({'status': 200, 'data': answer})
        if request.method == 'PATCH':
            if request.content_type == 'application/json':
                try: data = json.loads(request.body)
                except json.JSONDecodeError: return JsonResponse({'status': 400, 'message': 'Invalid JSON'}, status=400)
            else: data = request.POST
            if 'text' in data: answer.text = data['text'].strip()
            if 'fk_category' in data:
                try:
                    category = Category.objects.get(pk_category=data['fk_category'])
                    answer.fk_category = category
                except Category.DoesNotExist: return JsonResponse({'status': 422, 'message': 'Категория не найдена'}, status=422)
            answer.save()
            return JsonResponse({'status': 200, 'data': Answer.objects.filter(pk_answer=id).values().first()})
        if request.method == 'DELETE':
            answer.delete()
            return JsonResponse({'status': 204}, status=204)

    return JsonResponse({'status': 404, 'message': 'не выбран метод'}, status=404)

def answer_documents(request):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'вы не авторизованны'}, safe=False, status=403)
    if request.method == 'GET':
        answer_id = request.GET.get('answer')
        if not answer_id: return JsonResponse({'status': 400, 'message': 'Не указан answer'}, status=400)
        docs = Documents.objects.filter(answerdocuments__fk_answer_id=answer_id).values()
        return JsonResponse({'status': 200, 'data': list(docs)})
    if request.method == 'POST':
        try: data = json.loads(request.body)
        except: return JsonResponse({'status': 400, 'message': 'Invalid JSON'}, status=400)
        answer_id = data.get('fk_answer')
        doc_id = data.get('fk_documents')
        if not answer_id or not doc_id: return JsonResponse({'status': 422, 'message': 'Не указаны answer или document'}, status=422)
        if not Answer.objects.filter(pk_answer=answer_id).exists(): return JsonResponse({'status': 404, 'message': 'Ответ не найден'}, status=404)
        if not Documents.objects.filter(pk_documents=doc_id).exists(): return JsonResponse({'status': 404, 'message': 'Документ не найден'}, status=404)
        _, created = AnswerDocuments.objects.get_or_create(fk_answer_id=answer_id, fk_documents_id=doc_id)
        if created: return JsonResponse({'status': 201, 'message': 'Связь добавлена'}, status=201)
        else: return JsonResponse({'status': 200, 'message': 'Связь уже существует'}, status=200)
    if request.method == 'DELETE':
        answer_id = request.GET.get('answer')
        doc_id = request.GET.get('document')
        if not answer_id or not doc_id: return JsonResponse({'status': 400, 'message': 'Не указаны answer и document'}, status=400)
        deleted, _ = AnswerDocuments.objects.filter(fk_answer_id=answer_id,fk_documents_id=doc_id).delete()
        if deleted: return JsonResponse({'status': 204}, status=204)
        else: return JsonResponse({'status': 404, 'message': 'Связь не найдена'}, status=404)
    return JsonResponse({'status': 404, 'message': 'не выбран метод'}, status=404)

def keyword_answer(request):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'вы не авторизованны'}, safe=False, status=403)
    if request.method == 'GET':
        answer_id = request.GET.get('answer')
        if not answer_id: return JsonResponse({'status': 400, 'message': 'Не указан answer'}, status=400)
        keywords = Keyword.objects.filter(keywordanswer__fk_answer_id=answer_id).values()
        return JsonResponse({'status': 200, 'data': list(keywords)})
    if request.method == 'POST':
        try: data = json.loads(request.body)
        except: return JsonResponse({'status': 400, 'message': 'Invalid JSON'}, status=400)
        answer_id = data.get('fk_answer')
        keyword_id = data.get('fk_keywords')
        if not answer_id or not keyword_id: return JsonResponse({'status': 422, 'message': 'Не указаны answer или keyword'}, status=422)
        if not Answer.objects.filter(pk_answer=answer_id).exists(): return JsonResponse({'status': 404, 'message': 'Ответ не найден'}, status=404)
        if not Keyword.objects.filter(pk_keywords=keyword_id).exists(): return JsonResponse({'status': 404, 'message': 'Ключевое слово не найдено'}, status=404)
        _, created = KeywordAnswer.objects.get_or_create(fk_answer_id=answer_id, fk_keywords_id=keyword_id)
        if created: return JsonResponse({'status': 201, 'message': 'Связь добавлена'}, status=201)
        else: return JsonResponse({'status': 200, 'message': 'Связь уже существует'}, status=200)
    if request.method == 'DELETE':
        answer_id = request.GET.get('answer')
        keyword_id = request.GET.get('keyword')
        if not answer_id or not keyword_id: return JsonResponse({'status': 400, 'message': 'Не указаны answer и keyword'}, status=400)
        deleted, _ = KeywordAnswer.objects.filter(fk_answer_id=answer_id, fk_keywords_id=keyword_id).delete()
        if deleted:return JsonResponse({'status': 204}, status=204)
        else:return JsonResponse({'status': 404, 'message': 'Связь не найдена'}, status=404)
    return JsonResponse({'status': 404, 'message': 'не выбран метод'}, status=404)

def calls_list(request):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'Вы не авторизованы'}, status=403)
    period = request.GET.get('period', 'today')
    now = timezone.now()
    if period == 'today': start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == 'week': start_date = now - timedelta(days=7)
    elif period == 'month': start_date = now - timedelta(days=30)
    else: start_date = None
    qs = Calls.objects.select_related('fk_status', 'fk_user').order_by('-start_time')
    if start_date: qs = qs.filter(start_time__gte=start_date)
    page = int(request.GET.get('page', 1))
    per_page = 15
    paginator = Paginator(qs, per_page)
    page_obj = paginator.get_page(page)
    items = []
    for call in page_obj.object_list:
        items.append({
            'id': call.pk_call,
            'time': call.start_time.strftime('%H:%M:%S') if call.start_time else '',
            'phone': call.phone_number or '',
            'duration': str(timedelta(seconds=call.duration)) if call.duration else '0:00',
            'result': call.fk_status.status_name if call.fk_status else 'Неизвестно',
            'rating': call.rating or 0,
        })    
    data = {
        'page': page_obj.number,
        'total_pages': paginator.num_pages,
        'total_items': paginator.count,
        'has_next': page_obj.has_next(),
        'has_previous': page_obj.has_previous(),
        'items': items,
    }
    return JsonResponse({'status': 200, 'data': data})

def synonyms(request, id=None):
    user = is_auth(request)
    if not user: return JsonResponse({'status': 403, 'message': 'Не авторизован'}, status=403)
    if request.method == 'GET':
        word = request.GET.get('word')
        qs = Synonyms.objects.all()
        if word: qs = qs.filter(word=word)
        return JsonResponse({'status': 200, 'data': list(qs.values())})
    if request.method == 'POST':
        data = json.loads(request.body)
        word = data.get('word', '').strip().lower()
        synonym = data.get('synonym', '').strip().lower()
        if not word or not synonym: return Synonyms({'status': 422, 'message': 'word и synonym обязательны'}, status=422)
        obj, created = Synonyms.objects.get_or_create(word=word, synonym=synonym)
        return JsonResponse({'status': 201 if created else 200, 'data': {'id': obj.pk_synonym}})
    if id:
        if request.method == 'DELETE':
            Synonyms.objects.filter(pk_synonym=id).delete()
            return JsonResponse({'status': 204})
        if request.method == 'PATCH':
            data = json.loads(request.body)
            synonym = data.get('synonym')
            if synonym: Synonyms.objects.filter(pk_synonym=id).update(synonym=synonym.strip().lower())
            return JsonResponse({'status': 200})
    
    return JsonResponse({'status': 404})