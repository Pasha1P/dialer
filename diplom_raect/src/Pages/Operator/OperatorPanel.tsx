import Header from '../../Components/Header'
import Logo from '../../Components/Logo'

const OperatorPanel = () => {
    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Панель оператора приемной комиссии" />
                <div className="call-card">
                    <div className="call-header">
                        <div className="call-status">
                            <div className="status-badge status-active">🔴 В РАБОТЕ</div>
                            <div style={{ fontFamily: 'monospace', marginLeft: '10px' }}>00:02:15</div>
                        </div>
                        <div style={{ fontWeight: 'bold' }}>📞 +7 (915) 123-45-67</div>
                    </div>
                    <div style={{ background: 'white', borderRadius: '6px', padding: '10px', margin: '10px 0' }}>
                        <p style={{ color: '#3498db', margin: '5px 0' }}><strong>БОТ:</strong> "Расскажите о проходных баллах на..."</p>
                        <p style={{ color: '#2c3e50', margin: '5px 0' }}><strong>АБИТУРИЕНТ:</strong> "Информационные системы"</p>
                        <p style={{ color: '#3498db', margin: '5px 0' }}><strong>БОТ:</strong> "На 2024 год проходной балл 4.8..."</p>
                        <p style={{ color: '#2c3e50', margin: '5px 0' }}><strong>АБИТУРИЕНТ:</strong> "А что нужно для поступления?"</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                        <button className="btn btn-success">📞 Взять звонок</button>
                        <button className="btn btn-warning">💡 Отправить подсказку</button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default OperatorPanel