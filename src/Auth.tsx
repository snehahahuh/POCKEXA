
import { useState, type FormEvent } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { auth } from './firebase'

export default function Auth() {
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (isSignup) {
        await createUserWithEmailAndPassword(auth, email, password)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  async function handlePasswordReset() {
    setError('')
    setSuccess('')

    if (!email.trim()) {
      setError('Please enter your email first.')
      return
    }

    setLoading(true)

    try {
      await sendPasswordResetEmail(auth, email.trim())
      setSuccess('Reset link sent! Please check your email.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: '#F6F8F4',
      fontFamily: 'Arial, sans-serif',
      padding: '20px',
    }}>
      <form onSubmit={handleSubmit} style={{
        width: '340px',
        maxWidth: '100%',
        padding: '32px',
        borderRadius: '16px',
        background: 'white',
        boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
      }}>
        <h1 style={{ color: '#123C32', marginBottom: '8px' }}>
          POCKEXA
        </h1>

        <p style={{ color: '#66736C', marginBottom: '24px' }}>
          {isSignup ? 'Create your account' : 'Welcome back!'}
        </p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Enter your email"
          style={{
            width: '100%',
            padding: '12px',
            margin: '8px 0 18px',
            boxSizing: 'border-box',
          }}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          placeholder="At least 6 characters"
          style={{
            width: '100%',
            padding: '12px',
            margin: '8px 0 18px',
            boxSizing: 'border-box',
          }}
        />

        {!isSignup && (
          <p style={{ textAlign: 'right', marginTop: '-10px' }}>
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={loading}
              style={{
                border: 'none',
                background: 'none',
                color: '#236B55',
                cursor: 'pointer',
              }}
            >
              Forgot Password?
            </button>
          </p>
        )}

        {error && (
          <p style={{ color: '#d9534f', fontSize: '13px' }}>
            {error}
          </p>
        )}

        {success && (
          <p style={{ color: '#236B55', fontSize: '13px' }}>
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '13px',
            background: '#236B55',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Login'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '20px' }}>
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup)
              setError('')
              setSuccess('')
            }}
            style={{
              border: 'none',
              background: 'none',
              color: '#236B55',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            {isSignup ? 'Login' : 'Sign up'}
          </button>
        </p>
      </form>
    </div>
  )
}
