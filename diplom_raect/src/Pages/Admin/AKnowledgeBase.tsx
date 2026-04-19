import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'

const KnowledgeBaseAdmin = () => {
    const { getAnswers, removeKeywordFromAnswer, addKeywordToAnswer, getAnswerKeywords, createKeyword, deleteAnswer, updateAnswer, createAnswer, deleteKeyword, getDocumentsList, updateKeyword, getKeywords, updateDocument, deleteDocument, createDocument, getCategories, updateCategory, deleteCategory, createCategory } = useApi()

    const [answers, setAnswers] = useState<{ pk_answer: string; text: string; audio: string | null; fk_category: string }[]>([])
    const [documents, setDocuments] = useState<{ pk_documents: string; name: string; link: string | null }[]>([])
    const [modal, setModal] = useState<{ type: string; mode: 'add' | 'edit'; data?: any } | null>(null)
    const [categories, setCategories] = useState<{ pk_category: string; name: string }[]>([])
    const [keywords, setKeywords] = useState<{ pk_keywords: string; word: string }[]>([])
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [keywordSort, setKeywordSort] = useState<'asc' | 'desc'>('asc')
    const [activeTab, setActiveTab] = useState('categories')
    const [keywordSearch, setKeywordSearch] = useState('')
    const [keywordPage, setKeywordPage] = useState(1)
    const [error, setError] = useState('')
    const [allKeywords, setAllKeywords] = useState<{ pk_keywords: string; word: string }[]>([])
    const [answerKeywordsMap, setAnswerKeywordsMap] = useState<Record<string, string[]>>({})
    const [modalSelectedKeywords, setModalSelectedKeywords] = useState<string[]>([])

    const keywordsPerPage = 15
    const filteredKeywords = keywords.filter(kw => kw.word.toLowerCase().includes(keywordSearch.toLowerCase())).sort((a, b) => keywordSort === 'asc' ? a.word.localeCompare(b.word) : b.word.localeCompare(a.word))
    const paginatedKeywords = filteredKeywords.slice((keywordPage - 1) * keywordsPerPage, keywordPage * keywordsPerPage)
    const totalPages = Math.ceil(filteredKeywords.length / keywordsPerPage)

    const loadKeywords = () => getKeywords(setError, setKeywords)
    const loadCategories = () => getCategories(setError, setCategories)
    const loadDocuments = () => getDocumentsList(setError, setDocuments)
    const loadAllKeywords = () => { getKeywords(setError, setAllKeywords) }
    const handleOpenAnswerModal = (mode: 'add' | 'edit', data?: any) => {
        if (mode === 'edit' && data?.pk_answer) {
            getAnswerKeywords(data.pk_answer, setError, (keywords) => {
                const keywordIds = keywords.map((kw: any) => kw.pk_keywords || kw.fk_keywords)
                setModalSelectedKeywords(keywordIds)
                setModal({ type: 'answer', mode, data })
            })
        } else {
            setModalSelectedKeywords([])
            setModal({ type: 'answer', mode, data })
        }
    }
    const loadAnswers = () => getAnswers(setError, setAnswers, selectedCategory)
    const handleDeleteAnswer = (id: string) => { if (window.confirm('Удалить ответ?')) deleteAnswer(id, setError, loadAnswers) }
    const handleDeleteDocument = (id: string) => { if (window.confirm('Удалить документ?')) deleteDocument(id, setError, loadDocuments) }
    const handleDeleteKeyword = (id: string) => { if (window.confirm('Удалить ключевое слово?')) deleteKeyword(id, setError, loadKeywords) }
    const handleDeleteCategory = (id: string) => { if (window.confirm('Удалить категорию? Все ответы в ней тоже будут удалены!')) { deleteCategory(id, setError, loadCategories) } }
    const handleSaveKeyword = (word: string, id?: string) => { id ? updateKeyword(id, word, setError, () => { loadKeywords(); setModal(null) }) : createKeyword(word, setError, () => { loadKeywords(); setModal(null) }) }
    const handleSaveCategory = (name: string, id?: string) => { id ? updateCategory(id, name, setError, () => { loadCategories(); setModal(null) }) : createCategory(name, setError, () => { loadCategories(); setModal(null) }) }
    const handleSaveDocument = (data: { name: string; link?: string }, id?: string) => { id ? updateDocument(id, data, setError, () => { loadDocuments(); setModal(null) }) : createDocument(data, setError, () => { loadDocuments(); setModal(null) }) }
    const handleSaveAnswer = (data: { text: string; fk_category: string; audio?: string }, keywordIds: string[], id?: string) => { id ? updateAnswer(id, data, setError, () => { syncKeywords(id, keywordIds); loadAnswers(); setModal(null) }) : createAnswer(data, setError, () => { loadAnswers(); setModal(null) }) }
    const syncKeywords = async (answerId: string, selectedKeywordIds: string[]) => {
        const currentKeywords = answerKeywordsMap[answerId] || []
        const toAdd = selectedKeywordIds.filter(id => !currentKeywords.includes(id))
        const toRemove = currentKeywords.filter(id => !selectedKeywordIds.includes(id))
        for (const kwId of toAdd) { await new Promise(resolve => { addKeywordToAnswer(answerId, kwId, setError, () => resolve) }) }
        for (const kwId of toRemove) { await new Promise(resolve => { removeKeywordFromAnswer(answerId, kwId, setError, () => resolve) }) }
        setAnswerKeywordsMap(prev => ({ ...prev, [answerId]: selectedKeywordIds }))
    }

    useEffect(() => { if (activeTab === 'keywords') loadKeywords(); if (activeTab === 'documents') loadDocuments() }, [activeTab])
    useEffect(() => setKeywordPage(1), [keywordSearch, keywordSort])
    useEffect(() => { loadAnswers() }, [selectedCategory])
    useEffect(() => { loadAllKeywords() }, [])
    useEffect(() => { loadCategories() }, [])

    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="База знаний" />
                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #ddd', paddingBottom: '10px' }}>
                    <button className={`btn ${activeTab === 'categories' ? 'btn-primary' : ''}`} onClick={() => setActiveTab('categories')}>📂 Категории</button>
                    <button className={`btn ${activeTab === 'answers' ? 'btn-primary' : ''}`} onClick={() => setActiveTab('answers')}>💬 Ответы</button>
                    <button className={`btn ${activeTab === 'documents' ? 'btn-primary' : ''}`} onClick={() => setActiveTab('documents')}>📎 Документы</button>
                    <button className={`btn ${activeTab === 'keywords' ? 'btn-primary' : ''}`} onClick={() => setActiveTab('keywords')}>🔑 Ключевые слова</button>
                </div>
                {error && <div className="error">{error}</div>}
                {activeTab === 'categories' && (
                    <div className="card">
                        <div className="card-header">
                            <h2>Категории вопросов</h2>
                            <button className="btn btn-success" onClick={() => setModal({ type: 'category', mode: 'add' })}>+ Добавить категорию</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
                            {categories.map(cat => (
                                <div key={cat.pk_category} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px', background: '#fafafa' }}>
                                    <strong>{cat.name}</strong>
                                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                                        <button className="btn btn-warning" onClick={() => setModal({ type: 'category', mode: 'edit', data: cat })}>Редактировать</button>
                                        <button className="btn btn-danger" onClick={() => handleDeleteCategory(cat.pk_category)}>Удалить</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {activeTab === 'answers' && (
                    <div className="card">
                        <div className="card-header">
                            <h2>Ответы</h2>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <select value={selectedCategory || ''} onChange={e => setSelectedCategory(e.target.value || null)} style={{ padding: '8px', borderRadius: '4px' }}>
                                    <option value="">Все категории</option>
                                    {categories.map(cat => <option key={cat.pk_category} value={cat.pk_category}>{cat.name}</option>)}
                                </select>
                                <button className="btn btn-success" onClick={() => handleOpenAnswerModal('add', { fk_category: selectedCategory || '' })}>+ Добавить ответ</button>
                            </div>
                        </div>
                        <div className="knowledge-base">
                            {answers.map(ans => {
                                const keywordIds = answerKeywordsMap[ans.pk_answer] || []
                                const attachedKeywords = allKeywords.filter(kw => keywordIds.includes(kw.pk_keywords))
                                return (
                                    <div key={ans.pk_answer} className="faq-item" style={{ marginBottom: '15px', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                                        <strong>Ответ:</strong>
                                        <p>{ans.text}</p>
                                        {ans.audio && <small>🎵 Аудио: {ans.audio}</small>}
                                        {attachedKeywords.length > 0 && (
                                            <div style={{ marginTop: '8px' }}>
                                                <small>🔑 Ключевые слова: </small>
                                                {attachedKeywords.map(kw => (
                                                    <span key={kw.pk_keywords} style={{
                                                        display: 'inline-block',
                                                        background: '#e9ecef',
                                                        padding: '2px 8px',
                                                        margin: '2px 4px 2px 0',
                                                        borderRadius: '12px',
                                                        fontSize: '0.8rem'
                                                    }}>
                                                        {kw.word}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                        <div style={{ marginTop: '8px' }}>
                                            <button className="btn btn-warning" style={{ marginRight: '5px' }} onClick={() => handleOpenAnswerModal('edit', ans)}>Редактировать</button>
                                            <button className="btn btn-danger" onClick={() => handleDeleteAnswer(ans.pk_answer)}>Удалить</button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
                {activeTab === 'documents' && (
                    <div className="card">
                        <div className="card-header">
                            <h2>Документы</h2>
                            <button className="btn btn-success" onClick={() => setModal({ type: 'document', mode: 'add' })}>+ Добавить документ</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                            {documents.map(doc => (
                                <div key={doc.pk_documents} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px' }}>
                                    <strong>{doc.name}</strong>
                                    {doc.link && <div><a href={doc.link} target="_blank" rel="noopener noreferrer">Ссылка</a></div>}
                                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                                        <button className="btn btn-warning" onClick={() => setModal({ type: 'document', mode: 'edit', data: doc })}>Ред.</button>
                                        <button className="btn btn-danger" onClick={() => handleDeleteDocument(doc.pk_documents)}>Уд.</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {activeTab === 'keywords' && (
                    <div className="card">
                        <div className="card-header">
                            <h2>Ключевые слова</h2>
                            <button className="btn btn-success" onClick={() => setModal({ type: 'keyword', mode: 'add' })}>
                                + Добавить слово
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                            <input type="text" placeholder="🔍 Поиск по слову..." value={keywordSearch} onChange={e => setKeywordSearch(e.target.value)} style={{ flex: 1, padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }} />
                            <select value={keywordSort} onChange={e => setKeywordSort(e.target.value as 'asc' | 'desc')} style={{ padding: '8px', borderRadius: '4px' }} >
                                <option value="asc">А → Я</option>
                                <option value="desc">Я → А</option>
                            </select>
                        </div>
                        <table>
                            <thead><tr><th>Слово</th><th style={{ width: '120px' }}>Действия</th></tr></thead>
                            <tbody>
                                {paginatedKeywords.map(kw => (
                                    <tr key={kw.pk_keywords}>
                                        <td>{kw.word}</td>
                                        <td>
                                            <button className="btn btn-warning" style={{ marginRight: '5px' }} onClick={() => setModal({ type: 'keyword', mode: 'edit', data: kw })}>✏️</button>
                                            <button className="btn btn-danger" onClick={() => handleDeleteKeyword(kw.pk_keywords)}>🗑️</button>
                                        </td>
                                    </tr>
                                ))}
                                {paginatedKeywords.length === 0 && (
                                    <tr><td colSpan={2} style={{ textAlign: 'center', color: '#666' }}>Нет ключевых слов</td></tr>
                                )}
                            </tbody>
                        </table>
                        {totalPages > 1 && (
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
                                <button className="btn" disabled={keywordPage === 1} onClick={() => setKeywordPage(p => p - 1)}>←</button>
                                <span>Страница {keywordPage} из {totalPages}</span>
                                <button className="btn" disabled={keywordPage === totalPages} onClick={() => setKeywordPage(p => p + 1)}>→</button>
                            </div>
                        )}
                    </div>
                )}
                {modal && (
                    <Modal
                        type={modal.type}
                        mode={modal.mode}
                        data={modal.data}
                        categories={categories}
                        allKeywords={allKeywords}
                        selectedKeywords={modalSelectedKeywords}
                        onSave={(data: any, keywordIds?: string[]) => {
                            if (modal.type === 'category') handleSaveCategory(data.name, modal.data?.pk_category)
                            else if (modal.type === 'answer') handleSaveAnswer(data, keywordIds || [], modal.data?.pk_answer)
                            else if (modal.type === 'document') handleSaveDocument(data, modal.data?.pk_documents)
                            else if (modal.type === 'keyword') handleSaveKeyword(data.word, modal.data?.pk_keywords)
                        }}
                        onCancel={() => setModal(null)}
                        error={error}
                    />
                )}
            </div>
        </div>
    )
}

const Modal = ({ type, mode, data, categories, allKeywords, selectedKeywords, onSave, onCancel, error }: any) => {
    const [name, setName] = useState(data?.name || '')
    const [text, setText] = useState(data?.text || '')
    const [link, setLink] = useState(data?.link || '')
    const [word, setWord] = useState(data?.word || '')
    const [keywordSearchTerm, setKeywordSearchTerm] = useState('')
    const [fk_category_id, setFkCategory] = useState(data?.fk_category_id || '')
    const [selectedKeywordIds, setSelectedKeywordIds] = useState<string[]>(selectedKeywords || [])
    const filteredKeywords = allKeywords?.filter((kw: any) => kw.word.toLowerCase().includes(keywordSearchTerm.toLowerCase())) || []
    const handleKeywordToggle = (keywordId: string) => { setSelectedKeywordIds(prev => prev.includes(keywordId) ? prev.filter(id => id !== keywordId) : [...prev, keywordId]) }
    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault()
        if (type === 'category') onSave({ name })
        else if (type === 'answer') onSave({ text, fk_category_id }, selectedKeywordIds)
        else if (type === 'document') onSave({ name, link })
        else if (type === 'keyword') onSave({ word })
    }
    useEffect(() => { if (data?.fk_category_id) setFkCategory(data.fk_category_id) }, [data])
    useEffect(() => {
        if (data) {
            setName(data.name || '')
            setText(data.text || '')
            setLink(data.link || '')
            setWord(data.word || '')
            setFkCategory(data.fk_category_id || '')
        }
    }, [data])

    let title = ''
    let formContent = null
    if (type === 'category') {
        title = `${mode === 'add' ? 'Добавление' : 'Редактирование'} категории`
        formContent = <div className="form-group"><label>Название</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
    } else if (type === 'answer') {
        title = `${mode === 'add' ? 'Добавление' : 'Редактирование'} ответа`
        formContent = (
            <>
                <div className="form-group">
                    <label>Текст ответа</label>
                    <textarea rows={5} value={text} onChange={e => setText(e.target.value)} required />
                </div>
                <div className="form-group">
                    <label>Категория</label>
                    <select value={fk_category_id} onChange={e => setFkCategory(e.target.value)} required>
                        <option value="">Выберите категорию</option>
                        {categories.map((cat: any) => (
                            <option key={cat.pk_category} value={cat.pk_category}>{cat.name}</option>
                        ))}
                    </select>
                </div>
                <div className="form-group">
                    <label>Ключевые слова</label>
                    <input
                        type="text"
                        placeholder="🔍 Поиск по ключевым словам..."
                        value={keywordSearchTerm}
                        onChange={e => setKeywordSearchTerm(e.target.value)}
                        style={{ marginBottom: '10px', width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    />
                    <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '4px', padding: '8px' }}>
                        {filteredKeywords.length === 0 ? (
                            <p style={{ color: '#666', textAlign: 'center' }}>Нет ключевых слов</p>
                        ) : (
                            filteredKeywords.map((kw: any) => (
                                <label key={kw.pk_keywords} style={{ display: 'block', marginBottom: '5px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={selectedKeywordIds.includes(kw.pk_keywords)}
                                        onChange={() => handleKeywordToggle(kw.pk_keywords)}
                                        style={{ marginRight: '8px' }}
                                    />
                                    {kw.word}
                                </label>
                            ))
                        )}
                    </div>
                    <small style={{ color: '#666' }}>Выбрано: {selectedKeywordIds.length}</small>
                </div>
            </>
        )
    } else if (type === 'document') {
        title = `${mode === 'add' ? 'Добавление' : 'Редактирование'} документа`
        formContent = (
            <>
                <div className="form-group"><label>Название</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
                <div className="form-group"><label>Ссылка (URL)</label><input value={link} onChange={e => setLink(e.target.value)} /></div>
            </>
        )
    } else if (type === 'keyword') {
        title = `${mode === 'add' ? 'Добавление' : 'Редактирование'} ключевого слова`
        formContent = <div className="form-group"><label>Слово</label><input value={word} onChange={e => setWord(e.target.value)} required /></div>
    }

    return (
        <div className="modal-overlay" >
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <h3>{title}</h3>
                <form onSubmit={handleSubmit}>
                    {formContent}
                    {error && <div className="error">{error}</div>}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                        <button type="submit" className="btn btn-success">Сохранить</button>
                        <button type="button" className="btn" onClick={onCancel}>Отмена</button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default KnowledgeBaseAdmin
