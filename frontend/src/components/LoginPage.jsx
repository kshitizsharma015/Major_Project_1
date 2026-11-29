import { useState } from 'react'
import {
  Shield, CheckCircle, Camera, Award, FileCheck2, Lock, Mail,
  ArrowRight, Sparkles, UserCheck, Store, ShoppingBag, Sun, Moon
} from 'lucide-react'

const HIGHLIGHTS = [
  {
    icon: Lock,
    title: 'Proof-of-Possession',
    desc: 'Dynamic 4-char sticky-note verification proves real physical ownership.'
  },
  {
    icon: Camera,
    title: 'Multi-Angle AI',
    desc: 'Cross-checks Front, Back & Sides/Ports for color and model consistency.'
  },
  {
    icon: Award,
    title: 'Grade A–C Valuation',
    desc: 'Component-level repair cost matrix and fair resale price range.'
  },
  {
    icon: FileCheck2,
    title: 'PDF Certificates',
    desc: 'Exportable inspection reports sealed with a SHA-256 verification hash.'
  }
]

const TRUST_STATS = [
  { value: '5 Agents', label: 'Parallel AI Pipeline' },
  { value: '99.2%', label: 'Fraud Detection' },
  { value: 'SHA-256', label: 'Tamper-Evident Hash' }
]

export default function LoginPage({ onLogin, darkMode, onToggleDarkMode }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('buyer')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password, or use a 1-click demo account below.')
      return
    }
    const displayName = email.split('@')[0]
      .replace(/[._-]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())

    onLogin({
      name: displayName || (role === 'seller' ? 'Verified Seller' : 'Verified Buyer'),
      email: email.trim(),
      role,
      sellerId: role === 'seller' ? 'seller_1' : null,
      avatarInitials: (displayName || 'TL').slice(0, 2).toUpperCase()
    })
  }

  const handleDemoLogin = (demoType) => {
    if (demoType === 'seller') {
      onLogin({
        name: 'TechRenew Store',
        email: 'ops@techrenew.store',
        role: 'seller',
        sellerId: 'seller_1',
        avatarInitials: 'TR'
      })
    } else {
      onLogin({
        name: 'Alex Mercer',
        email: 'alex.mercer@buyer.io',
        role: 'buyer',
        sellerId: null,
        avatarInitials: 'AM'
      })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row transition-colors duration-200">
      {/* Left Branded Hero Panel */}
      <div className="lg:w-[52%] bg-slate-900 text-white relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14">
        {/* Subtle Ambient Gradients */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">TrustLens AI</span>
              <span className="block text-xs text-slate-400 font-medium">Condition & Authenticity Platform</span>
            </div>
          </div>

          {/* Headline */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 text-xs font-semibold mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Marketplace Trust Layer
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight mb-4">
            Verify every used & refurbished listing before you buy.
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed mb-8">
            Multi-agent Gemini Vision inspection, perceptual-hash fraud screening, repair cost transparency, and tamper-evident PDF certificates.
          </p>

          {/* Trust Stats */}
          <div className="grid grid-cols-3 gap-4 mb-10 max-w-lg">
            {TRUST_STATS.map((stat) => (
              <div key={stat.label} className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
                <p className="text-lg sm:text-xl font-bold text-white font-mono">{stat.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Highlights Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex items-start gap-3.5 bg-white/[0.04] border border-white/10 rounded-2xl p-4">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-indigo-300" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Trusted by refurbished electronics marketplaces</span>
          <span className="font-mono text-emerald-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            System Operational
          </span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="lg:w-[48%] flex items-center justify-center p-6 sm:p-10 lg:p-14 relative">
        {onToggleDarkMode && (
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="absolute top-5 right-5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        )}
        <div className="w-full max-w-md space-y-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Sign in to TrustLens</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm">
              Access verified listings, run AI inspections, or resolve disputes.
            </p>
          </div>

          {/* 1-Click Quick Demo Logins */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">1-Click Quick Demo</span>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 rounded-full">Instant Access</span>
            </div>
            <button
              type="button"
              onClick={() => handleDemoLogin('seller')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition-all shadow-sm cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Store className="w-4 h-4" />
                Continue as Verified Seller — TechRenew Store
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('buyer')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition-all shadow-sm cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4" />
                Continue as Buyer — Alex Mercer
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="px-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Or sign in with email</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          {/* Standard Sign-In Form */}
          <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl p-6 space-y-5">
            {/* Role Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Select Account Role
              </label>
              <div className="grid grid-cols-2 gap-2.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setRole('buyer')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    role === 'buyer'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buyer
                </button>
                <button
                  type="button"
                  onClick={() => setRole('seller')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    role === 'seller'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  Seller
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@marketplace.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              Sign In as {role === 'seller' ? 'Seller' : 'Buyer'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            Session persists locally in your browser
          </p>
        </div>
      </div>
    </div>
  )
}
