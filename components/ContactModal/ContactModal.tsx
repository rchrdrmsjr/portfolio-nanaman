'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import styles from './ContactModal.module.css';

type Status = 'idle' | 'loading' | 'success' | 'error';

interface Props { onClose: () => void; }

export function ContactModal({ onClose }: Props) {
  const [form, setForm]     = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrMsg('');
    try {
      const { error } = await supabase.from('messages').insert([form]);
      if (error) throw error;
      setStatus('success');
      setForm({ name: '', email: '', message: '' });
    } catch (err: unknown) {
      setStatus('error');
      setErrMsg(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        className={styles.modal}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>

        <p className={styles.label}>// contact</p>
        <h2 className={styles.title}>Send a Message</h2>
        <p className={styles.subtitle}>I&apos;ll respond within 24 hours.</p>

        {status === 'success' ? (
          <div className={styles.success}>
            <div className={styles.successIcon}>✓</div>
            <p>Message sent. I&apos;ll be in touch shortly.</p>
            <button className="btn-ghost" onClick={() => setStatus('idle')}>
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="cm-name" className={styles.fieldLabel}><span>&gt;</span> name</label>
              <input id="cm-name" name="name" type="text" placeholder="John Doe"
                value={form.name} onChange={handleChange} required
                className={styles.input} disabled={status === 'loading'} />
            </div>
            <div className={styles.field}>
              <label htmlFor="cm-email" className={styles.fieldLabel}><span>&gt;</span> email</label>
              <input id="cm-email" name="email" type="email" placeholder="john@example.com"
                value={form.email} onChange={handleChange} required
                className={styles.input} disabled={status === 'loading'} />
            </div>
            <div className={styles.field}>
              <label htmlFor="cm-msg" className={styles.fieldLabel}><span>&gt;</span> message</label>
              <textarea id="cm-msg" name="message" placeholder="Hi Richard, I'd like to discuss..."
                value={form.message} onChange={handleChange} required rows={4}
                className={styles.textarea} disabled={status === 'loading'} />
            </div>
            {status === 'error' && <p className={styles.error}>✗ {errMsg}</p>}
            <button type="submit" className={`btn-primary ${styles.submit}`} disabled={status === 'loading'}>
              {status === 'loading' ? <><span className={styles.spin} /> Sending...</> : 'Send Message →'}
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
