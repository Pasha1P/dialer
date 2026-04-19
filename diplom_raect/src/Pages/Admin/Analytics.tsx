import { useEffect, useRef, useState } from 'react'
import { useApi } from '../../Components/JS'
import Header from '../../Components/Header'
import Logo from '../../Components/Logo'
import { AutoDismissError } from '../../Components/AutoDismissError'
function useElementSize(ref: React.RefObject<HTMLElement | null>) {
    const [size, setSize] = useState({ width: 0, height: 0 })
    useEffect(() => {
        if (!ref?.current) return
        const observer = new ResizeObserver(entries => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect
                setSize({ width, height })
            }
        })
        observer.observe(ref.current);
        return () => observer.disconnect()
    }, [ref])
    return size
}
const Analytics = () => {
    const [problems, setProblems] = useState<any[]>([])
    const [topQuestions, setTopQuestions] = useState<{ question: string; count: number; percentage: number }[]>([])
    const [err, setErr] = useState('')
    const [hourlyData, setHourlyData] = useState<number[]>(new Array(24).fill(0))
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const { width: containerWidth } = useElementSize(containerRef)
    const { getProblems, getTopQuestions, getCallsByHour } = useApi()
    AutoDismissError(err, setErr)
    useEffect(() => {
        getProblems(setErr, setProblems)
        getTopQuestions(setErr, setTopQuestions)
        getCallsByHour(setErr, setHourlyData)
    }, [])
    const hasData = Math.max(...hourlyData, 0) > 0
    const drawChart = (canvas: HTMLCanvasElement, data: number[]) => {
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        const maxVal = Math.max(...data, 0)
        if (maxVal === 0) return
        const barWidth = (canvas.width - 30) / 24
        for (let i = 0; i < 24; i++) {
            const barHeight = (data[i] / maxVal) * (canvas.height - 40)
            ctx.fillStyle = '#3498db'
            ctx.fillRect(20 + i * barWidth, canvas.height - 20 - barHeight, barWidth - 2, barHeight)
            if (i % 2 === 0) {
                ctx.fillStyle = '#333'
                ctx.font = `max(10px, ${canvas.width / 80}px) sans-serif`
                ctx.fillText(`${i}:00`, 20 + i * barWidth, canvas.height - 5)
            }
        }
        ctx.fillStyle = '#333'
        ctx.font = `max(10px, ${canvas.width / 80}px) sans-serif`
        ctx.fillText('0', 5, canvas.height - 20)
        ctx.fillText(`${Math.round(maxVal)}`, 5, 15)
    }
    useEffect(() => {
        if (!hasData) return
        if (!containerRef.current) return
        const newWidth = Math.min(containerRef.current.clientWidth, 1200)
        const newHeight = newWidth * 0.5
        if (canvasRef.current) {
            canvasRef.current.width = newWidth
            canvasRef.current.height = newHeight
            drawChart(canvasRef.current, hourlyData)
        }
    }, [containerWidth, hourlyData, hasData])
    return (
        <div className="admin-container">
            <Logo />
            <div className="main-content">
                <Header header="Аналитика работы системы" />
                <div className="card">
                    <h3>📊 Распределение звонков по времени суток</h3>
                    <div ref={containerRef} style={{ width: '100%' }}>
                        {hasData ? (<canvas ref={canvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />) : (<div className='canvas-err'>📭 Нет данных за выбранный период</div>)}
                    </div>
                </div>
                <div className="cards">
                    <div className="card">
                        <h3>⚠️ Проблемные сценарии</h3>
                        <ul>
                            {problems.length === 0 ? (<div>Нет данных</div>) : (problems.map(p => (<li key={p.pk_problem_intent}>                                        {p.intent_name} - {p.transfer_rate}% передаются оператору                                    </li>)))}
                        </ul>
                    </div>
                    <div className="card">
                        <h3>🎯 Топ-5 самых частых вопросов</h3>
                        <ol>
                            {topQuestions.length === 0 ? (<div>Нет данных</div>) : (topQuestions.map((q, idx) => (<li key={idx}>{q.question} ({q.percentage}%)</li>)))}
                        </ol>
                    </div>
                </div>
                {err && <div className="error">{err}</div>}
            </div>
        </div>
    )
}

export default Analytics