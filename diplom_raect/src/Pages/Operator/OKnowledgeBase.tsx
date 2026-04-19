import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AutoDismissError } from '../../Components/AutoDismissError'

const KnowledgeBaseOperator = () => {
    const { getAnswers } = useApi()
    const [err, setErr] = useState('')
    const [search, setSearch] = useState('')
    const [answers, setAnswers] = useState<any[]>([])

    AutoDismissError(err, setErr)

    useEffect(() => { getAnswers(setErr, setAnswers) }, [])

    const filtered = answers.filter(a => a.text?.toLowerCase().includes(search.toLowerCase()))

    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="База знаний" />
                <div className="card">
                    <input type="text" className="search-box" placeholder="🔍 Поиск в базе знаний..." value={search} onChange={e => setSearch(e.target.value)} />
                    <ul className="list-group">
                        {filtered.map(answer => (
                            <li key={answer.pk_answer} className="list-group-item">
                                {answer.text}
                                {answer.audio && <audio controls src={answer.audio} />}
                            </li>
                        ))}
                    </ul>
                </div>
                {err && <div className="error">{err}</div>}
            </div>
        </div>
    )
}

export default KnowledgeBaseOperator
