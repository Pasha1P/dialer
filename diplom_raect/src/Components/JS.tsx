import { useContext, useCallback, useRef } from "react"
import { AuthContext } from "../App"

export type operator = {
    pk_user: string
    firstname: string
    lastname: string
    middlename: string
    login: string
}

const STORAGE_KEYS = { TOKEN: 'auth_token', USER: 'auth_user', SAVED_CREDS: 'saved_credentials' }

export const useApi = () => {
    const API_BASE_URL = 'http://127.0.0.1:8000/api'
    const { csrf, setCsrf, token, setToken, user, setUser } = useContext(AuthContext)
    const isReloginInProgress = useRef(false);
    const headers = { 'Content-Type': 'application/json', 'X-CSRFToken': csrf, 'Authorization': token ? `Bearer ${token}` : '' }

    const persistAuthData = (newToken: string, newUser: any) => {
        if (newToken) localStorage.setItem(STORAGE_KEYS.TOKEN, newToken)
        if (newUser) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(newUser))
    }

    const clearAuthData = () => {
        localStorage.removeItem(STORAGE_KEYS.TOKEN)
        localStorage.removeItem(STORAGE_KEYS.USER)
    }

    const saveCredentials = (login: string, password: string, isAdmin: string) => {
        localStorage.setItem(STORAGE_KEYS.SAVED_CREDS, JSON.stringify({ login, password, isAdmin }))
    }

    const getSavedCredentials = () => {
        const raw = localStorage.getItem(STORAGE_KEYS.SAVED_CREDS)
        return raw ? JSON.parse(raw) : null
    }

    const fetchWithAuth = useCallback(async (
        url: string,
        options: RequestInit = {},
        retryOriginal = true
    ): Promise<Response> => {
        const response = await fetch(url, { ...options, headers: { ...headers, ...options.headers }, credentials: 'include' })
        if (response.status === 403) {
            const cloned = response.clone()
            try {
                const data = await cloned.json()
                if (data.message?.toLowerCase().includes('не авторизован')) {
                    if (!isReloginInProgress.current) {
                        isReloginInProgress.current = true
                        try {
                            const creds = getSavedCredentials()
                            if (creds) {
                                await relogin(creds)
                                if (retryOriginal) {
                                    const newHeaders = { ...headers, 'Authorization': `Bearer ${token}`, ...options.headers }
                                    return fetch(url, { ...options, headers: newHeaders, credentials: 'include' })
                                }
                            }
                        } finally { isReloginInProgress.current = false }
                    }
                }
            } catch (e) {
                throw new Error('Ошибка сети')
            }
        }
        return response
    }, [headers, token])

    const relogin = async (
        creds: { login: string; password: string; isAdmin: string }
    ) => {
        const csrfRes = await fetch(`${API_BASE_URL}/get_csrf/`, { method: 'GET', credentials: 'include' })
        const csrfData = await csrfRes.json()
        const csrfToken = csrfData['X-CSRFToken']
        setCsrf(csrfToken)
        const authRes = await fetch(`${API_BASE_URL}/authorization/`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken, }, body: JSON.stringify(creds), credentials: 'include' })
        const authData = await authRes.json()
        if (authData.status >= 200 && authData.status < 300) {
            const newUser = { pk_user: String(authData.data.user.pk_user), login: authData.data.user.login, is_admin: creds.isAdmin }
            const newToken = authData.data.token
            setUser(newUser)
            setToken(newToken)
            persistAuthData(newToken, newUser)
            return true
        }
        throw new Error('Ошибка сети')
    }

    const get_csrf = async (
        setErr: (err: { type: string; text: string }) => void,
        onSuccess?: (csrfToken: string) => void
    ) => {
        setCsrf('')
        setErr({ type: '', text: '' })
        try {
            const response = await fetch(`${API_BASE_URL}/get_csrf/`, { method: 'GET', cache: 'no-store', credentials: 'include', })
            const data = await response.json()
            setCsrf(data['X-CSRFToken'])
            if (onSuccess) onSuccess(data['X-CSRFToken'])
        } catch {
            setErr({ type: 'general', text: 'Ошибка подключения' })
            if (onSuccess) onSuccess('')
        }
    }

    const autorization = async (
        formData: { login: string; password: string; is_admin: string },
        setErr: (err: { type: string; text: string }) => void
    ) => {
        setToken('');
        setErr({ type: '', text: '' });
        setUser({ pk_user: '', login: '', is_admin: '' });
        saveCredentials(formData.login, formData.password, formData.is_admin);
        get_csrf(setErr, async (csrfToken) => {
            try {
                const response = await fetch(`${API_BASE_URL}/authorization/`, { headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken, }, method: 'POST', body: JSON.stringify(formData), credentials: 'include' })
                const data = await response.json()
                if (data.status >= 200 && data.status < 300) {
                    const newUser = { pk_user: String(data.data.user.pk_user), login: data.data.user.login, is_admin: formData.is_admin }
                    const newToken = data.data.token
                    setUser(newUser)
                    setToken(newToken)
                    persistAuthData(newToken, newUser)
                } else setErr({ type: 'general', text: data.message || 'Ошибка подключения' })
            } catch (err: any) {
                setErr({ type: 'general', text: err.message || 'Ошибка подключения' })
            }
        })
    }

    const usrId = (
        modal: { mode: 'add' | 'edit'; operator?: operator },
        payload: any,
        setErr: (text: string) => void,
        setModal: (err: { mode: 'add' | 'edit'; operator?: operator } | null) => void,
        fetchOperators: () => void
    ) => {
        setErr('')
        if (!modal?.operator) {
            setErr('Ошибка при обновлении не отправлен оператор')
            return
        }
        fetchWithAuth(`${API_BASE_URL}/users/${modal.operator.pk_user}`, { method: 'PATCH', body: JSON.stringify(payload) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status > 199 && data.status < 300) {
                    setModal(null)
                    fetchOperators()
                } else setErr(data.message || 'Ошибка обновления оператора')
            })
            .catch(() => setErr('Ошибка сети при обновлении'))
    }

    const usrAdd = (
        payload: any,
        setErr: (text: string) => void,
        setModal: (err: { mode: 'add' | 'edit'; operator?: operator } | null) => void,
        fetchOperators: () => void
    ) => {
        setErr('')
        fetchWithAuth(`${API_BASE_URL}/users/`, { method: 'POST', body: JSON.stringify(payload) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status > 199 && data.status < 300) {
                    setModal(null)
                    fetchOperators()
                } else setErr(data.message || 'Ошибка добавления оператора')
            })
            .catch(() => setErr('Ошибка сети при добавлении'))
    }

    const usr = (
        setErr: (text: string) => void,
        setOperators: (text: operator[]) => void
    ) => {
        setErr('')
        fetchWithAuth(`${API_BASE_URL}/users/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status > 199 && data.status < 300) {
                    setOperators(data.data.items);
                } else setErr(data.message || 'Ошибка загрузки списка операторов')
            })
            .catch(() => setErr('Ошибка сети при загрузке операторов'))
    }

    const usrDel = (
        setErr: (text: string) => void,
        fetchOperators: () => void,
        id: string
    ) => {
        setErr('')
        fetchWithAuth(`${API_BASE_URL}/users/${id}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status > 199 && data.status < 300) fetchOperators()
                else setErr(data.message || 'Ошибка удаления')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const operator_stats = (
        setErr: (text: string) => void,
        setStats: (stats: { calls_taken: number; avg_rating: number; avg_duration: number; resolved: number }) => void
    ) => {
        setErr('')
        fetchWithAuth(`${API_BASE_URL}/operator_stats/${user.pk_user}/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setStats(data.data)
                else setErr(data.message || 'Ошибка загрузки статистики')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getDocuments = (
        setErr: (text: string) => void,
        setDocs: (docs: any[]) => void
    ) => {
        setErr('')
        fetchWithAuth(`${API_BASE_URL}/documents/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setDocs(data.data.items)
                else setErr(data.message || 'Ошибка загрузки документов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getDocumentsId = (
        categoryId: string | null,
        setErr: (text: string) => void,
        setDocs: (docs: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/documents/?category=${categoryId}`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setDocs(data.data.items || [])
                else setErr(data.message || 'Ошибка загрузки документов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getAdminDashboardStats = (
        setErr: (text: string) => void,
        setStats: (stats: { total_calls_today: number; bot_handled: number; transferred: number; avg_rating: number }) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/admin_dashboard_stats/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setStats(data.data)
                else setErr(data.message || 'Ошибка загрузки статистики')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getBotSettings = (
        setErr: (text: string) => void,
        setSettings: (settings: any) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/current_bot_settings/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setSettings(data.data)
                else setErr(data.message || 'Ошибка загрузки настроек')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const updateBotSettings = (
        settings: any,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/current_bot_settings/1`, {
            method: 'PATCH',
            body: JSON.stringify(settings),
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка сохранения настроек')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getVoiceOptions = (
        setErr: (text: string) => void,
        setVoices: (voices: string[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/voice/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) {
                    const items = data.data?.items || data.data || []
                    const voiceNames = items.map((item: any) => typeof item === 'string' ? item : item.name)
                    setVoices(voiceNames)
                } else setErr(data.message || 'Ошибка загрузки списка голосов')
            })
            .catch(() => setErr('Ошибка сети при загрузке голосов'))
    }

    const getDeviceOptions = (
        setErr: (text: string) => void,
        setDevices: (devices: string[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/device/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) {
                    const items = data.data?.items || data.data || []
                    const deviceNames = items.map((item: any) => typeof item === 'string' ? item : item.name)
                    setDevices(deviceNames);
                } else setErr(data.message || 'Ошибка загрузки списка устройств')
            })
            .catch(() => setErr('Ошибка сети при загрузке устройств'))
    }

    const getProblems = (
        setErr: (text: string) => void,
        setProblems: (problems: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/problem/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setProblems(data.data.items || [])
                else setErr(data.message || 'Ошибка загрузки проблем')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getTopQuestions = (
        setErr: (text: string) => void,
        setQuestions: (questions: { question: string; count: number; percentage: number }[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/top_questions/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status === 200) setQuestions(data.data)
                else setErr(data.message || 'Ошибка загрузки топа вопросов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getCallsByHour = (
        setErr: (text: string) => void,
        setHourlyData: (data: number[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/calls_by_hour/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status === 200) setHourlyData(data.data)
                else setErr(data.message || 'Ошибка загрузки данных по часам')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const createCategory = (
        name: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/categories/`, { method: 'POST', body: JSON.stringify({ name }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка создания категории')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const updateCategory = (
        id: string,
        name: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/categories/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка обновления категории')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const deleteCategory = (
        id: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/categories/${id}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка удаления категории')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getCategories = (
        setErr: (text: string) => void,
        setCategories: (cats: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/categories/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setCategories(data.data || [])
                else setErr(data.message || 'Ошибка загрузки категорий')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const createDocument = (
        doc: { name: string; link?: string },
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/documents/`, { method: 'POST', body: JSON.stringify(doc) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка создания документа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const updateDocument = (
        id: string,
        doc: { name: string; link?: string },
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/documents/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(doc),
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка обновления документа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const deleteDocument = (
        id: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/documents/${id}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка удаления документа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getAnswers = (
        setErr: (text: string) => void,
        setAnswers: (answers: any[]) => void,
        categoryId?: string | null
    ) => {
        let url = `${API_BASE_URL}/answers/`;
        if (categoryId) url += `?category=${categoryId}`
        fetchWithAuth(url, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setAnswers(data.data || [])
                else setErr(data.message || 'Ошибка загрузки ответов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const createAnswer = (
        answer: { text: string; fk_category: string; audio?: string },
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answers/`, { method: 'POST', body: JSON.stringify(answer) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка создания ответа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const updateAnswer = (
        id: string,
        answer: { text: string; fk_category: string; audio?: string },
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answers/${id}`, { method: 'PATCH', body: JSON.stringify(answer) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка обновления ответа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const deleteAnswer = (
        id: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answers/${id}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка удаления ответа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getDocumentsList = (
        setErr: (text: string) => void,
        setDocs: (docs: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/documents/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setDocs(data.data.items || [])
                else setErr(data.message || 'Ошибка загрузки документов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getKeywords = (
        setErr: (text: string) => void,
        setKeywords: (keywords: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keywords/`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setKeywords(data.data || [])
                else setErr(data.message || 'Ошибка загрузки ключевых слов')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const createKeyword = (
        word: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keywords/`, { method: 'POST', body: JSON.stringify({ word }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка создания ключевого слова')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const updateKeyword = (
        id: string,
        word: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keywords/${id}`, { method: 'PATCH', body: JSON.stringify({ word }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка обновления ключевого слова')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const deleteKeyword = (
        id: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keywords/${id}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess();
                else setErr(data.message || 'Ошибка удаления ключевого слова');
            })
            .catch(() => setErr('Ошибка сети'));
    };

    const getAnswerDocuments = (
        answerId: string,
        setErr: (text: string) => void,
        setDocs: (docs: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answer_documents/?answer=${answerId}`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setDocs(data.data.items || [])
                else setErr(data.message || 'Ошибка загрузки документов ответа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const addDocumentToAnswer = (
        answerId: string,
        documentId: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answer_documents/`, { method: 'POST', body: JSON.stringify({ fk_answer: answerId, fk_documents: documentId }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка привязки документа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const removeDocumentFromAnswer = (
        answerId: string,
        documentId: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/answer_documents/?answer=${answerId}&document=${documentId}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка удаления связи')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getAnswerKeywords = (
        answerId: string,
        setErr: (text: string) => void,
        setKeywords: (kw: any[]) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keyword_answer/?answer=${answerId}`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) setKeywords(data.data)
                else setErr(data.message || 'Ошибка загрузки ключевых слов ответа')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const addKeywordToAnswer = (
        answerId: string,
        keywordId: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keyword_answer/`, { method: 'POST', body: JSON.stringify({ fk_answer: answerId, fk_keywords: keywordId }) })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка привязки ключевого слова')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const removeKeywordFromAnswer = (
        answerId: string,
        keywordId: string,
        setErr: (text: string) => void,
        onSuccess: () => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/keyword_answer/?answer=${answerId}&keyword=${keywordId}`, { method: 'DELETE' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) onSuccess()
                else setErr(data.message || 'Ошибка удаления ключевого слова')
            })
            .catch(() => setErr('Ошибка сети'))
    }

    const getCalls = (
        period: string,
        setErr: (text: string) => void,
        setCalls: (calls: any[]) => void,
        setPagination?: (pagination: any) => void
    ) => {
        fetchWithAuth(`${API_BASE_URL}/calls/?period=${period}`, { method: 'GET' })
            .then((res) => res.json())
            .then((data) => {
                if (data.status >= 200 && data.status < 300) {
                    setCalls(data.data.items || []);
                    if (setPagination) {
                        setPagination({
                            page: data.data.page,
                            totalPages: data.data.total_pages,
                            hasNext: data.data.has_next,
                            hasPrevious: data.data.has_previous,
                        })
                    }
                } else setErr(data.message || 'Ошибка загрузки звонков')
            })
            .catch(() => setErr('Ошибка сети при загрузке звонков'))
    }

    return {
        deleteKeyword, getDocumentsList, createDocument, updateDocument, deleteDocument, getKeywords, createKeyword, updateKeyword, addDocumentToAnswer,
        deleteAnswer, getAnswerDocuments, removeDocumentFromAnswer, getCallsByHour, getAnswers, createAnswer, updateAnswer, getCategories, updateCategory,
        deleteCategory, createCategory, getDocumentsId, autorization, usrId, usrAdd, usr, usrDel, operator_stats, getDocuments, getAdminDashboardStats,
        getBotSettings, updateBotSettings, getVoiceOptions, getDeviceOptions, getProblems, getTopQuestions, getAnswerKeywords, addKeywordToAnswer,
        removeKeywordFromAnswer, getCalls, clearAuthData, getSavedCredentials
    }
}