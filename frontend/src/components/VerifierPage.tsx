import { useState } from 'react'

interface VerifyResponse {
  status: string
  valid: boolean
  message: string
  worker: string
  verifiedAt: string
  credentialId?: string
  issuedBy?: string
  issuedAt?: string
}

function VerifierPage() {
  const [credentialData, setCredentialData] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<VerifyResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError(null)

    try {
      const credential = JSON.parse(credentialData)

      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credential),
      })

      const data = await response.json()

      if (response.ok) {
        setResult(data)
      } else {
        setError(data.error || 'Failed to verify credential')
      }
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError('Invalid JSON format. Please check your credential data.')
      } else {
        setError('Failed to verify credential. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const loadSampleCredential = () => {
    const sample = {
      credentialId: "paste-credential-id-here",
      worker: "issuer-worker-1",
      issuedAt: "2024-01-01T00:00:00.000Z"
    }
    setCredentialData(JSON.stringify(sample, null, 2))
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Verify Credential</h1>
      <p className="page-subtitle">Enter credential data to verify</p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Credential JSON</label>
          <textarea
            className="form-textarea"
            value={credentialData}
            onChange={(e) => setCredentialData(e.target.value)}
            placeholder='{"credentialId": "...", "worker": "...", "issuedAt": "..."}'
            required
          />
          <button
            type="button"
            onClick={loadSampleCredential}
            style={{
              marginTop: '0.5rem',
              padding: '0.5rem 1rem',
              background: '#f0f0f0',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Load Sample Format
          </button>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Credential'}
        </button>
      </form>

      {result && (
        <div className={`alert ${result.valid ? 'alert-success' : 'alert-error'}`}>
          <strong>{result.valid ? '✓ Valid Credential' : '✗ Invalid Credential'}</strong>
          <p style={{ marginTop: '0.5rem' }}>{result.message}</p>
          <div className="result-details">
            <div>
              <span className="result-label">Verified By:</span>
              <span className="result-value">{result.worker}</span>
            </div>
            <div>
              <span className="result-label">Verified At:</span>
              <span className="result-value">{new Date(result.verifiedAt).toLocaleString()}</span>
            </div>
            {result.valid && result.credentialId && (
              <>
                <div>
                  <span className="result-label">Credential ID:</span>
                  <span className="result-value">{result.credentialId}</span>
                </div>
                {result.issuedBy && (
                  <div>
                    <span className="result-label">Issued By:</span>
                    <span className="result-value">{result.issuedBy}</span>
                  </div>
                )}
                {result.issuedAt && (
                  <div>
                    <span className="result-label">Issued At:</span>
                    <span className="result-value">{new Date(result.issuedAt).toLocaleString()}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  )
}

export default VerifierPage
