import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { approvedSubmissions, mySubmissions, submitText } from './api.js'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

function HealthStatus() {
  const [status, setStatus] = useState('Checking API…')
  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then(() => setStatus('API connected'))
      .catch(() => setStatus('API unavailable — start the Flask server'))
  }, [])
  return <p className="health-status">{status}</p>
}

export default function Root() {
  return (
    <>
      <HealthStatus />
      <App onSubmit={submitText} loadApproved={approvedSubmissions} searchMine={mySubmissions} />
    </>
  )
}

createRoot(document.getElementById('root')).render(<Root />)
