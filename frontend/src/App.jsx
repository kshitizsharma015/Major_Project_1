import { useState, useEffect, useCallback } from 'react'
import {
  Package, ShoppingBag, AlertTriangle, Shield, RotateCcw,
  LogOut, CheckCircle2, XCircle, X, Sun, Moon
} from 'lucide-react'
import LoginPage from './components/LoginPage'
import SellerUpload from './components/SellerUpload'
import BuyerView from './components/BuyerView'
import DisputeCenter from './components/DisputeCenter'
import { API_BASE_URL } from './config'
import './App.css'

const STORAGE_KEY = 'trustlens_user'
const THEME_KEY = 'trustlens_theme'

const TABS = [
  { id: 'seller', label: 'Seller Upload', icon: Package },
  { id: 'buyer', label: 'Buyer Marketplace', icon: ShoppingBag },
  { id: 'dispute', label: 'Dispute Center', icon: AlertTriangle },
]

const PAGE_CONFIG = {
  seller: {
    title: 'Seller Verification Studio',
    subtitle: 'Upload multi-angle photos and proof-of-possession to generate a verified listing.',
    icon: Package,
    badge: '5-Agent AI Pipeline'
  },
  buyer: {
    title: 'Buyer Marketplace',
    subtitle: 'Inspect verified products, component repair estimates, seller trust, and PDF certificates.',
    icon: ShoppingBag,
    badge: 'Verified Reports'
  },
  dispute: {
    title: 'Dispute Resolution Center',
    subtitle: 'Compare original verified photos against received-item evidence for an instant AI verdict.',
    icon: AlertTriangle,
    badge: 'Side-by-Side Vision'
  },
}

function TabButton({ tab, isActive, onClick }) {
  const Icon = tab.icon
  return (
    <button
      onClick={() => onClick(tab.id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
        isActive
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800/70'
      }`}
    >
      <Icon className="w-4 h-4" />
      {tab.label}
    </button>
  )
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      const parsed = saved ? JSON.parse(saved) : null
      return parsed?.role === 'buyer' ? 'buyer' : 'seller'
    } catch {
      return 'seller'
    }
  })
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [toast, setToast] = useState(null)
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light')
    } catch {
      // ignore storage errors
    }
  }, [darkMode])

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleSwitchTab = (e) => {
      if (e.detail && PAGE_CONFIG[e.detail]) {
        setActiveTab(e.detail)
      }
    }
    const handleToast = (e) => {
      if (e.detail?.message) {
        showToast(e.detail.message, e.detail.type || 'success')
      }
    }
    window.addEventListener('switch-tab', handleSwitchTab)
    window.addEventListener('app-toast', handleToast)
    return () => {
      window.removeEventListener('switch-tab', handleSwitchTab)
      window.removeEventListener('app-toast', handleToast)
    }
  }, [showToast])

  const handleLogin = (userData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData))
    setUser(userData)
    setActiveTab(userData.role === 'buyer' ? 'buyer' : 'seller')
    showToast(`Signed in as ${userData.name}`, 'success')
  }

  const handleSignOut = () => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
    setSelectedListingId(null)
  }

  const handleAnalysisComplete = (listingId) => {
    if (listingId) setSelectedListingId(listingId)
    setActiveTab('buyer')
    showToast('Listing verified and published to Buyer Marketplace', 'success')
  }

  const handleResetDemo = () => {
    if (!window.confirm('Reset demo data? This will clear all listings and uploads.')) return
    fetch(`${API_BASE_URL}/api/admin/reset`, { method: 'POST' })
      .then((res) => {
        if (!res.ok) throw new Error('Reset failed')
        showToast('Demo data cleared', 'success')
        setTimeout(() => window.location.reload(), 600)
      })
      .catch(() => showToast('Failed to reset demo data', 'error'))
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} darkMode={darkMode} onToggleDarkMode={() => setDarkMode(d => !d)} />
  }

  const page = PAGE_CONFIG[activeTab]
  const CurrentIcon = page.icon

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[100] animate-slide-up">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}>
            {toast.type === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="p-0.5 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky Frosted-Glass Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center shadow-sm">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900" />
              </div>
              <div>
                <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">TrustLens AI</span>
                <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
                  Verified
                </span>
              </div>
            </div>

            {/* Center: Pill Segmented Navigation */}
            <div className="hidden lg:flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 rounded-full p-1" role="tablist" aria-label="Main navigation">
              {TABS.map((tab) => (
                <TabButton
                  key={tab.id}
                  tab={tab}
                  isActive={activeTab === tab.id}
                  onClick={setActiveTab}
                />
              ))}
            </div>

            {/* Right: User Profile, Theme Toggle, Reset & Sign Out */}
            <div className="flex items-center gap-2.5">
              {/* Mobile Tab Selector */}
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
                className="lg:hidden px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                aria-label="Select page"
              >
                {TABS.map((tab) => (
                  <option key={tab.id} value={tab.id}>{tab.label}</option>
                ))}
              </select>

              {/* Dark Mode Toggle */}
              <button
                onClick={() => setDarkMode(d => !d)}
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Subtle Reset Demo */}
              <button
                onClick={handleResetDemo}
                title="Reset demo data"
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo
              </button>

              <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

              {/* User Profile Pill */}
              <div className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {user.avatarInitials || 'TL'}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{user.name}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {user.role}
                  </p>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Sign Out"
                  className="p-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Header Banner */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center flex-shrink-0">
                <CurrentIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {page.title}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {page.subtitle}
                </p>
              </div>
            </div>
            <span className="self-start sm:self-auto text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3 py-1.5 rounded-full">
              {page.badge}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'seller' && <SellerUpload onAnalysisComplete={handleAnalysisComplete} defaultSellerId={user.sellerId} />}
        {activeTab === 'buyer' && <BuyerView initialListingId={selectedListingId} />}
        {activeTab === 'dispute' && <DisputeCenter />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>TrustLens AI — Fintech-Grade Condition & Authenticity Verification</span>
          <span className="font-mono text-slate-400 dark:text-slate-500">Gemini 3.8 Flash Vision + Perceptual Hash</span>
        </div>
      </footer>
    </div>
  )
}

export default App
