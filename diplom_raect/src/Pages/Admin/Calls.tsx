import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'

const Calls = () => {
    const [calls, setCalls] = useState<any[]>([])
    const [filter, setFilter] = useState('today')
    const [error, setError] = useState('')
    const { getCalls } = useApi()

    useEffect(() => { getCalls(filter, setError, setCalls) }, [filter])

    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="История звонков" />
                <div className="card">
                    <div className="card-header">
                        <h2>История обращений</h2>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button className="btn" style={{ background: filter === 'today' ? '#3498db' : '#e0e0e0', color: filter === 'today' ? 'white' : 'black' }} onClick={() => setFilter('today')}>Сегодня</button>
                            <button className="btn" style={{ background: filter === 'week' ? '#3498db' : '#e0e0e0', color: filter === 'week' ? 'white' : 'black' }} onClick={() => setFilter('week')}>Неделя</button>
                            <button className="btn" style={{ background: filter === 'month' ? '#3498db' : '#e0e0e0', color: filter === 'month' ? 'white' : 'black' }} onClick={() => setFilter('month')}>Месяц</button>
                        </div>
                    </div>
                    <table>
                        <thead>
                            <tr><th>Время</th><th>Номер</th><th>Длит.</th><th>Результат</th><th>Оценка</th><th>Действия</th></tr>
                        </thead>
                        <tbody>
                            {calls.map(call => (
                                <tr key={call.id}>
                                    <td>{call.time}</td><td>{call.phone}</td><td>{call.duration}</td><td>{call.result}</td>
                                    <td>{'⭐'.repeat(call.rating)}</td>
                                    <td><button className="btn btn-primary">Просмотр</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {error && <div className="error">{error}</div>}
            </div>
        </div>
    )
}

export default Calls