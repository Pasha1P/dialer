import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AutoDismissError } from '../../Components/AutoDismissError'

const PersonalStats = () => {
    const [stats, setStats] = useState({ calls_taken: 0, avg_rating: 0, avg_duration: 0, resolved: 0 })
    const [err, setErr] = useState('')
    const { operator_stats } = useApi()
    const fetch_operator_stats = () => { operator_stats(setErr, setStats) }
    useEffect(() => { fetch_operator_stats() }, [])
    AutoDismissError(err, setErr)
    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Личная статистика" />
                <div className="stats-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div className="stat-card primary">
                        <div className="stat-label" style={{ color: '#666' }}>Принято звонков</div>
                        <div className="stat-value" style={{ fontSize: '2rem', fontWeight: 'bold', margin: '10px 0' }}>{stats.calls_taken}</div>
                    </div>
                    <div className="stat-card success">
                        <div className="stat-label">Средняя оценка</div>
                        <div className="stat-value">{stats.avg_rating}/5</div>
                    </div>
                    <div className="stat-card info">
                        <div className="stat-label">Среднее время</div>
                        <div className="stat-value">
                            {stats.avg_duration ? `${Math.floor(stats.avg_duration / 60)}:${String(stats.avg_duration % 60).padStart(2, '0')}` : '0:00'}
                        </div>
                    </div>
                    <div className="stat-card secondary">
                        <div className="stat-label">Решено вопросов</div>
                        <div className="stat-value">{stats.resolved}</div>
                    </div>
                </div>
                <div className="card">
                    <h3>Последние обращения</h3>
                    <p style={{ color: '#666', marginTop: '10px' }}>Здесь будет отображаться история ваших последних консультаций...</p>
                </div>
                {err && <div className="error">{err}</div>}
            </div>
        </div>
    )
}

export default PersonalStats
