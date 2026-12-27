'use client';

import { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import {
  BUDGET_RANGES,
  PROJECT_TYPES,
  STUDIO_INFO,
  loadEnquiries,
  saveEnquiries,
  type EnquiryRecord,
} from '../data/studio';

export default function EnquiryForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_TYPES[1]);
  const [budget, setBudget] = useState(BUDGET_RANGES[2]);
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<EnquiryRecord | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setError('Please share a brief note about your project.');
      return;
    }

    setError('');
    const record: EnquiryRecord = {
      id: `enq-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      projectType,
      budget,
      timeline: timeline.trim() || 'Flexible',
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    const existing = loadEnquiries();
    saveEnquiries([record, ...existing]);
    setSubmitted(record);
  };

  const reset = () => {
    setSubmitted(null);
    setName('');
    setEmail('');
    setCompany('');
    setTimeline('');
    setMessage('');
    setError('');
  };

  if (submitted) {
    return (
      <div style={{ borderTop: '1px solid rgba(245,245,242,0.28)', paddingTop: 32 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 600, marginBottom: 16, color: '#f39db7' }}>
          <Check size={16} /> Brief saved locally
        </div>
        <h3 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 600, letterSpacing: '-0.035em', margin: '0 0 14px', color: '#f5f5f2' }}>
          Thank you, {submitted.name}.
        </h3>
        <p style={{ fontSize: 15, lineHeight: 1.65, color: '#b4b4af', maxWidth: 480, margin: '0 0 28px' }}>
          Your {submitted.projectType.toLowerCase()} enquiry ({submitted.budget}) is saved in this preview. Before launch, connect this form to your live email or CRM endpoint.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
          <a
            href={`mailto:${STUDIO_INFO.email}?subject=${encodeURIComponent(`${submitted.projectType} — ${submitted.company || submitted.name}`)}&body=${encodeURIComponent(submitted.message)}`}
            className="rb-btn-solid"
          >
            Send via email app <ArrowUpRight size={15} />
          </a>
          <button type="button" onClick={reset} className="rb-btn-ghost">
            Submit another brief
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 28 }}>
        <label style={{ display: 'block' }}>
          <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>Your name *</span>
          <input
            className="rb-input-on-dark"
            type="text"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label style={{ display: 'block' }}>
          <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>Email address *</span>
          <input
            className="rb-input-on-dark"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 28 }}>
        <label style={{ display: 'block' }}>
          <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>Company or brand</span>
          <input
            className="rb-input-on-dark"
            type="text"
            placeholder="Optional"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </label>
        <label style={{ display: 'block' }}>
          <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>Target timeline</span>
          <input
            className="rb-input-on-dark"
            type="text"
            placeholder="e.g. Launch in Q2"
            value={timeline}
            onChange={(e) => setTimeline(e.target.value)}
          />
        </label>
      </div>

      <div>
        <p className="rb-mono" style={{ fontSize: 11, color: '#a4a49e', margin: '0 0 12px' }}>Project type</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PROJECT_TYPES.map((type) => {
            const active = projectType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setProjectType(type)}
                style={{
                  padding: '9px 14px',
                  borderRadius: 999,
                  border: `1px solid ${active ? '#f5f5f2' : 'rgba(245,245,242,0.22)'}`,
                  background: active ? '#f5f5f2' : 'transparent',
                  color: active ? '#080808' : '#d2d2cc',
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  whiteSpace: 'nowrap',
                  transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="rb-mono" style={{ fontSize: 11, color: '#a4a49e', margin: '0 0 12px' }}>Estimated budget</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {BUDGET_RANGES.map((range) => {
            const active = budget === range;
            return (
              <button
                key={range}
                type="button"
                onClick={() => setBudget(range)}
                style={{
                  padding: '9px 14px',
                  borderRadius: 999,
                  border: `1px solid ${active ? '#f39db7' : 'rgba(245,245,242,0.22)'}`,
                  background: active ? '#f39db7' : 'transparent',
                  color: active ? '#080808' : '#d2d2cc',
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  whiteSpace: 'nowrap',
                  transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {range}
              </button>
            );
          })}
        </div>
      </div>

      <label style={{ display: 'block' }}>
        <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>Project overview *</span>
        <textarea
          className="rb-input-on-dark"
          rows={3}
          placeholder="Tell us what you are building, what needs to change, and what success looks like."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          style={{ resize: 'vertical' }}
          required
        />
      </label>

      {error && (
        <p role="alert" style={{ fontSize: 13, fontWeight: 600, color: '#f39db7', margin: 0 }}>
          {error}
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <button type="submit" className="rb-btn-solid">
          Send enquiry <ArrowUpRight size={15} />
        </button>
        <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>
          Direct: <a href={`mailto:${STUDIO_INFO.email}`} style={{ textDecoration: 'underline', color: '#f5f5f2' }}>{STUDIO_INFO.email}</a>
        </span>
      </div>
    </form>
  );
}
