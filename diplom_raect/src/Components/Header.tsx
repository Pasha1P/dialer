import React, { useContext } from "react"
import { AuthContext } from "../App"
import { useNavigate } from "react-router-dom"

type headerProps = { header: string }

function Header({ header }: headerProps) {
    const { user, logout } = useContext(AuthContext)
    const navigate = useNavigate()
    const isAdmin = user?.is_admin == '1'
    
    const exit = (e: React.MouseEvent) => {
        e.preventDefault()
        logout()
        navigate('')
    }
    return (
        <div className="header">
            {!isAdmin ? (<h2>{header}</h2>) : (<h1>{header}</h1>)}
            <div>
                <span>{user.login || 'User'}</span>
                <a href="" onClick={(e) => exit(e)} style={{ marginLeft: '15px', color: '#666' }}>Выйти</a>
            </div>
        </div>
    )
}
export default Header
