'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, CircleHelp, X } from 'lucide-react'

type RequestType = 'ticket' | 'feedback'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export default function SupportRequestForm() {
  const [open, setOpen] = useState(false)
  const [requestType, setRequestType] = useState<RequestType>('ticket')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const close = () => {
    setOpen(false)
    setError('')
    setReference('')
    setSubject('')
    setMessage('')
    setRequestType('ticket')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const response = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestType, subject, message }),
      })
      const payload: unknown = await response.json().catch(() => null)
      if (!response.ok || !isRecord(payload) || !isRecord(payload.request) || typeof payload.request.reference !== 'string') {
        throw new Error(isRecord(payload) && typeof payload.error === 'string' ? payload.error : 'Your request could not be submitted.')
      }

      setReference(payload.request.reference)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your request could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <button className="help-card help-card-button" type="button" onClick={() => setOpen(true)}>
      <span className="help-icon"><CircleHelp size={16} /></span>
      <span className="help-copy"><strong>Need a hand?</strong><span>Raise a ticket or give feedback</span></span>
      <ArrowRight size={14} />
    </button>
    {open && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}>
      <section className="asset-modal support-modal" role="dialog" aria-modal="true" aria-labelledby="support-title">
        <div className="modal-heading">
          <div><span className="modal-kicker">KISE SUPPORT</span><h2 id="support-title">{reference ? 'Request received' : 'How can we help?'}</h2><p>{reference ? 'Your request is now available in the administrator support inbox.' : 'Send a support ticket or share feedback with the administrators.'}</p></div>
          <button className="icon-button" type="button" onClick={close} aria-label="Close dialog"><X size={18} /></button>
        </div>
        {reference
          ? <div className="support-confirmation" role="status"><span className="support-confirmation-icon"><Check size={18} /></span><div><strong>{requestType === 'ticket' ? 'Ticket' : 'Feedback'} submitted</strong><p>Reference: <b>{reference}</b></p></div><button className="primary-button" type="button" onClick={close}>Done</button></div>
          : <form onSubmit={submit}>
            <label>What would you like to send?
              <select value={requestType} onChange={(event) => setRequestType(event.target.value as RequestType)}>
                <option value="ticket">Raise a support ticket</option>
                <option value="feedback">Give feedback</option>
              </select>
            </label>
            <label>Subject
              <input required minLength={3} maxLength={180} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Briefly describe your request" />
            </label>
            <label>Details
              <textarea required minLength={10} maxLength={5000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Include the details the administrators need to know." />
            </label>
            {error && <div className="inventory-alert" role="alert">{error}</div>}
            <div className="modal-note">Submissions are stored in the administrator support inbox.</div>
            <div className="modal-actions"><button type="button" className="outline-button" onClick={close}>Cancel</button><button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Sending…' : 'Submit request'} <ArrowRight size={15} /></button></div>
          </form>}
      </section>
    </div>}
  </>
}
