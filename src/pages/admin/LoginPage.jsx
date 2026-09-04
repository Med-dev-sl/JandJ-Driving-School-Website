import { useState } from 'react'

const LoginPage = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleLogin = (e) => {
    e.preventDefault()

    const validUser = 'admin'
    const validPass = 'admin123'

    if (username === validUser && password === validPass) {
      localStorage.setItem('adminLoggedIn', 'true')
      setSuccess('Login successful!')
      setTimeout(() => {
        window.location.href = '/'
      }, 1500)
    } else {
      setError('Invalid username or password')
    }
  }

  return (
    <div className="login-page-inner">
      <div className="login-box">
        <h2>Admin Login</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-login">Sign In</button>
        </form>
        <p className="link-text">
          Don't have an account?{' '}
          <a href="/">Continue as guest</a>
        </p>
      </div>
    </div>
  )
}

export default LoginPage