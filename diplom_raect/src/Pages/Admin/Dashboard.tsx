import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AutoDismissError } from '../../Components/AutoDismissError'

const Dashboard = () => {
    const [stats, setStats] = useState({ total_calls_today: 0, bot_handled: 0, transferred: 0, avg_rating: 0 })
    const [err, setErr] = useState('')
    const { getAdminDashboardStats } = useApi()
    AutoDismissError(err, setErr)
    useEffect(() => { getAdminDashboardStats(setErr, setStats) }, [])
    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Панель администратора" />
                <div className="stats-cards">
                    <div className="stat-card2">
                        <h3>Всего звонков сегодня</h3>
                        <div className="value">{stats.total_calls_today}</div>
                    </div>
                    <div className="stat-card2">
                        <h3>Обработано ботом</h3>
                        <div className="value">{stats.bot_handled} <small>({stats.total_calls_today ? Math.round(stats.bot_handled / stats.total_calls_today * 100) : 0}%)</small></div>
                    </div>
                    <div className="stat-card2">
                        <h3>Передано оператору</h3>
                        <div className="value">{stats.transferred} <small>({stats.total_calls_today ? Math.round(stats.transferred / stats.total_calls_today * 100) : 0}%)</small></div>
                    </div>
                    <div className="stat-card2">
                        <h3>Средняя оценка</h3>
                        <div className="value">{stats.avg_rating}/5</div>
                    </div>
                </div>
                {err && <div className="error">{err}</div>}
            </div>
        </div>
    )
}

export default Dashboard
