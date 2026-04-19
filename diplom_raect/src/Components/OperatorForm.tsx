import { useState } from "react"
import type { operator } from "./JS"

export const OperatorForm = ({ mode, operators, onSubmit, onCancel, error, setError }: {
    mode: 'add' | 'edit',
    operators?: operator,
    onSubmit: (data: any) => void,
    onCancel: () => void,
    error?: string,
    setError: (err:string) => void
}) => {
    const [formData, setFormData] = useState({
        firstname: operators?.firstname || '',
        lastname: operators?.lastname || '',
        middlename: operators?.middlename || '',
        login: operators?.login || '',
        password: '',
    })

    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault()
        if (!formData.firstname.trim() || !formData.middlename.trim() || !formData.lastname.trim() || !formData.login.trim()) {
            setError('Заполните все обязательные поля')
            return
        }
        if (mode === 'add' && !formData.password.trim()) {
            setError('Пароль обязателен')
            return
        }
        if (mode === 'edit' && formData.password.trim() && formData.password.length < 3) {
            setError('Пароль должен содержать не менее 3 символов')
            return
        }
        onSubmit(formData)
    }
    return (
        <div className="modal-overlay">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h3>{mode === 'add' ? 'Добавление оператора' : 'Редактирование оператора'}</h3>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Фамилия *</label>
                        <input type="text" value={formData.lastname} onChange={(e) => setFormData({ ...formData, lastname: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Имя *</label>
                        <input type="text" value={formData.firstname} onChange={(e) => setFormData({ ...formData, firstname: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Отчество *</label>
                        <input type="text" value={formData.middlename} onChange={(e) => setFormData({ ...formData, middlename: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Логин *</label>
                        <input type="text" value={formData.login} onChange={(e) => setFormData({ ...formData, login: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>{mode === 'add' ? 'Пароль *' : 'Новый пароль (оставьте пустым, чтобы не менять)'}</label>
                        <input type="text" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required={mode === 'add'} />
                    </div>
                    {error && <div className="error form-group">{error}</div>}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                        <button type="submit" className="btn btn-success">{mode === 'add' ? 'Добавить' : 'Сохранить'}</button>
                        <button type="button" className="btn" onClick={onCancel}>Отмена</button>
                    </div>
                </form>
            </div>
        </div>
    )
}