import { OperatorForm } from '../../Components/OperatorForm'
import { useApi, type operator } from '../../Components/JS'
import { useContext, useEffect, useState } from 'react'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AuthContext } from '../../App'
import { AutoDismissError } from '../../Components/AutoDismissError'


const Management = () => {
    const [modal, setModal] = useState<{ mode: 'add' | 'edit'; operator?: operator } | null>(null)
    const [operators, setOperators] = useState<operator[]>([])
    const { usrId, usrAdd, usr, usrDel } = useApi()
    const { user } = useContext(AuthContext)
    const [err, setErr] = useState('')
    const fetchOperators = () => usr(setErr, setOperators)
    const deleteOperator = (id: string) => { if (window.confirm('Удалить оператора?')) usrDel(setErr, fetchOperators, id) }
    const handleAdd = (formData: any) => {
        const payload = {
            firstname: formData.firstname.trim(),
            lastname: formData.lastname.trim(),
            middlename: formData.middlename.trim(),
            login: formData.login.trim(),
            password: formData.password,
            is_admin: 0,
        }
        usrAdd(payload, setErr, setModal, fetchOperators)
    }
    const handleUpdate = (formData: any) => {
        if (!modal?.operator) {
            setErr('Ошибка при обновлении не отправлен оператор')
            return
        }
        const payload: any = {
            firstname: formData.firstname.trim(),
            lastname: formData.lastname.trim(),
            middlename: formData.middlename.trim(),
            login: formData.login.trim(),
        }
        if (formData.password.trim()) payload.password = formData.password.trim()
        usrId(modal, payload, setErr, setModal, fetchOperators)
    }
    AutoDismissError(err, setErr)
    useEffect(() => { fetchOperators() }, [])
    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Управление операторами" />
                <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2>Список операторов</h2>
                        <button className="btn btn-success" onClick={() => setModal({ mode: 'add' })}>+ Добавить оператора</button>
                    </div>
                    {!modal && err && <div className="error" style={{ marginBottom: '15px' }}>{err}</div>}
                    <div className="operators-columns">
                        <div className="column">
                            <div className="column-header">ФИО</div>
                            {operators.map(op => (
                                <div key={op.pk_user} className="column-row">
                                    {`${op.lastname} ${op.firstname} ${op.middlename}`}
                                </div>
                            ))}
                            {operators.length === 0 && <div className="column-row">—</div>}
                        </div>
                        <div className="column">
                            <div className="column-header">Логин</div>
                            {operators.map(op => (
                                <div key={op.pk_user} className="column-row">
                                    {op.login}
                                </div>
                            ))}
                            {operators.length === 0 && <div className="column-row">—</div>}
                        </div>
                        <div className="column">
                            <div className="column-header">Действия</div>
                            {operators.map(op => (
                                <div key={op.pk_user} className="column-row">
                                    <button className="btn btn-warning" style={{ marginRight: '5px' }} onClick={() => setModal({ mode: 'edit', operator: op })}>Редактировать</button>
                                    {user?.pk_user !== op.pk_user && (<button className="btn btn-danger" onClick={() => deleteOperator(op.pk_user)}>Удалить</button>)}
                                </div>
                            ))}
                            {operators.length === 0 && <div className="column-row">—</div>}
                        </div>
                    </div>
                </div>
                {modal && (<OperatorForm mode={modal.mode} operators={modal.operator} onSubmit={modal.mode === 'add' ? handleAdd : handleUpdate} onCancel={() => setModal(null)} error={err} setError={setErr} />)}
            </div>
        </div>
    )
}

export default Management