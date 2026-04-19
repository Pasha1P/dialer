import { useEffect, useRef } from 'react'

export const AutoDismissError = (
    error: string,
    setError: (err: string) => void
) => {
    const timerRef = useRef(0)
    useEffect(() => {
        if (error != '') {
            if (timerRef.current) clearTimeout(timerRef.current)
            timerRef.current = setTimeout(() => {
                setError('')
                timerRef.current = 0
            }, 5 * 1000)
        }
        return () => { if (timerRef.current) clearTimeout(timerRef.current) }
    }, [error, setError])
}
