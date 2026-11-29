import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10';

export default function MemberLogin() {
  const navigate = useNavigate();
  const [mobileNumber, setMobileNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (localStorage.getItem('member_token')) navigate('/form', { replace: true });
  }, [navigate]);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/member/auth/login', { mobileNumber, dateOfBirth });
      localStorage.setItem('member_token', data.data.token);
      navigate('/form', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed. Please check your mobile number and date of birth.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-white px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link to="/form" className="mb-6 inline-flex items-center gap-3 text-slate-700">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-sm font-black text-white shadow">RS</span>
          <span>
            <span className="block font-serif text-lg font-bold text-brand-900">Rajput Samaj</span>
            <span className="block text-xs text-slate-500">Khandwa Road</span>
          </span>
        </Link>

        <section className="rounded-3xl border border-amber-100 bg-white p-6 shadow-xl shadow-amber-900/5 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Member portal</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900">Member Login</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Existing members can continue their family details using the mobile number and date of birth on their record.</p>

          <form onSubmit={submit} className="mt-7 space-y-5">
            <label className="block text-sm font-semibold text-slate-700">
              Mobile number
              <input
                className={fieldClass}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="10-digit number or +91 format"
                value={mobileNumber}
                onChange={(event) => setMobileNumber(event.target.value)}
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Date of birth
              <input
                className={fieldClass}
                type="date"
                autoComplete="bday"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
              />
            </label>
            {error && (
              <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-800">
                <p>{error}</p>
                <Link to="/form" className="mt-2 inline-flex font-bold text-brand-800 underline underline-offset-2">Register as New Member</Link>
              </div>
            )}
            <button disabled={loading} className="flex w-full items-center justify-center rounded-xl bg-brand-700 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-brand-800 disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Logging in…' : 'Login'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            New to the Samaj?{' '}
            <Link to="/form" className="font-bold text-brand-800 hover:text-brand-950">Register as New Member</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
