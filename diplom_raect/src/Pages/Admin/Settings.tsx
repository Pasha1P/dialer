import { useEffect, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AutoDismissError } from '../../Components/AutoDismissError';

const Settings = () => {
    const [settings, setSettings] = useState({ voice: '', device: '', transfer_phrases: '' })
    const [voiceOptions, setVoiceOptions] = useState([''])
    const [deviceOptions, setDeviceOptions] = useState([''])
    const [err, setErr] = useState('')
    const { getBotSettings, updateBotSettings, getVoiceOptions, getDeviceOptions } = useApi()
    useEffect(() => {
        getBotSettings(setErr, (data) => { setSettings({ voice: data.voice || '', device: data.device || '', transfer_phrases: data.transfer_phrases || '' }) })
        getVoiceOptions(setErr, setVoiceOptions)
        getDeviceOptions(setErr, setDeviceOptions)
    }, [])
    AutoDismissError(err, setErr)
    const handleSave = () => { updateBotSettings(settings, setErr, () => alert('Настройки сохранены')) }

    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Настройки системы" />
                <div className="card">
                    <h2>Основные настройки</h2>
                    <div className="form-group">
                        <label>Голос бота</label>
                        <select value={settings.voice} onChange={e => setSettings({ ...settings, voice: e.target.value })}>
                            {voiceOptions.length === 0 ? (
                                <option>Загрузка...</option>
                            ) : (
                                voiceOptions.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))
                            )}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Устройство обработки голоса</label>
                        <select value={settings.device} onChange={e => setSettings({ ...settings, device: e.target.value })}>
                            {deviceOptions.length === 0 ? (<option>Загрузка...</option>) : (deviceOptions.map(opt => (<option key={opt} value={opt}>{opt}</option>)))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Фразы для переключения на оператора</label>
                        <textarea rows={3} value={settings.transfer_phrases} onChange={e => setSettings({ ...settings, transfer_phrases: e.target.value })} />
                    </div>
                    <button className="btn btn-success" onClick={handleSave}>Сохранить настройки</button>
                    {err && <div className="error">{err}</div>}
                </div>
            </div>
        </div>
    );
};

export default Settings;