import { useContext } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { AuthContext } from '../App'

function Logo() {
    const navigate = useNavigate()
    const location = useLocation()
    const { user } = useContext(AuthContext)
    const isAdmin = user?.is_admin == '1'
    const path = location.pathname
    const isActive = (menuPath: string) => { return path === menuPath || path.startsWith(menuPath + '/') }
    const handleNavigate = (targetPath: string) => { navigate(targetPath) }
    if (path === '/login') {
        return (
            <div className="logo">
                <h1>📞 CallCenter AI</h1>
                <p>Система автоматической обработки звонков</p>
            </div>
        )
    }
    if (isAdmin) {
        const menuItems = [
            { path: '/admin/dashboard', label: 'Дашборд', icon: '📊' },
            { path: '/admin/calls', label: 'Звонки', icon: '📞' },
            { path: '/admin/knowledgeBase', label: 'База знаний', icon: '📚' },
            { path: '/admin/analytics', label: 'Аналитика', icon: '📈' },
            { path: '/admin/management', label: 'Управление персоналом', icon: '👥' },
            { path: '/admin/settings', label: 'Настройки', icon: '⚙️' },
        ]
        return (
            <div className="sidebar">
                <div className="logo">
                    <h1>Бот Приемной Комиссии</h1>
                </div>
                <ul className="nav-links">
                    {menuItems.map((item) => (
                        <li key={item.path} className={isActive(item.path) ? 'active' : ''} onClick={(e) => {e.preventDefault(); handleNavigate(item.path)}}>
                            <a href="">
                                <i>{item.icon}</i> {item.label}
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        )
    }
    const menuItems = [
        { path: '/operator/operatorPanel', label: 'Панель оператора', icon: '📊' },
        { path: '/operator/knowledgeBase', label: 'База знаний', icon: '📚' },
        { path: '/operator/personalStats', label: 'Личная статистика', icon: '📈' },
    ]
    return (
        <div className="sidebar">
            <div className="logo">
                <h1>Приемная комиссия</h1>
            </div>
            <ul className="nav-links">
                {menuItems.map((item) => (
                    <li key={item.path} className={isActive(item.path) ? 'active' : ''} onClick={() => handleNavigate(item.path)}>
                        <i>{item.icon}</i> {item.label}
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default Logo