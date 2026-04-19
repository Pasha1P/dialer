import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../Components/Logo'
import { useApi } from '../Components/JS'
import { AuthContext } from '../App'
import { AutoDismissError } from '../Components/AutoDismissError'

function Login() {
    const [formData, setFormData] = useState({ login: '', password: '', is_admin: '0' })
    const [err, setErr] = useState({ type: '', text: '' })
    const { user } = useContext(AuthContext)
    const { autorization } = useApi()
    const navigate = useNavigate()
    const setError=(string:string)=>{setErr({ type: '', text: string })}
    AutoDismissError(err.text, setError)

    useEffect(() => {
        document.body.classList.add('body')
        return () => document.body.classList.remove('body')
    })

    useEffect(() => {
        if (user.is_admin == '1') navigate("/admin")
        if (user.is_admin == '0') navigate("/operator")
    }, [user])

    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault()
        autorization(formData, setErr)
    }

    return (
        <div className="login-container">
            <Logo />
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Логин</label>
                    <input type="text" value={formData.login} onChange={(e) => setFormData({ ...formData, login: e.target.value })} required />
                </div>
                <div className="form-group">
                    <label>Пароль</label>
                    <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
                </div>
                <div className="form-group">
                    <label>Роль</label>
                    <select value={formData.is_admin} onChange={(e) => setFormData({ ...formData, is_admin: e.target.value })}>
                        <option value="0">Оператор</option>
                        <option value="1">Администратор</option>
                    </select>
                </div>
                {err.type != '' && <div className="error form-group">{err.text}</div>}
                <button type="submit" className="btn2">Войти</button>
            </form>
        </div>
    )
}

export default Login
