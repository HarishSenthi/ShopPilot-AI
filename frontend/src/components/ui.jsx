import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CircleCheck, Inbox, LoaderCircle, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { titleCase, uniqueId } from '../lib/format.js';

export function Panel({ title, description, action, children, className = '' }) {
  return <section className={'panel ' + className}>
    {title && <div className="panel-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>}
    {children}
  </section>;
}

export function PageHeading({ title, children, actions }) {
  return <div className="page-head" data-enter><div><h1>{title}</h1><p>{children}</p></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}

export function Button({ icon: Icon, children, variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={'button button-' + variant + ' ' + className} {...props}>{Icon && <Icon size={17} aria-hidden="true" />}{children}</button>;
}

export function TextLink({ to, children }) {
  return <Link to={to} className="text-link">{children}<ArrowUpRight size={15} aria-hidden="true" /></Link>;
}

export function Status({ value, tone }) {
  const inferred = ['completed', 'approved', 'executed', 'ok', 'available', 'low'].includes(value) ? 'green' : ['pending', 'partially_approved', 'low stock', 'medium', 'partial'].includes(value) ? 'amber' : ['failed', 'rejected', 'out of stock', 'high'].includes(value) ? 'red' : 'neutral';
  return <span className={'status status-' + (tone ?? inferred)}><span className="status-dot" />{titleCase(value)}</span>;
}

export function Metric({ label, value, description, icon: Icon, tone = 'green' }) {
  return <div className="metric"><div className="metric-top"><span>{label}</span>{Icon && <span className={'metric-icon ' + tone}><Icon size={17} aria-hidden="true" /></span>}</div><strong>{value}</strong>{description && <small>{description}</small>}</div>;
}

export function Empty({ title, children, action }) {
  return <div className="empty"><Inbox size={25} aria-hidden="true" /><strong>{title}</strong>{children && <p>{children}</p>}{action}</div>;
}

export function Notice({ kind = 'error', children }) {
  const Icon = kind === 'success' ? CircleCheck : AlertTriangle;
  return <div role={kind === 'error' ? 'alert' : 'status'} className={'notice notice-' + kind}><Icon size={18} aria-hidden="true" /><div>{children}</div></div>;
}

export function AsyncState({ query, children }) {
  if (query.loading) return <div className="loading" role="status"><LoaderCircle size={22} aria-hidden="true" /> Loading shop data…</div>;
  if (query.error) return <div className="error-state"><Notice>{query.error.message}</Notice><Button variant="secondary" onClick={query.reload}>Retry request</Button></div>;
  return query.data ? children(query.data) : null;
}

export function Table({ label, columns, rows, rowKey, render, empty = 'No records yet' }) {
  if (!rows.length) return <Empty title={empty} />;
  return <div className="table-scroll" role="region" tabIndex={0} aria-label={label}>
    <table aria-label={label}><thead><tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={rowKey(row)}>{render(row, index).map((cell, number) => <td key={columns[number]}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function Field({ label, hint, children, ...props }) {
  const fieldId = useId();
  const hintId = hint ? fieldId + '-hint' : undefined;
  const control = children ?? <input {...props} />;
  return <div className="field">
    <label htmlFor={fieldId}>{label}</label>
    {cloneElement(control, { id: fieldId, 'aria-describedby': hintId })}
    {hint && <small id={hintId}>{hint}</small>}
  </div>;
}
export function Modal({ title, onClose, children, busy = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const focused = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (focused instanceof HTMLElement && focused.isConnected) focused.focus();
    };
  }, []);
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="dialog-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" type="button" disabled={busy} onClick={onClose} aria-label="Close dialog"><X size={20} aria-hidden="true" /></button></div>
    {children}
  </dialog>;
}

export function EditDialog({ title, submit, onClose, onSave, children, danger }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);
  const submitting = useRef(false);
  async function send(event) {
    event.preventDefault();
    if (submitting.current) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const fingerprint = JSON.stringify(data);
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: uniqueId() };
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await onSave(data, request.current.key);
      onClose();
    } catch (failure) {
      setError(failure.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return <Modal title={title} onClose={onClose} busy={busy}><form className="dialog-form" onSubmit={send}>
    {children}
    {error && <Notice>{error}</Notice>}
    <div className="dialog-actions"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Saving…' : submit}</Button></div>
  </form></Modal>;
}
